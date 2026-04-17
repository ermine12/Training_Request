const { z } = require('zod');

// Schema for an Admin/Manager to create an internal user
const createUserSchema = z.object({
  first_name: z.string().min(2, "First name must be at least 2 characters"),
  last_name: z.string().min(2, "Last name must be at least 2 characters"),
  phone_number: z.string().min(10, "Invalid phone number"),
  email: z.string().email("Invalid email format"),
  role: z.enum(['director', 'program_manager', 'staff'], {
    errorMap: () => ({ message: "Role must be director, program_manager, or staff" }),
  }),
  password: z.string().min(6, "Password must be at least 6 characters long").optional(),
});

module.exports = {
  createUserSchema,
};
