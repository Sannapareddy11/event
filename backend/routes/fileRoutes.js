const express = require("express");
const router  = express.Router();
const c       = require("../controllers/fileController");
const { protect } = require("../middleware/authMiddleware");

// List all files (role-filtered inside controller)
router.get("/",        protect, c.listFiles);

// Upload file (multipart/form-data)
router.post("/",       protect, c.upload.single("file"), c.uploadFile);

// Get single file metadata
router.get("/:id",     protect, c.getFile);

// Update metadata (description, category, event link)
router.put("/:id",     protect, c.updateFile);

// Delete file (removes from disk + DB)
router.delete("/:id",  protect, c.deleteFile);

module.exports = router;
