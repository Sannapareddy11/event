const User   = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");
const SubscriptionPlan = require("../models/SubscriptionPlan");

exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, type } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email, and password are required" });
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email))
      return res.status(400).json({ message: "Invalid email format" });
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: "Email already registered" });
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Determine user type and role based on request
    const userType = type || "company"; // default to company
    const userRole = userType === "individual" ? "user" : "admin";

    // Find a default free plan based on user role
    let defaultPlan = await SubscriptionPlan.findOne({
      $or: [
        { name: { $regex: new RegExp(`^${userRole} Free`, 'i') } },
        { targetRole: userRole, price: 0 },
        { targetRole: "both", price: 0 }
      ]
    });

    // If no free plan exists, create one on the fly
    if (!defaultPlan) {
      console.log(`⚠️ No free plan found for role: ${userRole}, creating default free plan`);
      defaultPlan = await SubscriptionPlan.create({
        name: `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} Free`,
        description: `Free plan for ${userRole}s - 10 events`,
        price: 0,
        eventLimit: 10,
        userLimit: userRole === "admin" ? 5 : 0,
        storageLimitGB: userRole === "admin" ? 2 : 1,
        durationDays: 365,
        features: userRole === "admin" ? ["10 Events", "5 Staff", "2GB Storage"] : ["10 Events", "1GB Storage"],
        status: "active",
        isActive: true,
        targetRole: userRole,
        allowStaffManagement: userRole === "admin",
        allowTaskManagement: userRole === "admin",
        allowVendorManagement: false,
        allowAttendeeManagement: true,
        allowClientManagement: false,
        allowReports: false,
        allowRolesPermissions: false,
        allowFileManager: true
      });
      console.log(`✅ Created default free plan: ${defaultPlan.name}`);
    }

    const userData = {
      name,
      email,
      password: hashedPassword,
      role: userRole,
      status: "active",
      type: userType,
      ownerName: name
    };

    // For company type, add company info
    if (userType === "company") {
      userData.company = { name: name };
    }

    // Assign default plan (for both company and individual)
    if (defaultPlan) {
      userData.plan = defaultPlan.name.toLowerCase();
      userData.subscription = {
        plan: defaultPlan._id,
        expiresAt: defaultPlan.durationDays > 0
          ? new Date(Date.now() + defaultPlan.durationDays * 86400000)
          : null
      };
    }
    
    const user = await User.create(userData);
    res.json(user);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.createSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email, and password are required" });
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email))
      return res.status(400).json({ message: "Invalid email format" });
    const superAdminExists = await User.findOne({ role: "superadmin" });
    if (superAdminExists)
      return res.status(400).json({ message: "Superadmin already exists" });
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const match = await bcrypt.compare(password, existingUser.password);
      if (!match) return res.status(400).json({ message: "Invalid password for this email" });
      existingUser.role = "superadmin";
      await existingUser.save();
      return res.json({ message: "User promoted to superadmin successfully", user: existingUser });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const superAdmin = await User.create({ name, email, password: hashedPassword, role: "superadmin", status: "active" });
    res.json({ message: "Superadmin created successfully", user: superAdmin });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.login = async (req, res) => {
  try {
    console.log("🔍 Login attempt - Request body:", JSON.stringify(req.body, null, 2));
    
    const { email, password } = req.body;
    console.log("📧 Email:", email);
    console.log("🔑 Password provided:", !!password);
    
    if (!email || !password) {
      console.log("❌ Missing email or password");
      return res.status(400).json({ message: "Email and password are required" });
    }
    
    // First find user without population
    console.log("🔍 Looking for user with email:", email);
    const user = await User.findOne({ email });
    console.log("👤 User found:", !!user);
    
    if (!user) {
      console.log("❌ User not found in database");
      return res.status(400).json({ message: "User not found" });
    }
    
    console.log("✅ User found:", user.email, "Role:", user.role);
    
    // Verify password first
    console.log("🔐 Comparing passwords...");
    const match = await bcrypt.compare(password, user.password);
    console.log("🔐 Password match:", match);
    
    if (!match) {
      console.log("❌ Password comparison failed");
      return res.status(400).json({ message: "Invalid password" });
    }
    
    // Try to populate subscription if available, but don't fail if it doesn't work
    let userObj;
    try {
      const userWithSubscription = await User.findById(user._id).populate("subscription.plan");
      userObj = userWithSubscription.toObject();
    } catch (popError) {
      // Fallback to user without subscription population
      console.log("Subscription population failed, using user without it:", popError.message);
      userObj = user.toObject();
    }
    
    console.log("🎫 Generating JWT token...");
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });
    console.log("✅ Token generated successfully");
    
    // Remove password from response
    delete userObj.password;
    
    console.log("📤 Sending response with token and user data");
    res.json({ token, user: userObj });
  } catch (error) { 
    console.error("❌ Login error:", error);
    console.error("❌ Error stack:", error.stack);
    res.status(500).json({ message: error.message }); 
  }
};

// ── GET /api/auth/me ─────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate("subscription.plan")
      .select("-password -resetPasswordToken -resetPasswordExpires");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── PUT /api/auth/me — update own profile ────────────────────
// This is what ProfileSettings uses to save name/email/phone/bio/dept/location
exports.updateMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { name, email, phone, bio, department, location, company, avatar } = req.body;

    if (name       !== undefined) user.name       = name;
    if (email      !== undefined) user.email      = email;
    if (phone      !== undefined) user.phone      = phone;
    if (bio        !== undefined) user.bio        = bio;
    if (department !== undefined) user.department = department;
    if (location   !== undefined) user.location   = location;
    if (company    !== undefined) user.company    = { ...user.company, ...company };
    if (avatar     !== undefined) user.avatar     = avatar;

    await user.save();

    // Return full updated user (no password)
    const updated = await User.findById(user._id)
      .populate("subscription.plan")
      .select("-password -resetPasswordToken -resetPasswordExpires");
    res.json(updated);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── POST /api/auth/change-password ───────────────────────────
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword)
      return res.status(400).json({ message: "oldPassword and newPassword required" });
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) return res.status(400).json({ message: "Current password is incorrect" });
    if (newPassword.length < 8)
      return res.status(400).json({ message: "New password must be at least 8 characters" });
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });
    // OTP-based reset: user will enter code on UI to set a new password.
    // We reuse resetPasswordToken field to store the OTP value.
    const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
    user.resetPasswordToken   = otp;
    // Keep OTP short-lived for security.
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    // ── Send reset email if SMTP is configured ──────────────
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
          subject: "Your Password Reset Code",
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">
              <h2 style="color:#0f172a">Password Reset</h2>
              <p>Hello <strong>${user.name}</strong>,</p>
              <p>You requested a password reset. Enter the following code on the login screen:</p>
              <div style="margin:16px 0;padding:14px 18px;background:#0f172a;color:#fff;border-radius:8px;text-align:center;font-size:22px;font-weight:800;letter-spacing:2px;">
                ${otp}
              </div>
              <p style="color:#6b7280;font-size:13px;">This code expires in <strong>15 minutes</strong>. If you did not request this, you can ignore this email.</p>
            </div>
          `,
        });
        return res.json({ message: "Password reset code sent to " + user.email });
      } catch (mailErr) {
        console.error("Mail error:", mailErr.message);
        // Fall through — still return token for dev environments
      }
    }

    // Fallback: return token directly (dev mode / no SMTP configured)
    res.json({ message: "Password reset code generated (configure SMTP_USER/SMTP_PASS in .env to send email)", token: otp });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword)
      return res.status(400).json({ message: "token and newPassword required" });
    const user = await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: new Date() } });
    if (!user) return res.status(400).json({ message: "Invalid or expired token" });
    user.password             = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken   = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: "Password reset successful" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};
