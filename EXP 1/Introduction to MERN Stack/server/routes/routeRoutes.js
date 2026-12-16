const express = require('express');
const { body } = require('express-validator');
const routeController = require('../controllers/routeController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', routeController.getAllRoutes);
router.get('/:id', routeController.getRouteById);

router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('routeCode').trim().notEmpty().withMessage('Route code is required'),
    body('routeName').trim().notEmpty().withMessage('Route name is required'),
    body('origin').trim().notEmpty().withMessage('Origin is required'),
    body('destination').trim().notEmpty().withMessage('Destination is required'),
    body('stops').isArray({ min: 2 }).withMessage('At least 2 stops are required'),
    handleValidationErrors,
  ],
  routeController.createRoute
);

router.put('/:id', authorizeRoles('admin'), routeController.updateRoute);
router.delete('/:id', authorizeRoles('admin'), routeController.deleteRoute);

module.exports = router;
