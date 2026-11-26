const express = require('express');
const prisma = require('../config/prisma'); // shared singleton — no extra connections
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createRequestSchema } = require('../schemas/request');
const path = require('path');
const fs = require('fs');

const { requireRequestAccess } = require('../middleware/request_access');

const { cleanRejectedUpload } = require('../middleware/upload');
const router = express.Router();
// uploads folder is at backend/uploads/ — resolve from backend/src/routes up 2 levels to backend/
const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

// Validation schema for creating a request is imported from /schemas/request.js

// GET /api/requests - Get requests based on role visibility
router.get(['/', '/:id'], authenticateToken, asyncHandler(async (req, res) => {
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

  if (req.params.id) whereClause.req_id = req.params.id;
  requests = await prisma.training_requests.findMany({
    where: whereClause,
    select: {
      req_id: true,
      organization_name: true,
      training_field: true,
      training_duration: true,
      trainee_count: true,
      training_goal: true,
      expected_information: true,
      ceo_name: true,
      rejection_reason: true,
      staff_id: true,
      program_manager_id: true,
      director_id: true,
      client_id: true,
      attachment_path: true,
      proposed_training_date: true,
      proposed_end_date: true,
      training_place: true,
      tea_break: true,
      created_at: true,
      users_training_requests_client_idTousers: {
        select: { first_name: true, last_name: true, email: true }
      },
      request_approvals: {
        orderBy: { created_at: 'desc' },
        take: 1
      },
      agreement_documents: {
        select: {
          doc_id: true,
          status: true,
          client_confirmed: true,
          staff_confirmed: true,
          reference_number: true,
          final_document_path: true,
          program_manager_approved: true,
          created_at: true
        }
      },
      notifications: {
        where: {
          OR: [
            { title: { startsWith: '📅 Meeting Invitation' } },
            { title: { startsWith: '💬 New Message from' } }
          ]
        },
        orderBy: { created_at: 'desc' }
      }
    },
    orderBy: { created_at: 'desc' }
  });

  for (const request of requests) {
    if (request.tea_break === 'ssig') request.tea_break = 'SSIG';
    if (request.tea_break === 'client') request.tea_break = 'Them';
    if (request.attachment_path) request.attachment_path = path.win32.basename(request.attachment_path);
    if (request.agreement_documents?.final_document_path) {
      const agreement = request.agreement_documents;
      agreement.final_document_path = role === 'client' && !agreement.program_manager_approved && !agreement.client_confirmed
        ? null : path.win32.basename(agreement.final_document_path);
    }
  }
  if (req.params.id) return requests.length ? res.json({ request: requests[0] }) : res.status(404).json({ error: 'Request not found' });
  res.json({ requests });
}));

// POST /api/requests - Create a new training request
router.post('/', authenticateToken, requireRoles(['client']), cleanRejectedUpload, upload.single('attachment'), asyncHandler(async (req, res) => {
  // Parse body. Need to handle numbers since FormData sends everything as strings.
  const payload = {
    ...req.body,
    trainee_count: Number(req.body.trainee_count),
  };

  const result = createRequestSchema.safeParse(payload);
  if (!result.success) {
    const errorMsg = result.error.issues ? result.error.issues.map(e => e.message).join(', ') : result.error.message;
    return res.status(400).json({ error: errorMsg || 'Validation error' });
  }
  const validatedData = result.data;
  
  const isCustomRequest = !validatedData.predefined_program_id;
  
  if (isCustomRequest && !req.file) {
    return res.status(400).json({ error: 'Proposal attachment document is strictly required for custom requests.' });
  }
  
  const attachmentPath = req.file ? req.file.filename : null;

  const [pm, director] = await Promise.all(['program_manager', 'director'].map(role =>
    prisma.users.findFirst({ where: { role, is_active: true }, select: { user_id: true }, orderBy: { created_at: 'asc' } })
  ));
  if (validatedData.predefined_program_id) {
    const program = await prisma.predefined_programs.findFirst({
      where: { id: validatedData.predefined_program_id, is_active: true }, select: { id: true }
    });
    if (!program) return res.status(400).json({ error: 'This program is no longer available.' });
  }
  const message = `A new training request has been submitted by ${req.user.first_name} ${req.user.last_name}.`;
  const newRequest = await prisma.training_requests.create({
    data: {
      ...validatedData,
      client_id: req.user.user_id,
      director_id: director?.user_id,
      program_manager_id: pm?.user_id,
      attachment_path: attachmentPath,
      request_approvals: { create: { step: 'director_approval', status: 'pending' } },
      notifications: { create: [director, pm].filter(Boolean).map(user => ({
        user_id: user.user_id, title: 'New Training Request', message
      })) }
    }
  });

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
  const safeFilename = path.win32.basename(request.attachment_path);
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

// POST /api/requests/:id/director-review - Approve or Reject a request (By Director OR PM)
router.post('/:id/director-review', authenticateToken, requireRoles(['director', 'program_manager', 'admin']), requireRequestAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, rejection_reason } = req.body;
  const user_id = req.user.user_id;

  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: "Invalid action" });
  }

  if (action === 'reject' && !rejection_reason) {
    return res.status(400).json({ error: "Rejection reason is required" });
  }

  // 1. Find the pending initial approval or staff assignment step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { 
      request_id: id, 
      status: 'pending',
      step: 'director_approval'
    }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not pending initial review" });
  }

  const request = req.trainingRequest;

  if (action === 'approve') {
    // Execute approval logic inside a Transaction to ensure database integrity
    await prisma.$transaction(async (tx) => {
      // 2a. Update step to Approved
      await tx.request_approvals.update({
        where: { approval_id: approvalStep.approval_id, status: 'pending' },
        data: { status: 'approved', approved_by: user_id, approved_at: new Date() }
      });

      // Create next step: Staff Assignment (since PM is already assigned)
      await tx.request_approvals.create({
        data: { 
          request_id: id, 
          step: 'staff_assignment', 
          status: 'pending',
          assigned_to: request.program_manager_id
        }
      });

      // Notify Client
      await tx.notifications.create({
        data: {
          user_id: request.client_id,
          request_id: id,
          title: 'Request Approved',
          message: `Your training request for ${request.organization_name} has been reviewed and approved.`
        }
      });

      // Notify Program Manager if Director approved, or vice versa
      if (req.user.role === 'director' && request.program_manager_id) {
        await tx.notifications.create({
          data: {
            user_id: request.program_manager_id,
            request_id: id,
            title: 'Request Approved by Director',
            message: `The request for ${request.organization_name} has been approved. Please assign a staff member.`
          }
        });
      } else if (req.user.role === 'program_manager' && request.director_id) {
        await tx.notifications.create({
          data: {
            user_id: request.director_id,
            request_id: id,
            title: 'Request Approved by PM',
            message: `The request for ${request.organization_name} has been approved by the Program Manager.`
          }
        });
      }
    });

    return res.json({ message: "Request approved and moved to staff assignment" });

  } else {
    // Execute rejection logic inside a Transaction
    await prisma.$transaction(async (tx) => {
      // 2b. Update step to Rejected
      await tx.request_approvals.update({
        where: { approval_id: approvalStep.approval_id, status: 'pending' },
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

// POST /api/requests/:id/pm-assign - Assign Staff to a request (By PM or Director)
router.post('/:id/pm-assign', authenticateToken, requireRoles(['program_manager', 'director', 'admin']), requireRequestAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { staff_id } = req.body;
  const user_id = req.user.user_id;

  if (!staff_id) {
    return res.status(400).json({ error: "Staff ID is required for assignment" });
  }

  // Find the pending assignment step (could be either director_approval initial state or staff_assignment state)
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { 
      request_id: id, 
      status: 'pending',
      step: { in: ['staff_assignment', 'director_approval'] }
    }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not pending Staff assignment or initial review" });
  }

  // Verify Staff exists
  const staff = await prisma.users.findUnique({ where: { user_id: staff_id } });
  if (!staff || !staff.is_active || staff.role !== 'staff') {
    return res.status(400).json({ error: "Invalid Staff member selected" });
  }

  const request = req.trainingRequest;

  await prisma.$transaction(async (tx) => {
    // 1. Update assignment step to Approved
    await tx.request_approvals.update({
      where: { approval_id: approvalStep.approval_id, status: 'pending' },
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

    // 4. Seed default milestones for the vertical stepper
    await tx.negotiation_milestones.createMany({
      data: [
        { request_id: id, title: 'Budget & Financial Agreement', order: 1 },
        { request_id: id, title: 'Curriculum & Syllabus', order: 2 },
        { request_id: id, title: 'Logistics & Schedule', order: 3 },
        { request_id: id, title: 'Contract Sign-off', order: 4 }
      ]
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

// POST /api/requests/:id/pm-final - Final PM/Director Approval
router.post('/:id/pm-final', authenticateToken, requireRoles(['director', 'program_manager', 'admin']), requireRequestAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action = 'approve', rejection_reason } = req.body;
  const user_id = req.user.user_id;

  if (!['approve', 'reject'].includes(action) || (action === 'reject' && !rejection_reason?.trim?.())) {
    return res.status(400).json({ error: 'Choose approve or reject and give a reason for rejection.' });
  }
  // Find the pending final approval step
  const approvalStep = await prisma.request_approvals.findFirst({
    where: { request_id: id, step: 'program_manager_final_approval', status: 'pending' }
  });

  if (!approvalStep) {
    return res.status(400).json({ error: "Request is not pending final clearance" });
  }

  const request = req.trainingRequest;

  // Meeting enforcement removed as requested.

  await prisma.$transaction(async (tx) => {
    if (action === 'reject') {
      if (!rejection_reason) throw new Error("Rejection reason is required");
      
      // Update step to Rejected
      await tx.request_approvals.update({
        where: { approval_id: approvalStep.approval_id, status: 'pending' },
        data: { status: 'rejected', approved_by: user_id, approved_at: new Date() }
      });

      // Store rejection reason on the training request
      await tx.training_requests.update({
        where: { req_id: id },
        data: { rejection_reason, decision_submitted_at: new Date() }
      });

      // Notify Client
      await tx.notifications.create({
        data: {
          user_id: request.client_id,
          request_id: id,
          title: 'Final Clearance Denied',
          message: `Your training request for ${request.organization_name} has been denied at the final clearance stage. Reason: ${rejection_reason}`
        }
      });
    } else {
      // 1. Update PM final step to Approved
      await tx.request_approvals.update({
        where: { approval_id: approvalStep.approval_id, status: 'pending' },
        data: { status: 'approved', approved_by: user_id, approved_at: new Date() }
      });

      // 2. Mark agreement_documents as PM-approved so the client sees the Accept/Reject UI
      await tx.agreement_documents.update({
        where: { request_id: id },
        data: {
          program_manager_approved: true,
          program_manager_approved_at: new Date()
        }
      });

      // 3. Update decision timestamp on the training request
      await tx.training_requests.update({
        where: { req_id: id },
        data: { decision_submitted_at: new Date() }
      });

      // Notify Client to make their final decision
      await tx.notifications.create({
        data: {
          user_id: request.client_id,
          request_id: id,
          title: '📋 Final Proposal Ready for Your Review',
          message: `The final proposal for your training request (${request.organization_name}) has been approved and is ready for your review. Please log in to accept or reject it.`
        }
      });

      // Notify Staff
      if (request.staff_id) {
        await tx.notifications.create({
          data: {
            user_id: request.staff_id,
            request_id: id,
            title: 'Program Approved',
            message: `The training program for ${request.organization_name} has received final clearance from the Program Manager.`
          }
        });
      }
    } // closing brace for `else` block
  });

  return res.json({ message: action === 'reject' ? "Final clearance denied." : "Final clearance granted. Program is successful." });
}));

// POST /api/requests/:id/client-final-decision - Client accepts or rejects the PM approved proposal
router.post('/:id/client-final-decision', authenticateToken, requireRoles(['client']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action = 'accept', reason } = req.body;
  const user_id = req.user.user_id;

  const request = await prisma.training_requests.findUnique({
    where: { req_id: id },
    include: {
      agreement_documents: true
    }
  });

  if (!request || request.client_id !== user_id) {
    return res.status(403).json({ error: "Unauthorized" });
  }

  if (!request.agreement_documents || !request.agreement_documents.program_manager_approved) {
    return res.status(400).json({ error: "No final proposal available to review yet." });
  }

  if (!['accept', 'reject'].includes(action) || (action === 'reject' && !reason?.trim?.())) {
    return res.status(400).json({ error: 'Choose accept or reject and give a reason for rejection.' });
  }
  if (request.agreement_documents.client_confirmed || request.agreement_documents.status === 'rejected') {
    return res.status(400).json({ error: "You have already made a decision." });
  }

  await prisma.$transaction(async (tx) => {
    if (action === 'accept') {
      // Client accepts the proposal
      await tx.agreement_documents.update({
        where: { request_id: id, status: request.agreement_documents.status, client_confirmed: request.agreement_documents.client_confirmed },
        data: { 
          client_confirmed: true, 
          client_confirmed_at: new Date(),
          status: 'approved'
        }
      });

      await tx.training_requests.update({
        where: { req_id: id },
        data: { decision_submitted_at: new Date() }
      });

      // Notify PM & Staff
      if (request.program_manager_id) await tx.notifications.create({
        data: {
          user_id: request.program_manager_id,
          request_id: id,
          title: 'Proposal Accepted',
          message: `The client has accepted the final proposal for ${request.organization_name}. The program is now active.`
        }
      });
      if (request.staff_id) {
        await tx.notifications.create({
          data: {
            user_id: request.staff_id,
            request_id: id,
            title: 'Proposal Accepted',
            message: `The client has accepted your final proposal for ${request.organization_name}.`
          }
        });
      }
    } else {
      // Client rejects the proposal
      if (!reason) {
        throw new Error("Rejection reason is required.");
      }

      await tx.agreement_documents.update({
        where: { request_id: id, status: request.agreement_documents.status, client_confirmed: request.agreement_documents.client_confirmed },
        data: { 
          status: 'rejected'
        }
      });
      
      await tx.training_requests.update({
        where: { req_id: id },
        data: { 
          rejection_reason: reason,
          decision_submitted_at: new Date() 
        }
      });

      // Notify PM & Staff & Directors
      const rejectionMsg = `The client has rejected the final proposal for ${request.organization_name}. Reason: ${reason}`;
      
      if (request.program_manager_id) await tx.notifications.create({
        data: {
          user_id: request.program_manager_id,
          request_id: id,
          title: 'Proposal Rejected',
          message: rejectionMsg
        }
      });
      if (request.staff_id) {
        await tx.notifications.create({
          data: {
            user_id: request.staff_id,
            request_id: id,
            title: 'Proposal Rejected',
            message: rejectionMsg
          }
        });
      }

      const directors = await tx.users.findMany({ where: { role: 'director' } });
      for (const director of directors) {
        await tx.notifications.create({
          data: {
            user_id: director.user_id,
            request_id: id,
            title: 'Proposal Rejected by Client',
            message: rejectionMsg
          }
        });
      }
    }
  });

  return res.json({ message: action === 'accept' ? "Proposal accepted successfully." : "Proposal rejected. Request terminated." });
}));

module.exports = router;
