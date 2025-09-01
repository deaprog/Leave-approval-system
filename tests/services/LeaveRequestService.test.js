const LeaveRequestService = require('../../src/services/LeaveRequestService');
const LeaveRequest = require('../../src/models/LeaveRequest');
const User = require('../../src/models/User');

describe('LeaveRequestService', () => {
  // Mock repositories and services
  let mockLeaveRequestRepository;
  let mockUserRepository;
  let mockNotificationService;
  let leaveRequestService;

  // Test data
  const employeeId = 'emp1';
  const managerId = 'manager1';
  const requestId = 'leave1';

  const employee = new User({
    id: employeeId,
    name: 'Employee One',
    email: 'employee@example.com',
    role: 'employee',
    managerId: managerId
  });

  const manager = new User({
    id: managerId,
    name: 'Manager One',
    email: 'manager@example.com',
    role: 'manager'
  });

  const leaveRequest = new LeaveRequest({
    id: requestId,
    employeeId: employeeId,
    startDate: '2023-10-01',
    endDate: '2023-10-05',
    reason: 'Vacation',
    status: 'pending'
  });

  beforeEach(() => {
    // Create mock repositories and services
    mockLeaveRequestRepository = {
      save: jest.fn().mockResolvedValue(leaveRequest),
      findById: jest.fn().mockResolvedValue(leaveRequest),
      findByEmployeeId: jest.fn().mockResolvedValue([leaveRequest]),
      findPendingByEmployeeIds: jest.fn().mockResolvedValue([leaveRequest])
    };

    mockUserRepository = {
      findById: jest.fn().mockImplementation(id => {
        if (id === employeeId) return Promise.resolve(employee);
        if (id === managerId) return Promise.resolve(manager);
        return Promise.resolve(null);
      }),
      findEmployeesByManagerId: jest.fn().mockResolvedValue([employee])
    };

    mockNotificationService = {
      sendLeaveRequestCreatedNotification: jest.fn().mockResolvedValue(true),
      sendLeaveRequestApprovedNotification: jest.fn().mockResolvedValue(true),
      sendLeaveRequestPartiallyApprovedNotification: jest.fn().mockResolvedValue(true),
      sendLeaveRequestRejectedNotification: jest.fn().mockResolvedValue(true)
    };

    // Initialize service with mocks
    leaveRequestService = new LeaveRequestService(
      { leaveRequestRepository: mockLeaveRequestRepository, userRepository: mockUserRepository },
      { notificationService: mockNotificationService }
    );
  });

  describe('createLeaveRequest', () => {
    it('should create a leave request successfully', async () => {
      const requestData = {
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      const result = await leaveRequestService.createLeaveRequest(employeeId, requestData);

      expect(mockUserRepository.findById).toHaveBeenCalledWith(employeeId);
      expect(mockLeaveRequestRepository.save).toHaveBeenCalled();
      expect(mockNotificationService.sendLeaveRequestCreatedNotification).toHaveBeenCalled();
      expect(result).toBeInstanceOf(LeaveRequest);
      expect(result.employeeId).toBe(employeeId);
      expect(result.status).toBe('pending');
    });

    it('should throw error if employee not found', async () => {
      mockUserRepository.findById.mockResolvedValueOnce(null);

      const requestData = {
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      await expect(leaveRequestService.createLeaveRequest('nonexistent', requestData))
        .rejects.toThrow('Employee not found');
    });
  });

  describe('getLeaveRequestById', () => {
    it('should get leave request by id for employee', async () => {
      const result = await leaveRequestService.getLeaveRequestById(requestId, employeeId);

      expect(mockLeaveRequestRepository.findById).toHaveBeenCalledWith(requestId);
      expect(mockUserRepository.findById).toHaveBeenCalledWith(employeeId);
      expect(result).toEqual(leaveRequest);
    });

    it('should get leave request by id for manager', async () => {
      const result = await leaveRequestService.getLeaveRequestById(requestId, managerId);

      expect(mockLeaveRequestRepository.findById).toHaveBeenCalledWith(requestId);
      expect(mockUserRepository.findById).toHaveBeenCalledWith(managerId);
      expect(result).toEqual(leaveRequest);
    });

    it('should throw error if leave request not found', async () => {
      mockLeaveRequestRepository.findById.mockResolvedValueOnce(null);

      await expect(leaveRequestService.getLeaveRequestById('nonexistent', employeeId))
        .rejects.toThrow('Leave request not found');
    });

    it('should throw error if user not found', async () => {
      mockUserRepository.findById.mockResolvedValueOnce(null);

      await expect(leaveRequestService.getLeaveRequestById(requestId, 'nonexistent'))
        .rejects.toThrow('User not found');
    });

    it('should throw error if unauthorized', async () => {
      // Create another employee
      const otherEmployee = new User({
        id: 'emp2',
        name: 'Employee Two',
        email: 'employee2@example.com',
        role: 'employee',
        managerId: 'manager2'
      });

      mockUserRepository.findById.mockResolvedValueOnce(otherEmployee);
      
      // Mock isEmployeeUnderManager to return false
      leaveRequestService.isEmployeeUnderManager = jest.fn().mockResolvedValue(false);

      await expect(leaveRequestService.getLeaveRequestById(requestId, 'emp2'))
        .rejects.toThrow('Not authorized to view this leave request');
    });
  });

  describe('getEmployeeLeaveRequests', () => {
    it('should get leave requests for self', async () => {
      const result = await leaveRequestService.getEmployeeLeaveRequests(employeeId, employeeId);

      expect(mockLeaveRequestRepository.findByEmployeeId).toHaveBeenCalledWith(employeeId);
      expect(result).toEqual([leaveRequest]);
    });

    it('should get leave requests for employee as manager', async () => {
      const result = await leaveRequestService.getEmployeeLeaveRequests(employeeId, managerId);

      expect(mockLeaveRequestRepository.findByEmployeeId).toHaveBeenCalledWith(employeeId);
      expect(result).toEqual([leaveRequest]);
    });

    it('should throw error if unauthorized', async () => {
      // Create another employee
      const otherEmployee = new User({
        id: 'emp2',
        name: 'Employee Two',
        email: 'employee2@example.com',
        role: 'employee',
        managerId: 'manager2'
      });

      mockUserRepository.findById.mockResolvedValueOnce(otherEmployee);

      await expect(leaveRequestService.getEmployeeLeaveRequests(employeeId, 'emp2'))
        .rejects.toThrow('Not authorized to view these leave requests');
    });
  });

  describe('getPendingLeaveRequests', () => {
    it('should get pending leave requests for manager', async () => {
      const result = await leaveRequestService.getPendingLeaveRequests(managerId);

      expect(mockUserRepository.findById).toHaveBeenCalledWith(managerId);
      expect(mockUserRepository.findEmployeesByManagerId).toHaveBeenCalledWith(managerId);
      expect(mockLeaveRequestRepository.findPendingByEmployeeIds).toHaveBeenCalledWith([employeeId]);
      expect(result).toEqual([leaveRequest]);
    });

    it('should throw error if user is not a manager', async () => {
      await expect(leaveRequestService.getPendingLeaveRequests(employeeId))
        .rejects.toThrow('Only managers can view pending leave requests');
    });

    it('should return empty array if no employees under manager', async () => {
      mockUserRepository.findEmployeesByManagerId.mockResolvedValueOnce([]);

      const result = await leaveRequestService.getPendingLeaveRequests(managerId);
      expect(result).toEqual([]);
    });
  });

  describe('approveLeaveRequest', () => {
    it('should approve leave request', async () => {
      const approvalData = { remarks: 'Approved by manager' };
      
      // Mock checkManagerAuthorization
      leaveRequestService.checkManagerAuthorization = jest.fn().mockResolvedValue({
        leaveRequest,
        employee
      });

      const result = await leaveRequestService.approveLeaveRequest(requestId, managerId, approvalData);

      expect(leaveRequestService.checkManagerAuthorization).toHaveBeenCalledWith(requestId, managerId);
      expect(mockLeaveRequestRepository.save).toHaveBeenCalled();
      expect(mockNotificationService.sendLeaveRequestApprovedNotification).toHaveBeenCalled();
      expect(result.status).toBe('approved');
      expect(result.remarks).toBe('Approved by manager');
    });
  });

  describe('partiallyApproveLeaveRequest', () => {
    it('should partially approve leave request', async () => {
      const approvalData = {
        approvedStartDate: '2023-10-01',
        approvedEndDate: '2023-10-03',
        remarks: 'Approved for 3 days only'
      };
      
      // Create a pending leave request for this test
      const pendingLeaveRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      // Mock checkManagerAuthorization
      leaveRequestService.checkManagerAuthorization = jest.fn().mockResolvedValue({
        leaveRequest: pendingLeaveRequest,
        employee
      });

      const result = await leaveRequestService.partiallyApproveLeaveRequest(requestId, managerId, approvalData);

      expect(leaveRequestService.checkManagerAuthorization).toHaveBeenCalledWith(requestId, managerId);
      expect(mockLeaveRequestRepository.save).toHaveBeenCalled();
      expect(mockNotificationService.sendLeaveRequestPartiallyApprovedNotification).toHaveBeenCalled();
      expect(result.status).toBe('partially_approved');
      expect(result.approvedStartDate).toBe('2023-10-01');
      expect(result.approvedEndDate).toBe('2023-10-03');
      expect(result.remarks).toBe('Approved for 3 days only');
    });
  });

  describe('rejectLeaveRequest', () => {
    it('should reject leave request', async () => {
      const rejectionData = { remarks: 'Rejected due to workload' };
      
      // Create a pending leave request for this test
      const pendingLeaveRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      // Mock checkManagerAuthorization
      leaveRequestService.checkManagerAuthorization = jest.fn().mockResolvedValue({
        leaveRequest: pendingLeaveRequest,
        employee
      });

      const result = await leaveRequestService.rejectLeaveRequest(requestId, managerId, rejectionData);

      expect(leaveRequestService.checkManagerAuthorization).toHaveBeenCalledWith(requestId, managerId);
      expect(mockLeaveRequestRepository.save).toHaveBeenCalled();
      expect(mockNotificationService.sendLeaveRequestRejectedNotification).toHaveBeenCalled();
      expect(result.status).toBe('rejected');
      expect(result.remarks).toBe('Rejected due to workload');
    });
  });

  describe('canUserAccessLeaveRequest', () => {
    it('should return true for employee accessing own request', () => {
      const result = leaveRequestService.canUserAccessLeaveRequest(employee, leaveRequest);
      expect(result).toBe(true);
    });

    it('should call isEmployeeUnderManager for manager', () => {
      leaveRequestService.isEmployeeUnderManager = jest.fn().mockReturnValue(true);
      
      const result = leaveRequestService.canUserAccessLeaveRequest(manager, leaveRequest);
      
      expect(leaveRequestService.isEmployeeUnderManager).toHaveBeenCalledWith(employeeId, managerId);
      expect(result).toBe(true);
    });
  });

  describe('checkManagerAuthorization', () => {
    it('should throw error if leave request not found', async () => {
      mockLeaveRequestRepository.findById.mockResolvedValueOnce(null);

      await expect(leaveRequestService.checkManagerAuthorization('nonexistent', managerId))
        .rejects.toThrow('Leave request not found');
    });

    it('should throw error if request is not pending', async () => {
      const approvedRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'approved'
      });

      mockLeaveRequestRepository.findById.mockResolvedValueOnce(approvedRequest);

      await expect(leaveRequestService.checkManagerAuthorization(requestId, managerId))
        .rejects.toThrow('Only pending leave requests can be processed');
    });

    it('should throw error if user is not a manager', async () => {
      // Create a pending leave request for this test
      const pendingLeaveRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      mockLeaveRequestRepository.findById.mockResolvedValueOnce(pendingLeaveRequest);
      mockUserRepository.findById.mockResolvedValueOnce(employee);

      await expect(leaveRequestService.checkManagerAuthorization(requestId, employeeId))
        .rejects.toThrow('Only managers can process leave requests');
    });

    it('should throw error if employee not found', async () => {
      // Create a pending leave request for this test
      const pendingLeaveRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      mockLeaveRequestRepository.findById.mockResolvedValueOnce(pendingLeaveRequest);
      mockUserRepository.findById.mockImplementation(id => {
        if (id === managerId) return Promise.resolve(manager);
        return Promise.resolve(null);
      });

      await expect(leaveRequestService.checkManagerAuthorization(requestId, managerId))
        .rejects.toThrow('Employee not found');
    });

    it('should throw error if employee is not under manager', async () => {
      // Create a pending leave request for this test
      const pendingLeaveRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      // Create another manager
      const otherManager = new User({
        id: 'manager2',
        name: 'Manager Two',
        email: 'manager2@example.com',
        role: 'manager'
      });

      mockLeaveRequestRepository.findById.mockResolvedValueOnce(pendingLeaveRequest);
      mockUserRepository.findById.mockImplementation(id => {
        if (id === 'manager2') return Promise.resolve(otherManager);
        if (id === employeeId) return Promise.resolve(employee);
        return Promise.resolve(null);
      });

      await expect(leaveRequestService.checkManagerAuthorization(requestId, 'manager2'))
        .rejects.toThrow('Not authorized to process this leave request');
    });

    it('should return leave request and employee if authorized', async () => {
      // Create a pending leave request for this test
      const pendingLeaveRequest = new LeaveRequest({
        id: requestId,
        employeeId: employeeId,
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      mockLeaveRequestRepository.findById.mockResolvedValueOnce(pendingLeaveRequest);
      mockUserRepository.findById.mockImplementation(id => {
        if (id === managerId) return Promise.resolve(manager);
        if (id === employeeId) return Promise.resolve(employee);
        return Promise.resolve(null);
      });
      
      const result = await leaveRequestService.checkManagerAuthorization(requestId, managerId);
      
      expect(result).toEqual({
        leaveRequest: pendingLeaveRequest,
        employee
      });
    });
  });
});
