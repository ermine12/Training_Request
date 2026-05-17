const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Middleware to verify access to a specific request's chat
const verifyChatAccess = async (req, res, next) => {
  const { requestId } = req.params;
  const userId = req.user.user_id;
  const role = req.user.role;

  try {
    const request = await prisma.training_requests.findUnique({
      where: { req_id: requestId }
    });

    if (!request) {
      return res.status(404).json({ error: "Request not found" });
    }

    // Role-based access control for chat
    if (role === 'client' && request.client_id !== userId) {
      return res.status(403).json({ error: "Unauthorized access to this chat" });
    }
    if (role === 'staff' && request.staff_id !== userId) {
      return res.status(403).json({ error: "Unauthorized: You are not assigned to this request" });
    }
    if (role === 'program_manager' && request.program_manager_id !== userId) {
      return res.status(403).json({ error: "Unauthorized: You are not assigned to this request" });
    }
    // Admin and Director have full access

    next();
  } catch (err) {
    next(err);
  }
};

// GET /api/chat/:requestId - Fetch all messages for a request
router.get('/:requestId', authenticateToken, verifyChatAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  const messages = await prisma.chat_history.findMany({
    where: { request_id: requestId },
    orderBy: { sent_at: 'asc' },
    include: {
      users: {
        select: { first_name: true, last_name: true, role: true }
      }
    }
  });

  res.json({ messages });
}));

// POST /api/chat/:requestId - Send a new message
router.post('/:requestId', authenticateToken, verifyChatAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { message } = req.body;
  const userId = req.user.user_id;

  if (!message || message.trim() === '') {
    return res.status(400).json({ error: "Message cannot be empty" });
  }

  const newMessage = await prisma.chat_history.create({
    data: {
      request_id: requestId,
      sender_id: userId,
      message_text: message
    },
    include: {
      users: {
        select: { first_name: true, last_name: true, role: true }
      }
    }
  });

  res.status(201).json({ message: newMessage });
}));

module.exports = router;
