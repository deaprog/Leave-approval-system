const LeaveRequestRepository = require('../../src/repositories/LeaveRequestRepository');
const LeaveRequest = require('../../src/models/LeaveRequest');
const redisMock = require('../mocks/redisMock');

// Mock the redis client
jest.mock('../../src/config/redis', () => {
  // Import redisMock inside the factory function to avoid reference errors
  const redisMock = require('../mocks/redisMock');
  return {
    getClient: jest.fn().mockResolvedValue(redisMock)
  };
});

describe('LeaveRequestRepository', () => {
  let leaveRequestRepository;
  
  const leaveRequestData = {
    id: 'leave1',
    employeeId: 'emp1',
    startDate: '2023-10-01',
    endDate: '2023-10-05',
    reason: 'Vacation',
    status: 'pending',
    createdAt: '2023-09-25T10:00:00.000Z',
    updatedAt: '2023-09-25T10:00:00.000Z'
  };

  beforeEach(() => {
    redisMock._reset();
    leaveRequestRepository = new LeaveRequestRepository();
  });

  describe('Constructor', () => {
    it('should initialize with correct entity name and prefix', () => {
      expect(leaveRequestRepository.entityName).toBe('leave-request');
      expect(leaveRequestRepository.keyPrefix).toBe('leave-request:');
    });
  });

  describe('save', () => {
    it('should save LeaveRequest instance to Redis', async () => {
      const leaveRequest = new LeaveRequest(leaveRequestData);
      await leaveRequestRepository.save(leaveRequest);
      
      const savedData = await redisMock.get('leave-request:leave1');
      expect(JSON.parse(savedData)).toEqual(leaveRequest.toJSON());
    });

    it('should throw error if not a LeaveRequest instance', async () => {
      await expect(leaveRequestRepository.save({ id: 'notleave', reason: 'Not Leave Request' }))
        .rejects.toThrow('Entity must be an instance of LeaveRequest');
    });
  });

  describe('findById', () => {
    it('should retrieve LeaveRequest by id', async () => {
      const leaveRequest = new LeaveRequest(leaveRequestData);
      await redisMock.set('leave-request:leave1', JSON.stringify(leaveRequest.toJSON()));
      
      const result = await leaveRequestRepository.findById('leave1');
      expect(result).toBeInstanceOf(LeaveRequest);
      expect(result.id).toBe('leave1');
      expect(result.employeeId).toBe('emp1');
      expect(result.startDate).toBe('2023-10-01');
      expect(result.endDate).toBe('2023-10-05');
      expect(result.reason).toBe('Vacation');
      expect(result.status).toBe('pending');
    });

    it('should return null if leave request does not exist', async () => {
      const result = await leaveRequestRepository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByEmployeeId', () => {
    it('should retrieve leave requests by employee id', async () => {
      const leaveRequest1 = new LeaveRequest(leaveRequestData);
      const leaveRequest2 = new LeaveRequest({
        id: 'leave2',
        employeeId: 'emp1',
        startDate: '2023-11-01',
        endDate: '2023-11-05',
        reason: 'Personal',
        status: 'approved'
      });
      const otherLeaveRequest = new LeaveRequest({
        id: 'leave3',
        employeeId: 'emp2',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'pending'
      });
      
      await Promise.all([
        leaveRequestRepository.save(leaveRequest1),
        leaveRequestRepository.save(leaveRequest2),
        leaveRequestRepository.save(otherLeaveRequest)
      ]);
      
      const leaveRequests = await leaveRequestRepository.findByEmployeeId('emp1');
      expect(leaveRequests).toHaveLength(2);
      expect(leaveRequests[0]).toBeInstanceOf(LeaveRequest);
      expect(leaveRequests.map(lr => lr.id).sort()).toEqual(['leave1', 'leave2'].sort());
    });

    it('should return empty array if no leave requests for employee exist', async () => {
      const leaveRequests = await leaveRequestRepository.findByEmployeeId('nonexistent');
      expect(leaveRequests).toEqual([]);
    });

    it('should throw error if employee id is not provided', async () => {
      await expect(leaveRequestRepository.findByEmployeeId()).rejects.toThrow('Employee ID is required');
    });
  });

  describe('findByStatus', () => {
    it('should retrieve leave requests by status', async () => {
      const pendingRequest = new LeaveRequest(leaveRequestData);
      const approvedRequest = new LeaveRequest({
        id: 'leave2',
        employeeId: 'emp1',
        startDate: '2023-11-01',
        endDate: '2023-11-05',
        reason: 'Personal',
        status: 'approved'
      });
      const rejectedRequest = new LeaveRequest({
        id: 'leave3',
        employeeId: 'emp2',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'rejected'
      });
      
      await Promise.all([
        leaveRequestRepository.save(pendingRequest),
        leaveRequestRepository.save(approvedRequest),
        leaveRequestRepository.save(rejectedRequest)
      ]);
      
      const pendingRequests = await leaveRequestRepository.findByStatus('pending');
      expect(pendingRequests).toHaveLength(1);
      expect(pendingRequests[0]).toBeInstanceOf(LeaveRequest);
      expect(pendingRequests[0].id).toBe('leave1');
      
      const approvedRequests = await leaveRequestRepository.findByStatus('approved');
      expect(approvedRequests).toHaveLength(1);
      expect(approvedRequests[0].id).toBe('leave2');
    });

    it('should return empty array if no leave requests with status exist', async () => {
      const leaveRequests = await leaveRequestRepository.findByStatus('partially_approved');
      expect(leaveRequests).toEqual([]);
    });

    it('should throw error if status is not provided', async () => {
      await expect(leaveRequestRepository.findByStatus()).rejects.toThrow('Status is required');
    });
  });

  describe('findPendingByEmployeeIds', () => {
    it('should retrieve pending leave requests by employee ids', async () => {
      const pendingRequest1 = new LeaveRequest(leaveRequestData);
      const pendingRequest2 = new LeaveRequest({
        id: 'leave2',
        employeeId: 'emp2',
        startDate: '2023-11-01',
        endDate: '2023-11-05',
        reason: 'Personal',
        status: 'pending'
      });
      const approvedRequest = new LeaveRequest({
        id: 'leave3',
        employeeId: 'emp1',
        startDate: '2023-12-01',
        endDate: '2023-12-05',
        reason: 'Vacation',
        status: 'approved'
      });
      
      await Promise.all([
        leaveRequestRepository.save(pendingRequest1),
        leaveRequestRepository.save(pendingRequest2),
        leaveRequestRepository.save(approvedRequest)
      ]);
      
      const pendingRequests = await leaveRequestRepository.findPendingByEmployeeIds(['emp1', 'emp2']);
      expect(pendingRequests).toHaveLength(2);
      expect(pendingRequests[0]).toBeInstanceOf(LeaveRequest);
      expect(pendingRequests.map(lr => lr.id).sort()).toEqual(['leave1', 'leave2'].sort());
      expect(pendingRequests.every(lr => lr.status === 'pending')).toBe(true);
      
      const singleEmployeePendingRequests = await leaveRequestRepository.findPendingByEmployeeIds(['emp1']);
      expect(singleEmployeePendingRequests).toHaveLength(1);
      expect(singleEmployeePendingRequests[0].id).toBe('leave1');
    });

    it('should return empty array if no pending leave requests for employees exist', async () => {
      const leaveRequests = await leaveRequestRepository.findPendingByEmployeeIds(['nonexistent']);
      expect(leaveRequests).toEqual([]);
    });

    it('should throw error if employee ids array is not provided', async () => {
      await expect(leaveRequestRepository.findPendingByEmployeeIds()).rejects.toThrow('Employee IDs array is required');
    });

    it('should throw error if employee ids is not an array', async () => {
      await expect(leaveRequestRepository.findPendingByEmployeeIds('emp1')).rejects.toThrow('Employee IDs must be an array');
    });

    it('should return empty array if employee ids array is empty', async () => {
      const leaveRequests = await leaveRequestRepository.findPendingByEmployeeIds([]);
      expect(leaveRequests).toEqual([]);
    });
  });
});
