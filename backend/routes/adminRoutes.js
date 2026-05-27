const express = require("express");
const router  = express.Router();
const admincontroller = require("../controllers/adminController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Dashboard - superadmin only
router.get("/dashboard", protect, authorizeRoles("superadmin"), admincontroller.dashboard);

// Create admin (superadmin only)
router.post("/create-admin", protect, authorizeRoles("superadmin"), admincontroller.createAdmin);

// Create user (admin only)
router.post("/create-user", protect, authorizeRoles("admin", "superadmin"), admincontroller.createUserByAdmin);

// Update role (superadmin only)
router.put("/update-role", protect, authorizeRoles("superadmin"), admincontroller.updateUserRole);

module.exports = router;
