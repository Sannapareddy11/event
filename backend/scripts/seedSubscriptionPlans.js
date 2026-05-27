const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/SubscriptionPlan");

const plans = [
  // User Plans
  {
    name: "User Free",
    description: "Free plan for individual users - 10 events",
    price: 0,
    eventLimit: 10,
    userLimit: 0,
    storageLimitGB: 1,
    durationDays: 365,
    features: ["10 Events", "1GB Storage", "Basic Support"],
    status: "active",
    isActive: true,
    allowStaffManagement: false,
    allowTaskManagement: false,
    allowVendorManagement: false,
    allowAttendeeManagement: true,
    allowClientManagement: false,
    allowReports: false,
    allowRolesPermissions: false,
    allowFileManager: true,
    targetRole: "user"
  },
  {
    name: "User Basic",
    description: "Basic plan for individual users - 50 events",
    price: 499,
    eventLimit: 50,
    userLimit: 0,
    storageLimitGB: 5,
    durationDays: 30,
    features: ["50 Events", "5GB Storage", "Email Support"],
    status: "active",
    isActive: true,
    allowStaffManagement: false,
    allowTaskManagement: false,
    allowVendorManagement: false,
    allowAttendeeManagement: true,
    allowClientManagement: false,
    allowReports: false,
    allowRolesPermissions: false,
    allowFileManager: true,
    targetRole: "user"
  },
  {
    name: "User Pro",
    description: "Pro plan for individual users - Unlimited events",
    price: 999,
    eventLimit: 0, // 0 means unlimited
    userLimit: 0,
    storageLimitGB: 20,
    durationDays: 30,
    features: ["Unlimited Events", "20GB Storage", "Priority Support", "Advanced Analytics"],
    status: "active",
    isActive: true,
    allowStaffManagement: false,
    allowTaskManagement: false,
    allowVendorManagement: false,
    allowAttendeeManagement: true,
    allowClientManagement: false,
    allowReports: true,
    allowRolesPermissions: false,
    allowFileManager: true,
    targetRole: "user"
  },
  // Admin Plans
  {
    name: "Admin Free",
    description: "Free plan for company admins - 10 events",
    price: 0,
    eventLimit: 10,
    userLimit: 5,
    storageLimitGB: 2,
    durationDays: 365,
    features: ["10 Events", "5 Staff", "2GB Storage", "Basic Support"],
    status: "active",
    isActive: true,
    allowStaffManagement: true,
    allowTaskManagement: true,
    allowVendorManagement: false,
    allowAttendeeManagement: true,
    allowClientManagement: false,
    allowReports: false,
    allowRolesPermissions: false,
    allowFileManager: true,
    targetRole: "admin"
  },
  {
    name: "Admin Starter",
    description: "Starter plan for company admins - 50 events",
    price: 1499,
    eventLimit: 50,
    userLimit: 20,
    storageLimitGB: 10,
    durationDays: 30,
    features: ["50 Events", "20 Staff", "10GB Storage", "Email Support"],
    status: "active",
    isActive: true,
    allowStaffManagement: true,
    allowTaskManagement: true,
    allowVendorManagement: true,
    allowAttendeeManagement: true,
    allowClientManagement: true,
    allowReports: true,
    allowRolesPermissions: false,
    allowFileManager: true,
    targetRole: "admin"
  },
  {
    name: "Admin Business",
    description: "Business plan for company admins - 200 events",
    price: 4999,
    eventLimit: 200,
    userLimit: 50,
    storageLimitGB: 50,
    durationDays: 30,
    features: ["200 Events", "50 Staff", "50GB Storage", "Priority Support", "Advanced Reports"],
    status: "active",
    isActive: true,
    allowStaffManagement: true,
    allowTaskManagement: true,
    allowVendorManagement: true,
    allowAttendeeManagement: true,
    allowClientManagement: true,
    allowReports: true,
    allowRolesPermissions: true,
    allowFileManager: true,
    targetRole: "admin"
  },
  {
    name: "Admin Enterprise",
    description: "Enterprise plan for company admins - Unlimited events",
    price: 9999,
    eventLimit: 0, // 0 means unlimited
    userLimit: 0, // 0 means unlimited
    storageLimitGB: 200,
    durationDays: 30,
    features: ["Unlimited Events", "Unlimited Staff", "200GB Storage", "24/7 Support", "Custom Integrations"],
    status: "active",
    isActive: true,
    allowStaffManagement: true,
    allowTaskManagement: true,
    allowVendorManagement: true,
    allowAttendeeManagement: true,
    allowClientManagement: true,
    allowReports: true,
    allowRolesPermissions: true,
    allowFileManager: true,
    targetRole: "admin"
  }
];

async function seedPlans() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/eventmanagement");
    console.log("Connected to MongoDB");

    // Clear existing plans
    await SubscriptionPlan.deleteMany({});
    console.log("Cleared existing subscription plans");

    // Insert new plans
    const inserted = await SubscriptionPlan.insertMany(plans);
    console.log(`Inserted ${inserted.length} subscription plans:`);
    inserted.forEach(plan => {
      console.log(`- ${plan.name} (${plan.targetRole}): ₹${plan.price}, ${plan.eventLimit === 0 ? 'Unlimited' : plan.eventLimit} events`);
    });

    process.exit(0);
  } catch (error) {
    console.error("Error seeding plans:", error);
    process.exit(1);
  }
}

seedPlans();
