const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');
const { uploadChat } = require('../middleware/upload');
const path = require('path');
const fs = require('fs');

const router = express.Router();
const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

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
router.post('/:requestId', authenticateToken, verifyChatAccess, uploadChat.single('attachment'), asyncHandler(async (req, res) => {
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
      message_attachments: true,
      training_requests: {
        select: { client_id: true, staff_id: true }
      }
    }
  });

  // Notifications logic
  const requestInfo = completeMessage.training_requests;
  if (requestInfo) {
    if (req.user.role === 'staff' && requestInfo.client_id) {
      // Notify client
      await prisma.notifications.create({
        data: {
          user_id: requestInfo.client_id,
          request_id: requestId,
          title: "New Message from Staff",
          message: "A staff member has sent you a message or a document in the discussion hub."
        }
      });
    } else if (req.user.role === 'client' && requestInfo.staff_id) {
      // Notify staff
      await prisma.notifications.create({
        data: {
          user_id: requestInfo.staff_id,
          request_id: requestId,
          title: "New File from Client",
          message: "The client has uploaded a file in response to your message."
        }
      });
    }
  }

  res.status(201).json({ message: completeMessage });
}));

// GET /api/chat/attachments/:attachmentId - Securely serve a chat file attachment
router.get('/attachments/:attachmentId', authenticateToken, asyncHandler(async (req, res) => {
  const { attachmentId } = req.params;
  const userId = req.user.user_id;
  const role = req.user.role;

  const attachment = await prisma.message_attachments.findUnique({
    where: { attachment_id: attachmentId },
    include: {
      chat_history: {
        include: { training_requests: true }
      }
    }
  });

  if (!attachment) {
    return res.status(404).json({ error: 'Attachment not found' });
  }

  const request = attachment.chat_history?.training_requests;
  if (request) {
    if (role === 'client' && request.client_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    if (role === 'staff' && request.staff_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    if (role === 'program_manager' && request.program_manager_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
  }

  const safeFilename = path.basename(attachment.file_path);
  const absolutePath = path.join(UPLOADS_DIR, safeFilename);

  if (!absolutePath.startsWith(UPLOADS_DIR)) {
    return res.status(403).json({ error: 'Invalid file path' });
  }

  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ error: 'File not found on server' });
  }

  if (req.query.download === '1') {
    res.download(absolutePath, attachment.file_name);
  } else {
    const contentType = attachment.mime_type || 'application/pdf';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${attachment.file_name}"`);
    res.sendFile(absolutePath, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${attachment.file_name}"`
      }
    });
  }
}));

module.exports = router;
