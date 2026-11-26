const { z } = require('zod');
const { registerSchema } = require('./auth');

const createUserSchema = registerSchema.extend({
  role: z.enum(['director', 'program_manager', 'staff']),
  password: registerSchema.shape.password.optional(),
});

module.exports = { createUserSchema };
