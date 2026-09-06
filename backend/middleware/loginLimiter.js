const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: {
    message: 'Too many login attempts. Try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = loginLimiter;
