const mongoose = require("mongoose");
const heroSectionSchema = new mongoose.Schema({
  heading: {
    type: String,
    default: "The Complete ERP for Event Management Companies"
  },
  subtitle: {
    type: String,
    default: "Event Management Companies"
  },
  description: {
    type: String,
    default: "Manage tenants, events, teams, and revenue on one powerful platform. Built for agencies, planners, and enterprise event businesses."
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model("HeroSection", heroSectionSchema);
