const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const upload = require('../middleware/upload'); // Default upload middleware handles pdf/doc

const router = express.Router();

// POST /api/agreements/:requestId/submit-clearance - Staff submits final proposal to PM
router.post('/:requestId/submit-clearance', authenticateToken, requireRoles(['staff', 'admin']), upload.single('final_document'), asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { staff_message } = req.body;
  const userId = req.user.user_id;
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

  const request = await prisma.training_requests.findUnique({ where: { req_id: requestId } });

  if (request.staff_id !== userId && req.user.role !== 'admin') {
    return res.status(403).json({ error: "Unauthorized: You are not the assigned staff." });
  }

  await prisma.$transaction(async (tx) => {
    // 1. Upsert the agreement document, store path, mark staff confirmed
    await tx.agreement_documents.upsert({
      where: { request_id: requestId },
      create: {
        request_id: requestId,
        status: 'pending_signature', // Or 'submitted_to_pm' - we'll keep existing enum logic
        reference_number: `AGR-${requestId.split('-')[0].toUpperCase()}`,
        final_document_path: file.path,
        staff_confirmed: true,
        staff_confirmed_at: new Date()
      },
      update: {
        final_document_path: file.path,
        staff_confirmed: true,
        staff_confirmed_at: new Date(),
        status: 'pending_signature'
      }
    });

    // 2. Mark staff_client_agreement step as approved
    await tx.request_approvals.update({
      where: { approval_id: approvalStep.approval_id },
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

    // 4. Notify PM
    await tx.notifications.create({
      data: {
        user_id: request.program_manager_id,
        request_id: requestId,
        title: 'Review Final Proposal',
        message: `The staff member has submitted a final proposal for ${request.organization_name}. Awaiting your clearance.`
      }
    });

    // 5. Notify Directors
    const directors = await tx.users.findMany({
      where: { role: 'director' }
    });

    for (const director of directors) {
      await tx.notifications.create({
        data: {
          user_id: director.user_id,
          request_id: requestId,
          title: 'Review Final Proposal',
          message: `The staff member has submitted a final proposal for ${request.organization_name}. Awaiting PM and Director clearance.`
        }
      });
    }
  });

  return res.json({ message: "Final proposal submitted for clearance to PM and Director." });
}));

// GET /api/agreements/:requestId - Get agreement status
router.get('/:requestId', authenticateToken, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const agreement = await prisma.agreement_documents.findUnique({
    where: { request_id: requestId }
  });
  res.json({ agreement });
}));

// GET /api/agreements/:requestId/download - Download the final agreement document
router.get('/:requestId/download', authenticateToken, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const path = require('path');
  const fs = require('fs');

  const agreement = await prisma.agreement_documents.findUnique({
    where: { request_id: requestId }
  });

  if (!agreement || !agreement.final_document_path) {
    return res.status(404).json({ error: "Final agreement document not found" });
  }

  // Verify access: client, staff, PM, director, or admin
  const request = await prisma.training_requests.findUnique({ where: { req_id: requestId } });
  const userRole = req.user.role;
  const userId = req.user.user_id;

  if (userRole === 'client' && request.client_id !== userId) {
    return res.status(403).json({ error: "Unauthorized" });
  }
  if (userRole === 'staff' && request.staff_id !== userId) {
    return res.status(403).json({ error: "Unauthorized" });
  }

  const absolutePath = path.resolve(agreement.final_document_path);
  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ error: "File not found on server" });
  }

  const safeFilename = path.basename(absolutePath);

  if (req.query.download === '1') {
    res.download(absolutePath, safeFilename);
  } else {
    const ext = safeFilename.toLowerCase();
    let contentType = 'application/octet-stream';
    if (ext.endsWith('.pdf')) contentType = 'application/pdf';
    else if (ext.endsWith('.doc') || ext.endsWith('.docx')) contentType = 'application/msword';
    else if (ext.endsWith('.xls') || ext.endsWith('.xlsx')) contentType = 'application/vnd.ms-excel';
    else if (ext.endsWith('.ppt') || ext.endsWith('.pptx')) contentType = 'application/vnd.ms-powerpoint';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
    res.sendFile(absolutePath, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${safeFilename}"`
      }
    });
  }
}));

module.exports = router;

