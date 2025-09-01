const logger = require('../utils/logger');

class LeaveRequestController {
  constructor(leaveRequestService) {
    this.leaveRequestService = leaveRequestService;
  }

  async createLeaveRequest(req, res) {
    try {
      const { startDate, endDate, reason } = req.body;

      if (!startDate || !endDate || !reason) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields',
          errors: [
            !startDate ? 'startDate is required' : null,
            !endDate ? 'endDate is required' : null,
            !reason ? 'reason is required' : null
          ].filter(Boolean)
        });
      }

      const leaveRequest = await this.leaveRequestService.createLeaveRequest(
        req.user.id,
        { startDate, endDate, reason }
      );

      res.status(201).json({
        success: true,
        data: leaveRequest
      });
    } catch (error) {
      logger.error(`Error creating leave request: ${error.message}`);

      if (error.message.includes('required') || error.message.includes('format') || error.message.includes('before')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  async getLeaveRequestById(req, res) {
    try {
      const { id } = req.params;

      const leaveRequest = await this.leaveRequestService.getLeaveRequestById(
        id,
        req.user.id
      );

      res.status(200).json({
        success: true,
        data: leaveRequest
      });
    } catch (error) {
      logger.error(`Error getting leave request: ${error.message}`);

      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Not authorized')) {
        return res.status(403).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  async getMyLeaveRequests(req, res) {
    try {
      const leaveRequests = await this.leaveRequestService.getEmployeeLeaveRequests(
        req.user.id,
        req.user.id
      );

      res.status(200).json({
        success: true,
        data: leaveRequests
      });
    } catch (error) {
      logger.error(`Error getting employee leave requests: ${error.message}`);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  async getPendingLeaveRequests(req, res) {
    try {
      const leaveRequests = await this.leaveRequestService.getPendingLeaveRequests(
        req.user.id
      );

      res.status(200).json({
        success: true,
        data: leaveRequests
      });
    } catch (error) {
      logger.error(`Error getting pending leave requests: ${error.message}`);

      if (error.message.includes('Only managers')) {
        return res.status(403).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  async approveLeaveRequest(req, res) {
    try {
      const { id } = req.params;
      const { remarks } = req.body;

      const leaveRequest = await this.leaveRequestService.approveLeaveRequest(
        id,
        req.user.id,
        { remarks }
      );

      res.status(200).json({
        success: true,
        data: leaveRequest
      });
    } catch (error) {
      logger.error(`Error approving leave request: ${error.message}`);

      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Only managers') || error.message.includes('Not authorized')) {
        return res.status(403).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Only pending')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  async partiallyApproveLeaveRequest(req, res) {
    try {
      const { id } = req.params;
      const { approvedStartDate, approvedEndDate, remarks } = req.body;

      if (!approvedStartDate || !approvedEndDate) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields',
          errors: [
            !approvedStartDate ? 'approvedStartDate is required' : null,
            !approvedEndDate ? 'approvedEndDate is required' : null
          ].filter(Boolean)
        });
      }

      const leaveRequest = await this.leaveRequestService.partiallyApproveLeaveRequest(
        id,
        req.user.id,
        { approvedStartDate, approvedEndDate, remarks }
      );

      res.status(200).json({
        success: true,
        data: leaveRequest
      });
    } catch (error) {
      logger.error(`Error partially approving leave request: ${error.message}`);

      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Only managers') || error.message.includes('Not authorized')) {
        return res.status(403).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Only pending') || error.message.includes('Approved dates') || error.message.includes('format')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  async rejectLeaveRequest(req, res) {
    try {
      const { id } = req.params;
      const { remarks } = req.body;

      if (!remarks) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields',
          errors: ['remarks is required']
        });
      }

      const leaveRequest = await this.leaveRequestService.rejectLeaveRequest(
        id,
        req.user.id,
        { remarks }
      );

      res.status(200).json({
        success: true,
        data: leaveRequest
      });
    } catch (error) {
      logger.error(`Error rejecting leave request: ${error.message}`);

      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Only managers') || error.message.includes('Not authorized')) {
        return res.status(403).json({
          success: false,
          message: error.message
        });
      }

      if (error.message.includes('Only pending') || error.message.includes('required')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}

module.exports = LeaveRequestController;
