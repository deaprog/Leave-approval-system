const LeaveRequest = require('../../src/models/LeaveRequest');

describe('LeaveRequest Model', () => {
  describe('Constructor', () => {
    it('should create a valid leave request', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      const leaveRequest = new LeaveRequest(requestData);
      expect(leaveRequest.id).toBeDefined();
      expect(leaveRequest.employeeId).toBe('emp123');
      expect(leaveRequest.startDate).toBe('2023-10-01');
      expect(leaveRequest.endDate).toBe('2023-10-05');
      expect(leaveRequest.reason).toBe('Vacation');
      expect(leaveRequest.status).toBe('pending');
      expect(leaveRequest.remarks).toBeNull();
      expect(leaveRequest.approvedStartDate).toBeNull();
      expect(leaveRequest.approvedEndDate).toBeNull();
      expect(leaveRequest.createdAt).toBeDefined();
      expect(leaveRequest.updatedAt).toBeDefined();
    });

    it('should use provided ID if given', () => {
      const requestData = {
        id: 'leave123',
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      const leaveRequest = new LeaveRequest(requestData);
      expect(leaveRequest.id).toBe('leave123');
    });

    it('should use provided status if given', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'approved',
        remarks: 'Approved by manager'
      };

      const leaveRequest = new LeaveRequest(requestData);
      expect(leaveRequest.status).toBe('approved');
      expect(leaveRequest.remarks).toBe('Approved by manager');
    });

    it('should create a partially approved leave request', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-10',
        reason: 'Vacation',
        status: 'partially_approved',
        approvedStartDate: '2023-10-01',
        approvedEndDate: '2023-10-05',
        remarks: 'Approved for 5 days only'
      };

      const leaveRequest = new LeaveRequest(requestData);
      expect(leaveRequest.status).toBe('partially_approved');
      expect(leaveRequest.approvedStartDate).toBe('2023-10-01');
      expect(leaveRequest.approvedEndDate).toBe('2023-10-05');
      expect(leaveRequest.remarks).toBe('Approved for 5 days only');
    });
  });

  describe('Validation', () => {
    it('should throw error if employeeId is missing', () => {
      const requestData = {
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Employee ID is required');
    });

    it('should throw error if startDate is missing', () => {
      const requestData = {
        employeeId: 'emp123',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Start and end dates are required');
    });

    it('should throw error if endDate is missing', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        reason: 'Vacation'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Start and end dates are required');
    });

    it('should throw error if date format is invalid', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '01/10/2023', // Invalid format
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Dates must be in YYYY-MM-DD format');
    });

    it('should throw error if startDate is after endDate', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-10',
        endDate: '2023-10-05',
        reason: 'Vacation'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Start date must be before or equal to end date');
    });

    it('should throw error if reason is missing', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Reason for leave is required');
    });

    it('should throw error if reason is empty', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: ''
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Reason for leave is required');
    });

    it('should throw error if status is invalid', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'invalid'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Invalid status');
    });

    it('should throw error if partially approved without approved dates', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-10',
        reason: 'Vacation',
        status: 'partially_approved'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Approved start and end dates are required for partial approval');
    });

    it('should throw error if approved dates are outside original range', () => {
      const requestData = {
        employeeId: 'emp123',
        startDate: '2023-10-05',
        endDate: '2023-10-10',
        reason: 'Vacation',
        status: 'partially_approved',
        approvedStartDate: '2023-10-01', // Before start date
        approvedEndDate: '2023-10-08'
      };

      expect(() => new LeaveRequest(requestData)).toThrow('Approved dates must be within the original date range');
    });
  });

  describe('Methods', () => {
    it('calculateDays should return correct number of days', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      });

      expect(leaveRequest.calculateDays()).toBe(5); // 5 days including start and end dates
    });

    it('calculateApprovedDays should return correct number of approved days', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-10',
        reason: 'Vacation',
        status: 'partially_approved',
        approvedStartDate: '2023-10-03',
        approvedEndDate: '2023-10-07'
      });

      expect(leaveRequest.calculateApprovedDays()).toBe(5); // 5 days including start and end dates
    });

    it('approve should change status to approved', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      });

      leaveRequest.approve('Approved by manager');
      
      expect(leaveRequest.status).toBe('approved');
      expect(leaveRequest.remarks).toBe('Approved by manager');
      
      // Use Date objects for comparison instead of string comparison
      const updatedAtDate = new Date(leaveRequest.updatedAt);
      const createdAtDate = new Date(leaveRequest.createdAt);
      expect(updatedAtDate.getTime()).toBeGreaterThanOrEqual(createdAtDate.getTime());
    });

    it('approve should throw error if request is not pending', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'approved'
      });

      expect(() => leaveRequest.approve('Approved again')).toThrow('Only pending requests can be approved');
    });

    it('partiallyApprove should change status to partially_approved', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-10',
        reason: 'Vacation'
      });

      leaveRequest.partiallyApprove('2023-10-01', '2023-10-05', 'Approved for 5 days only');
      
      expect(leaveRequest.status).toBe('partially_approved');
      expect(leaveRequest.approvedStartDate).toBe('2023-10-01');
      expect(leaveRequest.approvedEndDate).toBe('2023-10-05');
      expect(leaveRequest.remarks).toBe('Approved for 5 days only');
      
      // Use Date objects for comparison instead of string comparison
      const updatedAtDate = new Date(leaveRequest.updatedAt);
      const createdAtDate = new Date(leaveRequest.createdAt);
      expect(updatedAtDate.getTime()).toBeGreaterThanOrEqual(createdAtDate.getTime());
    });

    it('partiallyApprove should throw error if request is not pending', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-10',
        reason: 'Vacation',
        status: 'approved'
      });

      expect(() => leaveRequest.partiallyApprove('2023-10-01', '2023-10-05', 'Approved for 5 days only'))
        .toThrow('Only pending requests can be partially approved');
    });

    it('reject should change status to rejected', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      });

      leaveRequest.reject('Rejected due to workload');
      
      expect(leaveRequest.status).toBe('rejected');
      expect(leaveRequest.remarks).toBe('Rejected due to workload');
      
      // Use Date objects for comparison instead of string comparison
      const updatedAtDate = new Date(leaveRequest.updatedAt);
      const createdAtDate = new Date(leaveRequest.createdAt);
      expect(updatedAtDate.getTime()).toBeGreaterThanOrEqual(createdAtDate.getTime());
    });

    it('reject should throw error if request is not pending', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'approved'
      });

      expect(() => leaveRequest.reject('Rejected')).toThrow('Only pending requests can be rejected');
    });

    it('reject should throw error if remarks are missing', () => {
      const leaveRequest = new LeaveRequest({
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation'
      });

      expect(() => leaveRequest.reject('')).toThrow('Remarks are required for rejection');
    });

    it('toJSON should return correct representation', () => {
      const requestData = {
        id: 'leave123',
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'approved',
        remarks: 'Approved by manager',
        createdAt: '2023-09-25T10:00:00.000Z',
        updatedAt: '2023-09-25T11:00:00.000Z'
      };

      const leaveRequest = new LeaveRequest(requestData);
      const json = leaveRequest.toJSON();

      expect(json).toEqual({
        ...requestData,
        approvedStartDate: null,
        approvedEndDate: null
      });
    });

    it('fromJSON should create LeaveRequest instance from JSON', () => {
      const requestData = {
        id: 'leave123',
        employeeId: 'emp123',
        startDate: '2023-10-01',
        endDate: '2023-10-05',
        reason: 'Vacation',
        status: 'approved',
        remarks: 'Approved by manager',
        createdAt: '2023-09-25T10:00:00.000Z',
        updatedAt: '2023-09-25T11:00:00.000Z'
      };

      const leaveRequest = LeaveRequest.fromJSON(requestData);
      
      expect(leaveRequest).toBeInstanceOf(LeaveRequest);
      expect(leaveRequest.id).toBe('leave123');
      expect(leaveRequest.employeeId).toBe('emp123');
      expect(leaveRequest.status).toBe('approved');
      expect(leaveRequest.remarks).toBe('Approved by manager');
    });
  });
});
