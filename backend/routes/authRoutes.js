const express = require("express");
const router  = express.Router();
const {
  registerUser, login, createSuperAdmin,
  getMe, updateMe, changePassword,
  forgotPassword, resetPassword
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Public
router.post("/create-superadmin", createSuperAdmin);
router.post("/register",          registerUser);
router.post("/login",             login);
router.post("/forgot-password",   forgotPassword);
router.post("/reset-password",    resetPassword);

// Protected
router.get("/me",              protect, getMe);
router.put("/me",              protect, updateMe);          // ← profile save
router.post("/change-password", protect, changePassword);

module.exports = router;
