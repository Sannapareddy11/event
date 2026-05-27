const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  user: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: { type: String, required: true },
  module: { type: String, required: true },
  ipAddress: { type: String, default: "unknown" },
  status: { type: String, enum: ["Success", "Failed", "Pending"], default: "Success" }
}, { timestamps: true });

module.exports = mongoose.model("AuditLog", auditLogSchema);
