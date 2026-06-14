const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');

const router = express.Router();

// POST /api/agreements/:requestId/propose - Propose a draft agreement (Staff only)
router.post('/:requestId/propose', authenticateToken, requireRoles(['staff', 'admin']), asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const userId = req.user.user_id;

  // 1. Verify Request is at staff_client_agreement step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { request_id: requestId, step: 'staff_client_agreement', status: 'pending' }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not currently in negotiation phase." });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: requestId } });

  if (request.staff_id !== userId && req.user.role !== 'admin') {
    return res.status(403).json({ error: "Unauthorized: You are not the assigned staff." });
  }

  await prisma.$transaction(async (tx) => {
    // Upsert the agreement document record
    await tx.agreement_documents.upsert({
      where: { request_id: requestId },
      create: {
        request_id: requestId,
        status: 'pending_signature',
        reference_number: `AGR-${requestId.split('-')[0].toUpperCase()}`
      },
      update: {
        status: 'pending_signature'
      }
    });

    // Notify Client
    await tx.notifications.create({
      data: {
        user_id: request.client_id,
        request_id: requestId,
        title: 'Draft Agreement Proposed',
        message: `Your assigned staff member has proposed a final agreement. Please review and sign.`
      }
    });
  });

  return res.json({ message: "Draft agreement proposed successfully." });
}));

// POST /api/agreements/:requestId/sign - Sign the agreement
router.post('/:requestId/sign', authenticateToken, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { staff_message } = req.body || {};
  const userId = req.user.user_id;
  const role = req.user.role;

  const agreement = await prisma.agreement_documents.findUnique({
    where: { request_id: requestId }
  });

  if (!agreement || agreement.status !== 'pending_signature') {
    return res.status(400).json({ error: "No agreement pending signature." });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: requestId } });

  await prisma.$transaction(async (tx) => {
    let updateData = {};

    if (role === 'client' && request.client_id === userId) {
      updateData = { client_confirmed: true, client_confirmed_at: new Date() };
    } else if (role === 'staff' && request.staff_id === userId) {
      updateData = { staff_confirmed: true, staff_confirmed_at: new Date() };
    } else {
      throw new Error("Unauthorized to sign this agreement.");
    }

    const updatedAgreement = await tx.agreement_documents.update({
      where: { request_id: requestId },
      data: updateData
    });

    // If both have signed, move to Final PM Approval
    if (updatedAgreement.client_confirmed && updatedAgreement.staff_confirmed) {
      await tx.agreement_documents.update({
        where: { request_id: requestId },
        data: { status: 'signed' }
      });

      // Update current step
      const approvalStep = await tx.request_approvals.findFirst({
        where: { request_id: requestId, step: 'staff_client_agreement', status: 'pending' }
      });

      if (approvalStep) {
        await tx.request_approvals.update({
          where: { approval_id: approvalStep.approval_id },
          data: { status: 'approved', approved_at: new Date() }
        });
      }

      // Create PM Final Approval step
      await tx.request_approvals.create({
        data: {
          request_id: requestId,
          step: 'program_manager_final_approval',
          status: 'pending',
          assigned_to: request.program_manager_id,
          comments: staff_message || null
        }
      });

      // Notify PM
      await tx.notifications.create({
        data: {
          user_id: request.program_manager_id,
          request_id: requestId,
          title: 'Agreement Signed',
          message: `The client and staff have signed the agreement for ${request.organization_name}. Awaiting your final clearance.`
        }
      });
    }
  });

  return res.json({ message: "Agreement signed successfully." });
}));

// GET /api/agreements/:requestId - Get agreement status
router.get('/:requestId', authenticateToken, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const agreement = await prisma.agreement_documents.findUnique({
    where: { request_id: requestId }
  });
  res.json({ agreement });
}));

module.exports = router;
