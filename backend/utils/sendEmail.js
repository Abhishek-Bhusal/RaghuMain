const nodemailer = require("nodemailer");
const logger = require('./logger');

const sendEmail = async ({ email, subject, message }) => {
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      family: 4, // Force IPv4 on Render

      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,

      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS,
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
