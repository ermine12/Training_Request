const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const requestsRoutes = require('./routes/requests');
const notificationRoutes = require('./routes/notifications');
const chatRoutes = require('./routes/chat');
const agreementRoutes = require('./routes/agreements');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json({limit:"10mb"}));
app.use(express.urlencoded({ extended: true, limit:"10mb" }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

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

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
