const BaseRepository = require('./BaseRepository');
const LeaveRequest = require('../models/LeaveRequest');
const logger = require('../utils/logger');

class LeaveRequestRepository extends BaseRepository {

  constructor() {
    super('leave-request');
    this.keyPrefix = 'leave-request:';
  }

  async save(leaveRequest) {
    try {
      if (!(leaveRequest instanceof LeaveRequest)) {
        throw new Error('Entity must be an instance of LeaveRequest');
      }
      await super.save(leaveRequest.toJSON());
      return leaveRequest;
    } catch (error) {
      logger.error(`Error saving leave request: ${error.message}`);
      throw error;
    }
  }

  async findById(id) {
    try {
      const requestData = await super.findById(id);
      if (!requestData) {
        return null;
      }
      return LeaveRequest.fromJSON(requestData);
    } catch (error) {
      logger.error(`Error finding leave request by ID: ${error.message}`);
      throw error;
    }
  }

  async findAll() {
    try {
      const requestsData = await this.findByPattern('*');
      return requestsData.map(requestData => LeaveRequest.fromJSON(requestData));
    } catch (error) {
      logger.error(`Error finding all leave requests: ${error.message}`);
      throw error;
    }
  }

  async findByEmployeeId(employeeId) {
    try {
      if (!employeeId) {
        throw new Error('Employee ID is required');
      }
      const allRequests = await this.findAll();
      return allRequests.filter(request => request.employeeId === employeeId);
    } catch (error) {
      logger.error(`Error finding leave requests by employee ID: ${error.message}`);
      throw error;
    }
  }

  async findByStatus(status) {
    try {
      if (!status) {
        throw new Error('Status is required');
      }
      const allRequests = await this.findAll();
      return allRequests.filter(request => request.status === status);
    } catch (error) {
      logger.error(`Error finding leave requests by status: ${error.message}`);
      throw error;
    }
  }

  async findPendingByEmployeeIds(employeeIds) {
    try {
      if (!employeeIds) {
        throw new Error('Employee IDs array is required');
      }
      if (!Array.isArray(employeeIds)) {
        throw new Error('Employee IDs must be an array');
      }
      const allRequests = await this.findAll();
      return allRequests.filter(request => 
        request.status === 'pending' && 
        employeeIds.includes(request.employeeId)
      );
    } catch (error) {
      logger.error(`Error finding pending leave requests: ${error.message}`);
      throw error;
    }
  }
}

module.exports = LeaveRequestRepository;
