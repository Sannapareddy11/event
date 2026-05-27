const express = require('express');
const router = express.Router();
const demoRequestController = require('../controllers/demoRequestController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// Public routes - anyone can submit demo request
router.post('/', demoRequestController.createDemoRequest);

// Protected routes - require authentication
router.get('/', protect, authorizeRoles('superadmin'), demoRequestController.getAllDemoRequests);
router.get('/:id', protect, authorizeRoles('superadmin'), demoRequestController.getDemoRequestById);
router.put('/:id', protect, authorizeRoles('superadmin'), demoRequestController.updateDemoRequestStatus);
router.delete('/:id', protect, authorizeRoles('superadmin'), demoRequestController.deleteDemoRequest);

module.exports = router;
