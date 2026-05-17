const express = require('express');
const prisma = require('../config/prisma'); // shared singleton — no extra connections
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createRequestSchema, directorReviewSchema } = require('../schemas/request');
const path = require('path');
const fs = require('fs');

const router = express.Router();
// uploads folder is at backend/uploads/ — resolve from backend/src/routes up 2 levels to backend/
const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

// Validation schema for creating a request is imported from /schemas/request.js

// GET /api/requests - Get requests based on role visibility
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  let requests;
  const userId = req.user.user_id;
  const role = req.user.role;

  let whereClause = {};

  if (role === 'client') {
    whereClause = { client_id: userId };
  } else if (role === 'program_manager') {
    whereClause = { program_manager_id: userId };
  } else if (role === 'staff') {
    whereClause = { staff_id: userId };
  }
  // Admin and Director see all requests, so whereClause remains {}

  requests = await prisma.training_requests.findMany({
    where: whereClause,
    include: {
      users_training_requests_client_idTousers: {
        select: { first_name: true, last_name: true, email: true }
      },
      request_approvals: {
        orderBy: { created_at: 'desc' },
        take: 1
      }
    },
    orderBy: { created_at: 'desc' }
  });

  res.json({ requests });
}));

// POST /api/requests - Create a new training request
router.post('/', authenticateToken, requireRoles(['client']), upload.single('attachment'), asyncHandler(async (req, res) => {
  // Parse body. Need to handle numbers since FormData sends everything as strings.
  const payload = {
    ...req.body,
    trainee_count: parseInt(req.body.trainee_count, 10),
  };

  const result = createRequestSchema.safeParse(payload);
  if (!result.success) {
    const errorMsg = result.error.issues ? result.error.issues.map(e => e.message).join(', ') : result.error.message;
    return res.status(400).json({ error: errorMsg || 'Validation error' });
  }
  const validatedData = result.data;
  
  // Get the file path if a file was uploaded
  const attachmentPath = req.file ? req.file.path : null;

  const newRequest = await prisma.training_requests.create({
    data: {
      ...validatedData,
      client_id: req.user.user_id,
      attachment_path: attachmentPath
    }
  });

  // Create initial approval step (Director Approval)
  await prisma.request_approvals.create({
    data: {
      request_id: newRequest.req_id,
      step: 'director_approval',
      status: 'pending'
    }
  });

  // Notify all Directors
  const directors = await prisma.users.findMany({
    where: { role: 'director', is_active: true }
  });

  if (directors.length > 0) {
    // Fetch current user details to get the name
    const currentUser = await prisma.users.findUnique({
      where: { user_id: req.user.user_id },
      select: { first_name: true, last_name: true }
    });

    const notificationData = directors.map(dir => ({
      user_id: dir.user_id,
      request_id: newRequest.req_id,
      title: 'New Training Request',
      message: `A new training request has been submitted by ${currentUser.first_name} ${currentUser.last_name} for ${validatedData.organization_name}.`
    }));

    await prisma.notifications.createMany({
      data: notificationData
    });
  }

  res.status(201).json({
    message: "Training request submitted successfully",
    request: newRequest
  });
}));

// GET /api/requests/:id/download - Securely download attachment
router.get('/:id/download', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const request = await prisma.training_requests.findUnique({
    where: { req_id: id }
  });

  if (!request || !request.attachment_path) {
    return res.status(404).json({ error: "Attachment not found" });
  }

  // Strict Role-Based Access Control
  const userRole = req.user.role;
  const userId = req.user.user_id;

  if (userRole === 'client' && request.client_id !== userId) {
    return res.status(403).json({ error: "Unauthorized access to this file" });
  }
  if (userRole === 'program_manager' && request.program_manager_id !== userId) {
    return res.status(403).json({ error: "Unauthorized: You are not assigned to this request" });
  }
  if (userRole === 'staff' && request.staff_id !== userId) {
    return res.status(403).json({ error: "Unauthorized: You are not assigned to this request" });
  }

  // Security: Extract only the filename to prevent directory traversal attacks
  const safeFilename = path.basename(request.attachment_path);
  const absolutePath = path.join(UPLOADS_DIR, safeFilename);

  // Verify resolved path stays inside the uploads directory
  if (!absolutePath.startsWith(UPLOADS_DIR)) {
    return res.status(403).json({ error: "Invalid file path detected" });
  }

  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ error: "File missing from server" });
  }

  res.download(absolutePath);
}));

// POST /api/requests/:id/director-review - Approve or Reject a request
router.post('/:id/director-review', authenticateToken, requireRoles(['director', 'admin']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  // Validate input with Zod schema
  const validated = directorReviewSchema.safeParse(req.body);
  if (!validated.success) {
    return res.status(400).json({ error: validated.error.errors.map(e => e.message).join(', ') });
  }
  const { action, rejection_reason, program_manager_id } = validated.data;
  const user_id = req.user.user_id;

  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: "Invalid action" });
  }

  if (action === 'reject' && !rejection_reason) {
    return res.status(400).json({ error: "Rejection reason is required" });
  }

  if (action === 'approve' && !program_manager_id) {
    return res.status(400).json({ error: "Program Manager ID is required for approval" });
  }

  // 1. Find the pending director approval step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { request_id: id, step: 'director_approval', status: 'pending' }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not pending director approval" });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: id } });

  if (action === 'approve') {
    // Verify PM exists
    const pm = await prisma.users.findUnique({ where: { user_id: program_manager_id } });
    if (!pm || pm.role !== 'program_manager') {
      return res.status(400).json({ error: "Invalid Program Manager selected" });
    }

    // Execute approval logic inside a Transaction to ensure database integrity
    await prisma.$transaction(async (tx) => {
      // 2a. Update step to Approved
      await tx.request_approvals.update({
        where: { approval_id: approvalStep.approval_id },
        data: { status: 'approved', approved_by: user_id, approved_at: new Date() }
      });

      // Update main request to store the assigned PM
      await tx.training_requests.update({
        where: { req_id: id },
        data: { program_manager_id, director_id: user_id }
      });

      // Create next step: Program Manager Assignment
      await tx.request_approvals.create({
        data: { 
          request_id: id, 
          step: 'program_manager_assignment', 
          status: 'pending',
          assigned_to: program_manager_id
        }
      });

      // Notify Client
      await tx.notifications.create({
        data: {
          user_id: request.client_id,
          request_id: id,
          title: 'Request Approved',
          message: `Your training request for ${request.organization_name} has been approved by the Director.`
        }
      });

      // Notify Program Manager
      await tx.notifications.create({
        data: {
          user_id: program_manager_id,
          request_id: id,
          title: 'New Request Assigned',
          message: `You have been assigned to handle a new training request for ${request.organization_name}.`
        }
      });
    });

    return res.json({ message: "Request approved and assigned to Program Manager" });

  } else {
    // Execute rejection logic inside a Transaction
    await prisma.$transaction(async (tx) => {
      // 2b. Update step to Rejected
      await tx.request_approvals.update({
        where: { approval_id: approvalStep.approval_id },
        data: { status: 'rejected', approved_by: user_id, approved_at: new Date() }
      });

      // Update main request with rejection reason
      await tx.training_requests.update({
        where: { req_id: id },
        data: { rejection_reason, decision_submitted_at: new Date() }
      });

      // Notify Client
      await tx.notifications.create({
        data: {
          user_id: request.client_id,
          request_id: id,
          title: 'Request Rejected',
          message: `Your training request for ${request.organization_name} was rejected. Reason: ${rejection_reason}`
        }
      });
    });

    return res.json({ message: "Request rejected" });
  }
}));

// POST /api/requests/:id/pm-assign - Assign Staff to a request
router.post('/:id/pm-assign', authenticateToken, requireRoles(['program_manager', 'admin']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { staff_id } = req.body;
  const user_id = req.user.user_id;

  if (!staff_id) {
    return res.status(400).json({ error: "Staff ID is required for assignment" });
  }

  // Find the pending pm assignment step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { request_id: id, step: 'program_manager_assignment', status: 'pending' }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not pending Program Manager assignment" });
  }

  // Verify Staff exists
  const staff = await prisma.users.findUnique({ where: { user_id: staff_id } });
  if (!staff || staff.role !== 'staff') {
    return res.status(400).json({ error: "Invalid Staff member selected" });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: id } });

  await prisma.$transaction(async (tx) => {
    // 1. Update PM assignment step to Approved
    await tx.request_approvals.update({
      where: { approval_id: approvalStep.approval_id },
      data: { status: 'approved', approved_by: user_id, approved_at: new Date() }
    });

    // 2. Update main request to store assigned staff
    await tx.training_requests.update({
      where: { req_id: id },
      data: { staff_id }
    });

    // 3. Create next step: Staff Negotiation / Client Agreement
    await tx.request_approvals.create({
      data: { 
        request_id: id, 
        step: 'staff_client_agreement', 
        status: 'pending',
        assigned_to: staff_id
      }
    });

    // Notify Client
    await tx.notifications.create({
      data: {
        user_id: request.client_id,
        request_id: id,
        title: 'Staff Assigned',
        message: `Your training request for ${request.organization_name} has been assigned to a staff member. Negotiation is now active.`
      }
    });

    // Notify Staff
    await tx.notifications.create({
      data: {
        user_id: staff_id,
        request_id: id,
        title: 'New Client Negotiation',
        message: `You have been assigned to handle negotiations for ${request.organization_name}.`
      }
    });
  });

  return res.json({ message: "Staff assigned and negotiation activated" });
}));

// POST /api/requests/:id/pm-final - Final PM Approval
router.post('/:id/pm-final', authenticateToken, requireRoles(['program_manager', 'admin']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.user_id;

  // Find the pending final approval step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { request_id: id, step: 'program_manager_final_approval', status: 'pending' }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not pending final PM approval" });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: id } });

  await prisma.$transaction(async (tx) => {
    // 1. Update PM final step to Approved
    await tx.request_approvals.update({
      where: { approval_id: approvalStep.approval_id },
      data: { status: 'approved', approved_by: user_id, approved_at: new Date() }
    });

    // No further steps to create. The journey is complete.

    // Notify Client
    await tx.notifications.create({
      data: {
        user_id: request.client_id,
        request_id: id,
        title: 'Program Successfully Approved!',
        message: `Your training request for ${request.organization_name} has received final clearance. The program is now active.`
      }
    });
  });

  return res.json({ message: "Final clearance granted. Program is successful." });
}));

module.exports = router;
