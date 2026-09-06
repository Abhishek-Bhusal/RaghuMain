const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const connectDB = require('./config/db');
const logger = require('./utils/logger');

dotenv.config();

const bootstrapAdmin = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || 'Admin';

    if (!adminEmail || !adminPassword || adminPassword.length < 8) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD (minimum 8 characters) are required');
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
      logger.info('Admin user updated', { userId: existingUser._id });
    } else {
      const adminUser = await User.create({
        name: adminName,
        email: adminEmail.toLowerCase(),
        password: hashedPassword,
        role: 'admin',
        isVerified: true,
      });
      logger.info('Admin user created', { userId: adminUser._id });
    }

    process.exit();
  } catch (error) {
    logger.error('Error creating or updating admin user', { error });
    process.exit(1);
  }
};

connectDB().then(bootstrapAdmin).catch((error) => {
  logger.error('Could not connect while seeding', { error });
  process.exit(1);
});
