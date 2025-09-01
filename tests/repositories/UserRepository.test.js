const UserRepository = require('../../src/repositories/UserRepository');
const User = require('../../src/models/User');
const redisMock = require('../mocks/redisMock');

// Mock the redis client
jest.mock('../../src/config/redis', () => {
  // Import redisMock inside the factory function to avoid reference errors
  const redisMock = require('../mocks/redisMock');
  return {
    getClient: jest.fn().mockResolvedValue(redisMock)
  };
});

describe('UserRepository', () => {
  let userRepository;
  
  const managerData = {
    id: 'manager1',
    name: 'Manager One',
    email: 'manager@example.com',
    role: 'manager'
  };
  
  const employeeData = {
    id: 'emp1',
    name: 'Employee One',
    email: 'employee@example.com',
    role: 'employee',
    managerId: 'manager1'
  };

  beforeEach(() => {
    redisMock._reset();
    userRepository = new UserRepository();
  });

  describe('Constructor', () => {
    it('should initialize with correct entity name and prefix', () => {
      expect(userRepository.entityName).toBe('user');
      expect(userRepository.keyPrefix).toBe('user:');
    });
  });

  describe('save', () => {
    it('should save User instance to Redis', async () => {
      const user = new User(employeeData);
      await userRepository.save(user);
      
      const savedData = await redisMock.get('user:emp1');
      expect(JSON.parse(savedData)).toEqual(user.toJSON());
    });

    it('should throw error if not a User instance', async () => {
      await expect(userRepository.save({ id: 'notuser', name: 'Not User' }))
        .rejects.toThrow('Entity must be an instance of User');
    });
  });

  describe('findById', () => {
    it('should retrieve User by id', async () => {
      const user = new User(employeeData);
      await redisMock.set('user:emp1', JSON.stringify(user.toJSON()));
      
      const result = await userRepository.findById('emp1');
      expect(result).toBeInstanceOf(User);
      expect(result.id).toBe('emp1');
      expect(result.name).toBe('Employee One');
      expect(result.email).toBe('employee@example.com');
      expect(result.role).toBe('employee');
      expect(result.managerId).toBe('manager1');
    });

    it('should return null if user does not exist', async () => {
      const result = await userRepository.findById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should retrieve User by email', async () => {
      const user = new User(employeeData);
      await userRepository.save(user);
      
      const result = await userRepository.findByEmail('employee@example.com');
      expect(result).toBeInstanceOf(User);
      expect(result.id).toBe('emp1');
    });

    it('should return null if user with email does not exist', async () => {
      const result = await userRepository.findByEmail('nonexistent@example.com');
      expect(result).toBeNull();
    });

    it('should throw error if email is not provided', async () => {
      await expect(userRepository.findByEmail()).rejects.toThrow('Email is required');
    });
  });

  describe('findManagers', () => {
    it('should retrieve all manager users', async () => {
      const manager1 = new User(managerData);
      const manager2 = new User({
        id: 'manager2',
        name: 'Manager Two',
        email: 'manager2@example.com',
        role: 'manager'
      });
      const employee = new User(employeeData);
      
      await Promise.all([
        userRepository.save(manager1),
        userRepository.save(manager2),
        userRepository.save(employee)
      ]);
      
      const managers = await userRepository.findManagers();
      expect(managers).toHaveLength(2);
      expect(managers[0]).toBeInstanceOf(User);
      expect(managers[0].role).toBe('manager');
      expect(managers[1].role).toBe('manager');
      expect(managers.map(m => m.id).sort()).toEqual(['manager1', 'manager2'].sort());
    });

    it('should return empty array if no managers exist', async () => {
      const managers = await userRepository.findManagers();
      expect(managers).toEqual([]);
    });
  });

  describe('findEmployeesByManagerId', () => {
    it('should retrieve employees by manager id', async () => {
      const manager = new User(managerData);
      const employee1 = new User(employeeData);
      const employee2 = new User({
        id: 'emp2',
        name: 'Employee Two',
        email: 'employee2@example.com',
        role: 'employee',
        managerId: 'manager1'
      });
      const otherEmployee = new User({
        id: 'emp3',
        name: 'Employee Three',
        email: 'employee3@example.com',
        role: 'employee',
        managerId: 'manager2'
      });
      
      await Promise.all([
        userRepository.save(manager),
        userRepository.save(employee1),
        userRepository.save(employee2),
        userRepository.save(otherEmployee)
      ]);
      
      const employees = await userRepository.findEmployeesByManagerId('manager1');
      expect(employees).toHaveLength(2);
      expect(employees[0]).toBeInstanceOf(User);
      expect(employees[0].role).toBe('employee');
      expect(employees[1].role).toBe('employee');
      expect(employees.map(e => e.id).sort()).toEqual(['emp1', 'emp2'].sort());
    });

    it('should return empty array if no employees under manager exist', async () => {
      const employees = await userRepository.findEmployeesByManagerId('nonexistent');
      expect(employees).toEqual([]);
    });

    it('should throw error if manager id is not provided', async () => {
      await expect(userRepository.findEmployeesByManagerId()).rejects.toThrow('Manager ID is required');
    });
  });
});
