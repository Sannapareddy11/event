const express = require("express");
const router  = express.Router();
const c = require("../controllers/vendorController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.post("/register",          protect, authorizeRoles("superadmin","admin","manager"), c.registerVendor);
router.get("/",                   protect, c.listVendors);  // All authenticated users can list vendors for expense forms
router.put("/approve/:id",        protect, authorizeRoles("superadmin","admin","manager"), c.approveVendor);
router.put("/deactivate/:id",     protect, authorizeRoles("superadmin","admin","manager"), c.deactivateVendor);
router.delete("/:id",             protect, authorizeRoles("superadmin","admin","manager"), c.deleteVendor);

module.exports = router;
