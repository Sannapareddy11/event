// staffRoutes.js
const express = require("express");
const r = express.Router();
const c = require("../controllers/staffController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
r.get("/", protect, authorizeRoles("admin","manager","superadmin"), c.listStaff);
r.post("/", protect, authorizeRoles("admin","manager","superadmin"), c.createStaff);
r.get("/:id", protect, authorizeRoles("admin","manager","superadmin"), c.getStaff);
r.put("/:id", protect, authorizeRoles("admin","manager","superadmin"), c.updateStaff);
r.delete("/:id", protect, authorizeRoles("admin","manager","superadmin"), c.deleteStaff);
module.exports = r;
