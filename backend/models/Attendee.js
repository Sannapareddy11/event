const mongoose = require("mongoose");

const attendeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: String,
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  ticketType: { type: String, enum: ["Regular", "VIP", "Premium"], default: "Regular" },
  checkInStatus: { type: String, enum: ["pending", "checked-in", "not-checked-in"], default: "pending" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Attendee", attendeeSchema);
