const Notification = require('../models/Notification');
const { createNotification } = require('../services/notificationService');

exports.getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { recipient: req.user._id },
        { recipient: null, targetRole: req.user.role },
        { recipient: null, targetRole: 'all' },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications,
    });
  } catch (err) {
    return next(err);
  }
};

exports.broadcastNotification = async (req, res, next) => {
  try {
    const { targetRole = 'all', title, message, type = 'info' } = req.body;
    const notif = await createNotification({ targetRole, title, message, type });
    return res.status(201).json({
      success: true,
      message: 'Notification broadcast successfully.',
      data: notif,
    });
  } catch (err) {
    return next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const notif = await Notification.findByIdAndUpdate(
      req.params.id,
      { $set: { isRead: true }, $addToSet: { readBy: req.user._id } },
      { new: true }
    );
    if (!notif) return res.status(404).json({ success: false, message: 'Notification not found.' });
    return res.status(200).json({ success: true, data: notif });
  } catch (err) {
    return next(err);
  }
};
