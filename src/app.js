const env = require('./config/env');

const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const logger = require('./utils/logger');
const { getRedisClient } = require('./config/redis');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static('public'));

app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

app.use('/api', routes);

app.use((err, req, res, next) => {
  logger.error(`Error: ${err.message}`);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

module.exports = app;
