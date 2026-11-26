const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

const sendVerificationEmail = async (email, token) => {
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
  const verifyLink = `${FRONTEND_URL}/verify-email?token=${token}`;

  const mailOptions = {
    from: `"SSGI Training Request" <${process.env.SMTP_USER}>`,
    to: email,
    subject: 'Verify your SSGI Account',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #111116;">Welcome to SSGI!</h2>
        <p style="color: #555; line-height: 1.6;">Thank you for registering. Please verify your email address to activate your account and start submitting training requests.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyLink}" style="background-color: #C9A84C; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Verify Email Address</a>
        </div>
        <p style="color: #888; font-size: 12px; margin-top: 20px;">If you didn't create an account, you can safely ignore this email.</p>
      </div>
    `
  };

  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('--- MOCK EMAIL ---');
      console.log(`To: ${email}`);
      console.log(`Verification Link: ${verifyLink}`);
      console.log('------------------');
      return;
    }
    await transporter.sendMail(mailOptions);
    if (process.env.NODE_ENV !== 'production') console.log(`Verification email sent to ${email}`);
  } catch (error) {
    throw Object.assign(new Error('Verification email delivery failed. Retry registration to request a new link.'), { status: 503, expose: true });
  }
};

const sendPasswordResetEmail = async (email, token) => {
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
  const resetLink = `${FRONTEND_URL}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"SSGI Training Request" <${process.env.SMTP_USER}>`,
    to: email,
    subject: 'Reset your SSGI Password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #111116;">Password Reset Request</h2>
        <p style="color: #555; line-height: 1.6;">We received a request to reset your password. Click the button below to choose a new password. This link will expire in 1 hour.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #C9A84C; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p style="color: #888; font-size: 12px; margin-top: 20px;">If you didn't request a password reset, you can safely ignore this email.</p>
      </div>
    `
  };

  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('--- MOCK EMAIL ---');
      console.log(`To: ${email}`);
      console.log(`Reset Link: ${resetLink}`);
      console.log('------------------');
      return;
    }
    await transporter.sendMail(mailOptions);
    if (process.env.NODE_ENV !== 'production') console.log(`Password reset email sent to ${email}`);
  } catch (error) {
    console.error(`Error sending password reset email to ${email}:`, error);
  }
};

const sendStaffWelcomeEmail = async (email, password, role, firstName) => {
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
  const loginLink = `${FRONTEND_URL}/login`;

  const mailOptions = {
    from: `"SSGI Training Request" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Welcome to SSGI - Your ${role} Account Details`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #111116;">Welcome, ${firstName}!</h2>
        <p style="color: #555; line-height: 1.6;">An administrator has created a <strong>${role}</strong> account for you on the SSGI Training Request system.</p>
        <div style="background-color: #f9f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0;"><strong>Your Login Credentials:</strong></p>
          <p style="margin: 0 0 5px 0;">Email: <strong>${email}</strong></p>
          <p style="margin: 0 0 0 0;">Temporary Password: <strong>${password}</strong></p>
        </div>
        <p style="color: #555; line-height: 1.6;">You will be required to change this password the first time you log in.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${loginLink}" style="background-color: #C9A84C; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Log In Now</a>
        </div>
      </div>
    `
  };

  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('--- MOCK EMAIL ---');
      console.log(`To: ${email}`);
      console.log('Password: [HIDDEN]');
      console.log('------------------');
      return;
    }
    await transporter.sendMail(mailOptions);
    if (process.env.NODE_ENV !== 'production') console.log(`Staff welcome email sent to ${email}`);
  } catch (error) {
    console.error(`Error sending staff welcome email to ${email}:`, error);
  }
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendStaffWelcomeEmail
};
