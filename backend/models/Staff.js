const mongoose = require("mongoose");

const staffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: String,
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Role"
  },
  // Predefined app role for login/sidebar ("staff" | "manager")
  roleName: { type: String, enum: ["staff", "manager"], default: "staff" },
  salary: { type: Number, default: 0 },
  department: String,
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  // Link back to the login account created for this staff member
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Staff", staffSchema);
