const express = require('express');
const { body } = require('express-validator');
const studentController = require('../controllers/studentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

// Student self-service endpoints
router.get('/me/dashboard', authorizeRoles('student'), studentController.getMyDashboard);
router.get('/me/qr', authorizeRoles('student'), studentController.getMyQrCode);
router.post('/me/qr/rotate', authorizeRoles('student'), studentController.rotateMyQrCode);

// Admin & Driver list/view
router.get('/', authorizeRoles('admin', 'driver'), studentController.getAllStudents);
router.get('/:id', authorizeRoles('admin', 'driver'), studentController.getStudentById);

// Admin CRUD
router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('username').trim().isLength({ min: 3 }).withMessage('Username is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').matches(/^[0-9+\-\s()]{7,20}$/).withMessage('Valid phone number is required'),
    body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
    body('department').trim().notEmpty().withMessage('Department is required'),
    handleValidationErrors,
  ],
  studentController.createStudent
);

router.put('/:id', authorizeRoles('admin'), studentController.updateStudent);
router.patch('/:id/assign', authorizeRoles('admin'), studentController.assignBusAndRoute);
router.delete('/:id', authorizeRoles('admin'), studentController.deleteStudent);

module.exports = router;
