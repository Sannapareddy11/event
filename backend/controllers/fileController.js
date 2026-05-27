const FileModel = require("../models/File");
const AuditLog  = require("../models/AuditLog");
const multer    = require("multer");
const path      = require("path");
const fs        = require("fs");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "File Manager", ipAddress: ip || "unknown" }); } catch (_) {}
};

// ── Multer storage ────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, "../uploads/files");
    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const unique = `file-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, unique);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "image/jpeg", "image/png", "image/gif", "image/webp",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain", "text/csv",
    ];
    if (allowed.includes(file.mimetype)) { cb(null, true); }
    else { cb(new Error("File type not allowed"), false); }
  }
});

exports.upload = upload;

// ── List files ────────────────────────────────────────────────
exports.listFiles = async (req, res) => {
  try {
    const q = { isActive: true };
    // Non-superadmin sees only their own files
    if (req.user.role !== "superadmin") q.uploadedBy = req.user.id;
    if (req.query.category) q.category = req.query.category;
    if (req.query.event)    q.event    = req.query.event;
    const files = await FileModel.find(q)
      .populate("uploadedBy", "name email")
      .populate("event", "title")
      .sort({ createdAt: -1 });
    res.json(files);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Upload file ───────────────────────────────────────────────
exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    // Check subscription storage limit
    const User = require("../models/User");
    const userDoc = await User.findById(req.user.id).populate("subscription.plan");
    if (userDoc.subscription?.plan?.storageLimitGB && userDoc.subscription.plan.storageLimitGB > 0) {
      const FileModel = require("../models/File");
      const userFiles = await FileModel.find({ uploadedBy: req.user.id });
      const currentStorageMB = userFiles.reduce((total, file) => total + (file.size / (1024 * 1024)), 0);
      const storageLimitMB = userDoc.subscription.plan.storageLimitGB * 1024;
      const newFileSizeMB = req.file.size / (1024 * 1024);
      
      if (currentStorageMB + newFileSizeMB > storageLimitMB) {
        return res.status(403).json({ 
          message: `Storage limit reached. Your ${userDoc.subscription.plan.name} plan allows maximum ${userDoc.subscription.plan.storageLimitGB}GB. Current usage: ${currentStorageMB.toFixed(1)}MB` 
        });
      }
    }

    const { description, category, event } = req.body;

    // Determine category from mime type if not provided
    let autoCategory = category || "Other";
    if (!category) {
      if (req.file.mimetype.startsWith("image/"))      autoCategory = "Images";
      else if (req.file.mimetype === "application/pdf") autoCategory = "Documents";
      else if (req.file.mimetype.includes("sheet") || req.file.mimetype.includes("excel") || req.file.mimetype === "text/csv") autoCategory = "Spreadsheets";
      else if (req.file.mimetype.includes("word"))     autoCategory = "Documents";
    }

    const url = `/uploads/files/${req.file.filename}`;

    const file = await FileModel.create({
      name:         req.file.filename,
      originalName: req.file.originalname,
      mimetype:     req.file.mimetype,
      size:         req.file.size,
      path:         req.file.path,
      url,
      category:     autoCategory,
      description:  description || "",
      event:        event || null,
      uploadedBy:   req.user.id,
    });

    await log(req.user.id, `Uploaded file: ${req.file.originalname}`, req.ip);
    const populated = await FileModel.findById(file._id).populate("uploadedBy", "name email").populate("event", "title");
    res.status(201).json(populated);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Get single file ───────────────────────────────────────────
exports.getFile = async (req, res) => {
  try {
    const file = await FileModel.findById(req.params.id).populate("uploadedBy", "name email").populate("event", "title");
    if (!file) return res.status(404).json({ message: "File not found" });
    res.json(file);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Update file metadata ──────────────────────────────────────
exports.updateFile = async (req, res) => {
  try {
    const file = await FileModel.findById(req.params.id);
    if (!file) return res.status(404).json({ message: "File not found" });
    const { description, category, event } = req.body;
    if (description !== undefined) file.description = description;
    if (category    !== undefined) file.category    = category;
    if (event       !== undefined) file.event       = event || null;
    await file.save();
    await log(req.user.id, `Updated file metadata: ${file.originalName}`, req.ip);
    res.json(file);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Delete file ───────────────────────────────────────────────
exports.deleteFile = async (req, res) => {
  try {
    const file = await FileModel.findById(req.params.id);
    if (!file) return res.status(404).json({ message: "File not found" });
    // Delete physical file
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    await FileModel.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted file: ${file.originalName}`, req.ip);
    res.json({ message: "File deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
