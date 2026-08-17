const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');
const Review = require('./models/Review');

dotenv.config();

const resetData = async () => {
  try {
    if (process.env.RESET_CONFIRM !== 'YES_RESET') {
      throw new Error('Reset blocked. Set RESET_CONFIRM=YES_RESET to continue.');
    }

    await connectDB();

    await Promise.all([
      Order.deleteMany({}),
      Review.deleteMany({}),
      Product.deleteMany({}),
      User.deleteMany({}),
    ]);

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@welthofharma.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || 'Admin User';

    if (!adminPassword || adminPassword.length < 8) {
      throw new Error('ADMIN_PASSWORD must be set and at least 8 characters long');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      isVerified: true,
    });

    console.log('Data reset complete. Admin user recreated.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Reset failed: ${error.message}`);
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
};

resetData();
