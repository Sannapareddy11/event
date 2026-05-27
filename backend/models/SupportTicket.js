const mongoose = require("mongoose");

const supportTicketSchema = new mongoose.Schema({
  ticketId:    { type: String, unique: true },   // auto-generated e.g. TKT-001
  tenant:      { type: String, required: true },  // tenant name (string, not ref)
  issueTitle:  { type: String, required: true },
  description: { type: String, required: true },
  priority:    { type: String, enum: ["low","medium","high","urgent","critical"], default: "medium" },
  status:      { type: String, enum: ["open","in_progress","pending","resolved","closed"], default: "open" },
  category:    { type: String, enum: ["Technical","Billing","Access","Performance","Other"], default: "Technical" },
  assignedTo:  { type: String, default: "Support Team" },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  resolvedAt:  { type: Date, default: null },
  notes:       { type: String, default: "" },
  replies:     [{
    message:    { type: String, required: true },
    createdBy:  { type: String, required: true },
    userId:     { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isAdmin:    { type: Boolean, default: false },
    createdAt:  { type: Date, default: Date.now }
  }]
}, { timestamps: true });

// Auto-generate ticketId before saving
supportTicketSchema.pre("save", async function (next) {
  if (!this.ticketId) {
    const count = await mongoose.model("SupportTicket").countDocuments();
    this.ticketId = `TKT-${String(count + 1).padStart(3, "0")}`;
  }
  // Set resolvedAt when status changes to resolved/closed
  if ((this.status === "resolved" || this.status === "closed") && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }
  next();
});

module.exports = mongoose.model("SupportTicket", supportTicketSchema);
