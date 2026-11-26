const prisma = require('../config/prisma');
const asyncHandler = require('express-async-handler');

const ownershipFields = { client: 'client_id', staff: 'staff_id', program_manager: 'program_manager_id' };

function canAccessRequest(user, request) {
  if (!request) return false;
  if (user.role === 'admin' || user.role === 'director') return true;
  const field = ownershipFields[user.role];
  return Boolean(field && request[field] === user.user_id);
}

const requireRequestAccess = asyncHandler(async (req, res, next) => {
  const requestId = req.params.requestId || req.params.id || req.body.request_id;
  const request = await prisma.training_requests.findUnique({
    where: { req_id: requestId },
    select: { req_id: true, client_id: true, staff_id: true, program_manager_id: true, director_id: true, organization_name: true }
  });
  if (!request) return res.status(404).json({ error: 'Request not found' });
  if (!canAccessRequest(req.user, request)) return res.status(403).json({ error: 'Access denied for this request' });
  req.trainingRequest = request;
  next();
});

module.exports = { canAccessRequest, requireRequestAccess };
