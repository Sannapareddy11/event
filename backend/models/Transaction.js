const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({
  vendor:        { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount:        { type: Number, required: true },
  currency:      { type: String, default: "INR" },
  type:          { type: String, enum: ["invoice", "payment"], default: "invoice" },
  status:        { type: String, enum: ["pending", "paid", "failed", "overdue", "cancelled"], default: "pending" },
  description:   String,
  paymentMethod: { type: String, default: null },
  paymentDate:   { type: Date,   default: null },
  metadata:      { type: Object, default: {} }
}, { timestamps: true });

module.exports = mongoose.model("Transaction", transactionSchema);
