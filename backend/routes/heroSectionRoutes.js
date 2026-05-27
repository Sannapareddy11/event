const express = require('express');
const router = express.Router();
const heroSectionController = require('../controllers/heroSectionController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// Public route - get active hero section
router.get('/active', heroSectionController.getActiveHeroSection);

// Protected routes - require super admin authentication
router.get('/', protect, authorizeRoles('superadmin'), heroSectionController.getAllHeroSections);
router.get('/:id', protect, authorizeRoles('superadmin'), heroSectionController.getHeroSectionById);
router.post('/', protect, authorizeRoles('superadmin'), heroSectionController.createHeroSection);
router.put('/:id', protect, authorizeRoles('superadmin'), heroSectionController.updateHeroSection);
router.delete('/:id', protect, authorizeRoles('superadmin'), heroSectionController.deleteHeroSection);

module.exports = router;
