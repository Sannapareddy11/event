const Task = require("../models/Task");
const AuditLog = require("../models/AuditLog");

const log = async (user, action, ip) => {
  try { await AuditLog.create({ user, action, module: "Task Management", ipAddress: ip || "unknown" }); } catch (_) {}
};

exports.createTask = async (req, res) => {
  try {
    const User  = require("../models/User");
    const { name, description, event, assignedTo, deadline, priority, status } = req.body;
    if (!name) return res.status(400).json({ message: "Task name is required" });

    // Manager-created tasks should belong to their company admin
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }

    const task = await Task.create({
      name,
      description: description || "",   // ✅ save description
      event:       event      || undefined,
      assignedTo:  assignedTo || undefined,
      deadline:    deadline   || undefined,
      priority:    priority   || "medium",
      status:      status     || "pending",  // ✅ save status from frontend
      createdBy:   ownerId
    });

    await log(req.user.id, "Created task: " + name, req.ip);

    const populated = await Task.findById(task._id)
      .populate("event",      "title")
      .populate("assignedTo", "name email");
    res.status(201).json(populated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.listTasks = async (req, res) => {
  try {
    const Staff = require("../models/Staff");
    const User  = require("../models/User");
    const Event = require("../models/Event");

    const populate = [
      { path: "event",      select: "title" },
      { path: "assignedTo", select: "name email" }
    ];

    if (req.user.role === "superadmin") {
      const q = {};
      if (req.query.event)      q.event      = req.query.event;
      if (req.query.assignedTo) q.assignedTo = req.query.assignedTo;
      if (req.query.status)     q.status     = req.query.status;
      const tasks = await Task.find(q).populate(populate).sort({ createdAt: -1 });
      return res.json(tasks);
    }

    if (req.user.role === "admin") {
      const childUsers = await User.find({ createdBy: req.user.id }).select("_id");
      const ids = [req.user.id, ...childUsers.map(u => u._id.toString())];
      const q = { createdBy: { $in: ids } };
      if (req.query.event)      q.event      = req.query.event;
      if (req.query.assignedTo) q.assignedTo = req.query.assignedTo;
      if (req.query.status)     q.status     = req.query.status;
      const tasks = await Task.find(q).populate(populate).sort({ createdAt: -1 });
      return res.json(tasks);
    }

    const userDoc = await User.findById(req.user.id);
    if (userDoc && userDoc.isStaff) {
      // Managers see all company tasks (owned by their company admin)
      if (req.user.role === "manager" && userDoc.createdBy) {
        const q = { createdBy: userDoc.createdBy };
        if (req.query.event)      q.event      = req.query.event;
        if (req.query.assignedTo) q.assignedTo = req.query.assignedTo;
        if (req.query.status)     q.status     = req.query.status;
        const tasks = await Task.find(q).populate(populate).sort({ createdAt: -1 });
        return res.json(tasks);
      }

      const staffRecord = await Staff.findOne({ email: userDoc.email });
      if (staffRecord) {
        const q = { assignedTo: staffRecord._id };
        if (req.query.status) q.status = req.query.status;
        const tasks = await Task.find(q).populate(populate).sort({ createdAt: -1 });
        return res.json(tasks);
      }
      return res.json([]);
    }

    const q = { createdBy: req.user.id };
    if (req.query.event)  q.event  = req.query.event;
    if (req.query.status) q.status = req.query.status;
    const tasks = await Task.find(q).populate(populate).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("event",      "title")
      .populate("assignedTo", "name email");
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    // ✅ FIX: explicit field updates instead of Object.assign
    // This ensures only known fields are updated and nothing gets corrupted
    const { name, description, event, assignedTo, deadline, priority, status } = req.body;

    if (name        !== undefined) task.name        = name;
    if (description !== undefined) task.description = description;
    if (event       !== undefined) task.event       = event || null;
    if (assignedTo  !== undefined) task.assignedTo  = assignedTo || null;
    if (deadline    !== undefined) task.deadline    = deadline || null;
    if (priority    !== undefined) task.priority    = priority;
    if (status      !== undefined) task.status      = status;   // ✅ status now saves correctly

    await task.save();
    await log(req.user.id, "Updated task: " + task.name, req.ip);

    const updated = await Task.findById(req.params.id)
      .populate("event",      "title")
      .populate("assignedTo", "name email");
    res.json(updated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    await task.deleteOne();
    await log(req.user.id, "Deleted task: " + task.name, req.ip);
    res.json({ message: "Task deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};