const Notification = require('../models/Notification');
const { emitEvent } = require('./socketService');

async function createNotification({
  recipient = null,
  targetRole = 'all',
  title,
  message,
  type = 'info',
  metadata = {},
}) {
  const notif = await Notification.create({
    recipient,
    targetRole,
    title,
    message,
    type,
    metadata,
  });

  if (recipient) {
    emitEvent('notification:new', notif, `user:${recipient}`);
  } else if (targetRole && targetRole !== 'all') {
    emitEvent('notification:new', notif, `role:${targetRole}`);
  } else {
    emitEvent('notification:new', notif);
  }

  return notif;
}

module.exports = { createNotification };
