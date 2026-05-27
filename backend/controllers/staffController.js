const Staff  = require("../models/Staff");
const User   = require("../models/User");
const bcrypt = require("bcryptjs");

async function getAllowedOwnerIds(reqUser) {
  if (reqUser.role === "superadmin") return null;
  if (reqUser.role === "admin") return [reqUser.id];
  if (reqUser.role === "manager") {
    const me = await User.findById(reqUser.id).select("createdBy");
    return me?.createdBy ? [me.createdBy.toString()] : [];
  }
  return [];
}

// Create staff + matching User account so they can login
exports.createStaff = async (req, res) => {
  try {
    const { name, email, phone, role, salary, department, status } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name and email required" });
    const normalizedRole = String(role || "").toLowerCase().trim();
    if (!["staff", "manager"].includes(normalizedRole)) {
      return res.status(400).json({ message: "Invalid role. Allowed: staff, manager" });
    }

    // If manager is creating staff, the company owner is their createdBy (admin)
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }

    // Check if a user with this email already exists
    let userAccount = await User.findOne({ email });
    let generatedPassword = null;

    if (userAccount) {
      // If user exists, just mark them as staff of this admin
      userAccount.isStaff  = true;
      userAccount.createdBy = ownerId;
      userAccount.role = normalizedRole;
      await userAccount.save();
    } else {
      // Generate password from name (first 3 letters) + phone (last 5 digits)
      const namePart = (name || "").substring(0, 3).toLowerCase();
      const phoneDigits = (phone || "").replace(/\D/g, "");
      const phonePart = phoneDigits.length >= 5 ? phoneDigits.substring(phoneDigits.length - 5) : phoneDigits.padEnd(5, "0");
      generatedPassword = namePart + phonePart;

      // Create a new User account so they can login at /login
      const hashed = await bcrypt.hash(generatedPassword, 10);
      userAccount = await User.create({
        name,
        email,
        password:  hashed,
        role:      normalizedRole,
        status:    "active",
        isStaff:   true,
        createdBy: ownerId,
        phone:     phone || "",
        department: department || normalizedRole,
      });
    }

    // Create Staff profile record
    const staff = await Staff.create({
      name,
      email,
      phone,
      role: null, // legacy Role model no longer used for staff roles
      roleName: normalizedRole,
      salary: salary || 0,
      department: department || "",
      status: status || "active", // Add status field
      user: userAccount._id, // Add user reference
      createdBy: ownerId
    });

    // Send password email if SMTP is configured (only for new users with generated password)
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (smtpUser && smtpPass && generatedPassword) {
      try {
        const nodemailer = require("nodemailer");
        const transporter = nodemailer.createTransport({
          host:   process.env.SMTP_HOST || "smtp.gmail.com",
          port:   Number(process.env.SMTP_PORT || 587),
          secure: false,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from:    `"Ultrakey It Platform" <${smtpUser}>`,
          to:      userAccount.email,
          subject: "Your Account Credentials",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">
              <h2 style="color:#0f172a">Welcome to Ultrakey It Platform</h2>
              <p>Hello <strong>${userAccount.name}</strong>,</p>
              <p>Your staff account has been created successfully. Here are your login credentials:</p>
              <div style="margin:16px 0;padding:14px 18px;background:#f0f9ff;border:1px solid #0ea5e9;border-radius:8px;">
                <p style="margin:0 0 8px 0;"><strong>Email:</strong> ${userAccount.email}</p>
                <p style="margin:0;"><strong>Password:</strong> ${generatedPassword}</p>
              </div>
              <p style="color:#6b7280;font-size:13px;">Please log in and change your password immediately for security.</p>
              <p style="color:#6b7280;font-size:13px;">If you did not request this account, please contact your administrator.</p>
            </div>
          `,
        });
      } catch (mailErr) {
        console.error("Mail error:", mailErr.message);
        // Continue even if email fails
      }
    }

    res.status(201).json({ ...staff.toObject(), userId: userAccount._id });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.listStaff = async (req, res) => {
  try {
    const q = {};
    if (req.user.role === "superadmin") {
      // superadmin sees all
    } else if (req.user.role === "admin") {
      q.createdBy = req.user.id;
    } else if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("isStaff createdBy");
      if (!me?.createdBy) return res.json([]);
      // manager sees staff created by the company admin who created them
      q.createdBy = me.createdBy;
    } else {
      // staff/others should not list staff directory
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    const staff = await Staff.find(q).populate("role").populate("user").sort({ createdAt: -1 });
    
    // Add roleId to each staff object
    const staffWithRoleId = staff.map(s => ({
      ...s.toObject(),
      roleId: s.role?._id,
      roleName: s.roleName || s.user?.role || "staff",
    }));
    
    res.json(staffWithRoleId);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.getStaff = async (req, res) => {
  try {
    const s = await Staff.findById(req.params.id).populate("role");
    if (!s) return res.status(404).json({ message: "Staff not found" });
    const allowedOwnerIds = await getAllowedOwnerIds(req.user);
    if (allowedOwnerIds && !allowedOwnerIds.includes(String(s.createdBy))) {
      return res.status(403).json({ message: "Unauthorized to access this staff member" });
    }
    res.json(s);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.updateStaff = async (req, res) => {
  try {
    const s = await Staff.findById(req.params.id);
    if (!s) return res.status(404).json({ message: "Staff not found" });
    const allowedOwnerIds = await getAllowedOwnerIds(req.user);
    if (allowedOwnerIds && !allowedOwnerIds.includes(String(s.createdBy))) {
      return res.status(403).json({ message: "Unauthorized to update this staff member" });
    }
    const { name, email, phone, role, salary, status, password } = req.body;
    
    if (name)              s.name   = name;
    if (email)             s.email  = email;
    if (phone)             s.phone  = phone;
    if (role !== undefined) {
      const normalizedRole = String(role || "").toLowerCase().trim();
      if (!["staff", "manager"].includes(normalizedRole)) {
        return res.status(400).json({ message: "Invalid role. Allowed: staff, manager" });
      }
      s.roleName = normalizedRole;
    }
    if (salary !== undefined) s.salary = salary;
    if (status)            s.status = status;
    await s.save();

    // If password provided, update User account too
    if ((password || role !== undefined) && email) {
      let ownerId = req.user.id;
      if (req.user.role === "manager") {
        const me = await User.findById(req.user.id).select("createdBy");
        if (me?.createdBy) ownerId = me.createdBy.toString();
      }
      const u = await User.findOne({ email, createdBy: ownerId });
      if (u) {
        if (password) u.password = await bcrypt.hash(password, 10);
        if (role !== undefined) u.role = s.roleName;
        await u.save();
      }
    }
    
    // Return staff with populated role
    const updatedStaff = await Staff.findById(s._id).populate("role");
    res.json(updatedStaff);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.deleteStaff = async (req, res) => {
  try {
    const s = await Staff.findById(req.params.id);
    if (!s) return res.status(404).json({ message: "Staff not found" });
    const allowedOwnerIds = await getAllowedOwnerIds(req.user);
    if (allowedOwnerIds && !allowedOwnerIds.includes(String(s.createdBy))) {
      return res.status(403).json({ message: "Unauthorized to delete this staff member" });
    }
    // Remove isStaff flag from User account but don't delete the user
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }
    const u = await User.findOne({ email: s.email, createdBy: ownerId });
    if (u) { u.isStaff = false; u.createdBy = null; await u.save(); }
    await s.deleteOne();
    res.json({ message: "Staff deleted" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};
