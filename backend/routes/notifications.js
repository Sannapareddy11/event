const express = require("express");
const router = express.Router();
const { 
  getNotificationSettings, 
  updateNotificationSettings, 
  resetNotificationSettings,
  getUserNotificationSettings,
  updateUserNotificationSettings
} = require("../controllers/notificationController");

// Middleware to protect all routes
const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

// Apply authentication middleware to all routes
router.use(verifyToken);

// ── User Notification Settings Routes ────────────────────────────────

// GET /api/notifications/settings - Get current user's notification settings
router.get('/settings', getNotificationSettings);

// PUT /api/notifications/settings - Update current user's notification settings
router.put('/settings', updateNotificationSettings);

// POST /api/notifications/reset - Reset current user's notification settings to defaults
router.post('/reset', resetNotificationSettings);

// ── Admin Notification Settings Routes ────────────────────────────────

// GET /api/notifications/settings/:userId - Get any user's notification settings (Admin only)
router.get('/settings/:userId', authorizeRoles('admin', 'superadmin'), getUserNotificationSettings);

// PUT /api/notifications/settings/:userId - Update any user's notification settings (Admin only)
router.put('/settings/:userId', authorizeRoles('admin', 'superadmin'), updateUserNotificationSettings);

module.exports = router;
