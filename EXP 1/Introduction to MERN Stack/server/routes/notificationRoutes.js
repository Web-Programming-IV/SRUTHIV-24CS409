const express = require('express');
const { body } = require('express-validator');
const notificationController = require('../controllers/notificationController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', notificationController.getMyNotifications);
router.post(
  '/broadcast',
  authorizeRoles('admin'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    handleValidationErrors,
  ],
  notificationController.broadcastNotification
);
router.patch('/:id/read', notificationController.markAsRead);

module.exports = router;
