const Event = require("../models/Event");
const Staff = require("../models/Staff");
const User = require("../models/User");
const Client = require("../models/Client");
const Attendee = require("../models/Attendee");
const Task = require("../models/Task");

async function getCompanyOwnerId(reqUser) {
  if (reqUser.role === "superadmin") return null;
  if (reqUser.role === "admin") return reqUser.id;
  if (reqUser.role === "manager") {
    const me = await User.findById(reqUser.id).select("createdBy");
    return me?.createdBy ? me.createdBy.toString() : reqUser.id;
  }
  if (reqUser.role === "staff") {
    const me = await User.findById(reqUser.id).select("createdBy email");
    return me?.createdBy ? me.createdBy.toString() : reqUser.id;
  }
  return reqUser.id;
}

exports.search = async (req, res) => {
  try {
    const qRaw = String(req.query.q || "").trim();
    if (!qRaw) return res.json({ q: "", results: {} });
    const rx = new RegExp(qRaw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const ownerId = await getCompanyOwnerId(req.user);
    const limit = Math.min(20, Math.max(1, Number(req.query.limit || 5)));

    // ── Scope helpers ───────────────────────────────────────────
    const companyUserIds = async () => {
      if (req.user.role === "superadmin") return null;
      if (!ownerId) return [req.user.id];
      const childUsers = await User.find({ createdBy: ownerId }).select("_id");
      return [ownerId, ...childUsers.map(u => u._id.toString())];
    };

    const ids = await companyUserIds();

    // ── Events ──────────────────────────────────────────────────
    let events = [];
    if (req.user.role === "superadmin") {
      events = await Event.find({ $or: [{ title: rx }, { location: rx }, { type: rx }] })
        .select("title location type status startDate endDate createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (req.user.role === "staff") {
      const me = await User.findById(req.user.id).select("email");
      events = await Event.find({
        assignedStaff: me?.email || "",
        $or: [{ title: rx }, { location: rx }, { type: rx }],
      })
        .select("title location type status startDate endDate createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (ids) {
      events = await Event.find({
        createdBy: { $in: ids },
        $or: [{ title: rx }, { location: rx }, { type: rx }],
      })
        .select("title location type status startDate endDate createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    // ── Staff directory (admin/manager only) ────────────────────
    let staff = [];
    if (req.user.role === "superadmin") {
      staff = await Staff.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }] })
        .select("name email phone roleName status createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (req.user.role === "admin" || req.user.role === "manager") {
      staff = await Staff.find({
        createdBy: ownerId,
        $or: [{ name: rx }, { email: rx }, { phone: rx }],
      })
        .select("name email phone roleName status createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    // ── Vendors (User role vendor) ──────────────────────────────
    let vendors = [];
    if (req.user.role === "superadmin") {
      vendors = await User.find({ role: "vendor", $or: [{ name: rx }, { email: rx }, { phone: rx }, { "company.name": rx }] })
        .select("name email phone status serviceType rating company createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (req.user.role === "staff") {
      vendors = await User.find({ role: "vendor", status: "active", $or: [{ name: rx }, { email: rx }, { phone: rx }, { "company.name": rx }] })
        .select("name email phone status serviceType rating company createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (ownerId) {
      vendors = await User.find({ role: "vendor", createdBy: ownerId, $or: [{ name: rx }, { email: rx }, { phone: rx }, { "company.name": rx }] })
        .select("name email phone status serviceType rating company createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    // ── Clients (admin/manager only) ────────────────────────────
    let clients = [];
    if (req.user.role === "superadmin") {
      clients = await Client.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }, { company: rx }] })
        .select("name email phone company createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (req.user.role === "admin" || req.user.role === "manager") {
      const createdByScope = req.user.role === "manager" ? ownerId : { $in: ids };
      clients = await Client.find({
        createdBy: createdByScope,
        $or: [{ name: rx }, { email: rx }, { phone: rx }, { company: rx }],
      })
        .select("name email phone company createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    // ── Attendees (all roles but scoped) ────────────────────────
    let attendees = [];
    if (req.user.role === "superadmin") {
      attendees = await Attendee.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }] })
        .select("name email phone event createdBy status")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (req.user.role === "staff") {
      const me = await User.findById(req.user.id).select("email");
      const evs = await Event.find({ assignedStaff: me?.email || "" }).select("_id").limit(200);
      attendees = await Attendee.find({
        event: { $in: evs.map(e => e._id) },
        $or: [{ name: rx }, { email: rx }, { phone: rx }],
      })
        .select("name email phone event createdBy status")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (ids) {
      const myEvents = await Event.find({ createdBy: { $in: ids } }).select("_id").limit(500);
      attendees = await Attendee.find({
        event: { $in: myEvents.map(e => e._id) },
        $or: [{ name: rx }, { email: rx }, { phone: rx }],
      })
        .select("name email phone event createdBy status")
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    // ── Tasks (scoped by existing semantics) ────────────────────
    let tasks = [];
    if (req.user.role === "superadmin") {
      tasks = await Task.find({ $or: [{ name: rx }, { description: rx }] })
        .select("name status priority deadline event assignedTo createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    } else if (req.user.role === "staff") {
      const me = await User.findById(req.user.id).select("email");
      const staffRecord = me?.email ? await Staff.findOne({ email: me.email }).select("_id") : null;
      if (staffRecord) {
        tasks = await Task.find({ assignedTo: staffRecord._id, $or: [{ name: rx }, { description: rx }] })
          .select("name status priority deadline event assignedTo createdBy")
          .sort({ createdAt: -1 })
          .limit(limit);
      }
    } else if (ownerId) {
      tasks = await Task.find({ createdBy: ownerId, $or: [{ name: rx }, { description: rx }] })
        .select("name status priority deadline event assignedTo createdBy")
        .sort({ createdAt: -1 })
        .limit(limit);
    }

    res.json({
      q: qRaw,
      results: {
        events,
        staff,
        vendors,
        clients,
        attendees,
        tasks,
      },
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

