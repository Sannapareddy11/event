// ── Attendee Controller ──────────────────────────────────────
const Attendee = require("../models/Attendee");
const AuditLog = require("../models/AuditLog");

const logAction = async (user, action, module, ip, status = "Success") => {
  try { await AuditLog.create({ user, action, module, ipAddress: ip || "unknown", status }); } catch (_) {}
};

exports.createAttendee = async (req, res) => {
  try {
    const User = require("../models/User");
    const { name, email, phone, event, ticketType, checkInStatus } = req.body;
    if (!name || !email || !event) return res.status(400).json({ message: "name, email and event are required" });
    // Manager-created attendees should belong to their company admin
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }
    const attendee = await Attendee.create({ name, email, phone, event, ticketType, checkInStatus: checkInStatus || "pending", createdBy: ownerId });
    await logAction(req.user.id, "Created attendee", "Attendees", req.ip);
    res.status(201).json(attendee);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.listAttendees = async (req, res) => {
  try {
    const User    = require("../models/User");
    const Event   = require("../models/Event");

    // If a specific event is requested, return attendees for that event
    if (req.query.event) {
      const attendees = await Attendee.find({ event: req.query.event }).populate("event", "title").sort({ createdAt: -1 });
      return res.json(attendees);
    }

    // Otherwise scope by role
    if (req.user.role === "superadmin") {
      // superadmin sees all
      const attendees = await Attendee.find({}).populate("event", "title").sort({ createdAt: -1 });
      return res.json(attendees);
    }

    if (req.user.role === "admin") {
      // Admin sees attendees for company events (admin + staff/manager created under them)
      const childUsers = await User.find({ createdBy: req.user.id }).select("_id");
      const ids = [req.user.id, ...childUsers.map(u => u._id.toString())];
      const myEvents = await Event.find({ createdBy: { $in: ids } }).select("_id");
      const myEventIds = myEvents.map(e => e._id);
      const attendees = await Attendee.find({ event: { $in: myEventIds } }).populate("event", "title").sort({ createdAt: -1 });
      return res.json(attendees);
    }

    // Staff/Manager: attendees scoped to assigned events or company events
    const userDoc = await User.findById(req.user.id);
    if (userDoc && userDoc.isStaff) {
      const assignedEvents = req.user.role === "manager" && userDoc.createdBy
        ? await Event.find({ createdBy: userDoc.createdBy }).select("_id")
        : await Event.find({ assignedStaff: userDoc.email }).select("_id");
      const assignedIds = assignedEvents.map(e => e._id);
      const attendees = await Attendee.find({ event: { $in: assignedIds } }).populate("event", "title").sort({ createdAt: -1 });
      return res.json(attendees);
    }

    // Individual user: attendees they created OR for their events
    const myEvents = await Event.find({ createdBy: req.user.id }).select("_id");
    const myEventIds = myEvents.map(e => e._id);
    const attendees = await Attendee.find({
      $or: [{ createdBy: req.user.id }, { event: { $in: myEventIds } }]
    }).populate("event", "title").sort({ createdAt: -1 });
    res.json(attendees);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.getAttendee = async (req, res) => {
  try {
    const a = await Attendee.findById(req.params.id).populate("event", "title");
    if (!a) return res.status(404).json({ message: "Attendee not found" });
    res.json(a);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.updateAttendee = async (req, res) => {
  try {
    const a = await Attendee.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Attendee not found" });
    Object.assign(a, req.body);
    await a.save();
    await logAction(req.user.id, "Updated attendee", "Attendees", req.ip);
    res.json(a);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.checkIn = async (req, res) => {
  try {
    const a = await Attendee.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Attendee not found" });
    a.checkInStatus = a.checkInStatus === "checked-in" ? "not-checked-in" : "checked-in";
    await a.save();
    res.json(a);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.deleteAttendee = async (req, res) => {
  try {
    const a = await Attendee.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Attendee not found" });
    await a.deleteOne();
    await logAction(req.user.id, "Deleted attendee", "Attendees", req.ip);
    res.json({ message: "Attendee deleted" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};
