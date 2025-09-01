const { v4: uuidv4 } = require('uuid');

class User {
  constructor(userData) {
    this.id = userData.id || uuidv4();
    this.validateName(userData.name);
    this.validateEmail(userData.email);
    this.validateRole(userData.role);
    
    this.name = userData.name;
    this.email = userData.email;
    this.role = userData.role.toLowerCase();
    
    if (this.role === 'employee') {
      this.validateManagerId(userData.managerId);
      this.managerId = userData.managerId;
    } else {
      this.managerId = null;
    }
  }

  validateName(name) {
    if (!name || typeof name !== 'string' || name.trim() === '') {
      throw new Error('Name is required');
    }
  }

  validateEmail(email) {
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error('Valid email is required');
    }
  }

  validateRole(role) {
    if (!role || typeof role !== 'string') {
      throw new Error('Role is required');
    }

    const validRoles = ['employee', 'manager'];
    if (!validRoles.includes(role.toLowerCase())) {
      throw new Error('Role must be either employee or manager');
    }
  }

  validateManagerId(managerId) {
    if (!managerId || typeof managerId !== 'string') {
      throw new Error('Employee must have a manager assigned');
    }
  }

  isManager() {
    return this.role === 'manager';
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role,
      managerId: this.managerId
    };
  }

  static fromJSON(json) {
    return new User(json);
  }
}

module.exports = User;
