const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  description: { type: String, default: "" },   // ✅ FIX: added missing description field
  event:       { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
  assignedTo:  { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
  deadline:    Date,
  status:      { type: String, enum: ["pending", "in_progress", "completed", "overdue"], default: "pending" },
  priority:    { type: String, enum: ["low", "medium", "high"], default: "medium" },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Task", taskSchema);