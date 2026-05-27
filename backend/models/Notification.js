const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title:   { type: String, required: true },
  message: { type: String, required: true },
  type:    { type: String, enum: ["info","warning","success","error"], default: "info" },
  module:  { type: String, default: "General" },  // e.g. "Events", "Billing", "Support"
  link:    { type: String, default: null },        // optional deep-link
  read:    { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model("Notification", notificationSchema);
