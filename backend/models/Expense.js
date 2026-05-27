const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema({
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Event", 
    required: true,
    index: true 
  },
  title: { type: String, required: true },
  category: { type: String, required: true },
  amount: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  description: String,
  vendor: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User",
    default: null 
  },
  vendorName: { type: String, default: "" }, // for manual entry
  date: { type: Date, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  // IMPORTANT
  addedBy: { type: String, default: "" },
  staffEmail: { type: String, default: "" },
  userName: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Expense", expenseSchema);
