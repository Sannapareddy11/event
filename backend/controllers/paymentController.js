const crypto = require("crypto");
const Razorpay = require("razorpay");
const Transaction = require("../models/Transaction");
const SubscriptionPlan = require("../models/SubscriptionPlan");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { pushNotification } = require("./auditNotificationController");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Payments", ipAddress: ip || "unknown" }); } catch (_) {}
};

const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const looksLikePlaceholder = (v) =>
    !v || (typeof v === "string" && v.toLowerCase().includes("xxxxxxxx"));

  if (looksLikePlaceholder(keyId) || looksLikePlaceholder(keySecret)) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

async function activateSubscriptionFromTransaction(tx, paymentMethod = "razorpay") {
  if (!tx || tx.metadata?.kind !== "subscription") return null;
  if (tx.status === "paid") return tx;

  const plan = await SubscriptionPlan.findById(tx.metadata.planId);
  if (!plan) throw new Error("Plan not found");

  tx.status = "paid";
  tx.paymentMethod = paymentMethod;
  tx.paymentDate = new Date();
  await tx.save();

  const user = await User.findById(tx.vendor);
  if (!user) throw new Error("User not found");
  const expiresAt = plan.durationDays > 0 ? new Date(Date.now() + plan.durationDays * 86400000) : null;
  user.subscription = { plan: plan._id, expiresAt };
  user.plan = plan.name;
  await user.save();

  await pushNotification(user._id, "Payment Successful", `Your subscription "${plan.name}" is now active.`, "success", "Subscriptions");
  return tx;
}

exports.createSubscriptionCheckout = async (req, res) => {
  try {
    const { planId } = req.body;
    if (!planId) return res.status(400).json({ message: "planId is required" });

    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    const amount = Number(plan.price || 0);
    if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ message: "Invalid plan price" });

    const razorpay = getRazorpay();
    if (!razorpay) {
      // IMPORTANT: do not activate subscription without real Razorpay checkout.
      return res.status(503).json({
        message: "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to start real payment.",
      });
    }

    let order;
    try {
      const amountPaise = Math.round(amount * 100);
      order = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: `sub_${req.user.id}_${Date.now()}`.slice(0, 40),
        notes: {
          kind: "subscription",
          userId: String(req.user.id),
          planId: String(plan._id),
          planName: String(plan.name),
        },
      });
      console.error("[PAYMENT-DEBUG] order created:", { orderId: order.id, amount: order.amount, currency: order.currency });
    } catch (e) {
      // Return the most useful Razorpay error string to frontend.
      // Razorpay errors usually look like: e.response.data.error.description
      console.error("Razorpay orders.create failed:", {
        message: e?.message,
        description: e?.response?.data?.error?.description,
        data: e?.response?.data,
      });
      const razorpayMsg =
        e?.response?.data?.error?.description ||
        e?.response?.data?.error?.reason ||
        e?.error?.description ||
        e?.message ||
        "Failed to create Razorpay order";

      return res.status(500).json({ message: razorpayMsg });
    }

    const tx = await Transaction.create({
      vendor: req.user.id,
      amount,
      currency: "INR",
      type: "payment",
      status: "pending",
      description: `Subscription purchase: ${plan.name}`,
      paymentMethod: null,
      paymentDate: null,
      metadata: {
        kind: "subscription",
        planId: String(plan._id),
        planName: plan.name,
        durationDays: plan.durationDays,
        razorpayOrderId: order.id,
      },
    });

    await log(req.user.id, `Created subscription checkout for ${plan.name}`, req.ip);
    res.status(201).json({
      transactionId: tx._id,
      provider: "razorpay",
      amount,
      currency: "INR",
      plan: { _id: plan._id, name: plan.name, durationDays: plan.durationDays },
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      },
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.confirmSubscriptionPayment = async (req, res) => {
  try {
    const {
      transactionId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentMethod,
    } = req.body;
    console.error("[PAYMENT-DEBUG] confirm hit:", { transactionId, razorpay_order_id, razorpay_payment_id, paymentMethod, userId: req.user?.id, role: req.user?.role });
    if (!transactionId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "transactionId, razorpay_order_id, razorpay_payment_id, razorpay_signature are required" });
    }

    const tx = await Transaction.findById(transactionId);
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    if (String(tx.vendor) !== String(req.user.id) && req.user.role !== "superadmin") {
      return res.status(403).json({ message: "Unauthorized" });
    }
    if (tx.metadata?.kind !== "subscription") {
      return res.status(400).json({ message: "Not a subscription transaction" });
    }

    const expectedOrderId = tx.metadata?.razorpayOrderId;
    console.error("[PAYMENT-DEBUG] tx metadata:", { rxOrderId: expectedOrderId, razorpayOrderId: tx.metadata?.razorpayOrderId, txStatus: tx.status, orderFromResponse: razorpay_order_id });

    if (!expectedOrderId || expectedOrderId !== razorpay_order_id) {
      console.error("[PAYMENT-DEBUG] ORDER MISMATCH");
      return res.status(400).json({ message: "Order mismatch" });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    console.error("[PAYMENT-DEBUG] secret-prefix:", (secret || "").slice(0, 4) + "****");
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    console.error("[PAYMENT-DEBUG] sig compare:", {
      expectedLen: generatedSignature.length,
      receivedLen: razorpay_signature?.length,
      match: generatedSignature === razorpay_signature,
    });
    if (generatedSignature !== razorpay_signature) {
      console.error("[PAYMENT-DEBUG] SIG_MISMATCH — will fail");
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    tx.metadata = {
      ...(tx.metadata || {}),
      razorpayPaymentId: razorpay_payment_id,
    };
    await tx.save();
    await activateSubscriptionFromTransaction(tx, paymentMethod || "razorpay");

    await log(req.user.id, `Subscription payment confirmed for tx ${tx._id}`, req.ip);

    const populated = await User.findById(req.user.id).populate("subscription.plan");
    res.json({ message: "Payment confirmed", transaction: tx, user: populated });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) return res.status(500).json({ message: "RAZORPAY_WEBHOOK_SECRET is not configured" });

    const signature = req.headers["x-razorpay-signature"];
    const rawBody = req.rawBody
      ? Buffer.from(req.rawBody)
      : (Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {})));

    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");
    if (signature !== expected) return res.status(400).json({ message: "Invalid webhook signature" });

    const payload = JSON.parse(rawBody.toString("utf8"));
    const event = payload?.event;
    if (!event) return res.status(200).json({ ok: true });

    if (event === "payment.captured" || event === "order.paid") {
      const orderId = payload?.payload?.payment?.entity?.order_id || payload?.payload?.order?.entity?.id;
      const paymentId = payload?.payload?.payment?.entity?.id;
      if (orderId) {
        const tx = await Transaction.findOne({ "metadata.razorpayOrderId": orderId });
        if (tx) {
          tx.metadata = { ...(tx.metadata || {}), razorpayPaymentId: paymentId || tx.metadata?.razorpayPaymentId };
          await tx.save();
          await activateSubscriptionFromTransaction(tx, "razorpay");
        }
      }
    }

    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

