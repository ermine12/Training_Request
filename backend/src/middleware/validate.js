const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    // We pass the error to the global errorHandler instead of handling it here.
    // This prevents "Cannot read properties of undefined (reading 'map')"
    // because the global handler already knows how to handle Zod errors correctly.
    next(error);
  }
};

module.exports = validate;
