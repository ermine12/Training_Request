const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');
const { authenticateToken } = require('../middleware/auth');

const { requireRequestAccess, canAccessRequest } = require('../middleware/request_access');

const router = express.Router();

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

// GET /api/notifications/meeting-status/:requestId - Check if a meeting has been scheduled for a request
router.get('/meeting-status/:requestId', authenticateToken, requireRequestAccess, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  const meetingNotif = await prisma.notifications.findFirst({
    where: {
      request_id: requestId,
      title: { contains: 'Meeting Invitation' }
    },
    orderBy: { created_at: 'desc' }
  });

  res.json({
    scheduled: !!meetingNotif,
    meeting: meetingNotif ? {
      message: meetingNotif.message,
      sent_at: meetingNotif.created_at
    } : null
  });
}));

// POST /api/notifications/schedule-meeting - PM or Director sends a meeting invite to the client
router.post('/schedule-meeting', authenticateToken, asyncHandler(async (req, res) => {
  const { request_id, meeting_date, meeting_time, location, notes } = req.body;
  const { user_id, role, first_name, last_name } = req.user;

  if (!['program_manager', 'director', 'admin'].includes(role)) {
    return res.status(403).json({ error: 'Unauthorized: Only Program Managers or Directors can schedule meetings' });
  }

  if (!request_id) {
    return res.status(400).json({ error: 'request_id is required' });
  }

  const request = await prisma.training_requests.findUnique({ where: { req_id: request_id } });
  if (!request) return res.status(404).json({ error: 'Request not found' });

  if (!canAccessRequest(req.user, request)) return res.status(403).json({ error: 'Unauthorized' });
  const senderName = `${first_name} ${last_name}`;
  const roleName = role === 'director' ? 'Director' : 'Program Manager';
  
  if (meeting_date) {
    // Schedule Meeting
    const dateFormatted = new Date(meeting_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeText = meeting_time ? ` at ${meeting_time}` : ' (Time TBD)';
    const locationText = location ? ` at ${location}` : '';
    const notesText = notes ? ` Additional notes: ${notes}` : '';

    await prisma.notifications.create({
      data: {
        user_id: request.client_id,
        request_id,
        title: '📅 Meeting Invitation',
        message: `${senderName} (${roleName}) has scheduled a meeting with you regarding your training request for "${request.organization_name}". Date: ${dateFormatted}${timeText}${locationText}.${notesText}`
      }
    });
    res.json({ message: 'Meeting invitation sent to client successfully' });
  } else {
    // Normal Message
    if (!notes) return res.status(400).json({ error: 'Message content (notes) is required if no meeting is scheduled' });
    
    await prisma.notifications.create({
      data: {
        user_id: request.client_id,
        request_id,
        title: '💬 New Message from ' + roleName,
        message: `${senderName}: ${notes}`
      }
    });
    res.json({ message: 'Message sent to client successfully' });
  }
}));

module.exports = router;
