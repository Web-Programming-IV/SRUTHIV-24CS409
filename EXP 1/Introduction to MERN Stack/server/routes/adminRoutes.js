const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', adminController.getOverview);
router.get('/audit-assignments', adminController.auditAssignments);
router.get('/reports', adminController.generateReports);

module.exports = router;
