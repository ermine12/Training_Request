const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const upload = require('../middleware/upload'); // Default upload middleware handles pdf/doc

const { requireRequestAccess } = require('../middleware/request_access');

const { cleanRejectedUpload } = require('../middleware/upload');
const router = express.Router();

// POST /api/agreements/:requestId/submit-clearance - Staff submits final proposal to PM
router.post('/:requestId/submit-clearance', authenticateToken, requireRoles(['staff', 'admin']), requireRequestAccess, cleanRejectedUpload, upload.single('final_document'), asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { staff_message } = req.body;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "Final proposal document is required." });
  }

  // 1. Verify Request is at staff_client_agreement step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { request_id: requestId, step: 'staff_client_agreement', status: 'pending' }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not currently in the drafting phase." });
  }

  const request = req.trainingRequest;

  await prisma.$transaction(async (tx) => {
    // 1. Upsert the agreement document, store path, mark staff confirmed
    await tx.agreement_documents.upsert({
      where: { request_id: requestId },
      create: {
        request_id: requestId,
        status: 'pending_signature', // Or 'submitted_to_pm' - we'll keep existing enum logic
        reference_number: `AGR-${requestId.split('-')[0].toUpperCase()}`,
        final_document_path: file.filename,
        staff_confirmed: true,
        staff_confirmed_at: new Date()
      },
      update: {
        final_document_path: file.filename,
        staff_confirmed: true,
        staff_confirmed_at: new Date(),
        status: 'pending_signature'
      }
    });

    // 2. Mark staff_client_agreement step as approved
    await tx.request_approvals.update({
      where: { approval_id: approvalStep.approval_id, status: 'pending' },
      data: { status: 'approved', approved_at: new Date() }
    });

    // 3. Move to PM/Director final approval
    // We send to PM by default. If director_id exists and needs it, we could route there, but standard is PM.
    await tx.request_approvals.create({
      data: {
        request_id: requestId,
        step: 'program_manager_final_approval',
        status: 'pending',
        assigned_to: request.program_manager_id,
        comments: staff_message || null
      }
    });

    const directors = await tx.users.findMany({ where: { role: 'director', is_active: true }, select: { user_id: true } });
    const recipients = new Set(directors.map(user => user.user_id));
    if (request.program_manager_id) recipients.add(request.program_manager_id);
    if (recipients.size) await tx.notifications.createMany({
      data: Array.from(recipients, user_id => ({
        user_id, request_id: requestId, title: 'Review Final Proposal',
        message: 'The assigned staff member has submitted a final proposal for review.'
      }))
    });
  });

  return res.json({ message: "Final proposal submitted for clearance to PM and Director." });
}));

// GET /api/agreements/:requestId - Get agreement status
router.get('/:requestId', authenticateToken, requireRequestAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const agreement = await prisma.agreement_documents.findUnique({
    where: { request_id: requestId }
  });
  if (agreement?.final_document_path) {
    agreement.final_document_path = req.user.role === 'client' && !agreement.program_manager_approved && !agreement.client_confirmed
      ? null : require('node:path').win32.basename(agreement.final_document_path);
  }
  res.json({ agreement });
}));

// GET /api/agreements/:requestId/download - Download the final agreement document
router.get('/:requestId/download', authenticateToken, requireRequestAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const path = require('path');
  const fs = require('fs');

  const agreement = await prisma.agreement_documents.findUnique({
    where: { request_id: requestId }
  });

  if (!agreement || !agreement.final_document_path) {
    return res.status(404).json({ error: "Final agreement document not found" });
  }

  if (req.user.role === 'client' && !agreement.program_manager_approved && !agreement.client_confirmed) {
    return res.status(403).json({ error: 'The final proposal is awaiting clearance.' });
  }
  const safeFilename = path.win32.basename(agreement.final_document_path);
  const absolutePath = path.join(__dirname, '../../uploads', safeFilename);
  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ error: "File not found on server" });
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.download(absolutePath, safeFilename);
}));

module.exports = router;

