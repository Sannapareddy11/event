const SubscriptionPlan = require("../models/SubscriptionPlan");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Subscription Plans", ipAddress: ip || "unknown" }); } catch (_) {}
};

exports.createPlan = async (req, res) => {
  try {
    const { name, description, price, eventLimit, durationDays,
            userLimit, storageLimitGB, features, status, targetRole,
            allowStaffManagement, allowTaskManagement, allowVendorManagement,
            allowAttendeeManagement, allowClientManagement, allowReports,
            allowRolesPermissions, allowFileManager } = req.body;
    if (!name) return res.status(400).json({ message: "Plan name required" });

    const plan = await SubscriptionPlan.create({
      name, description, status,
      targetRole:     targetRole || "both",
      price:          Number(price),
      eventLimit:     Number(eventLimit),
      durationDays:   Number(durationDays),
      userLimit:      Number(userLimit),
      storageLimitGB: Number(storageLimitGB),
      features: Array.isArray(features)
        ? features
        : (features || "").split(",").map(f => f.trim()).filter(Boolean),
      // Module permissions
      allowStaffManagement:      Boolean(allowStaffManagement),
      allowTaskManagement:       Boolean(allowTaskManagement),
      allowVendorManagement:     Boolean(allowVendorManagement),
      allowAttendeeManagement:   Boolean(allowAttendeeManagement),
      allowClientManagement:     Boolean(allowClientManagement),
      allowReports:              Boolean(allowReports),
      allowRolesPermissions:     Boolean(allowRolesPermissions),
      allowFileManager:          Boolean(allowFileManager),
    });
    await log(req.user.id, `Created subscription plan: ${name}`, req.ip);
    res.status(201).json(plan);
  } catch (error) { 
    res.status(500).json({ message: error.message }); 
  }
};

exports.listPlans = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find().sort({ price: 1 });
    res.json(plans);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// Public endpoint — returns only active subscription plans for the landing page.
// Excludes admin-only fields (module permissions, internal status).
exports.listPublicPlans = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find({ status: "active" })
      .select(
        "_id name description price durationDays eventLimit userLimit storageLimitGB features targetRole"
      )
      .sort({ price: 1 });
    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get plans for a specific role (user or admin)
exports.listPlansByRole = async (req, res) => {
  try {
    const { role } = req.params;
    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role. Must be 'user' or 'admin'" });
    }

    const plans = await SubscriptionPlan.find({
      status: "active",
      $or: [
        { targetRole: role },
        { targetRole: "both" },
        { targetRole: { $exists: false } },
        { targetRole: null }
      ]
    })
      .select(
        "_id name description price durationDays eventLimit userLimit storageLimitGB features targetRole"
      )
      .sort({ price: 1 });

    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    const { name, description, price, durationDays, userLimit,
            storageLimitGB, eventLimit, features, status, targetRole,
            allowStaffManagement, allowTaskManagement, allowVendorManagement,
            allowAttendeeManagement, allowClientManagement, allowReports,
            allowRolesPermissions, allowFileManager } = req.body;

    if (name                    !== undefined) plan.name                    = name;
    if (description             !== undefined) plan.description             = description;
    if (price                   !== undefined) plan.price                   = Number(price);
    if (durationDays            !== undefined) plan.durationDays            = Number(durationDays);
    if (userLimit               !== undefined) plan.userLimit               = Number(userLimit);
    if (storageLimitGB          !== undefined) plan.storageLimitGB          = Number(storageLimitGB);
    if (eventLimit              !== undefined) plan.eventLimit              = Number(eventLimit);
    if (status                  !== undefined) plan.status                  = status;
    if (targetRole              !== undefined) plan.targetRole              = targetRole;
    
    // Module permissions
    if (allowStaffManagement      !== undefined) plan.allowStaffManagement      = Boolean(allowStaffManagement);
    if (allowTaskManagement       !== undefined) plan.allowTaskManagement       = Boolean(allowTaskManagement);
    if (allowVendorManagement     !== undefined) plan.allowVendorManagement     = Boolean(allowVendorManagement);
    if (allowAttendeeManagement   !== undefined) plan.allowAttendeeManagement   = Boolean(allowAttendeeManagement);
    if (allowClientManagement     !== undefined) plan.allowClientManagement     = Boolean(allowClientManagement);
    if (allowReports              !== undefined) plan.allowReports              = Boolean(allowReports);
    if (allowRolesPermissions     !== undefined) plan.allowRolesPermissions     = Boolean(allowRolesPermissions);
    if (allowFileManager          !== undefined) plan.allowFileManager          = Boolean(allowFileManager);
    
    if (features                !== undefined) {
      // handle both array (already parsed) and string (comma separated)
      plan.features = Array.isArray(features)
        ? features
        : features.split(",").map(f => f.trim()).filter(Boolean);
    }

    await plan.save();
    await log(req.user.id, `Updated subscription plan: ${plan.name}`, req.ip);
    res.json(plan);
  } catch (error) { 
    res.status(500).json({ message: error.message }); 
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: "Plan not found" });
    await SubscriptionPlan.findByIdAndDelete(req.params.id);
    res.json({ message: "Plan deleted" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.assignPlanToVendor = async (req, res) => {
  try {
    console.log("🔧 Assigning plan to vendor...");
    console.log("Request body:", req.body);
    
    const { vendorId, planId } = req.body;
    if (!vendorId || !planId) return res.status(400).json({ message: "vendorId and planId required" });
    
    console.log("Looking for vendor with ID:", vendorId);
    const vendor = await User.findById(vendorId);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    
    console.log("Looking for plan with ID:", planId);
    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(404).json({ message: "Plan not found" });
    
    console.log("Found vendor:", vendor.name, vendor.email);
    console.log("Found plan:", plan.name, "Duration:", plan.durationDays, "days");
    
    const expiresAt = plan.durationDays > 0 ? new Date(Date.now() + plan.durationDays * 86400000) : null;
    console.log("Subscription expires at:", expiresAt);
    
    vendor.subscription = { plan: plan._id, expiresAt };
    await vendor.save();
    console.log("✅ Successfully saved subscription to vendor");
    
    await log(req.user.id, `Assigned plan ${plan.name} to vendor ${vendor.name}`, req.ip);
    res.json({ message: "Plan assigned to vendor", vendor });
  } catch (error) { 
    console.error("❌ Error assigning plan:", error);
    res.status(500).json({ message: error.message }); 
  }
};

exports.getVendorSubscription = async (req, res) => {
  try {
    const vendor = await User.findById(req.params.id).populate("subscription.plan");
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    res.json({ subscription: vendor.subscription });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// Get subscription statistics
exports.getStats = async (req, res) => {
  try {
    console.log("📊 Fetching subscription stats...");
    
    // Count total subscriptions
    const totalSubscriptions = await User.countDocuments({ 'subscription.plan': { $exists: true } });
    console.log("Total subscriptions:", totalSubscriptions);
    
    // Count active subscriptions (not expired)
    const activeSubscriptions = await User.countDocuments({ 
      'subscription.plan': { $exists: true },
      'subscription.expiresAt': { $gt: new Date() }
    });
    console.log("Active subscriptions:", activeSubscriptions);
    
    // Check database state
    const allUsers = await User.find({}).select('name email plan subscription role').limit(5);
    console.log("Sample users:", allUsers.map(u => ({
      name: u.name,
      email: u.email,
      plan: u.plan,
      hasSubscription: !!u.subscription?.plan,
      role: u.role
    })));
    
    const allPlans = await SubscriptionPlan.find({}).select('name price durationDays');
    console.log("Available plans:", allPlans);
    
    // Calculate total revenue from transactions (using Transaction model like billingAPI)
    const Transaction = require("../models/Transaction");
    const transactions = await Transaction.find({ status: "paid" });
    const totalRevenue = transactions.reduce((sum, transaction) => {
      return sum + (transaction.amount || 0);
    }, 0);
    
    // Calculate monthly revenue (current month)
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlyRevenue = transactions
      .filter(transaction => {
        if (!transaction.createdAt) return false;
        const transactionDate = new Date(transaction.createdAt);
        return transactionDate.getMonth() === currentMonth && 
               transactionDate.getFullYear() === currentYear;
      })
      .reduce((sum, transaction) => {
        return sum + (transaction.amount || 0);
      }, 0);
    
    const stats = {
      totalSubscriptions,
      activeSubscriptions,
      totalRevenue,
      monthlyRevenue
    };
    
    console.log("Final stats:", stats);
    res.json(stats);
  } catch (error) {
    console.error("❌ Error in getStats:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get all subscribed users grouped by plan
exports.getSubscribedUsers = async (req, res) => {
  try {
    console.log("� NEW CODE: Fetching subscribed users...");
    
    // Simple direct query first
    const users = await User.find({ 'subscription.plan': { $exists: true } })
      .populate('subscription.plan')
      .lean();
    
    console.log(`📊 Found ${users.length} users with subscriptions`);
    
    // If we have users, process them
    if (users.length > 0) {
      console.log("Sample user:", users[0]);
      
      const groupedByPlan = {};
      users.forEach(user => {
        if (!user.subscription?.plan) return;
        
        const planId = user.subscription.plan._id.toString();
        const planName = user.subscription.plan.name;
        
        if (!groupedByPlan[planId]) {
          groupedByPlan[planId] = { planId, planName, users: [] };
        }
        
        const isExpired = user.subscription.expiresAt && 
                          new Date(user.subscription.expiresAt) < new Date();
        
        groupedByPlan[planId].users.push({
          _id: user._id,
          name: user.name || user.companyName || "—",
          email: user.email || "—",
          subscriptionStatus: isExpired ? 'expired' : 'active',
          subscriptionExpiry: user.subscription.expiresAt || null,
          role: user.role || 'user'
        });
      });
      
      const result = Object.values(groupedByPlan);
      console.log(`📋 Returning ${result.length} plan groups`);
      res.json(result);
      return;
    }
    
    // If no users found, try without populate
    console.log("🔧 Trying without populate...");
    const usersRaw = await User.find({ 'subscription.plan': { $exists: true } }).lean();
    console.log(`Found ${usersRaw.length} users without populate`);
    
    console.log("❌ No users found at all");
    res.json([]);
  } catch (error) {
    console.error("❌ Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Migrate users with legacy plan format to proper subscription format
async function migrateLegacyPlans() {
  try {
    console.log("Starting legacy plan migration...");
    
    // Find users with old plan format (string field)
    const usersWithLegacyPlans = await User.find({ 
      plan: { $exists: true, $ne: null },
      'subscription.plan': { $exists: false }
    });
    
    console.log("Found users with legacy plans:", usersWithLegacyPlans.length);
    
    // Get available subscription plans
    const subscriptionPlans = await SubscriptionPlan.find({});
    console.log("Available subscription plans:", subscriptionPlans.map(p => p.name));
    
    for (const user of usersWithLegacyPlans) {
      // Find matching subscription plan
      const matchingPlan = subscriptionPlans.find(p => 
        p.name.toLowerCase() === user.plan.toLowerCase()
      );
      
      if (matchingPlan) {
        // Assign proper subscription
        const expiresAt = matchingPlan.durationDays > 0 
          ? new Date(Date.now() + matchingPlan.durationDays * 86400000) 
          : null;
        
        await User.findByIdAndUpdate(user._id, {
          subscription: {
            plan: matchingPlan._id,
            expiresAt: expiresAt
          }
        });
        
        console.log(`Migrated ${user.name} from plan "${user.plan}" to subscription plan "${matchingPlan.name}"`);
      } else {
        console.log(`No matching subscription plan found for ${user.name} with plan "${user.plan}"`);
      }
    }
    
    console.log("Legacy plan migration completed");
  } catch (error) {
    console.error("Error in legacy plan migration:", error);
  }
}
