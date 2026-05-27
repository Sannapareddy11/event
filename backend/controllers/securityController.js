const SecuritySettings = require("../models/SecuritySettings");

// ── GET /api/security ─────────────────────────────────────────
exports.getSettings = async (req, res) => {
  try {
    let s = await SecuritySettings.findOne({ userId: req.user.id });
    if (!s) s = await SecuritySettings.create({ userId: req.user.id });
    res.json(s);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── PUT /api/security ─────────────────────────────────────────
exports.updateSettings = async (req, res) => {
  try {
    const allowed = ["twoFactorAuth","sessionTimeout","passwordExpiry","loginAttempts","ipWhitelist","auditLogging","passwordMinLength"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const s = await SecuritySettings.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ message: "Security settings saved", settings: s });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
