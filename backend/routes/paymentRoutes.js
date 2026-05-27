const express = require("express");
const router = express.Router();
const c = require("../controllers/paymentController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Company admin buys a plan for their own tenant/user
router.post("/subscription/checkout", protect, authorizeRoles("admin"), c.createSubscriptionCheckout);
router.post("/subscription/confirm", protect, authorizeRoles("admin"), c.confirmSubscriptionPayment);
// Webhook — raw body required for signature verification
// Full URL (mounted at /api/payments): POST /api/payments/webhook
router.post("/webhook", express.raw({ type: "application/json" }), c.handleRazorpayWebhook);

module.exports = router;
