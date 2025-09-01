const nodemailer = require('nodemailer');
const logger = require('../utils/logger');
const env = require('../config/env');

class NotificationService {
  constructor() {
    this.transporter = this.createTransporter();
  }

  createTransporter() {
    try {
      return nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: {
          user: env.smtp.user,
          pass: env.smtp.pass
        }
      });
    } catch (error) {
      logger.error(`Error creating email transporter: ${error.message}`);
      throw error;
    }
  }

  async sendEmail(options) {
    try {
      const mailOptions = {
        from: `"${env.smtp.fromName}" <${env.smtp.from}>`,
        to: options.to,
        subject: options.subject,
        text: options.text
      };

      if (options.html) {
        mailOptions.html = options.html;
      }

      await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent to ${options.to}`);
      return true;
    } catch (error) {
      logger.error(`Error sending email: ${error.message}`);
      return false;
    }
  }

  async sendLeaveRequestCreatedNotification(user, leaveRequest) {
    const subject = 'Leave Request Submitted';
    const text = `
      Dear ${user.name},

      Your leave request has been submitted successfully.

      Request Details:
      - Start Date: ${leaveRequest.startDate}
      - End Date: ${leaveRequest.endDate}
      - Reason: ${leaveRequest.reason}
      - Status: ${leaveRequest.status}

      You will be notified when your manager reviews your request.

      Regards,
      Leave Approval System
    `;

    return await this.sendEmail({
      to: user.email,
      subject,
      text
    });
  }

  async sendLeaveRequestApprovedNotification(user, leaveRequest) {
    const subject = 'Leave Request Approved';
    const text = `
      Dear ${user.name},

      Your leave request has been approved.

      Request Details:
      - Start Date: ${leaveRequest.startDate}
      - End Date: ${leaveRequest.endDate}
      - Reason: ${leaveRequest.reason}
      - Status: Approved
      ${leaveRequest.remarks ? `- Remarks: ${leaveRequest.remarks}` : ''}

      Regards,
      Leave Approval System
    `;

    return await this.sendEmail({
      to: user.email,
      subject,
      text
    });
  }

  async sendLeaveRequestPartiallyApprovedNotification(user, leaveRequest) {
    const subject = 'Leave Request Partially Approved';
    const text = `
      Dear ${user.name},

      Your leave request has been partially approved.

      Original Request:
      - Start Date: ${leaveRequest.startDate}
      - End Date: ${leaveRequest.endDate}
      - Requested Days: ${new Date(leaveRequest.endDate) - new Date(leaveRequest.startDate) + 1} day(s)

      Approved Period:
      - Start Date: ${leaveRequest.approvedStartDate}
      - End Date: ${leaveRequest.approvedEndDate}
      - Approved Days: ${new Date(leaveRequest.approvedEndDate) - new Date(leaveRequest.approvedStartDate) + 1} day(s)
      ${leaveRequest.remarks ? `- Remarks: ${leaveRequest.remarks}` : ''}

      Regards,
      Leave Approval System
    `;

    return await this.sendEmail({
      to: user.email,
      subject,
      text
    });
  }

  async sendLeaveRequestRejectedNotification(user, leaveRequest) {
    const subject = 'Leave Request Rejected';
    const text = `
      Dear ${user.name},

      Unfortunately, your leave request has been rejected.

      Request Details:
      - Start Date: ${leaveRequest.startDate}
      - End Date: ${leaveRequest.endDate}
      - Reason: ${leaveRequest.reason}
      - Status: Rejected
      - Remarks: ${leaveRequest.remarks}

      Please contact your manager for more information.

      Regards,
      Leave Approval System
    `;

    return await this.sendEmail({
      to: user.email,
      subject,
      text
    });
  }
}

module.exports = NotificationService;
