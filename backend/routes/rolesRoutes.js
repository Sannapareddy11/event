const express = require("express");
const router  = express.Router();
const c       = require("../controllers/rolesController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/",              protect, authorizeRoles("admin","superadmin"), c.listRoles);
router.post("/",             protect, authorizeRoles("admin","superadmin"), c.createRole);
router.get("/:id",           protect, authorizeRoles("admin","superadmin"), c.getRole);
router.put("/:id",           protect, authorizeRoles("admin","superadmin"), c.updateRole);
router.delete("/:id",        protect, authorizeRoles("admin","superadmin"), c.deleteRole);

module.exports = router;
