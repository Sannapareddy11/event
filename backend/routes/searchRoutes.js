const express = require("express");
const router = express.Router();
const c = require("../controllers/searchController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, c.search);

module.exports = router;

