const express = require('express');
const router = express.Router();
const ctaDemoRequestController = require('../controllers/ctaDemoRequestController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// Public routes - anyone can submit demo request
router.post('/', ctaDemoRequestController.createCtaDemoRequest);

// Protected routes - require authentication
router.get('/', protect, authorizeRoles('superadmin'), ctaDemoRequestController.getAllCtaDemoRequests);
router.get('/:id', protect, authorizeRoles('superadmin'), ctaDemoRequestController.getCtaDemoRequestById);
router.put('/:id', protect, authorizeRoles('superadmin'), ctaDemoRequestController.updateCtaDemoRequestStatus);
router.delete('/:id', protect, authorizeRoles('superadmin'), ctaDemoRequestController.deleteCtaDemoRequest);

module.exports = router;
