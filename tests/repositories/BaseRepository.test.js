const BaseRepository = require('../../src/repositories/BaseRepository');
const redisMock = require('../mocks/redisMock');

// Mock the redis client
jest.mock('../../src/config/redis', () => {
  // Import redisMock inside the factory function to avoid reference errors
  const redisMock = require('../mocks/redisMock');
  return {
    getClient: jest.fn().mockResolvedValue(redisMock)
  };
});

describe('BaseRepository', () => {
  let baseRepository;
  const entityName = 'test';
  const prefix = 'test:';
  const testEntity = { id: '123', name: 'Test Entity' };
  const key = `${prefix}123`;

  beforeEach(() => {
    redisMock._reset();
    baseRepository = new BaseRepository(entityName);
  });

  describe('Constructor', () => {
    it('should initialize with correct entity name and prefix', () => {
      expect(baseRepository.entityName).toBe(entityName);
      expect(baseRepository.keyPrefix).toBe(prefix);
    });

    it('should throw error if entity name is not provided', () => {
      expect(() => new BaseRepository()).toThrow('Entity name is required');
    });
  });

  describe('generateKey', () => {
    it('should generate correct key with prefix and id', () => {
      const id = '123';
      const generatedKey = baseRepository.generateKey(id);
      expect(generatedKey).toBe(`${prefix}${id}`);
    });

    it('should throw error if id is not provided', () => {
      expect(() => baseRepository.generateKey()).toThrow('ID is required to generate key');
    });
  });

  describe('save', () => {
    it('should save entity to Redis', async () => {
      await baseRepository.save(testEntity);
      
      const savedData = await redisMock.get(key);
      expect(savedData).toBe(JSON.stringify(testEntity));
    });

    it('should throw error if entity has no id', async () => {
      await expect(baseRepository.save({ name: 'No ID' })).rejects.toThrow('Entity must have an ID');
    });
  });

  describe('findById', () => {
    it('should return null if entity does not exist', async () => {
      const result = await baseRepository.findById('nonexistent');
      expect(result).toBeNull();
    });

    it('should retrieve entity by id', async () => {
      await redisMock.set(key, JSON.stringify(testEntity));
      
      const result = await baseRepository.findById('123');
      expect(result).toEqual(testEntity);
    });

    it('should throw error if id is not provided', async () => {
      await expect(baseRepository.findById()).rejects.toThrow('ID is required');
    });
  });

  describe('delete', () => {
    it('should delete entity by id', async () => {
      await redisMock.set(key, JSON.stringify(testEntity));
      
      const result = await baseRepository.delete('123');
      expect(result).toBe(true);
      
      const check = await redisMock.get(key);
      expect(check).toBeNull();
    });

    it('should return false if entity does not exist', async () => {
      const result = await baseRepository.delete('nonexistent');
      expect(result).toBe(false);
    });

    it('should throw error if id is not provided', async () => {
      await expect(baseRepository.delete()).rejects.toThrow('ID is required');
    });
  });

  describe('exists', () => {
    it('should return true if entity exists', async () => {
      await redisMock.set(key, JSON.stringify(testEntity));
      
      const result = await baseRepository.exists('123');
      expect(result).toBe(true);
    });

    it('should return false if entity does not exist', async () => {
      const result = await baseRepository.exists('nonexistent');
      expect(result).toBe(false);
    });

    it('should throw error if id is not provided', async () => {
      await expect(baseRepository.exists()).rejects.toThrow('ID is required');
    });
  });

  describe('findAll', () => {
    it('should return all entities', async () => {
      const entities = [
        { id: '123', name: 'Entity 1' },
        { id: '456', name: 'Entity 2' },
        { id: '789', name: 'Entity 3' }
      ];
      
      await Promise.all(entities.map(entity => 
        redisMock.set(`${prefix}${entity.id}`, JSON.stringify(entity))
      ));
      
      // Add an entity with a different prefix
      await redisMock.set('other:999', JSON.stringify({ id: '999', name: 'Other Entity' }));
      
      const results = await baseRepository.findAll();
      expect(results).toHaveLength(3);
      expect(results).toEqual(expect.arrayContaining(entities));
    });

    it('should return empty array if no entities exist', async () => {
      const results = await baseRepository.findAll();
      expect(results).toEqual([]);
    });
  });
});
