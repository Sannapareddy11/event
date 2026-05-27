const express = require("express");
const router  = express.Router();
const c = require("../controllers/subscriptionController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Plan management
router.get("/plans",        protect, c.listPlans);
router.get("/plans/public",            c.listPublicPlans);   // public – no auth required
router.get("/plans/:role",            c.listPlansByRole);   // get plans by role (user/admin)
router.post("/plans",       protect, authorizeRoles("superadmin"), c.createPlan);
router.put("/plans/:id",    protect, authorizeRoles("superadmin"), c.updatePlan);
router.delete("/plans/:id", protect, authorizeRoles("superadmin"), c.deletePlan);

// Assign plan to vendor
router.post("/assign", protect, authorizeRoles("superadmin"), c.assignPlanToVendor);

// Get vendor subscription
router.get("/vendor/:id", protect, (req, res, next) => {
  if (req.user.role === "superadmin" || req.user.id === req.params.id) return next();
  return res.status(403).json({ message: "Access denied" });
}, c.getVendorSubscription);

// Get subscription statistics (super admin only)
router.get("/stats", protect, authorizeRoles("superadmin"), c.getStats);

// Get all subscribed users grouped by plan (super admin only)
router.get("/users", protect, authorizeRoles("superadmin"), c.getSubscribedUsers);

module.exports = router;
