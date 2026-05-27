const User   = require("../models/User");
const bcrypt = require("bcryptjs");
const AuditLog = require("../models/AuditLog");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Admin Management", ipAddress: ip || "unknown" }); } catch (_) {}
};

exports.createAdmin = async (req, res) => {
  try {
    const { name, email, password, role, phone, type, ownerName, plan, company } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email, and password are required" });
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "Email already registered" });
    const hashedPassword = await bcrypt.hash(password, 10);
    
    console.log("🔧 Creating admin with plan:", plan);
    
    // Try to assign proper subscription plan if plan is specified
    let subscriptionData = null;
    if (plan) {
      try {
        const SubscriptionPlan = require("../models/SubscriptionPlan");
        let subscriptionPlan = await SubscriptionPlan.findOne({ 
          name: { $regex: new RegExp(`^${plan.trim()}$`, 'i') } 
        });
        
        if (!subscriptionPlan) {
          console.log(`⚠️ No exact match found for: "${plan}". Available plans:`);
          const allPlans = await SubscriptionPlan.find({}).select('name');
          console.log(allPlans.map(p => p.name));
          
          // Try partial match
          const partialMatch = await SubscriptionPlan.findOne({
            name: { $regex: new RegExp(plan.trim(), 'i') }
          });
          if (partialMatch) {
            console.log(`✅ Found partial match: ${partialMatch.name}`);
            subscriptionPlan = partialMatch;
          }
        }
        
        if (subscriptionPlan) {
          const expiresAt = subscriptionPlan.durationDays > 0 
            ? new Date(Date.now() + subscriptionPlan.durationDays * 86400000) 
            : null;
          
          subscriptionData = {
            plan: subscriptionPlan._id,
            expiresAt: expiresAt
          };
          
          console.log(`✅ Assigned subscription plan: ${subscriptionPlan.name}`);
        } else {
          console.log(`⚠️ No subscription plan found for: ${plan}`);
        }
      } catch (error) {
        console.error("Error assigning subscription plan:", error);
      }
    }
    
    const admin = await User.create({ 
      name, 
      email, 
      password: hashedPassword, 
      role: role || "admin", 
      status: "active", 
      createdBy: req.user.id,
      phone,
      type,
      ownerName,
      plan: plan?.trim(), 
      subscription: subscriptionData, 
      company: company || {
        name: type === 'company' ? name : ownerName,
        phone: phone
      }
    });
    
    console.log(`✅ Created admin ${name} with subscription:`, !!subscriptionData);
    await log(req.user.id, `Created admin: ${name}`, req.ip);
    res.json(admin);
  } catch (error) { 
    console.error("❌ Error creating admin:", error);
    res.status(500).json({ message: error.message }); 
  }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, role, status, phone, tenantName } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // User limit check removed - all plans now have unlimited users
    // const adminUser = await User.findById(req.user.id).populate("subscription.plan");
    // if (adminUser.subscription?.plan?.userLimit && adminUser.subscription.plan.userLimit > 0) {
    //   const currentUserCount = await User.countDocuments({ createdBy: req.user.id });
    //   if (currentUserCount >= adminUser.subscription.plan.userLimit) {
    //     return res.status(403).json({ 
    //       message: `User limit reached. Your ${adminUser.subscription.plan.name} plan allows maximum ${adminUser.subscription.plan.userLimit} users.` 
    //     });
    //   }
    // }

    // Generate password from name (first 3 letters) + phone (last 5 digits)
    const namePart = (name || "").substring(0, 3).toLowerCase();
    const phoneDigits = (phone || "").replace(/\D/g, "");
    const phonePart = phoneDigits.length >= 5 ? phoneDigits.substring(phoneDigits.length - 5) : phoneDigits.padEnd(5, "0");
    const defaultPwd = namePart + phonePart;
    const hashedPassword = await bcrypt.hash(defaultPwd, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "staff",
      status: status || "active",
      phone,
      tenantName,
      createdBy: req.user.id
    });

    // Send password email if SMTP is configured
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (smtpUser && smtpPass) {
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
          to:      user.email,
          subject: "Your Account Credentials",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">
              <h2 style="color:#0f172a">Welcome to Ultrakey It Platform</h2>
              <p>Hello <strong>${user.name}</strong>,</p>
              <p>Your account has been created successfully. Here are your login credentials:</p>
              <div style="margin:16px 0;padding:14px 18px;background:#f0f9ff;border:1px solid #0ea5e9;border-radius:8px;">
                <p style="margin:0 0 8px 0;"><strong>Email:</strong> ${user.email}</p>
                <p style="margin:0;"><strong>Password:</strong> ${defaultPwd}</p>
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

    await log(req.user.id, `Created user: ${name}`, req.ip);
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createUserByAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email, and password are required" });
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "Email already registered" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword, role: "user", status: "active", createdBy: req.user.id });
    await log(req.user.id, `Created user: ${name}`, req.ip);
    res.json(user);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { userId, role } = req.body;
    const allowedRoles = ["admin", "superadmin", "user", "vendor"];
    if (!allowedRoles.includes(role)) return res.status(400).json({ message: "Invalid role" });
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.role = role;
    await user.save();
    await log(req.user.id, `Updated role of ${user.name} to ${role}`, req.ip);
    res.json({ message: "User role updated successfully", user });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.dashboard = async (req, res) => {
  try {
    const Event        = require("../models/Event");
    const Transaction  = require("../models/Transaction");

    const [totalUsers, totalAdmins, totalVendors, totalEvents, activeSubscriptions, revenueAgg, totalCompanies, totalIndividuals] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ role: "vendor" }),
      Event.countDocuments(),
      User.countDocuments({ "subscription.plan": { $ne: null } }),
      Transaction.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      // Match TenantManagement filtering: only admins with type='company'
      User.countDocuments({ role: "admin", type: "company" }),
      User.countDocuments({ role: "admin", type: "individual" })
    ]);

    const totalRevenue = (revenueAgg[0] && revenueAgg[0].total) || 0;
    res.json({ totalUsers, totalAdmins, totalVendors, totalEvents, activeSubscriptions, totalRevenue, totalCompanies, totalIndividuals });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.listUsers = async (req, res) => {
  try {
    const q = {};
    if (req.user.role === "admin") {
      const childUsers = await User.find({ createdBy: req.user.id }).select("_id");
      q._id = { $in: [req.user.id, ...childUsers.map(u => u._id)] };
    }
    if (req.query.role)   q.role   = req.query.role;
    if (req.query.status) q.status = req.query.status;
    if (req.query.type)   q.type   = req.query.type;
    if (req.query.plan)   q.plan   = { $regex: new RegExp(`^${req.query.plan}$`, 'i') };
    if (req.query.search) {
      q.$or = [
        { name:       { $regex: req.query.search, $options: "i" } },
        { email:      { $regex: req.query.search, $options: "i" } },
        { phone:      { $regex: req.query.search, $options: "i" } },
        { ownerName:  { $regex: req.query.search, $options: "i" } },
      ];
    }
    const users = await User.find(q).select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, email, company, role, status, serviceType, rating, ownerName, plan, phone, type } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    if (name)      user.name      = name;
    if (email)     user.email     = email;
    if (company)   user.company   = company;
    if (role)      user.role      = role;
    if (status)    user.status    = status;
    if (phone)     user.phone     = phone;
    if (type)      user.type      = type;
    if (ownerName) user.ownerName = ownerName;       
    if (plan)      user.plan      = plan?.trim();    
    if (serviceType !== undefined) user.serviceType = serviceType;
    if (rating !== undefined)      user.rating      = Number(rating) || 0;
    
    await user.save();
    await log(req.user.id, `Updated user: ${user.name}`, req.ip);
    res.json(user);
  } catch (error) { 
    res.status(500).json({ message: error.message }); 
  }
};

exports.deactivateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.status = "deactivated";
    await user.save();
    await log(req.user.id, `Deactivated user: ${user.name}`, req.ip);
    res.json({ message: "User deactivated", user });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await User.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted user: ${user.name}`, req.ip);
    res.json({ message: "User deleted successfully" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};
