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

// GET /api/programs/stats - Public stats for the landing page (no auth needed)
router.get('/stats', asyncHandler(async (req, res) => {
  const [programCount, acceptedCount] = await Promise.all([
    prisma.predefined_programs.count({ where: { is_active: true } }),
    prisma.request_approvals.count({
      where: { step: 'program_manager_final_approval', status: 'approved' }
    })
  ]);

  res.json({ programCount, acceptedCount });
}));

module.exports = router;
