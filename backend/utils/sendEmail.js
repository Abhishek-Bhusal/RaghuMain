const { Resend } = require('resend');
const logger = require('./logger');

const sendEmail = async ({ email, subject, message }) => {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;

    if (!apiKey || !from) {
      throw new Error('Missing Resend configuration: set RESEND_API_KEY and RESEND_FROM_EMAIL');
    }

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: [email],
      subject,
      html: message,
    });

    if (error) {
      const deliveryError = new Error(error.message || 'Resend rejected the email');
      deliveryError.details = error;
      throw deliveryError;
    }

    logger.info('Email sent', { recipient: email, messageId: data?.id });
  } catch (error) {
    logger.error('Email delivery failed', { error });
    throw error;
  }
};

module.exports = sendEmail;
