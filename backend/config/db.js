const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI;
  const fallbackUri = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/welthopharma';

  const urisToTry = [primaryUri, fallbackUri].filter(Boolean);

  let lastError;

  for (const uri of urisToTry) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      logger.info('MongoDB connected', { host: conn.connection.host });
      return conn;
    } catch (error) {
      lastError = error;
      try {
        const safeUrl = new URL(uri);
        logger.error('MongoDB connection failed', { host: safeUrl.hostname, error });
      } catch {
        logger.error('MongoDB connection failed', { error });
      }
    }
  }

  throw lastError;
};

module.exports = connectDB;
