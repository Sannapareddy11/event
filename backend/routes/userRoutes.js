const express = require("express");
const router  = express.Router();
const admincontroller = require("../controllers/adminController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// List users (superadmin or admin)
router.get("/", protect, authorizeRoles("superadmin", "admin"), admincontroller.listUsers);

// Create user (superadmin or admin)
router.post("/", protect, authorizeRoles("superadmin", "admin"), admincontroller.createUser);

// Get single user (superadmin/admin or self)
router.get("/:id", protect, (req, res, next) => {
  if (req.user.role === "superadmin" || req.user.role === "admin" || req.user.id === req.params.id) return next();
  return res.status(403).json({ message: "Access denied" });
}, admincontroller.getUser);

// Update user
router.put("/:id", protect, (req, res, next) => {
  if (req.user.role === "superadmin" || req.user.role === "admin" || req.user.id === req.params.id) return next();
  return res.status(403).json({ message: "Access denied" });
}, admincontroller.updateUser);

// Deactivate user (admin/superadmin)
router.put("/:id/deactivate", protect, authorizeRoles("superadmin", "admin"), admincontroller.deactivateUser);

// Delete user (superadmin only)
router.delete("/:id", protect, authorizeRoles("superadmin"), admincontroller.deleteUser);

module.exports = router;
