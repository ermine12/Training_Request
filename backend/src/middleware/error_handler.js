const { ZodError } = require('zod');

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // Handle Zod Schema Validation Errors
  if (err.name === 'ZodError' || err instanceof ZodError) {
    const issues = err.issues || err.errors || [];
    const combinedMessage = issues.map(e => e.message).join(' | ');

    return res.status(400).json({
      error: combinedMessage || 'Validation failed',
      details: issues.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  const databaseStatus = { P2002: 409, P2003: 409, P2025: 409, P2034: 409, P2023: 400, P2000: 400 };
  const status = res.statusCode >= 400 ? res.statusCode :
    err.status || databaseStatus[err.code] || (err.name === 'MulterError' ? (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400) : 500);
  if (status >= 500) console.error('Request failed:', err.name, err.code || status);
  const message = databaseStatus[err.code] === 409 ? 'The record changed or conflicts with existing data.' :
    databaseStatus[err.code] === 400 ? 'Invalid field value.' :
    status === 503 && err.expose ? err.message : status >= 500 ? 'Internal Server Error' : err.message;
  res.status(status).json({ error: message, message });
};

module.exports = errorHandler;
