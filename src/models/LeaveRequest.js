const { v4: uuidv4 } = require('uuid');

class LeaveRequest {
  constructor(requestData) {
    this.id = requestData.id || uuidv4();
    this.validateEmployeeId(requestData.employeeId);
    this.validateDates(requestData.startDate, requestData.endDate);
    this.validateReason(requestData.reason);
    
    this.employeeId = requestData.employeeId;
    this.startDate = requestData.startDate;
    this.endDate = requestData.endDate;
    this.reason = requestData.reason;
    this.status = requestData.status || 'pending';
    this.remarks = requestData.remarks || null;
    this.createdAt = requestData.createdAt || new Date().toISOString();
    this.updatedAt = requestData.updatedAt || new Date().toISOString();
    
    this.approvedStartDate = requestData.approvedStartDate || null;
    this.approvedEndDate = requestData.approvedEndDate || null;
    
    this.validateStatus();
    if (this.status === 'partially_approved') {
      this.validatePartialApproval();
    }
  }

  validateEmployeeId(employeeId) {
    if (!employeeId || typeof employeeId !== 'string') {
      throw new Error('Employee ID is required');
    }
  }

  validateDates(startDate, endDate) {
    if (!startDate || !endDate) {
      throw new Error('Start and end dates are required');
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      throw new Error('Dates must be in YYYY-MM-DD format');
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error('Invalid date format');
    }

    if (start > end) {
      throw new Error('Start date must be before or equal to end date');
    }
  }

  validateReason(reason) {
    if (!reason || typeof reason !== 'string' || reason.trim() === '') {
      throw new Error('Reason for leave is required');
    }
  }

  validateStatus() {
    const validStatuses = ['pending', 'approved', 'partially_approved', 'rejected'];
    if (!validStatuses.includes(this.status)) {
      throw new Error('Invalid status');
    }
  }

  validatePartialApproval() {
    if (!this.approvedStartDate || !this.approvedEndDate) {
      throw new Error('Approved start and end dates are required for partial approval');
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(this.approvedStartDate) || !dateRegex.test(this.approvedEndDate)) {
      throw new Error('Approved dates must be in YYYY-MM-DD format');
    }

    const approvedStart = new Date(this.approvedStartDate);
    const approvedEnd = new Date(this.approvedEndDate);
    const originalStart = new Date(this.startDate);
    const originalEnd = new Date(this.endDate);
    
    if (isNaN(approvedStart.getTime()) || isNaN(approvedEnd.getTime())) {
      throw new Error('Invalid approved date format');
    }

    if (approvedStart < originalStart || approvedEnd > originalEnd) {
      throw new Error('Approved dates must be within the original date range');
    }

    if (approvedStart > approvedEnd) {
      throw new Error('Approved start date must be before or equal to approved end date');
    }
  }

  calculateDays() {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  }

  calculateApprovedDays() {
    if (this.status !== 'partially_approved') {
      return this.calculateDays();
    }

    const start = new Date(this.approvedStartDate);
    const end = new Date(this.approvedEndDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  }

  approve(remarks) {
    if (this.status !== 'pending') {
      throw new Error('Only pending requests can be approved');
    }
    
    this.status = 'approved';
    this.remarks = remarks || 'Approved';
    this.updatedAt = new Date().toISOString();
  }

  partiallyApprove(startDate, endDate, remarks) {
    if (this.status !== 'pending') {
      throw new Error('Only pending requests can be partially approved');
    }
    
    this.approvedStartDate = startDate;
    this.approvedEndDate = endDate;
    this.status = 'partially_approved';
    this.remarks = remarks || 'Partially approved';
    this.updatedAt = new Date().toISOString();
    
    this.validatePartialApproval();
  }

  reject(remarks) {
    if (this.status !== 'pending') {
      throw new Error('Only pending requests can be rejected');
    }
    
    if (!remarks || typeof remarks !== 'string' || remarks.trim() === '') {
      throw new Error('Remarks are required for rejection');
    }
    
    this.status = 'rejected';
    this.remarks = remarks;
    this.updatedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      employeeId: this.employeeId,
      startDate: this.startDate,
      endDate: this.endDate,
      reason: this.reason,
      status: this.status,
      remarks: this.remarks,
      approvedStartDate: this.approvedStartDate,
      approvedEndDate: this.approvedEndDate,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  static fromJSON(json) {
    return new LeaveRequest(json);
  }
}

module.exports = LeaveRequest;
