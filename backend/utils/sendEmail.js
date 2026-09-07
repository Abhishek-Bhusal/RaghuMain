const dns = require('node:dns');
const nodemailer = require("nodemailer");
const logger = require('./logger');

const sendEmail = async ({ email, subject, message }) => {
  try {
    if (typeof dns.setDefaultResultOrder === 'function') {
      dns.setDefaultResultOrder('ipv4first');
    }

    const transporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE || 'gmail',
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      family: 4,

      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,

      auth: {
        user: process.env.SMTP_USER || process.env.GMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.GMAIL_PASS,
      },
    });

    await transporter.verify();

    await transporter.sendMail({
      from: `"WelthoPharma Support" <${process.env.GMAIL_USER}>`,
      to: email,
      subject,
      html: message,
    });

    logger.info('Email sent', { recipient: email });
  } catch (error) {
    logger.error('Email delivery failed', { error });
    throw error;
  }
};

module.exports = sendEmail;
