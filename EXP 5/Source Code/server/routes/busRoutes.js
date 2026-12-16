const express = require('express');
const { body } = require('express-validator');
const busController = require('../controllers/busController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', busController.getAllBuses);
router.get('/:id', busController.getBusById);

router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('busNumber').trim().notEmpty().withMessage('Bus registration number is required'),
    body('busCode').trim().notEmpty().withMessage('Bus code is required'),
    body('model').trim().notEmpty().withMessage('Bus model is required'),
    body('capacity').isInt({ min: 5, max: 120 }).withMessage('Capacity must be between 5 and 120'),
    handleValidationErrors,
  ],
  busController.createBus
);

router.put('/:id', authorizeRoles('admin'), busController.updateBus);
router.patch('/:id/assign-driver', authorizeRoles('admin'), busController.assignDriver);
router.patch('/:id/assign-route', authorizeRoles('admin'), busController.assignRoute);
router.delete('/:id', authorizeRoles('admin'), busController.deleteBus);

module.exports = router;
