const { z } = require('zod');

// Regex for alphabetic characters and spaces only
const nameRegex = /^[A-Za-z\s]+$/;
// Regex for Ethiopian phone numbers (+2519..., +2517..., 09..., 07...)
const ethiopianPhoneRegex = /^(\+251|0)[\s\-]?[97]([\s\-]?\d){8}$/;

// Schema for an Admin/Manager to create an internal user
const createUserSchema = z.object({
  first_name: z.string()
    .min(2, "First name must be at least 2 characters")
    .regex(nameRegex, "First name must only contain letters and spaces"),
  last_name: z.string()
    .min(2, "Last name must be at least 2 characters")
    .regex(nameRegex, "Last name must only contain letters and spaces"),
  phone_number: z.string()
    .regex(ethiopianPhoneRegex, "Must be a valid Ethiopian phone number (e.g. 09... or +251...)"),
  email: z.string().email("Invalid email format"),
  role: z.enum(['director', 'program_manager', 'staff'], {
    errorMap: () => ({ message: "Role must be director, program_manager, or staff" }),
  }),
  password: z.string().min(6, "Password must be at least 6 characters long").optional(),
});

module.exports = {
  createUserSchema,
};
