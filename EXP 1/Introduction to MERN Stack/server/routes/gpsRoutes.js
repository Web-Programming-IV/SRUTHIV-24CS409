const express = require('express');
const { body } = require('express-validator');
const gpsController = require('../controllers/gpsController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/update',
  authorizeRoles('driver'),
  [
    body('tripId').notEmpty().withMessage('Trip ID is required'),
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    handleValidationErrors,
  ],
  gpsController.updateLocation
);

router.get('/live', gpsController.getLiveLocations);
router.get('/deviations', authorizeRoles('admin', 'driver'), gpsController.getRouteDeviations);
router.post('/deviations/report', authorizeRoles('driver'), gpsController.reportManualDeviation);

module.exports = router;
