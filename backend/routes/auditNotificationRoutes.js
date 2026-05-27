const express = require("express");
const router  = express.Router();
const c = require("../controllers/auditNotificationController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// ── Audit Logs ────────────────────────────────────────────────
router.get("/audit",        protect, c.listAuditLogs);
router.get("/audit/:id",    protect, c.getAuditLog);
router.delete("/audit/:id", protect, authorizeRoles("superadmin"), c.deleteAuditLog);

// ── Notifications ─────────────────────────────────────────────
// Every logged-in user gets their own notifications
router.get("/notifications",             protect, c.listNotifications);
router.get("/notifications/unread-count",protect, c.getUnreadCount);
router.post("/notifications",            protect, authorizeRoles("superadmin"), c.createNotification);
router.put("/notifications/read-all",    protect, c.markRead);
router.put("/notifications/:id/read",    protect, c.markOneRead);
router.delete("/notifications/clear-all",protect, c.clearAll);
router.delete("/notifications/:id",      protect, c.deleteNotification);

module.exports = router;
