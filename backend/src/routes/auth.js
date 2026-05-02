const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } = require('../schemas/auth');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 1. REGISTER ROUTE
router.post('/register', validate(registerSchema), asyncHandler(async (req, res) => {
  const { first_name, last_name, phone_number, email, password } = req.body;

  const existingPhone = await prisma.users.findFirst({ where: { phone_number } });
  if (existingPhone) {
    res.status(409);
    throw new Error('This phone number is already registered to another user.');
  }

  const existingUser = await prisma.users.findUnique({ where: { email } });
  if (existingUser) {
    const match = await bcrypt.compare(password, existingUser.password_hash);
    if (!match) {
      res.status(409);
      throw new Error('An account with this email already exists. Incorrect password to auto-login.');
    }
    const token = jwt.sign(
      { user_id: existingUser.user_id, role: existingUser.role, email: existingUser.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    const { password_hash, ...userWithoutPassword } = existingUser;
    return res.status(200).json({ 
      token, 
      user: userWithoutPassword, 
      message: 'You have already signed up before. We logged you in automatically!' 
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.users.create({
    data: { first_name, last_name, phone_number, email, password_hash: passwordHash, role: 'client' },
    select: { user_id: true, first_name: true, last_name: true, email: true, role: true, is_active: true }
  });

  const token = jwt.sign({ user_id: user.user_id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user });
}));

// 2. LOGIN ROUTE
router.post('/login', validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.users.findUnique({ where: { email } });
  
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    res.status(401);
    throw new Error('Invalid credentials');
  }
  
  if (!user.is_active) {
    res.status(403);
    throw new Error('Account is deactivated');
  }

  const token = jwt.sign({ user_id: user.user_id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  const { password_hash, ...userWithoutPassword } = user;
  res.json({ token, user: userWithoutPassword, requires_password_change: user.requires_password_change });
}));

// 3. ME ROUTE
router.get('/me', authenticateToken, asyncHandler(async (req, res) => {
  const user = await prisma.users.findUnique({ where: { user_id: req.user.user_id } });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  const { password_hash, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
}));

// 4. UPDATE PROFILE ROUTE
router.put('/profile', authenticateToken, validate(updateProfileSchema), asyncHandler(async (req, res) => {
  const { first_name, last_name, phone_number } = req.body;
  const user_id = req.user.user_id;

  const existingPhone = await prisma.users.findFirst({ where: { phone_number } });
  if (existingPhone && existingPhone.user_id !== user_id) {
    res.status(409);
    throw new Error('This phone number is already registered to another user.');
  }

  const updatedUser = await prisma.users.update({
    where: { user_id },
    data: { first_name, last_name, phone_number },
    select: { user_id: true, first_name: true, last_name: true, email: true, role: true, is_active: true }
  });

  res.json({ message: "Profile updated successfully", user: updatedUser });
}));

// 5. CHANGE PASSWORD ROUTE
router.put('/password', authenticateToken, validate(changePasswordSchema), asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  const user_id = req.user.user_id;

  const user = await prisma.users.findUnique({ where: { user_id } });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  const isMatch = await bcrypt.compare(current_password, user.password_hash);
  if (!isMatch) {
    res.status(401);
    throw new Error('Incorrect current password');
  }

  const newPasswordHash = await bcrypt.hash(new_password, 10);
  
  await prisma.users.update({
    where: { user_id },
    data: { 
      password_hash: newPasswordHash,
      requires_password_change: false
    }
  });

  res.json({ message: "Password changed successfully" });
}));

module.exports = router;
