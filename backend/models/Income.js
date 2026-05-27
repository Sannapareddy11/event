const mongoose = require("mongoose");

const incomeSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, default: "Other" },
  description: String,
  source: { type: String, default: "" },   // donor name / sponsor
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ["pending", "received", "cancelled"], default: "pending" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Income", incomeSchema);
