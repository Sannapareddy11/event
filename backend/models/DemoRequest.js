const mongoose = require("mongoose");

const demoRequestSchema = new mongoose.Schema({
  userName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  date: { type: Date, required: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: ["pending", "scheduled", "completed", "cancelled"],
    default: "pending"
  },
  priority: {
    type: String,
    enum: ["high", "medium", "low"],
    default: "medium"
  },
  submittedDate: { type: Date, default: Date.now },
  companySize: { type: String, default: "" },
  industry: { type: String, default: "" },
  assignedTo: { type: String, default: "" },
  notes: { type: String, default: "" },
  scheduledDate: { type: String, default: "" },
  scheduledTime: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("DemoRequest", demoRequestSchema);
