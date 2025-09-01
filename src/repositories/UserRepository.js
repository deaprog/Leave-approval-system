const BaseRepository = require('./BaseRepository');
const User = require('../models/User');
const logger = require('../utils/logger');

class UserRepository extends BaseRepository {
  constructor() {
    super('user');
    this.keyPrefix = 'user:';
  }
  
  async findByEmail(email) {
    try {
      if (!email) {
        throw new Error('Email is required');
      }
      const allUsers = await this.findAll();
      return allUsers.find(user => user.email === email) || null;
    } catch (error) {
      logger.error(`Error finding user by email: ${error.message}`);
      throw error;
    }
  }
  
  async findManagers() {
    try {
      const allUsers = await this.findAll();
      return allUsers.filter(user => user.role === 'manager');
    } catch (error) {
      logger.error(`Error finding managers: ${error.message}`);
      throw error;
    }
  }

  async save(user) {
    try {
      if (!(user instanceof User)) {
        throw new Error('Entity must be an instance of User');
      }
      await super.save(user.toJSON());
      return user;
    } catch (error) {
      logger.error(`Error saving user: ${error.message}`);
      throw error;
    }
  }

  async findById(id) {
    try {
      const userData = await super.findById(id);
      if (!userData) {
        return null;
      }
      return User.fromJSON(userData);
    } catch (error) {
      logger.error(`Error finding user by ID: ${error.message}`);
      throw error;
    }
  }

  async findAll() {
    try {
      const usersData = await this.findByPattern('*');
      return usersData.map(userData => User.fromJSON(userData));
    } catch (error) {
      logger.error(`Error finding all users: ${error.message}`);
      throw error;
    }
  }

  async findByRole(role) {
    try {
      if (!role) {
        throw new Error('Role is required');
      }
      const allUsers = await this.findAll();
      return allUsers.filter(user => user.role === role.toLowerCase());
    } catch (error) {
      logger.error(`Error finding users by role: ${error.message}`);
      throw error;
    }
  }

  async findEmployeesByManagerId(managerId) {
    try {
      if (!managerId) {
        throw new Error('Manager ID is required');
      }
      const allUsers = await this.findAll();
      return allUsers.filter(user => 
        user.role === 'employee' && user.managerId === managerId
      );
    } catch (error) {
      logger.error(`Error finding employees by manager ID: ${error.message}`);
      throw error;
    }
  }
}

module.exports = UserRepository;
