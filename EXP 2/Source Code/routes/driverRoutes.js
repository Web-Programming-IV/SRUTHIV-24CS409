const express = require('express');
const { body } = require('express-validator');
const driverController = require('../controllers/driverController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/me/dashboard', authorizeRoles('driver'), driverController.getMyDashboard);

router.get('/', authorizeRoles('admin', 'driver'), driverController.getAllDrivers);
router.get('/:id', authorizeRoles('admin'), driverController.getDriverById);

router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Driver name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('username').trim().isLength({ min: 3 }).withMessage('Username is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').matches(/^[0-9+\-\s()]{7,20}$/).withMessage('Valid phone number is required'),
    body('employeeId').trim().notEmpty().withMessage('Employee ID is required'),
    body('licenseNumber').trim().notEmpty().withMessage('License number is required'),
    handleValidationErrors,
  ],
  driverController.createDriver
);

router.put('/:id', authorizeRoles('admin'), driverController.updateDriver);
router.delete('/:id', authorizeRoles('admin'), driverController.deleteDriver);

module.exports = router;
