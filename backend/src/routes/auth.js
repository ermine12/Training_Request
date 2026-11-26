const express = require('express');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const prisma = require('../config/prisma');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } = require('../schemas/auth');
const asyncHandler = require('express-async-handler');
const { authenticateToken, issueToken } = require('../middleware/auth');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');

const { rateLimit } = require('express-rate-limit');
const { cleanRejectedUpload } = require('../middleware/upload');
const router = express.Router();
const digestToken = token => 'sha256:' + crypto.createHash('sha256').update(token).digest('hex');
router.use(['/login', '/register', '/forgot-password', '/reset-password'], rateLimit({
  windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' }
}));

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
    cb(null, 'profile-' + crypto.randomUUID() + imageExtensions[file.mimetype]);
  }
});
const imageExtensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp' };
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (!Object.hasOwn(imageExtensions, file.mimetype)) {
      return cb(Object.assign(new Error('Choose a JPEG, PNG, GIF, or WebP image.'), { status: 400 }));
    }
    cb(null, true);
  }
});

// 1. REGISTER ROUTE
router.post('/register', validate(registerSchema), asyncHandler(async (req, res) => {
  const { first_name, last_name, phone_number, email, password } = req.body;

  const existingUser = await prisma.users.findUnique({ where: { email } });
  if (existingUser) {
    if (!existingUser.is_active && existingUser.verification_token && await bcrypt.compare(password, existingUser.password_hash)) {
      const token = crypto.randomBytes(32).toString('hex');
      await prisma.users.update({
        where: { user_id: existingUser.user_id, verification_token: existingUser.verification_token },
        data: { verification_token: digestToken(token) }
      });
      await sendVerificationEmail(email, token);
      return res.json({ message: 'Please check your email for a new verification link.' });
    }
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const existingPhone = await prisma.users.findFirst({ where: { phone_number }, select: { user_id: true } });
  if (existingPhone) return res.status(409).json({ error: 'This phone number is already registered to another user.' });

  const passwordHash = await bcrypt.hash(password, 10);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  await prisma.users.create({
    data: { 
      first_name, 
      last_name, 
      phone_number, 
      email, 
      password_hash: passwordHash, 
      role: 'client',
      is_active: false,
      verification_token: digestToken(verificationToken)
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

  const token = issueToken(user);
  const { password_hash, verification_token, reset_token, reset_token_expiry, ...userWithoutPassword } = user;
  res.json({ token, user: userWithoutPassword, requires_password_change: user.requires_password_change });
}));

// 3. ME ROUTE
router.get('/me', authenticateToken, (req, res) => res.json(req.user));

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

  if (current_password === new_password) return res.status(400).json({ error: 'Choose a different new password.' });
  const newPasswordHash = await bcrypt.hash(new_password, 10);
  
  await prisma.users.update({
    where: { user_id, password_hash: user.password_hash },
    data: { 
      password_hash: newPasswordHash, reset_token: null, reset_token_expiry: null,
      requires_password_change: false
    }
  });

  res.json({ message: "Password changed successfully", token: issueToken({ ...user, password_hash: newPasswordHash }) });
}));

// 6. PROFILE PICTURE UPLOAD ROUTE
router.post('/profile/picture', authenticateToken, cleanRejectedUpload, upload.single('profile_picture'), asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded');
  }

  const user_id = req.user.user_id;
  const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3001}`;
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
  
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    res.status(400);
    throw new Error('Invalid verification token');
  }

  const { count } = await prisma.users.updateMany({
    where: { verification_token: { in: [digestToken(token), token] } },
    data: { is_active: true, verification_token: null }
  });
  if (!count) return res.status(400).json({ error: 'Invalid or expired verification token' });

  res.json({ message: 'Email verified successfully! You can now log in.' });
}));

// 8. FORGOT PASSWORD
router.post('/forgot-password', asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (typeof email !== 'string' || !loginSchema.shape.email.safeParse(email).success) {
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
      reset_token: digestToken(resetToken),
      reset_token_expiry: resetTokenExpiry
    }
  });

  await sendPasswordResetEmail(email, resetToken);

  res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
}));

// 9. RESET PASSWORD
router.post('/reset-password', asyncHandler(async (req, res) => {
  const { token, new_password } = req.body;
  
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    res.status(400);
    throw new Error('Token and new password are required');
  }

  changePasswordSchema.shape.new_password.parse(new_password);

  const user = await prisma.users.findFirst({
    where: {
      reset_token: { in: [digestToken(token), token] },
      reset_token_expiry: { gt: new Date() } // Ensure token hasn't expired
    }
  });

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired reset token');
  }

  const passwordHash = await bcrypt.hash(new_password, 10);

  const { count } = await prisma.users.updateMany({
    where: { user_id: user.user_id, reset_token: { in: [digestToken(token), token] }, reset_token_expiry: { gt: new Date() } },
    data: {
      password_hash: passwordHash,
      reset_token: null,
      reset_token_expiry: null,
      requires_password_change: false
    }
  });

  if (!count) return res.status(400).json({ error: 'Invalid or expired reset token' });
  res.json({ message: 'Password has been reset successfully. You can now log in.' });
}));

module.exports = router;
