const express = require('express');
const { authenticate, requireManager } = require('../middleware/auth');
const LeaveRequestController = require('../controllers/leaveRequestController');
const LeaveRequestService = require('../services/LeaveRequestService');
const LeaveRequestRepository = require('../repositories/LeaveRequestRepository');
const UserRepository = require('../repositories/UserRepository');
const NotificationService = require('../services/NotificationService');

const router = express.Router();

const leaveRequestRepository = new LeaveRequestRepository();
const userRepository = new UserRepository();
const notificationService = new NotificationService();

const leaveRequestService = new LeaveRequestService(
  { leaveRequestRepository, userRepository },
  { notificationService }
);

const leaveRequestController = new LeaveRequestController(leaveRequestService);

router.use(authenticate);

router.post('/', (req, res) => leaveRequestController.createLeaveRequest(req, res));
router.get('/me', (req, res) => leaveRequestController.getMyLeaveRequests(req, res));
router.get('/:id', (req, res) => leaveRequestController.getLeaveRequestById(req, res));

router.get('/status/pending', requireManager, (req, res) => leaveRequestController.getPendingLeaveRequests(req, res));
router.put('/:id/approve', requireManager, (req, res) => leaveRequestController.approveLeaveRequest(req, res));
router.put('/:id/partially-approve', requireManager, (req, res) => leaveRequestController.partiallyApproveLeaveRequest(req, res));
router.put('/:id/reject', requireManager, (req, res) => leaveRequestController.rejectLeaveRequest(req, res));

module.exports = router;
