// attendeeRoutes.js
const express = require("express");
const router = express.Router();
const c = require("../controllers/attendeeController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/", protect, c.listAttendees);
router.post("/", protect, c.createAttendee);
router.get("/:id", protect, c.getAttendee);
router.put("/:id", protect, c.updateAttendee);
router.put("/:id/checkin", protect, c.checkIn);
router.delete("/:id", protect, c.deleteAttendee);

module.exports = router;
