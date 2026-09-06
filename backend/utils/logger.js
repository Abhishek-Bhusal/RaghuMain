const sensitiveKey = /password|secret|token|authorization|otp|uri|api[_-]?key/i;

const sanitize = (value, key = '') => {
  if (sensitiveKey.test(key)) return '[REDACTED]';
  if (typeof value === 'string' && /(?:mongodb(?:\+srv)?:\/\/|api[_-]?secret|jwt[_-]?secret)/i.test(value)) {
    return '[REDACTED]';
  }
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (Array.isArray(value)) return value.map((item) => sanitize(item));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([childKey, childValue]) => [childKey, sanitize(childValue, childKey)]));
  }
  return value;
};

const write = (level, message, metadata = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...sanitize(metadata)
  };
  const output = `${JSON.stringify(entry)}\n`;
  if (level === 'error') process.stderr.write(output);
  else process.stdout.write(output);
};

module.exports = {
  info: (message, metadata) => write('info', message, metadata),
  warn: (message, metadata) => write('warn', message, metadata),
  error: (message, metadata) => write('error', message, metadata)
};
