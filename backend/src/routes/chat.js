const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');
const { uploadChat } = require('../middleware/upload');
const path = require('path');
const fs = require('fs');

const { requireRequestAccess, canAccessRequest } = require('../middleware/request_access');

const { cleanRejectedUpload } = require('../middleware/upload');
const router = express.Router();
const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

const attachmentFields = { attachment_id: true, file_name: true, mime_type: true, file_size: true, uploaded_at: true };
const messageDetails = {
  users: { select: { first_name: true, last_name: true, role: true } },
  message_attachments: { select: attachmentFields }
};

// GET /api/chat/:requestId - Fetch all messages for a request
router.get('/:requestId', authenticateToken, requireRequestAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  const messages = await prisma.chat_history.findMany({
    where: { request_id: requestId },
    orderBy: { sent_at: 'asc' },
    include: messageDetails
  });

  res.json({ messages });
}));

// POST /api/chat/:requestId - Send a new message with optional attachment
router.post('/:requestId', authenticateToken, requireRequestAccess, cleanRejectedUpload, uploadChat.single('attachment'), asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { message } = req.body;
  const userId = req.user.user_id;

  if (message !== undefined && typeof message !== 'string') return res.status(400).json({ error: 'Invalid message' });
  if ((!message || message.trim() === '') && !req.file) {
    return res.status(400).json({ error: "Message or file cannot be empty" });
  }

  const recipient = req.user.role === 'client' ? req.trainingRequest.staff_id :
    req.user.role === 'staff' ? req.trainingRequest.client_id : null;
  const completeMessage = await prisma.$transaction(async (tx) => {
    const entry = await tx.chat_history.create({
      data: {
        request_id: requestId, sender_id: userId, message_text: message || '',
        message_attachments: req.file ? { create: {
          file_name: req.file.originalname, file_path: req.file.filename,
          file_size: req.file.size, mime_type: req.file.mimetype
        } } : undefined
      },
      include: messageDetails
    });
    if (recipient) await tx.notifications.create({
      data: {
        user_id: recipient, request_id: requestId,
        title: req.user.role === 'staff' ? 'New Message from Staff' : 'New Response from Client',
        message: 'A new response is available in the discussion hub.'
      }
    });
    return entry;
  });
  res.status(201).json({ message: completeMessage });
}));

// GET /api/chat/attachments/:attachmentId - Securely serve a chat file attachment
router.get('/attachments/:attachmentId', authenticateToken, asyncHandler(async (req, res) => {
  const { attachmentId } = req.params;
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
  if (!canAccessRequest(req.user, request)) return res.status(403).json({ error: 'Unauthorized' });

  const safeFilename = path.win32.basename(attachment.file_path);
  const absolutePath = path.join(UPLOADS_DIR, safeFilename);

  if (!absolutePath.startsWith(UPLOADS_DIR)) {
    return res.status(403).json({ error: 'Invalid file path' });
  }

  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ error: 'File not found on server' });
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.download(absolutePath, attachment.file_name, { headers: { 'Content-Type': 'application/octet-stream' } });
}));

module.exports = router;
