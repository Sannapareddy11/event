const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, unique: true, required: true },
  password: { type: String, required: true },

  role: {
    type: String,
    // NOTE: Roles are used both for UI routing and API authorization.
    // Keep legacy roles ("user") for existing accounts.
    enum: ["superadmin", "admin", "manager", "staff", "user", "vendor"],
    default: "admin"
  },
  status: {
    type: String,
    enum: ["pending", "active", "deactivated"],
    default: "active"
  },

  // Profile fields
  phone:      { type: String, default: "" },
  bio:        { type: String, default: "" },        // ← ADDED
  department: { type: String, default: "" },        // ← ADDED
  location:   { type: String, default: "" },        // ← ADDED (for address/location)
  avatar:     { type: String, default: "" },        // ← ADDED for profile picture

  // Vendor fields (used when role === "vendor")
  serviceType: { type: String, default: "" },
  rating:      { type: Number, default: 0 },

  // Tenant fields
  // Individual + Company are both supported; this is used by admin creation and super admin filtering/counts.
  type:      { type: String, enum: ["company", "individual"], default: "company" },
  ownerName: { type: String, default: "" },
  plan:      { type: String, default: "" },

  company: {
    name:    { type: String, default: "" },
    address: { type: String, default: "" },
    phone:   { type: String, default: "" },
    website: { type: String, default: "" },
    timezone:{ type: String, default: "Asia/Kolkata" },
    currency:{ type: String, default: "INR" },
    dateFormat: { type: String, default: "en-IN" }
  },

  subscription: {
    plan:      { type: mongoose.Schema.Types.ObjectId, ref: "SubscriptionPlan", default: null },
    expiresAt: { type: Date, default: null }
  },

  resetPasswordToken:   String,
  resetPasswordExpires: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  isStaff:   { type: Boolean, default: false }   // true = created by company admin, restricted access
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
