const SystemSettings = require("../models/SystemSettings");
const AuditLog       = require("../models/AuditLog");
const multer         = require("multer");
const path           = require("path");
const fs             = require("fs");

// Configure multer for logo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, "../uploads/logos");
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `logo-${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// ✅ Export upload so routes can use it
exports.upload = upload;

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "System Settings", ipAddress: ip || "unknown" }); } catch (_) {}
};

// ── Upload logo ───────────────────────────────────────────────
exports.uploadLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const logoUrl = `/uploads/logos/${req.file.filename}`;
    
    let settings = await SystemSettings.findOne({ singleton: true });
    if (!settings) {
      settings = new SystemSettings({ singleton: true });
    }
    
    settings.logoUrl = logoUrl;
    await settings.save();

    await log(req.user.id, "Uploaded platform logo", req.ip);
    
    res.json({ 
      message: "Logo uploaded successfully",
      logoUrl: logoUrl 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── Get settings (creates default if none exist) ──────────────
exports.getSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne({ singleton: true });
    if (!settings) {
      settings = await SystemSettings.create({ singleton: true });
    }
    const safe = settings.toObject();
    if (safe.emailSmtp?.password)           safe.emailSmtp.password           = safe.emailSmtp.password ? "••••••" : "";
    if (safe.paymentGateway?.secretKey)     safe.paymentGateway.secretKey     = safe.paymentGateway.secretKey ? "••••••" : "";
    if (safe.paymentGateway?.webhookSecret) safe.paymentGateway.webhookSecret = safe.paymentGateway.webhookSecret ? "••••••" : "";
    if (safe.logoUrl) {
      safe.logoUrl = safe.logoUrl.startsWith('/') ? safe.logoUrl : `/${safe.logoUrl}`;
    }
    res.json(safe);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Save / update settings ────────────────────────────────────
exports.saveSettings = async (req, res) => {
  try {
    const {
      platformName, timezone,
      emailSmtp, paymentGateway,
      enableRegistration, maintenanceMode,
      emailNotifications, smsNotifications,
      logoUrl
    } = req.body;

    let settings = await SystemSettings.findOne({ singleton: true });
    if (!settings) settings = new SystemSettings({ singleton: true });

    if (platformName !== undefined) settings.platformName = platformName;
    if (timezone     !== undefined) settings.timezone     = timezone;

    if (emailSmtp) {
      if (emailSmtp.host       !== undefined) settings.emailSmtp.host       = emailSmtp.host;
      if (emailSmtp.port       !== undefined) settings.emailSmtp.port       = emailSmtp.port;
      if (emailSmtp.username   !== undefined) settings.emailSmtp.username   = emailSmtp.username;
      if (emailSmtp.encryption !== undefined) settings.emailSmtp.encryption = emailSmtp.encryption;
      if (emailSmtp.password && emailSmtp.password !== "••••••••") {
        settings.emailSmtp.password = emailSmtp.password;
      }
    }

    if (paymentGateway) {
      if (paymentGateway.provider  !== undefined) settings.paymentGateway.provider  = paymentGateway.provider;
      if (paymentGateway.publicKey !== undefined) settings.paymentGateway.publicKey = paymentGateway.publicKey;
      if (paymentGateway.testMode  !== undefined) settings.paymentGateway.testMode  = paymentGateway.testMode;
      if (paymentGateway.secretKey && paymentGateway.secretKey !== "••••••••") {
        settings.paymentGateway.secretKey = paymentGateway.secretKey;
      }
      if (paymentGateway.webhookSecret && paymentGateway.webhookSecret !== "••••••••") {
        settings.paymentGateway.webhookSecret = paymentGateway.webhookSecret;
      }
    }

    if (enableRegistration  !== undefined) settings.enableRegistration  = enableRegistration;
    if (maintenanceMode     !== undefined) settings.maintenanceMode     = maintenanceMode;
    if (emailNotifications  !== undefined) settings.emailNotifications  = emailNotifications;
    if (smsNotifications    !== undefined) settings.smsNotifications    = smsNotifications;
    if (logoUrl             !== undefined) settings.logoUrl             = logoUrl;

    settings.updatedBy = req.user.id;
    await settings.save();

    await log(req.user.id, "Updated system settings", req.ip);
    res.json({ message: "Settings saved successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};