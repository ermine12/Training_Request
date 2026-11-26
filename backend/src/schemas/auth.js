const { z } = require('zod');

// Regex for alphabetic characters and spaces only
const nameRegex = /^[A-Za-z\s]+$/;
// Regex for advanced strong password (at least 1 lower, 1 upper, 1 number, 1 special char)
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#._-])[A-Za-z\d@$!%*?&#._-]+$/;
// Regex for Ethiopian phone numbers (+2519..., +2517..., 09..., 07...)
const ethiopianPhoneRegex = /^(\+251|0)[\s\-]?[97]([\s\-]?\d){8}$/;

const registerSchema = z.object({
  first_name: z.string()
    .min(2, "First name must be at least 2 characters")
    .regex(nameRegex, "First name must only contain letters and spaces"),
  last_name: z.string()
    .min(2, "Last name must be at least 2 characters")
    .regex(nameRegex, "Last name must only contain letters and spaces"),
  phone_number: z.string()
    .regex(ethiopianPhoneRegex, "Must be a valid Ethiopian phone number (e.g. 09... or +251...)"),
  email: z.string().email("Invalid email format"),
  password: z.string()
    .min(8, "Password must be at least 8 characters long").max(72, "Password must be at most 72 characters")
    .regex(passwordRegex, "Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

const updateProfileSchema = z.object({
  first_name: z.string()
    .min(2, "First name must be at least 2 characters")
    .regex(nameRegex, "First name must only contain letters and spaces"),
  last_name: z.string()
    .min(2, "Last name must be at least 2 characters")
    .regex(nameRegex, "Last name must only contain letters and spaces"),
  phone_number: z.string()
    .regex(ethiopianPhoneRegex, "Must be a valid Ethiopian phone number (e.g. 09... or +251...)"),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, "Current password is required"),
  new_password: z.string()
    .min(8, "Password must be at least 8 characters long").max(72, "Password must be at most 72 characters")
    .regex(passwordRegex, "Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character"),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
};
