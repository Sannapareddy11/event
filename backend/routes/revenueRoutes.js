const express = require('express');
const router = express.Router();
const revenueController = require('../controllers/revenueController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Revenue management routes
router.get('/', authorizeRoles('superadmin', 'admin'), revenueController.getAllRevenue);
router.post('/', authorizeRoles('superadmin', 'admin'), revenueController.createRevenue);
router.get('/:id', authorizeRoles('superadmin', 'admin'), revenueController.getRevenueById);
router.put('/:id', authorizeRoles('superadmin', 'admin'), revenueController.updateRevenue);
router.delete('/:id', authorizeRoles('superadmin'), revenueController.deleteRevenue);
router.get('/vendor/:vendorId', authorizeRoles('superadmin', 'admin'), revenueController.getRevenueByVendor);

module.exports = router;
