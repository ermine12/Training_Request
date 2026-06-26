const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const prisma = require('../config/prisma');

dotenv.config();

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  let token = authHeader && authHeader.split(' ')[1];
  
  if (!token && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }

  // Live DB check: ensure the account is still active
  try {
    const dbUser = await prisma.users.findUnique({
      where: { user_id: decoded.user_id },
      select: { is_active: true }
    });

    if (!dbUser || !dbUser.is_active) {
      return res.status(403).json({ error: 'Account has been deactivated.' });
    }
  } catch (e) {
    return res.status(500).json({ error: 'Authentication check failed.' });
  }

  req.user = decoded;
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
  authenticateToken,
  requireRoles
};
