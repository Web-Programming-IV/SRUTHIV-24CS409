const express = require('express');
const { body } = require('express-validator');
const safetyController = require('../controllers/safetyController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

// Breakdown reports
router.post(
  '/breakdowns',
  authorizeRoles('driver'),
  [
    body('description')
      .trim()
      .isLength({ min: 5 })
      .withMessage('Breakdown description must be at least 5 characters'),
    handleValidationErrors,
  ],
  safetyController.createBreakdownReport
);
router.get('/breakdowns', authorizeRoles('admin', 'driver'), safetyController.getBreakdownReports);
router.patch('/breakdowns/:id', authorizeRoles('admin'), safetyController.updateBreakdownStatus);

// Emergency SOS
router.post('/sos', authorizeRoles('driver'), safetyController.triggerSOS);
router.get('/sos', authorizeRoles('admin', 'driver'), safetyController.getSOSAlerts);
router.patch('/sos/:id', authorizeRoles('admin'), safetyController.resolveSOSAlert);

// Vehicle inspections
router.post(
  '/inspections',
  authorizeRoles('driver'),
  [
    body('checklist').isObject().withMessage('Inspection checklist is required'),
    handleValidationErrors,
  ],
  safetyController.createInspection
);
router.get('/inspections', authorizeRoles('admin', 'driver'), safetyController.getInspections);

// Driver handovers
router.post(
  '/handovers',
  authorizeRoles('driver'),
  [
    body('incomingDriverId').notEmpty().withMessage('Incoming driver is required'),
    handleValidationErrors,
  ],
  safetyController.createHandover
);
router.get('/handovers', authorizeRoles('admin', 'driver'), safetyController.getHandovers);
router.patch('/handovers/:id', authorizeRoles('admin'), safetyController.verifyHandover);

// Duty hours
router.get('/duty-hours', authorizeRoles('admin', 'driver'), safetyController.getDutyHours);

module.exports = router;
