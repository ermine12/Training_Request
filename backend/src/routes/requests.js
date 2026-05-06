const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const prisma = new PrismaClient();

// Validation schema for creating a request
const createRequestSchema = z.object({
  organization_name: z.string().min(1, "Organization name is required"),
  training_goal: z.string().min(1, "Training goal is required"),
  training_field: z.string().min(1, "Training field is required"),
  training_duration: z.string().min(1, "Training duration is required"),
  trainee_count: z.number().int().positive("Trainee count must be positive"),
  expected_information: z.string().min(1, "Specific topics/information is required"),
  ceo_name: z.string().min(1, "CEO name is required"),
  proposed_training_date: z.string().optional().transform(str => str ? new Date(str) : null),
  attachment_path: z.string().optional()
});

// GET /api/requests - Fetch requests
// Clients see their own. Admins/Directors/PMs see all.
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const { role, user_id } = req.user;
  let requests;

  if (role === 'client') {
    requests = await prisma.training_requests.findMany({
      where: { client_id: user_id },
      include: {
        request_approvals: {
          orderBy: { created_at: 'desc' },
          take: 1
        }
      },
      orderBy: { created_at: 'desc' }
    });
  } else {
    // Staff/PM/Director/Admin see all requests
    requests = await prisma.training_requests.findMany({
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
  }

  res.json({ requests });
}));

// POST /api/requests - Create a new training request
router.post('/', authenticateToken, requireRoles(['client']), upload.single('attachment'), asyncHandler(async (req, res) => {
  // Parse body. Need to handle numbers since FormData sends everything as strings.
  const payload = {
    ...req.body,
    trainee_count: parseInt(req.body.trainee_count, 10),
  };

  const validatedData = createRequestSchema.parse(payload);
  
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

module.exports = router;
