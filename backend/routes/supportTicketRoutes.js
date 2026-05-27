const express = require("express");
const router  = express.Router();
const c = require("../controllers/supportTicketController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Stats
router.get("/stats",   protect, authorizeRoles("superadmin"), c.getStats);

// List all tickets - superadmin sees all, others see their own
router.get("/",        protect, authorizeRoles("superadmin", "admin", "staff", "manager", "user"), c.listTickets);

// Get one - superadmin sees all, others see their own
router.get("/:id",     protect, authorizeRoles("superadmin", "admin", "staff", "manager", "user"), c.getTicket);

// Create — superadmin creates on behalf of tenant, or any logged-in user
router.post("/",       protect, c.createTicket);

// Update - allow users to update their own tickets
router.put("/:id",     protect, authorizeRoles("superadmin", "admin", "staff", "manager", "user"), c.updateTicket);

// Delete - allow users to delete their own tickets
router.delete("/:id",  protect, authorizeRoles("superadmin", "admin", "staff", "manager", "user"), c.deleteTicket);

// Add reply - allow all authenticated users to reply to their own tickets
router.post("/:id/replies", protect, authorizeRoles("superadmin", "admin", "staff", "manager", "user"), c.addReply);

// Delete reply
router.delete("/:id/replies/:replyId", protect, authorizeRoles("superadmin"), c.deleteReply);

module.exports = router;
