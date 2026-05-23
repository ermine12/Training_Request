const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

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
      },
      message_attachments: true
    }
  });

  res.json({ messages });
}));

// POST /api/chat/:requestId - Send a new message with optional attachment
router.post('/:requestId', authenticateToken, verifyChatAccess, upload.single('attachment'), asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { message } = req.body;
  const userId = req.user.user_id;

  if ((!message || message.trim() === '') && !req.file) {
    return res.status(400).json({ error: "Message or file cannot be empty" });
  }

  const newMessage = await prisma.chat_history.create({
    data: {
      request_id: requestId,
      sender_id: userId,
      message_text: message || ''
    },
    include: {
      users: {
        select: { first_name: true, last_name: true, role: true }
      }
    }
  });

  if (req.file) {
    await prisma.message_attachments.create({
      data: {
        chat_id: newMessage.chat_id,
        file_name: req.file.originalname,
        file_path: req.file.path,
        file_size: req.file.size,
        mime_type: req.file.mimetype
      }
    });
  }

  const completeMessage = await prisma.chat_history.findUnique({
    where: { chat_id: newMessage.chat_id },
    include: {
      users: {
        select: { first_name: true, last_name: true, role: true }
      },
      message_attachments: true
    }
  });

  res.status(201).json({ message: completeMessage });
}));

module.exports = router;
