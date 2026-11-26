const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const requestsRoutes = require('./routes/requests');
const notificationRoutes = require('./routes/notifications');
const chatRoutes = require('./routes/chat');
const agreementRoutes = require('./routes/agreements');
const errorHandler = require('./middleware/error_handler');


const app = express();
const PORT = process.env.PORT || 3001;
if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET before starting the API.');
if (process.env.NODE_ENV === 'production' && (!process.env.SMTP_USER || !process.env.SMTP_PASS)) {
  throw new Error('Set SMTP_USER and SMTP_PASS for account email delivery.');
}

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json({limit:"10mb"}));
app.use(express.urlencoded({ extended: true, limit:"10mb" }));
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
app.get('/uploads/profiles/:filename', (req, res) => {
  if (!/^[\w-]+\.(?:jpe?g|png|gif|webp)$/i.test(req.params.filename)) return res.sendStatus(404);
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.sendFile(req.params.filename, { root: path.join(__dirname, '../uploads/profiles') });
});

// Routes
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/agreements', agreementRoutes);
app.use('/api/programs', require('./routes/programs'));
app.use('/api/negotiation', require('./routes/negotiation'));
app.use('/api/escalations', require('./routes/escalations'));

// Global Error Handler (MUST BE LAST)
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => console.log('Server is running on port', PORT));
}

module.exports = app;
