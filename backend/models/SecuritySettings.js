const mongoose = require("mongoose");

const securitySettingsSchema = new mongoose.Schema({
  userId:          { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  twoFactorAuth:   { type: Boolean, default: false },
  sessionTimeout:  { type: Number,  default: 24 },     // hours
  passwordExpiry:  { type: Number,  default: 90 },     // days (0 = never)
  loginAttempts:   { type: Number,  default: 5 },      // max failed attempts
  passwordMinLength: { type: Number, default: 8 },      // minimum password length
  ipWhitelist:     { type: String,  default: "" },     // comma-separated IPs
  auditLogging:    { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model("SecuritySettings", securitySettingsSchema);
