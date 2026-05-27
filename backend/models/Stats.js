const mongoose = require("mongoose");

const statsSchema = new mongoose.Schema({
  eventsManaged: { type: Number, default: 12000 },
  activeCompanies: { type: Number, default: 700 },
  happyCustomers: { type: Number, default: 53000 },
  uptime: { type: String, default: "99.9%" },
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model("Stats", statsSchema);
