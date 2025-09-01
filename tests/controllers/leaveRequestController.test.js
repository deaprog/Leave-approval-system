const LeaveRequestController = require('../../src/controllers/leaveRequestController');
const LeaveRequest = require('../../src/models/LeaveRequest');
const User = require('../../src/models/User');

describe('LeaveRequestController', () => {
  let leaveRequestController;
  let mockLeaveRequestService;
  let req, res;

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

  const leaveRequest = new LeaveRequest({
    id: requestId,
    employeeId: employeeId,
    startDate: '2023-10-01',
    endDate: '2023-10-05',
    reason: 'Vacation',
    status: 'pending'
  });

  beforeEach(() => {
    // Create mock service
    mockLeaveRequestService = {
      createLeaveRequest: jest.fn().mockResolvedValue(leaveRequest),
      getLeaveRequestById: jest.fn().mockResolvedValue(leaveRequest),
      getEmployeeLeaveRequests: jest.fn().mockResolvedValue([leaveRequest]),
      getPendingLeaveRequests: jest.fn().mockResolvedValue([leaveRequest]),
      approveLeaveRequest: jest.fn().mockResolvedValue({...leaveRequest, status: 'approved', remarks: 'Approved'}),
      partiallyApproveLeaveRequest: jest.fn().mockResolvedValue({
        ...leaveRequest, 
        status: 'partially_approved', 
        approvedStartDate: '2023-10-01',
        approvedEndDate: '2023-10-03',
        remarks: 'Partially approved'
      }),
      rejectLeaveRequest: jest.fn().mockResolvedValue({...leaveRequest, status: 'rejected', remarks: 'Rejected'})
    };

    // Initialize controller with mock service
    leaveRequestController = new LeaveRequestController(mockLeaveRequestService);

    // Create mock request and response
    req = {
      user: employee,
      body: {},
      params: {}
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
  });

  describe('createLeaveRequest', () => {
    it('should create a leave request successfully', async () => {
      req.body = {
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      await leaveRequestController.createLeaveRequest(req, res);

      expect(mockLeaveRequestService.createLeaveRequest).toHaveBeenCalledWith(
        employeeId,
        { startDate: '2023-10-01', endDate: '2023-10-05', reason: 'Vacation' }
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: leaveRequest
      });
    });

    it('should return 400 if required fields are missing', async () => {
      req.body = {
        startDate: '2023-10-01',
        // Missing endDate and reason
      };

      await leaveRequestController.createLeaveRequest(req, res);

      expect(mockLeaveRequestService.createLeaveRequest).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Missing required fields',
        errors: expect.arrayContaining(['endDate is required', 'reason is required'])
      });
    });

    it('should return 400 for validation errors', async () => {
      req.body = {
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      mockLeaveRequestService.createLeaveRequest.mockRejectedValueOnce(new Error('Start date must be before end date'));

      await leaveRequestController.createLeaveRequest(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Start date must be before end date'
      });
    });

    it('should return 500 for server errors', async () => {
      req.body = {
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      mockLeaveRequestService.createLeaveRequest.mockRejectedValueOnce(new Error('Database error'));

      await leaveRequestController.createLeaveRequest(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Internal server error'
      });
    });
  });

  describe('getLeaveRequestById', () => {
    it('should get leave request by id', async () => {
      req.params = { id: requestId };

      await leaveRequestController.getLeaveRequestById(req, res);

      expect(mockLeaveRequestService.getLeaveRequestById).toHaveBeenCalledWith(requestId, employeeId);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: leaveRequest
      });
    });

    it('should return 404 if leave request not found', async () => {
      req.params = { id: 'nonexistent' };

      mockLeaveRequestService.getLeaveRequestById.mockRejectedValueOnce(new Error('Leave request not found'));

      await leaveRequestController.getLeaveRequestById(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Leave request not found'
      });
    });

    it('should return 403 if not authorized', async () => {
      req.params = { id: requestId };

      mockLeaveRequestService.getLeaveRequestById.mockRejectedValueOnce(new Error('Not authorized to view this leave request'));

      await leaveRequestController.getLeaveRequestById(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Not authorized to view this leave request'
      });
    });
  });

  describe('getMyLeaveRequests', () => {
    it('should get leave requests for authenticated employee', async () => {
      await leaveRequestController.getMyLeaveRequests(req, res);

      expect(mockLeaveRequestService.getEmployeeLeaveRequests).toHaveBeenCalledWith(employeeId, employeeId);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: [leaveRequest]
      });
    });

    it('should return 500 for server errors', async () => {
      mockLeaveRequestService.getEmployeeLeaveRequests.mockRejectedValueOnce(new Error('Database error'));

      await leaveRequestController.getMyLeaveRequests(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Internal server error'
      });
    });
  });

  describe('getPendingLeaveRequests', () => {
    it('should get pending leave requests for manager', async () => {
      // Set user as manager
      req.user = new User({
        id: managerId,
        name: 'Manager One',
        email: 'manager@example.com',
        role: 'manager'
      });

      await leaveRequestController.getPendingLeaveRequests(req, res);

      expect(mockLeaveRequestService.getPendingLeaveRequests).toHaveBeenCalledWith(managerId);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: [leaveRequest]
      });
    });

    it('should return 403 if not a manager', async () => {
      mockLeaveRequestService.getPendingLeaveRequests.mockRejectedValueOnce(new Error('Only managers can view pending leave requests'));

      await leaveRequestController.getPendingLeaveRequests(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Only managers can view pending leave requests'
      });
    });
  });

  describe('approveLeaveRequest', () => {
    it('should approve leave request', async () => {
      // Set user as manager
      req.user = new User({
        id: managerId,
        name: 'Manager One',
        email: 'manager@example.com',
        role: 'manager'
      });

      req.params = { id: requestId };
      req.body = { remarks: 'Approved by manager' };

      await leaveRequestController.approveLeaveRequest(req, res);

      expect(mockLeaveRequestService.approveLeaveRequest).toHaveBeenCalledWith(
        requestId,
        managerId,
        { remarks: 'Approved by manager' }
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          status: 'approved',
          remarks: 'Approved'
        })
      });
    });

    it('should return 404 if leave request not found', async () => {
      req.params = { id: 'nonexistent' };
      req.body = { remarks: 'Approved' };

      mockLeaveRequestService.approveLeaveRequest.mockRejectedValueOnce(new Error('Leave request not found'));

      await leaveRequestController.approveLeaveRequest(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Leave request not found'
      });
    });

    it('should return 403 if not authorized', async () => {
      req.params = { id: requestId };
      req.body = { remarks: 'Approved' };

      mockLeaveRequestService.approveLeaveRequest.mockRejectedValueOnce(new Error('Not authorized to process this leave request'));

      await leaveRequestController.approveLeaveRequest(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Not authorized to process this leave request'
      });
    });

    it('should return 400 if request is not pending', async () => {
      req.params = { id: requestId };
      req.body = { remarks: 'Approved' };

      mockLeaveRequestService.approveLeaveRequest.mockRejectedValueOnce(new Error('Only pending requests can be approved'));

      await leaveRequestController.approveLeaveRequest(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Only pending requests can be approved'
      });
    });
  });

  describe('partiallyApproveLeaveRequest', () => {
    it('should partially approve leave request', async () => {
      // Set user as manager
      req.user = new User({
        id: managerId,
        name: 'Manager One',
        email: 'manager@example.com',
        role: 'manager'
      });

      req.params = { id: requestId };
      req.body = {
        approvedStartDate: '2023-10-01',
        approvedEndDate: '2023-10-03',
        remarks: 'Approved for 3 days only'
      };

      await leaveRequestController.partiallyApproveLeaveRequest(req, res);

      expect(mockLeaveRequestService.partiallyApproveLeaveRequest).toHaveBeenCalledWith(
        requestId,
        managerId,
        {
          approvedStartDate: '2023-10-01',
          approvedEndDate: '2023-10-03',
          remarks: 'Approved for 3 days only'
        }
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          status: 'partially_approved',
          approvedStartDate: '2023-10-01',
          approvedEndDate: '2023-10-03'
        })
      });
    });

    it('should return 400 if required fields are missing', async () => {
      req.params = { id: requestId };
      req.body = {
        // Missing approvedStartDate and approvedEndDate
        remarks: 'Approved for 3 days only'
      };

      await leaveRequestController.partiallyApproveLeaveRequest(req, res);

      expect(mockLeaveRequestService.partiallyApproveLeaveRequest).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Missing required fields',
        errors: expect.arrayContaining(['approvedStartDate is required', 'approvedEndDate is required'])
      });
    });

    it('should return 400 for validation errors', async () => {
      req.params = { id: requestId };
      req.body = {
        approvedStartDate: '2023-10-01',
        approvedEndDate: '2023-10-10', // Outside original range
        remarks: 'Approved'
      };

      mockLeaveRequestService.partiallyApproveLeaveRequest.mockRejectedValueOnce(
        new Error('Approved dates must be within the original date range')
      );

      await leaveRequestController.partiallyApproveLeaveRequest(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Approved dates must be within the original date range'
      });
    });
  });

  describe('rejectLeaveRequest', () => {
    it('should reject leave request', async () => {
      // Set user as manager
      req.user = new User({
        id: managerId,
        name: 'Manager One',
        email: 'manager@example.com',
        role: 'manager'
      });

      req.params = { id: requestId };
      req.body = { remarks: 'Rejected due to workload' };

      await leaveRequestController.rejectLeaveRequest(req, res);

      expect(mockLeaveRequestService.rejectLeaveRequest).toHaveBeenCalledWith(
        requestId,
        managerId,
        { remarks: 'Rejected due to workload' }
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          status: 'rejected',
          remarks: 'Rejected'
        })
      });
    });

    it('should return 400 if remarks are missing', async () => {
      req.params = { id: requestId };
      req.body = {}; // Missing remarks

      await leaveRequestController.rejectLeaveRequest(req, res);

      expect(mockLeaveRequestService.rejectLeaveRequest).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Missing required fields',
        errors: ['remarks is required']
      });
    });
  });
});
