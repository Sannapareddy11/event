const express = require("express");
const router  = express.Router();
const c = require("../controllers/systemSettingsController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const upload = require("../controllers/systemSettingsController").upload;

// Only superadmin can read or write system settings
router.get("/",  protect, authorizeRoles("superadmin"), c.getSettings);
router.put("/",  protect, authorizeRoles("superadmin"), c.saveSettings);
router.post("/", protect, authorizeRoles("superadmin"), c.saveSettings); // alias
router.post("/upload-logo", protect, authorizeRoles("superadmin"), upload.single("logo"), c.uploadLogo);

module.exports = router;