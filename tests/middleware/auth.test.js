const { authenticate, requireManager } = require('../../src/middleware/auth');
const User = require('../../src/models/User');

// Mock UserRepository
jest.mock('../../src/repositories/UserRepository', () => {
  // Import User model inside the factory function to avoid reference errors
  const User = require('../../src/models/User');
  
  return jest.fn().mockImplementation(() => {
    return {
      findById: jest.fn().mockImplementation(id => {
        if (id === 'emp1') {
          return Promise.resolve(new User({
            id: 'emp1',
            name: 'Employee One',
            email: 'employee@example.com',
            role: 'employee',
            managerId: 'manager1'
          }));
        } else if (id === 'manager1') {
          return Promise.resolve(new User({
            id: 'manager1',
            name: 'Manager One',
            email: 'manager@example.com',
            role: 'manager'
          }));
        } else {
          return Promise.resolve(null);
        }
      })
    };
  });
});

describe('Authentication Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      header: jest.fn()
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
  });

  describe('authenticate', () => {
    it('should authenticate user with valid ID', async () => {
      req.header.mockReturnValue('emp1');

      await authenticate(req, res, next);

      expect(req.header).toHaveBeenCalledWith('x-user-id');
      expect(req.user).toBeDefined();
      expect(req.user.id).toBe('emp1');
      expect(next).toHaveBeenCalled();
    });

    it('should return 401 if no user ID provided', async () => {
      req.header.mockReturnValue(null);

      await authenticate(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Authentication required'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 if user not found', async () => {
      req.header.mockReturnValue('nonexistent');

      await authenticate(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Authentication failed: User not found'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 500 if error occurs', async () => {
      req.header.mockImplementation(() => {
        throw new Error('Test error');
      });

      await authenticate(req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Internal server error'
      });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('requireManager', () => {
    it('should allow manager to proceed', () => {
      req.user = new User({
        id: 'manager1',
        name: 'Manager One',
        email: 'manager@example.com',
        role: 'manager'
      });

      requireManager(req, res, next);

      expect(next).toHaveBeenCalled();
    });

    it('should return 401 if no user attached', () => {
      req.user = undefined;

      requireManager(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Authentication required'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 403 if user is not a manager', () => {
      req.user = new User({
        id: 'emp1',
        name: 'Employee One',
        email: 'employee@example.com',
        role: 'employee',
        managerId: 'manager1'
      });

      requireManager(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Access denied: Manager role required'
      });
      expect(next).not.toHaveBeenCalled();
    });
  });
});
