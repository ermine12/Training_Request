const jwt = require('jsonwebtoken');
const { createHmac } = require('node:crypto');
const prisma = require('../config/prisma');

function sessionVersion(passwordHash) {
  return createHmac('sha256', process.env.JWT_SECRET).update(passwordHash).digest('base64url');
}

function issueToken(user) {
  return jwt.sign({ user_id: user.user_id, role: user.role, email: user.email, version: sessionVersion(user.password_hash) },
    process.env.JWT_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
}

const authenticateToken = async (req, res, next) => {
  const token = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '')?.[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Live DB check: ensure the account is still active
  try {
    const dbUser = await prisma.users.findUnique({
      where: { user_id: decoded.user_id },
      select: { password_hash: true, user_id: true, role: true, email: true, first_name: true, last_name: true, phone_number: true, profile_picture: true, created_at: true, is_active: true, requires_password_change: true }
    });

    if (!dbUser || !dbUser.is_active) {
      return res.status(403).json({ error: 'Account has been deactivated.' });
    }
    const { password_hash, ...user } = dbUser;
    if (decoded.version !== sessionVersion(password_hash) || decoded.role !== user.role) {
      return res.status(401).json({ error: 'Please sign in again.' });
    }
    if (dbUser.requires_password_change && !(req.method === 'GET' && req.route.path === '/me') &&
        !(req.method === 'PUT' && req.route.path === '/password')) {
      return res.status(403).json({ error: 'Please change your temporary password first.' });
    }
    req.user = user;
  } catch (e) {
    return res.status(500).json({ error: 'Authentication check failed.' });
  }

  next();
};

const requireRoles = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient role permissions' });
    }
    next();
  };
};

module.exports = {
  issueToken,
  authenticateToken,
  requireRoles
};
