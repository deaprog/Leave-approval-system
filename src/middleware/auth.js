const logger = require('../utils/logger');
const UserRepository = require('../repositories/UserRepository');

const authenticate = async (req, res, next) => {
  try {
    const userId = req.header('x-user-id');
    if (!userId) {
      logger.warn('Authentication failed: No user ID provided');
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const userRepository = new UserRepository();
    const user = await userRepository.findById(userId);
    
    if (!user) {
      logger.warn(`Authentication failed: User with ID ${userId} not found`);
      return res.status(401).json({
        success: false,
        message: 'Authentication failed: User not found'
      });
    }

    req.user = user;
    logger.debug(`User authenticated: ${user.id} (${user.role})`);
    next();
  } catch (error) {
    logger.error(`Authentication error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const requireManager = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  if (!req.user.isManager()) {
    logger.warn(`Authorization failed: User ${req.user.id} is not a manager`);
    return res.status(403).json({
      success: false,
      message: 'Access denied: Manager role required'
    });
  }

  next();
};

module.exports = {
  authenticate,
  requireManager
};
