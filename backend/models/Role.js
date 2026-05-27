const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  description: { type: String, default: "" },
  permissions: [{ type: String }],  // e.g. ["events","tasks","budget","expenses"]
  color:       { type: String, default: "blue" },
  isSystem:    { type: Boolean, default: false }, // built-in roles cannot be deleted
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Role", roleSchema);
