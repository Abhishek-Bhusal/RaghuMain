const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const connectDB = require('./config/db');

dotenv.config();

connectDB();

const bootstrapAdmin = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@welthofharma.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe@123';
    const adminName = process.env.ADMIN_NAME || 'Admin User';

    if (!adminPassword || adminPassword.length < 8) {
      throw new Error('ADMIN_PASSWORD must be at least 8 characters long');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    const existingUser = await User.findOne({ email: adminEmail.toLowerCase() });

    if (existingUser) {
      existingUser.name = adminName;
      existingUser.password = hashedPassword;
      existingUser.role = 'admin';
      existingUser.isVerified = true;
      await existingUser.save();
      console.log(`Admin user updated: ${existingUser.email}`);
    } else {
      const adminUser = await User.create({
        name: adminName,
        email: adminEmail.toLowerCase(),
        password: hashedPassword,
        role: 'admin',
        isVerified: true,
      });
      console.log(`Admin user created: ${adminUser.email}`);
    }

    process.exit();
  } catch (error) {
    console.error(`Error creating/updating admin user: ${error.message}`);
    process.exit(1);
  }
};

bootstrapAdmin();
