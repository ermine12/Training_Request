const { ZodError } = require('zod');

const errorHandler = (err, req, res, next) => {
  console.error('Error caught in global handler:', err);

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

  // Check if a specific status code was already set by the route (e.g., res.status(409))
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal Server Error' : err.message,
    message: process.env.NODE_ENV === 'production' && statusCode >= 500 ? 'An unexpected error occurred' : err.message,
  });
};

module.exports = errorHandler;
