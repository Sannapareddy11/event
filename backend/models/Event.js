const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  type:        { type: String, required: true },
  startDate:   { type: Date },
  endDate:     { type: Date },
  organizer:   String,
  location:    String,
  description: String,
  guests:      { type: Number, default: 0 },
  duration:    { type: String, default: "" },
  status:      { type: String, enum: ["upcoming", "active", "completed", "cancelled"], default: "upcoming" },
  client: {
    name:    String,
    contact: String
  },
  budget:    { type: Number, default: 0 },
  allocated:  { type: Number, default: 0 },
  assignedStaff: [{ type: String }],
  // Per-staff allocated budgets: { "staff@email.com": 50000 }
  staffBudgets: { type: Map, of: Number, default: {} },
  assignedManager: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  vendor:    { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

module.exports = mongoose.model("Event", eventSchema);
