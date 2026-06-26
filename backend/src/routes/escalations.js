const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/escalations/pending - Get escalations pending for PM or Director
router.get('/pending', authenticateToken, requireRoles(['program_manager', 'director', 'admin']), asyncHandler(async (req, res) => {
  const role = req.user.role;
  let whereClause = {};

  if (role === 'program_manager') {
    whereClause = { status: 'pending_pm' };
  } else if (role === 'director') {
    whereClause = { status: 'pending_director' };
  }

  const escalations = await prisma.escalations.findMany({
    where: whereClause,
    include: {
      training_requests: true,
      users: {
        select: { first_name: true, last_name: true }
      }
    },
    orderBy: { created_at: 'desc' }
  });

  res.json({ escalations });
}));

// -----------------------------------------------------------------------
// [OLD WORKFLOW - COMMENTED OUT] Staff used to escalate rejection to PM first.
// The PM could then escalate to Director, who would make the final call.
// This flow is now replaced by: Staff rejects directly → client is notified.
// -----------------------------------------------------------------------
// router.post('/:requestId/initiate', authenticateToken, requireRoles(['staff', 'admin']), asyncHandler(async (req, res) => {
//   const { requestId } = req.params;
//   const { reason } = req.body;
//   const userId = req.user.user_id;
//   if (!reason) return res.status(400).json({ error: "Rejection reason/comment is required." });
//   const escalation = await prisma.escalations.create({
//     data: { request_id: requestId, initiated_by: userId, reason, status: 'pending_pm' }
//   });
//   const request = await prisma.training_requests.findUnique({ where: { req_id: requestId } });
//   if (request.program_manager_id) {
//     await prisma.notifications.create({
//       data: { user_id: request.program_manager_id, request_id: requestId,
//         title: 'Rejection Escalation', message: `Staff has initiated a rejection for request #${requestId}. Please review.` }
//     });
//   }
//   res.status(201).json({ message: "Escalated to Program Manager successfully", escalation });
// }));
// -----------------------------------------------------------------------

// POST /api/escalations/:requestId/direct-reject
// NEW: Staff can reject a request directly. No PM or Director approval needed.
// The client is notified immediately with the rejection reason.
router.post('/:requestId/direct-reject', authenticateToken, requireRoles(['staff', 'admin']), asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { reason } = req.body;

  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: "A rejection reason is required." });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: requestId } });
  if (!request) return res.status(404).json({ error: "Request not found." });

  await prisma.$transaction(async (tx) => {
    // 1. Save rejection reason on the request and mark decision time
    await tx.training_requests.update({
      where: { req_id: requestId },
      data: { rejection_reason: reason.trim(), decision_submitted_at: new Date() }
    });

    // 2. Mark the active approval step as rejected
    const activeStep = await tx.request_approvals.findFirst({
      where: { request_id: requestId, status: 'pending' }
    });
    if (activeStep) {
      await tx.request_approvals.update({
        where: { approval_id: activeStep.approval_id },
        data: { status: 'rejected', approved_at: new Date(), comments: reason.trim() }
      });
    }

    // 3. Notify the client immediately
    await tx.notifications.create({
      data: {
        user_id: request.client_id,
        request_id: requestId,
        title: 'Training Request Declined',
        message: `Your training request has been declined by the assigned staff. Reason: ${reason.trim()}`
      }
    });
  });

  res.json({ message: "Request rejected and client notified." });
}));

// POST /api/escalations/:escalationId/pm-review
router.post('/:escalationId/pm-review', authenticateToken, requireRoles(['program_manager', 'admin']), asyncHandler(async (req, res) => {
  const { escalationId } = req.params;
  const { action, pm_comment } = req.body; // 'escalate', 'return'

  if (!['escalate', 'return'].includes(action)) {
    return res.status(400).json({ error: "Invalid action" });
  }

  const escalation = await prisma.escalations.findUnique({
    where: { escalation_id: escalationId },
    include: { training_requests: true }
  });

  if (!escalation || escalation.status !== 'pending_pm') {
    return res.status(400).json({ error: "Invalid escalation record" });
  }

  if (action === 'escalate') {
    await prisma.escalations.update({
      where: { escalation_id: escalationId },
      data: { status: 'pending_director', pm_comment, updated_at: new Date() }
    });

    // Notify Director
    if (escalation.training_requests.director_id) {
      await prisma.notifications.create({
        data: {
          user_id: escalation.training_requests.director_id,
          request_id: escalation.request_id,
          title: 'Rejection Escalation to Director',
          message: `The Program Manager has escalated a rejection for review.`
        }
      });
    }

    res.json({ message: "Escalated to Director" });
  } else {
    // Returned to staff
    await prisma.escalations.update({
      where: { escalation_id: escalationId },
      data: { status: 'returned', pm_comment, updated_at: new Date() }
    });

    // Notify Staff
    await prisma.notifications.create({
      data: {
        user_id: escalation.initiated_by,
        request_id: escalation.request_id,
        title: 'Rejection Declined by PM',
        message: `The PM has declined your rejection and requested you to continue negotiations. Comment: ${pm_comment}`
      }
    });

    res.json({ message: "Returned to Staff for further negotiation" });
  }
}));

// POST /api/escalations/:escalationId/director-review
router.post('/:escalationId/director-review', authenticateToken, requireRoles(['director', 'admin']), asyncHandler(async (req, res) => {
  const { escalationId } = req.params;
  const { action, director_comment } = req.body; // 'approve', 'return'

  if (!['approve', 'return'].includes(action)) {
    return res.status(400).json({ error: "Invalid action" });
  }

  const escalation = await prisma.escalations.findUnique({
    where: { escalation_id: escalationId },
    include: { training_requests: true }
  });

  if (!escalation || escalation.status !== 'pending_director') {
    return res.status(400).json({ error: "Invalid escalation record" });
  }

  if (action === 'approve') {
    await prisma.$transaction(async (tx) => {
      // 1. Mark escalation as rejected (finalized)
      await tx.escalations.update({
        where: { escalation_id: escalationId },
        data: { status: 'rejected', director_comment, updated_at: new Date() }
      });

      // 2. Reject the actual request
      await tx.training_requests.update({
        where: { req_id: escalation.request_id },
        data: { rejection_reason: director_comment || escalation.reason, decision_submitted_at: new Date() }
      });

      // 3. Mark the active approval step as rejected
      const activeStep = await tx.request_approvals.findFirst({
        where: { request_id: escalation.request_id, status: 'pending' }
      });
      if (activeStep) {
        await tx.request_approvals.update({
          where: { approval_id: activeStep.approval_id },
          data: { status: 'rejected', approved_at: new Date(), comments: director_comment }
        });
      }

      // 4. Notify Client
      await tx.notifications.create({
        data: {
          user_id: escalation.training_requests.client_id,
          request_id: escalation.request_id,
          title: 'Request Declined',
          message: `Your training request was declined. Reason: ${director_comment || escalation.reason}`
        }
      });
    });

    res.json({ message: "Rejection Approved. Client notified." });
  } else {
    // Return back to Staff through PM
    await prisma.escalations.update({
      where: { escalation_id: escalationId },
      data: { status: 'returned', director_comment, updated_at: new Date() }
    });

    // Notify PM
    if (escalation.training_requests.program_manager_id) {
      await prisma.notifications.create({
        data: {
          user_id: escalation.training_requests.program_manager_id,
          request_id: escalation.request_id,
          title: 'Director Declined Rejection',
          message: `The Director says "No, talk". Please coordinate with your staff to resume negotiations. Comment: ${director_comment}`
        }
      });
    }

    // Notify Staff
    await prisma.notifications.create({
      data: {
        user_id: escalation.initiated_by,
        request_id: escalation.request_id,
        title: 'Director Declined Rejection',
        message: `The Director has instructed you to resume negotiations. Comment: ${director_comment}`
      }
    });

    res.json({ message: "Rejection declined. Sent back to staff to continue negotiations." });
  }
}));

module.exports = router;
