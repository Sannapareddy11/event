const mongoose = require("mongoose");
const User = require("../models/User");
const SubscriptionPlan = require("../models/SubscriptionPlan");

async function checkAndAssignPlan() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/eventmanagement");
    console.log("Connected to MongoDB");

    // Check the user who created the events
    const userId = "6a15d106f395aafb81f8c4f4";
    const user = await User.findById(userId).populate("subscription.plan");
    
    if (!user) {
      console.log("❌ User not found");
      process.exit(1);
    }

    console.log("👤 User:", user.name, user.email, user.role);
    console.log("📋 Subscription:", user.subscription);
    console.log("📋 Plan:", user.subscription?.plan);

    if (!user.subscription?.plan) {
      console.log("⚠️ User has no subscription plan assigned");

      // Find the appropriate free plan based on role
      const freePlan = await SubscriptionPlan.findOne({
        $or: [
          { name: { $regex: new RegExp(`^${user.role} Free`, 'i') } },
          { targetRole: user.role, price: 0 },
          { targetRole: "both", price: 0 }
        ]
      });

      if (!freePlan) {
        console.log("❌ No free plan found for role:", user.role);
        console.log("Available plans:");
        const allPlans = await SubscriptionPlan.find({});
        allPlans.forEach(p => console.log(`- ${p.name} (${p.targetRole}): ₹${p.price}, ${p.eventLimit} events`));
        process.exit(1);
      }

      console.log("✅ Found free plan:", freePlan.name);

      // Assign the free plan
      const expiresAt = freePlan.durationDays > 0 
        ? new Date(Date.now() + freePlan.durationDays * 86400000) 
        : null;

      user.subscription = {
        plan: freePlan._id,
        expiresAt: expiresAt
      };

      await user.save();
      console.log("✅ Assigned free plan to user");
      console.log(`📋 Plan: ${freePlan.name}, Events: ${freePlan.eventLimit === 0 ? 'Unlimited' : freePlan.eventLimit}`);
    } else {
      console.log("✅ User already has a plan:", user.subscription.plan.name);
      console.log(`📋 Event limit: ${user.subscription.plan.eventLimit === 0 ? 'Unlimited' : user.subscription.plan.eventLimit}`);
    }

    // Count user's events
    const Event = require("../models/Event");
    const eventCount = await Event.countDocuments({ createdBy: userId });
    console.log(`📊 Current event count: ${eventCount}`);

    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

checkAndAssignPlan();
