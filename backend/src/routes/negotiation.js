const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');

const { requireRequestAccess, canAccessRequest } = require('../middleware/request_access');

const router = express.Router();

// GET /api/negotiation/:requestId/milestones
router.get('/:requestId/milestones', authenticateToken, requireRequestAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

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

  const updatedMilestone = await prisma.$transaction(async (tx) => {
    const milestone = await tx.negotiation_milestones.findUnique({
      where: { milestone_id: milestoneId },
      include: { training_requests: { select: { staff_id: true } } }
    });

    if (!milestone) {
      throw Object.assign(new Error('Milestone not found'), { status: 404 });
    }

    if (!canAccessRequest(req.user, milestone.training_requests)) throw Object.assign(new Error('Unauthorized'), { status: 403 });
    if (!['pending', 'agreed', 'needs_revision'].includes(status)) throw Object.assign(new Error('Invalid milestone status'), { status: 400 });

    // Fetch all milestones for this request to check dependencies
    const allMilestones = await tx.negotiation_milestones.findMany({
      where: { request_id: milestone.request_id }
    });


    if (status === 'agreed' && milestone.title === 'Contract Sign-off') {
      const scheduleMilestone = allMilestones.find(m => m.title === 'Logistics & Schedule');
      if (scheduleMilestone && scheduleMilestone.status !== 'agreed') {
        throw Object.assign(new Error('You must agree on Logistics & Schedule before approving Contract Sign-off.'), { status: 400 });
      }
    }

    if (status !== 'agreed' && milestone.title === 'Logistics & Schedule') {
      const signoffMilestone = allMilestones.find(m => m.title === 'Contract Sign-off');
      if (signoffMilestone && signoffMilestone.status === 'agreed') {
        throw Object.assign(new Error('You cannot revert Logistics & Schedule to pending while Contract Sign-off is agreed.'), { status: 400 });
      }
    }

    return tx.negotiation_milestones.update({
      where: { milestone_id: milestoneId },
      data: { status, updated_at: new Date() }
    });
  }, { isolationLevel: 'Serializable' });

  res.json({ message: "Milestone updated", milestone: updatedMilestone });
}));

module.exports = router;
