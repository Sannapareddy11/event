const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/SubscriptionPlan");

async function updatePlanStatus() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/eventmanagement");
    console.log("Connected to MongoDB");

    // Update all plans to have status: "active"
    const result = await SubscriptionPlan.updateMany(
      {},
      { status: "active", isActive: true }
    );

    console.log(`✅ Updated ${result.modifiedCount} plans to active status`);

    // List all plans
    const allPlans = await SubscriptionPlan.find({}).sort({ price: 1 });
    console.log("\nAll plans in database:");
    allPlans.forEach(plan => {
      console.log(`- ${plan.name} (${plan.targetRole}): ₹${plan.price}, ${plan.eventLimit === 0 ? 'Unlimited' : plan.eventLimit} events, status: ${plan.status}`);
    });

    process.exit(0);
  } catch (error) {
    console.error("❌ Error updating plans:", error);
    process.exit(1);
  }
}

updatePlanStatus();
