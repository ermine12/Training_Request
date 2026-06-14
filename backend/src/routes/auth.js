const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const prisma = require('../config/prisma');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } = require('../schemas/auth');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');

const router = express.Router();

// Configure multer for profile pictures
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '../../uploads/profiles');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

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
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  const user = await prisma.users.create({
    data: { 
      first_name, 
      last_name, 
      phone_number, 
      email, 
      password_hash: passwordHash, 
      role: 'client',
      is_active: false,
      verification_token: verificationToken
    },
    select: { user_id: true, first_name: true, last_name: true, email: true, role: true, is_active: true }
  });

  await sendVerificationEmail(email, verificationToken);

  res.status(201).json({ message: 'Registration successful! Please check your email to verify your account.' });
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
    throw new Error('Account is not verified or has been deactivated. Please check your email for the verification link.');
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

// 6. PROFILE PICTURE UPLOAD ROUTE
router.post('/profile/picture', authenticateToken, upload.single('profile_picture'), asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded');
  }

  const user_id = req.user.user_id;
  const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
  const pictureUrl = `${baseUrl}/uploads/profiles/${req.file.filename}`;

  await prisma.users.update({
    where: { user_id },
    data: { profile_picture: pictureUrl }
  });

  res.json({ message: "Profile picture updated successfully", profile_picture: pictureUrl });
}));

// 7. VERIFY EMAIL ROUTE
router.get('/verify-email', asyncHandler(async (req, res) => {
  const { token } = req.query;
  
  if (!token) {
    res.status(400);
    throw new Error('Invalid verification token');
  }

  const user = await prisma.users.findFirst({
    where: { verification_token: token }
  });

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired verification token');
  }

  await prisma.users.update({
    where: { user_id: user.user_id },
    data: {
      is_active: true,
      verification_token: null
    }
  });

  res.json({ message: 'Email verified successfully! You can now log in.' });
}));

// 8. FORGOT PASSWORD
router.post('/forgot-password', asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400);
    throw new Error('Email is required');
  }

  const user = await prisma.users.findUnique({ where: { email } });
  if (!user) {
    // Return 200 even if user not found to prevent email enumeration
    return res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

  await prisma.users.update({
    where: { user_id: user.user_id },
    data: {
      reset_token: resetToken,
      reset_token_expiry: resetTokenExpiry
    }
  });

  await sendPasswordResetEmail(email, resetToken);

  res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
}));

// 9. RESET PASSWORD
router.post('/reset-password', asyncHandler(async (req, res) => {
  const { token, new_password } = req.body;
  
  if (!token || !new_password) {
    res.status(400);
    throw new Error('Token and new password are required');
  }

  if (new_password.length < 8) {
    res.status(400);
    throw new Error('Password must be at least 8 characters long');
  }

  const user = await prisma.users.findFirst({
    where: {
      reset_token: token,
      reset_token_expiry: { gt: new Date() } // Ensure token hasn't expired
    }
  });

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired reset token');
  }

  const passwordHash = await bcrypt.hash(new_password, 10);

  await prisma.users.update({
    where: { user_id: user.user_id },
    data: {
      password_hash: passwordHash,
      reset_token: null,
      reset_token_expiry: null,
      requires_password_change: false
    }
  });

  res.json({ message: 'Password has been reset successfully. You can now log in.' });
}));

module.exports = router;
