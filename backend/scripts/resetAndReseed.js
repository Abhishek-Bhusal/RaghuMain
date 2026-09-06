const path = require('path');
const { spawnSync } = require('child_process');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function dropAndReseed() {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('resetAndReseed cannot run in production.');
    }
    await connectDB();
    logger.info('Connected to database, dropping database');
    await mongoose.connection.dropDatabase();
    logger.info('Database dropped, running seed script');

    // Run seed.js as a separate node process
    const res = spawnSync('node', [path.join(__dirname, '..', 'seed.js')], { stdio: 'inherit' });
    if (res.error) throw res.error;

    logger.info('Reseed complete');
    process.exit(0);
  } catch (err) {
    logger.error('Error during reset and reseed', { error: err });
    process.exit(1);
  }
}

dropAndReseed();
