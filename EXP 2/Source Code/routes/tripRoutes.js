const express = require('express');
const { body } = require('express-validator');
const tripController = require('../controllers/tripController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', tripController.getTrips);

router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('busId').notEmpty().withMessage('Bus is required'),
    body('driverId').notEmpty().withMessage('Driver is required'),
    body('routeId').notEmpty().withMessage('Route is required'),
    body('tripType').isIn(['morning', 'evening']).withMessage('Trip type must be morning or evening'),
    handleValidationErrors,
  ],
  tripController.createTrip
);

router.post('/:id/start', authorizeRoles('driver'), tripController.startTrip);
router.post('/:id/end', authorizeRoles('driver', 'admin'), tripController.endTrip);

module.exports = router;
