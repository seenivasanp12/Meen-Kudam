'use strict';
const mongoose = require('mongoose');
const logger   = require('../utils/logger');

const MAX_RETRIES    = 5;
const RETRY_DELAY_MS = 3000;

async function connectDB(attempt = 1) {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    logger.error(`MongoDB connection failed (attempt ${attempt}/${MAX_RETRIES}): ${err.message}`);

    if (attempt >= MAX_RETRIES) {
      logger.error('Max retries reached. Exiting process.');
      process.exit(1);
    }

    const delay = RETRY_DELAY_MS * attempt;
    logger.info(`Retrying in ${delay / 1000}s…`);
    await new Promise(r => setTimeout(r, delay));
    return connectDB(attempt + 1);
  }
}

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected',  () => logger.info('MongoDB reconnected'));

module.exports = connectDB;
