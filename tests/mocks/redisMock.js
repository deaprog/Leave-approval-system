/**
 * Mock implementation of Redis client for testing
 */
class RedisMock {
  constructor() {
    this.data = {};
    this.connected = true;
  }

  // Mock Redis commands
  async get(key) {
    return this.data[key] || null;
  }

  async set(key, value) {
    this.data[key] = value;
    return 'OK';
  }

  async del(key) {
    if (this.data[key]) {
      delete this.data[key];
      return 1;
    }
    return 0;
  }

  async keys(pattern) {
    const regex = new RegExp(pattern.replace('*', '.*'));
    return Object.keys(this.data).filter(key => regex.test(key));
  }

  async exists(key) {
    return this.data[key] ? 1 : 0;
  }

  async mGet(keys) {
    return keys.map(key => this.data[key] || null);
  }

  // Mock connection methods
  async connect() {
    this.connected = true;
    return this;
  }

  async disconnect() {
    this.connected = false;
    return 'OK';
  }

  // Helper methods for testing
  _reset() {
    this.data = {};
  }
}

// Create and export a singleton instance
const redisMock = new RedisMock();

module.exports = redisMock;
