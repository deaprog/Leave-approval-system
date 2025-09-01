const { v4: uuidv4 } = require('uuid');
const UserRepository = require('../repositories/UserRepository');
const User = require('../models/User');
const logger = require('../utils/logger');
const path = require('path');

require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

const { getRedisClient } = require('../config/redis');

async function initDb() {
  try {
    await getRedisClient();
    logger.info('Connected to Redis');

    const userRepository = new UserRepository();

    const managerId = 'manager1';
    const manager = new User({
      id: managerId,
      name: 'Manager One',
      email: process.env.MANAGER_EMAIL || 'admin@gmail.com',
      role: 'manager'
    });
    await userRepository.save(manager);
    logger.info(`Created manager user: ${manager.id} (${manager.email})`);

    const employeeId = 'emp1';
    const employee = new User({
      id: employeeId,
      name: 'Employee One',
      email: process.env.EMPLOYEE_EMAIL || 'employee@gmail.com',
      managerId: managerId,
      role: 'employee'
    });
    await userRepository.save(employee);
    logger.info(`Created employee user: ${employee.id} (${employee.email})`);

    logger.info('Database initialization completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error(`Error initializing database: ${error.message}`);
    process.exit(1);
  }
}

// Run the initialization
initDb();
