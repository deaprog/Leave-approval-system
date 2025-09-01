const { getClient } = require('../config/redis');
const logger = require('../utils/logger');

class BaseRepository {
  constructor(entityName) {
    if (!entityName) {
      throw new Error('Entity name is required');
    }
    this.entityName = entityName;
    this.keyPrefix = process.env.REDIS_PREFIX || 'test:';
  }

  async getClient() {
    return await getClient();
  }

  generateKey(id) {
    if (!id) {
      throw new Error('ID is required to generate key');
    }
    return `${this.keyPrefix}${id}`;
  }

  async save(entity) {
    try {
      if (!entity || !entity.id) {
        throw new Error('Entity must have an ID');
      }
      const client = await this.getClient();
      const key = this.generateKey(entity.id);
      await client.set(key, JSON.stringify(entity));
      logger.debug(`Saved ${this.entityName} with ID: ${entity.id}`);
      return entity;
    } catch (error) {
      logger.error(`Error saving ${this.entityName}: ${error.message}`);
      throw error;
    }
  }

  async findById(id) {
    try {
      if (!id) {
        throw new Error('ID is required');
      }
      const client = await this.getClient();
      const key = this.generateKey(id);
      const data = await client.get(key);
      
      if (!data) {
        logger.debug(`${this.entityName} with ID ${id} not found`);
        return null;
      }
      
      logger.debug(`Found ${this.entityName} with ID: ${id}`);
      return JSON.parse(data);
    } catch (error) {
      logger.error(`Error finding ${this.entityName} by ID: ${error.message}`);
      throw error;
    }
  }

  async delete(id) {
    try {
      if (!id) {
        throw new Error('ID is required');
      }
      const client = await this.getClient();
      const key = this.generateKey(id);
      const result = await client.del(key);
      
      const deleted = result > 0;
      logger.debug(`${this.entityName} with ID ${id} ${deleted ? 'deleted' : 'not found'}`);
      return deleted;
    } catch (error) {
      logger.error(`Error deleting ${this.entityName}: ${error.message}`);
      throw error;
    }
  }

  async findByPattern(pattern) {
    try {
      const client = await this.getClient();
      const fullPattern = `${this.keyPrefix}${pattern}`;
      const keys = await client.keys(fullPattern);
      
      if (keys.length === 0) {
        logger.debug(`No ${this.entityName} found for pattern: ${pattern}`);
        return [];
      }
      
      const data = await client.mGet(keys);
      const entities = data
        .filter(item => item !== null)
        .map(item => JSON.parse(item));
      
      logger.debug(`Found ${entities.length} ${this.entityName}(s) for pattern: ${pattern}`);
      return entities;
    } catch (error) {
      logger.error(`Error finding ${this.entityName} by pattern: ${error.message}`);
      throw error;
    }
  }
  async exists(id) {
    try {
      if (!id) {
        throw new Error('ID is required');
      }
      const client = await this.getClient();
      const key = this.generateKey(id);
      const exists = await client.exists(key);
      
      logger.debug(`${this.entityName} with ID ${id} ${exists ? 'exists' : 'does not exist'}`);
      return exists === 1;
    } catch (error) {
      logger.error(`Error checking if ${this.entityName} exists: ${error.message}`);
      throw error;
    }
  }

  async findAll() {
    try {
      const pattern = `*`;
      return await this.findByPattern(pattern);
    } catch (error) {
      logger.error(`Error finding all ${this.entityName}s: ${error.message}`);
      throw error;
    }
  }
}

module.exports = BaseRepository;
