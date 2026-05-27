const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');

// Public routes
router.get('/', statsController.getStats);

// Admin routes (protected)
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
router.put('/', protect, authorizeRoles('superadmin'), statsController.updateStats);
router.post('/reset', protect, authorizeRoles('superadmin'), statsController.resetStats);

module.exports = router;
