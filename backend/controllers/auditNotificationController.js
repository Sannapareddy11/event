const AuditLog     = require("../models/AuditLog");
const Notification = require("../models/Notification");
const User         = require("../models/User");

// ═══════════════════════════════════════════════════════════════
// SHARED HELPER — call this from other controllers to push a
// real notification to any user
// Usage: await pushNotification(userId, "Title", "Message", "success", "Events")
// ═══════════════════════════════════════════════════════════════
exports.pushNotification = async (userId, title, message, type = "info", module = "General", link = null) => {
  try {
    await Notification.create({ user: userId, title, message, type, module, link });
  } catch (_) {} // never crash the calling action
};

// ── Audit Logs ────────────────────────────────────────────────
exports.listAuditLogs = async (req, res) => {
  try {
    const { role, id: currentUserId } = req.user;
    const q = {};
    
    // Role-based filtering
    if (role === "user" || role === "vendor" || role === "staff") {
      // Individual/staff users see only their own logs
      q.user = currentUserId;
    } else if (role === "manager") {
      // Manager sees own logs + logs in their admin's company
      const me = await User.findById(currentUserId).select("createdBy");
      if (!me?.createdBy) return res.json([]);
      const childUsers = await User.find({ createdBy: me.createdBy }).select("_id");
      q.user = { $in: [currentUserId, me.createdBy.toString(), ...childUsers.map(u => u._id.toString())] };
    } else if (role === 'admin') {
      // Company admin sees own logs + users created by them
      const childUsers = await User.find({ createdBy: currentUserId }).select("_id");
      q.user = { $in: [currentUserId, ...childUsers.map(u => u._id.toString())] };
    }
    // Superadmin sees all logs (no filtering)
    
    if (req.query.module) q.module = req.query.module;
    if (req.query.status) q.status = req.query.status;
    
    const logs = await AuditLog.find(q).sort({ createdAt: -1 }).limit(200);
    res.json(logs);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.getAuditLog = async (req, res) => {
  try {
    const log = await AuditLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: "Log not found" });
    res.json(log);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.deleteAuditLog = async (req, res) => {
  try {
    const log = await AuditLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: "Log not found" });
    await log.deleteOne();
    res.json({ message: "Log deleted" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Notifications — LIST (per logged-in user) ─────────────────
exports.listNotifications = async (req, res) => {
  try {
    const q = { user: req.user.id };
    if (req.query.read !== undefined) q.read = req.query.read === "true";
    const notifications = await Notification.find(q)
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Notifications — CREATE (superadmin sends to specific user) ─
exports.createNotification = async (req, res) => {
  try {
    const { userId, title, message, type, module, link } = req.body;
    if (!userId || !title || !message)
      return res.status(400).json({ message: "userId, title and message are required" });
    const n = await Notification.create({ user: userId, title, message, type: type || "info", module: module || "General", link: link || null });
    res.status(201).json(n);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Notifications — MARK ALL READ ────────────────────────────
exports.markRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id }, { read: true });
    res.json({ message: "All notifications marked as read" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Notifications — MARK ONE READ ────────────────────────────
exports.markOneRead = async (req, res) => {
  try {
    const n = await Notification.findOne({ _id: req.params.id, user: req.user.id });
    if (!n) return res.status(404).json({ message: "Not found" });
    n.read = true;
    await n.save();
    res.json(n);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Notifications — DELETE ONE ────────────────────────────────
exports.deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ message: "Deleted" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Notifications — DELETE ALL (clear all for this user) ─────
exports.clearAll = async (req, res) => {
  try {
    await Notification.deleteMany({ user: req.user.id });
    res.json({ message: "All notifications cleared" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

// ── Unread count ──────────────────────────────────────────────
exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ user: req.user.id, read: false });
    res.json({ count });
  } catch (e) { res.status(500).json({ message: e.message }); }
};
