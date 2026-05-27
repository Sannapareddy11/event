const express = require("express");
const router = express.Router();
const c = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, c.listTasks);
router.post("/", protect, c.createTask);
router.get("/:id", protect, c.getTask);
router.put("/:id", protect, c.updateTask);
router.delete("/:id", protect, c.deleteTask);

module.exports = router;
