const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  originalName:{ type: String, required: true },
  mimetype:    { type: String, required: true },
  size:        { type: Number, required: true },
  path:        { type: String, required: true },     // server path
  url:         { type: String, required: true },     // public URL
  category:    { type: String, default: "General" }, // Documents, Images, Spreadsheets, Other
  description: { type: String, default: "" },
  event:       { type: mongoose.Schema.Types.ObjectId, ref: "Event", default: null },
  uploadedBy:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  isActive:    { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("File", fileSchema);
