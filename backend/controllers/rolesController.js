const Role     = require("../models/Role");
const User     = require("../models/User");
const AuditLog = require("../models/AuditLog");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Roles & Permissions", ipAddress: ip || "unknown" }); } catch (_) {}
};

// ── List all roles (created by this admin + system roles) ─────
exports.listRoles = async (req, res) => {
  try {
    const q = req.user.role === "superadmin"
      ? {}
      : { $or: [{ createdBy: req.user.id }, { isSystem: true }] };
    const roles = await Role.find(q).populate("createdBy", "name email").sort({ createdAt: -1 });
    res.json(roles);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Create role ───────────────────────────────────────────────
exports.createRole = async (req, res) => {
  try {
    const { name, description, permissions, color } = req.body;
    if (!name) return res.status(400).json({ message: "Role name is required" });
    const role = await Role.create({
      name,
      description: description || "",
      permissions: permissions || [],
      color:       color || "blue",
      isSystem:    false,
      createdBy:   req.user.id,
    });
    await log(req.user.id, `Created role: ${name}`, req.ip);
    res.status(201).json(role);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Get single role ───────────────────────────────────────────
exports.getRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id).populate("createdBy", "name email");
    if (!role) return res.status(404).json({ message: "Role not found" });
    if (req.user.role !== "superadmin" && !role.isSystem && String(role.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ message: "Unauthorized to access this role" });
    }
    res.json(role);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Update role ───────────────────────────────────────────────
exports.updateRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: "Role not found" });
    if (role.isSystem) return res.status(403).json({ message: "System roles cannot be modified" });
    if (req.user.role !== "superadmin" && String(role.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ message: "Unauthorized to update this role" });
    }
    const { name, description, permissions, color } = req.body;
    if (name        !== undefined) role.name        = name;
    if (description !== undefined) role.description = description;
    if (permissions !== undefined) role.permissions = permissions;
    if (color       !== undefined) role.color       = color;
    await role.save();
    await log(req.user.id, `Updated role: ${role.name}`, req.ip);
    res.json(role);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Delete role ───────────────────────────────────────────────
exports.deleteRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: "Role not found" });
    if (role.isSystem) return res.status(403).json({ message: "System roles cannot be deleted" });
    if (req.user.role !== "superadmin" && String(role.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ message: "Unauthorized to delete this role" });
    }
    await Role.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted role: ${role.name}`, req.ip);
    res.json({ message: "Role deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Assign role to user ───────────────────────────────────────
// exports.assignRole = async (req, res) => {
//   try {
//     const { userId, roleId } = req.body;
//     if (!userId || !roleId) return res.status(400).json({ message: "userId and roleId are required" });
//     const user = await User.findById(userId);
//     if (!user) return res.status(404).json({ message: "User not found" });
//     const role = await Role.findById(roleId);
//     if (!role) return res.status(404).json({ message: "Role not found" });
//     // Store role name in user's department field as a tag, and update display
//     user.department = role.name;
//     await user.save();
//     await log(req.user.id, `Assigned role "${role.name}" to user ${user.name}`, req.ip);
//     res.json({ message: "Role assigned", user, role });
//   } catch (err) { res.status(500).json({ message: err.message }); }
// };

// ── Seed default system roles for a new admin ─────────────────
exports.seedDefaultRoles = async (adminId) => {
  try {
    const existing = await Role.findOne({ createdBy: adminId, isSystem: true });
    if (existing) return; // already seeded
    const defaults = [
      { name: "Event Manager",  description: "Manages events and tasks",       permissions: ["events","tasks","budget","expenses","vendors","reports","files","notifications"], color: "green",  isSystem: true },
      { name: "Accountant",     description: "Financial management access",    permissions: ["budget","expenses","reports","files"],                                              color: "amber",  isSystem: true },
      { name: "Staff",          description: "Basic operational access",       permissions: ["tasks","files","notifications"],                                                    color: "gray",   isSystem: true },
      { name: "Coordinator",    description: "Coordinates events and vendors", permissions: ["events","tasks","vendors","clients","attendees","notifications"],                   color: "blue",   isSystem: true },
    ];
    await Role.insertMany(defaults.map(r => ({ ...r, createdBy: adminId })));
  } catch (_) {}
};
