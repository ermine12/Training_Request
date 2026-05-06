const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const asyncHandler = require('express-async-handler');
const { authenticateToken, requireRoles } = require('../middleware/auth');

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
router.post('/', authenticateToken, requireRoles(['client']), asyncHandler(async (req, res) => {
  const validatedData = createRequestSchema.parse(req.body);

  const newRequest = await prisma.training_requests.create({
    data: {
      ...validatedData,
      client_id: req.user.user_id,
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

  res.status(201).json({
    message: "Training request submitted successfully",
    request: newRequest
  });
}));

module.exports = router;
