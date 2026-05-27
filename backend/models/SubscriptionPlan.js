const mongoose = require("mongoose");

const subscriptionPlanSchema = new mongoose.Schema({
  name:           { type: String, required: true },
  description:    String,
  price:          { type: Number, required: true, default: 0 },
  eventLimit:     { type: Number, default: 0 },
  userLimit:      { type: Number, default: 0 },
  storageLimitGB: { type: Number, default: 0 },
  durationDays:   { type: Number, default: 30 },
  features:       [{ type: String }],
  status:         { type: String, enum: ["active", "inactive", "pending"], default: "active" },
  isActive:       { type: Boolean, default: true },
  targetRole:     { type: String, enum: ["user", "admin", "both"], default: "both" }, // Target role for this plan

  // Module-based permissions for sidebar features
  allowStaffManagement:      { type: Boolean, default: true },
  allowTaskManagement:       { type: Boolean, default: true },
  allowVendorManagement:     { type: Boolean, default: true },
  allowAttendeeManagement:   { type: Boolean, default: true },
  allowClientManagement:     { type: Boolean, default: true },
  allowReports:              { type: Boolean, default: true },
  allowRolesPermissions:     { type: Boolean, default: true },
  allowFileManager:          { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
