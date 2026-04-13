const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 1. Health check
app.get('/ping', (req, res) => {
  res.json({ status: 'ok' });
});

// Auth Routes (Register, Login, Me)
app.use('/api', authRoutes);

// Admin Routes (Create users)
app.use('/api/admin', adminRoutes);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
