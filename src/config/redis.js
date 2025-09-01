const redis = require('redis');
const logger = require('../utils/logger');
const env = require('./env');

let client = null;

const getRedisClient = async () => {
  if (client !== null) {
    return client;
  }

  try {
    const redisConfig = {
      socket: {
        host: env.redis.host,
        port: env.redis.port
      }
    };

    if (env.redis.password) {
      redisConfig.password = env.redis.password;
    }

    client = redis.createClient(redisConfig);

    client.on('error', (err) => {
      logger.error(`Redis error: ${err.message}`);
    });

    client.on('connect', () => {
      logger.info('Redis client connected');
    });

    client.on('reconnecting', () => {
      logger.info('Redis client reconnecting');
    });

    client.on('end', () => {
      logger.info('Redis client connection closed');
    });

    await client.connect();
    return client;
  } catch (error) {
    logger.error(`Redis connection error: ${error.message}`);
    throw error;
  }
};

module.exports = {
  getRedisClient
};
