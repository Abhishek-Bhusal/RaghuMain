const mongoose = require('mongoose');

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI;
  const fallbackUri =
    process.env.NODE_ENV === 'development'
      ? 'mongodb://127.0.0.1:27017/welthopharma'
      : null;

  const urisToTry = [primaryUri, fallbackUri].filter(Boolean);

  let lastError;

  for (const uri of urisToTry) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      lastError = error;
      console.error(`MongoDB connection failed for ${uri}: ${error.message}`);
    }
  }

  throw lastError;
};

module.exports = connectDB;
