const express = require('express');
const { PrismaClient } = require('@prisma/client');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/notifications - Fetch current user's notifications
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const { user_id } = req.user;

  const notifications = await prisma.notifications.findMany({
    where: { user_id },
    orderBy: { created_at: 'desc' },
    take: 20 // Only fetch the 20 most recent
  });

  const unreadCount = await prisma.notifications.count({
    where: { user_id, is_read: false }
  });

  res.json({ notifications, unreadCount });
}));

// PUT /api/notifications/:id/read - Mark a notification as read
router.put('/:id/read', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { user_id } = req.user;

  // Ensure the notification belongs to the user
  const notification = await prisma.notifications.findFirst({
    where: { notif_id: id, user_id }
  });

  if (!notification) {
    return res.status(404).json({ error: "Notification not found" });
  }

  const updated = await prisma.notifications.update({
    where: { notif_id: id },
    data: { is_read: true }
  });

  res.json({ message: "Marked as read", notification: updated });
}));

// PUT /api/notifications/read-all - Mark all as read
router.put('/read-all', authenticateToken, asyncHandler(async (req, res) => {
  const { user_id } = req.user;

  await prisma.notifications.updateMany({
    where: { user_id, is_read: false },
    data: { is_read: true }
  });

  res.json({ message: "All notifications marked as read" });
}));

module.exports = router;
