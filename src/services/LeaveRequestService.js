const LeaveRequest = require('../models/LeaveRequest');
const logger = require('../utils/logger');

class LeaveRequestService {
  constructor({ leaveRequestRepository, userRepository }, { notificationService }) {
    this.leaveRequestRepository = leaveRequestRepository;
    this.userRepository = userRepository;
    this.notificationService = notificationService;
  }

  async createLeaveRequest(employeeId, requestData) {
    try {
      const employee = await this.userRepository.findById(employeeId);
      if (!employee) {
        throw new Error('Employee not found');
      }

      const leaveRequest = new LeaveRequest({
        employeeId,
        startDate: requestData.startDate,
        endDate: requestData.endDate,
        reason: requestData.reason
      });

      await this.leaveRequestRepository.save(leaveRequest);
      logger.info(`Leave request created for employee ${employeeId}`);

      await this.notificationService.sendLeaveRequestCreatedNotification(
        employee,
        leaveRequest
      );

      return leaveRequest;
    } catch (error) {
      logger.error(`Error creating leave request: ${error.message}`);
      throw error;
    }
  }

  async getLeaveRequestById(requestId, userId) {
    try {
      const leaveRequest = await this.leaveRequestRepository.findById(requestId);
      if (!leaveRequest) {
        throw new Error('Leave request not found');
      }

      const user = await this.userRepository.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (!this.canUserAccessLeaveRequest(user, leaveRequest)) {
        throw new Error('Not authorized to view this leave request');
      }

      return leaveRequest;
    } catch (error) {
      logger.error(`Error getting leave request by ID: ${error.message}`);
      throw error;
    }
  }

  async getEmployeeLeaveRequests(employeeId, userId) {
    try {
      if (employeeId !== userId) {
        const user = await this.userRepository.findById(userId);
        if (!user || !user.isManager()) {
          throw new Error('Not authorized to view these leave requests');
        }

        const employee = await this.userRepository.findById(employeeId);
        if (!employee || employee.managerId !== userId) {
          throw new Error('Not authorized to view these leave requests');
        }
      }

      return await this.leaveRequestRepository.findByEmployeeId(employeeId);
    } catch (error) {
      logger.error(`Error getting employee leave requests: ${error.message}`);
      throw error;
    }
  }

  async getPendingLeaveRequests(managerId) {
    try {
      const manager = await this.userRepository.findById(managerId);
      if (!manager || !manager.isManager()) {
        throw new Error('Only managers can view pending leave requests');
      }

      const employees = await this.userRepository.findEmployeesByManagerId(managerId);
      if (employees.length === 0) {
        return [];
      }

      const employeeIds = employees.map(employee => employee.id);

      return await this.leaveRequestRepository.findPendingByEmployeeIds(employeeIds);
    } catch (error) {
      logger.error(`Error getting pending leave requests: ${error.message}`);
      throw error;
    }
  }

  async approveLeaveRequest(requestId, managerId, approvalData) {
    try {
      const { leaveRequest, employee } = await this.checkManagerAuthorization(requestId, managerId);

      leaveRequest.approve(approvalData.remarks);
      await this.leaveRequestRepository.save(leaveRequest);
      logger.info(`Leave request ${requestId} approved by manager ${managerId}`);

      await this.notificationService.sendLeaveRequestApprovedNotification(
        employee,
        leaveRequest
      );

      return leaveRequest;
    } catch (error) {
      logger.error(`Error approving leave request: ${error.message}`);
      throw error;
    }
  }

  async partiallyApproveLeaveRequest(requestId, managerId, approvalData) {
    try {
      const { leaveRequest, employee } = await this.checkManagerAuthorization(requestId, managerId);

      leaveRequest.partiallyApprove(
        approvalData.approvedStartDate,
        approvalData.approvedEndDate,
        approvalData.remarks
      );

      await this.leaveRequestRepository.save(leaveRequest);
      logger.info(`Leave request ${requestId} partially approved by manager ${managerId}`);

      await this.notificationService.sendLeaveRequestPartiallyApprovedNotification(
        employee,
        leaveRequest
      );

      return leaveRequest;
    } catch (error) {
      logger.error(`Error partially approving leave request: ${error.message}`);
      throw error;
    }
  }

  async rejectLeaveRequest(requestId, managerId, rejectionData) {
    try {
      const { leaveRequest, employee } = await this.checkManagerAuthorization(requestId, managerId);

      leaveRequest.reject(rejectionData.remarks);
      await this.leaveRequestRepository.save(leaveRequest);
      logger.info(`Leave request ${requestId} rejected by manager ${managerId}`);

      await this.notificationService.sendLeaveRequestRejectedNotification(
        employee,
        leaveRequest
      );

      return leaveRequest;
    } catch (error) {
      logger.error(`Error rejecting leave request: ${error.message}`);
      throw error;
    }
  }

  canUserAccessLeaveRequest(user, leaveRequest) {
    if (!user.isManager()) {
      return user.id === leaveRequest.employeeId;
    }

    return this.isEmployeeUnderManager(leaveRequest.employeeId, user.id);
  }

  async isEmployeeUnderManager(employeeId, managerId) {
    try {
      const employee = await this.userRepository.findById(employeeId);
      return employee && employee.managerId === managerId;
    } catch (error) {
      logger.error(`Error checking if employee is under manager: ${error.message}`);
      return false;
    }
  }

  async checkManagerAuthorization(requestId, managerId) {
    const leaveRequest = await this.leaveRequestRepository.findById(requestId);
    if (!leaveRequest) {
      throw new Error('Leave request not found');
    }

    if (leaveRequest.status !== 'pending') {
      throw new Error('Only pending leave requests can be processed');
    }

    const manager = await this.userRepository.findById(managerId);
    if (!manager || !manager.isManager()) {
      throw new Error('Only managers can process leave requests');
    }

    const employee = await this.userRepository.findById(leaveRequest.employeeId);
    if (!employee) {
      throw new Error('Employee not found');
    }

    if (employee.managerId !== managerId) {
      throw new Error('Not authorized to process this leave request');
    }

    return { leaveRequest, employee };
  }
}

module.exports = LeaveRequestService;
