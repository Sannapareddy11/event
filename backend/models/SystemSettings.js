const mongoose = require("mongoose");

const systemSettingsSchema = new mongoose.Schema({
  // Only one settings document ever exists (singleton)
  singleton: { type: Boolean, default: true, unique: true },

  platformName: { type: String, default: "Event Management Platform" },
  logoUrl:      { type: String, default: null },

  timezone: { type: String, default: "Asia/Kolkata" },

  emailSmtp: {
    host:       { type: String, default: "smtp.gmail.com" },
    port:       { type: Number, default: 587 },
    username:   { type: String, default: "" },
    password:   { type: String, default: "" },
    encryption: { type: String, enum: ["none","ssl","tls"], default: "tls" }
  },

  paymentGateway: {
    provider:      { type: String, default: "stripe" },
    publicKey:     { type: String, default: "" },
    secretKey:     { type: String, default: "" },
    webhookSecret: { type: String, default: "" },
    testMode:      { type: Boolean, default: true }
  },

  enableRegistration:  { type: Boolean, default: true  },
  maintenanceMode:     { type: Boolean, default: false },
  emailNotifications:  { type: Boolean, default: true  },
  smsNotifications:    { type: Boolean, default: false },

  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

module.exports = mongoose.model("SystemSettings", systemSettingsSchema);
