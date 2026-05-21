const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');

const router = express.Router();

// GET /api/programs - Fetch all active predefined training programs
router.get('/', asyncHandler(async (req, res) => {
  const programs = await prisma.predefined_programs.findMany({
    where: { is_active: true },
    orderBy: { title: 'asc' }
  });

  res.json({ programs });
}));

module.exports = router;
