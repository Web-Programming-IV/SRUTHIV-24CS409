const express = require('express');
const { body } = require('express-validator');
const attendanceController = require('../controllers/attendanceController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/scan',
  authorizeRoles('driver'),
  [
    body('qrToken').notEmpty().withMessage('QR token is required'),
    body('tripId').notEmpty().withMessage('Active trip ID is required'),
    body('scanType').isIn(['boarding', 'exit']).withMessage('scanType must be boarding or exit'),
    handleValidationErrors,
  ],
  attendanceController.scanQrAttendance
);

router.patch(
  '/journey/:journeyId/onboard',
  authorizeRoles('driver', 'admin'),
  attendanceController.confirmOnboard
);

router.get('/', attendanceController.getAttendanceRecords);
router.get('/journeys', attendanceController.getJourneyRecords);
router.get('/occupancy', attendanceController.getOccupancyReport);

module.exports = router;
