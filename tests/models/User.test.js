const User = require('../../src/models/User');

describe('User Model', () => {
  describe('Constructor', () => {
    it('should create a valid employee user', () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      };

      const user = new User(userData);
      expect(user.id).toBeDefined();
      expect(user.name).toBe('John Doe');
      expect(user.email).toBe('john@example.com');
      expect(user.role).toBe('employee');
      expect(user.managerId).toBe('manager123');
    });

    it('should create a valid manager user', () => {
      const userData = {
        name: 'Jane Smith',
        email: 'jane@example.com',
        role: 'Manager' // Testing case insensitivity
      };

      const user = new User(userData);
      expect(user.id).toBeDefined();
      expect(user.name).toBe('Jane Smith');
      expect(user.email).toBe('jane@example.com');
      expect(user.role).toBe('manager');
      expect(user.managerId).toBeNull();
    });

    it('should use provided ID if given', () => {
      const userData = {
        id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      };

      const user = new User(userData);
      expect(user.id).toBe('user123');
    });
  });

  describe('Validation', () => {
    it('should throw error if name is missing', () => {
      const userData = {
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      };

      expect(() => new User(userData)).toThrow('Name is required');
    });

    it('should throw error if name is empty', () => {
      const userData = {
        name: '',
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      };

      expect(() => new User(userData)).toThrow('Name is required');
    });

    it('should throw error if email is missing', () => {
      const userData = {
        name: 'John Doe',
        role: 'employee',
        managerId: 'manager123'
      };

      expect(() => new User(userData)).toThrow('Valid email is required');
    });

    it('should throw error if email is invalid', () => {
      const userData = {
        name: 'John Doe',
        email: 'invalid-email',
        role: 'employee',
        managerId: 'manager123'
      };

      expect(() => new User(userData)).toThrow('Valid email is required');
    });

    it('should throw error if role is missing', () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        managerId: 'manager123'
      };

      expect(() => new User(userData)).toThrow('Role is required');
    });

    it('should throw error if role is invalid', () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        role: 'admin',
        managerId: 'manager123'
      };

      expect(() => new User(userData)).toThrow('Role must be either employee or manager');
    });

    it('should throw error if managerId is missing for employee', () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee'
      };

      expect(() => new User(userData)).toThrow('Employee must have a manager assigned');
    });
  });

  describe('Methods', () => {
    it('isManager should return true for manager', () => {
      const user = new User({
        name: 'Jane Smith',
        email: 'jane@example.com',
        role: 'manager'
      });

      expect(user.isManager()).toBe(true);
    });

    it('isManager should return false for employee', () => {
      const user = new User({
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      });

      expect(user.isManager()).toBe(false);
    });

    it('toJSON should return correct representation', () => {
      const userData = {
        id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      };

      const user = new User(userData);
      const json = user.toJSON();

      expect(json).toEqual(userData);
    });

    it('fromJSON should create User instance from JSON', () => {
      const userData = {
        id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'employee',
        managerId: 'manager123'
      };

      const user = User.fromJSON(userData);
      
      expect(user).toBeInstanceOf(User);
      expect(user.id).toBe('user123');
      expect(user.name).toBe('John Doe');
      expect(user.email).toBe('john@example.com');
      expect(user.role).toBe('employee');
      expect(user.managerId).toBe('manager123');
    });
  });
});
