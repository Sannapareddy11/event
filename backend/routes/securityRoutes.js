const express = require("express");
const router  = express.Router();
const c       = require("../controllers/securityController");
const { protect } = require("../middleware/authMiddleware");

router.get("/",  protect, c.getSettings);
router.put("/",  protect, c.updateSettings);

module.exports = router;
