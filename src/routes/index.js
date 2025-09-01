const express = require('express');
const leaveRequestRoutes = require('./leaveRequestRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is healthy',
    timestamp: new Date().toISOString()
  });
});

router.use('/leave-requests', leaveRequestRoutes);

module.exports = router;
