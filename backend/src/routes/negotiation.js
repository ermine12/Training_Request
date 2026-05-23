const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/negotiation/:requestId/milestones
router.get('/:requestId/milestones', authenticateToken, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  // Ensure request exists and user has access
  const request = await prisma.training_requests.findUnique({
    where: { req_id: requestId }
  });

  if (!request) {
    return res.status(404).json({ error: "Request not found" });
  }

  // Fetch milestones
  const milestones = await prisma.negotiation_milestones.findMany({
    where: { request_id: requestId },
    orderBy: { order: 'asc' }
  });

  res.json({ milestones });
}));

// PUT /api/negotiation/milestones/:milestoneId
router.put('/milestones/:milestoneId', authenticateToken, requireRoles(['staff', 'admin']), asyncHandler(async (req, res) => {
  const { milestoneId } = req.params;
  const { status } = req.body; // e.g., 'pending', 'agreed', 'needs_revision'

  const milestone = await prisma.negotiation_milestones.findUnique({
    where: { milestone_id: milestoneId }
  });

  if (!milestone) {
    return res.status(404).json({ error: "Milestone not found" });
  }

  const updatedMilestone = await prisma.negotiation_milestones.update({
    where: { milestone_id: milestoneId },
    data: { status, updated_at: new Date() }
  });

  res.json({ message: "Milestone updated", milestone: updatedMilestone });
}));

module.exports = router;
