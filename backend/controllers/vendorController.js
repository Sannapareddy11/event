const User = require("../models/User");
const bcrypt = require("bcryptjs");
const AuditLog = require("../models/AuditLog");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Vendor Management", ipAddress: ip || "unknown" }); } catch (_) {}
};

exports.registerVendor = async (req, res) => {
  try {
    const { name, email, password, serviceType, phone, address, rating } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name and email are required" });
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already registered" });
    
    // Auto-generate password if not provided
    const vendorPassword = password || Math.random().toString(36).slice(-8);
    const hashed = await bcrypt.hash(vendorPassword, 10);

    // Manager-created records should belong to their company admin
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }
    
    const vendor = await User.create({
      name, email, password: hashed, role: "vendor", status: "pending",
      company: { name: name, address: address || "", phone: phone || "" },
      serviceType: serviceType || "",
      rating: Number(rating) || 0,
      createdBy: ownerId  // Track which company owns this vendor
    });
    
    res.status(201).json({ 
      message: "Vendor registered, awaiting approval", 
      vendor,
      generatedPassword: !password ? vendorPassword : undefined
    });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.listVendors = async (req, res) => {
  try {
    const UserModel = require("../models/User");
    const q = { role: "vendor" };
    if (req.query.status) q.status = req.query.status;

    // Superadmin sees ALL vendors
    if (req.user.role === "superadmin") {
      const vendors = await User.find(q).select("-password").sort({ createdAt: -1 });
      return res.json(vendors);
    }

    // Admin sees only vendors they created
    if (req.user.role === "admin") {
      q.createdBy = req.user.id;
      const vendors = await User.find(q).select("-password").sort({ createdAt: -1 });
      return res.json(vendors);
    }

    // Manager sees vendors created by their company admin
    if (req.user.role === "manager") {
      const me = await UserModel.findById(req.user.id).select("createdBy");
      q.createdBy = me?.createdBy || req.user.id;
      const vendors = await User.find(q).select("-password").sort({ createdAt: -1 });
      return res.json(vendors);
    }

    // Staff and other roles see only active vendors for form population
    q.status = "active";
    const vendors = await User.find(q).select("-password").sort({ createdAt: -1 });
    res.json(vendors);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.approveVendor = async (req, res) => {
  try {
    const vendor = await User.findById(req.params.id);
    if (!vendor || vendor.role !== "vendor") return res.status(404).json({ message: "Vendor not found" });
    
    // Only superadmin or the admin who created the vendor can approve
    if (req.user.role !== "superadmin" && vendor.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only approve vendors you created" });
    }
    
    vendor.status = "active";
    await vendor.save();
    await log(req.user.id, `Approved vendor: ${vendor.name}`, req.ip);
    res.json({ message: "Vendor approved", vendor });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.deactivateVendor = async (req, res) => {
  try {
    const vendor = await User.findById(req.params.id);
    if (!vendor || vendor.role !== "vendor") return res.status(404).json({ message: "Vendor not found" });
    
    // Only superadmin or the admin who created the vendor can deactivate
    if (req.user.role !== "superadmin" && vendor.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only deactivate vendors you created" });
    }
    
    vendor.status = "deactivated";
    await vendor.save();
    await log(req.user.id, `Deactivated vendor: ${vendor.name}`, req.ip);
    res.json({ message: "Vendor deactivated", vendor });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.deleteVendor = async (req, res) => {
  try {
    const vendor = await User.findById(req.params.id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    
    // Only superadmin or the admin who created the vendor can delete
    if (req.user.role !== "superadmin" && vendor.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only delete vendors you created" });
    }
    
    await User.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted vendor: ${vendor.name}`, req.ip);
    res.json({ message: "Vendor deleted successfully" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};
