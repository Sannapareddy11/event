require("dotenv").config();

const express   = require("express");
const cors      = require("cors");
const connectDB = require("./config/db");

const app = express();
const Razorpay = require("razorpay");
const crypto = require("crypto");
require("dotenv").config();

app.use(express.json());



// ── CORS ───────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:3000")
  .split(",").map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) return callback(null, true);
    return callback(new Error("CORS blocked: " + origin));
  },
  credentials: true,
}));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.path} - Headers:`, JSON.stringify(req.headers, null, 2));
  next();
});

app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
}));


const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.post("/api/payment/create-order", async (req, res) => {
  try {
    const { amount } = req.body;

    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    });

    res.json({
      success: true,
      order,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/payment/verify", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const body = razorpay_order_id + "|" + razorpay_payment_id;

  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");

  if (expectedSignature === razorpay_signature) {
    res.json({ success: true, message: "Payment verified successfully" });
  } else {
    res.status(400).json({ success: false, message: "Payment verification failed" });
  }
});

// app.listen(5000, () => {
//   console.log("Server running on port 5000");
// });


// ── Static uploads ─────────────────────────────────────────────
app.use("/uploads", express.static("uploads"));

// ── Auth & Users ───────────────────────────────────────────────
app.use("/api/auth",          require("./routes/authRoutes"));
app.use("/api/admin",         require("./routes/adminRoutes"));
app.use("/api/users",         require("./routes/userRoutes"));
app.use("/api/demo-requests", require("./routes/demoRequestRoutes"));
app.use("/api/cta-demo-requests", require("./routes/ctaDemoRequestRoutes"));
app.use("/api/stats",         require("./routes/statsRoutes"));
app.use("/api/hero-section",  require("./routes/heroSectionRoutes"));

// ── Events & Finances ──────────────────────────────────────────
app.use("/api/events",        require("./routes/eventRoutes"));
app.use("/api/billing",       require("./routes/billingRoutes"));
app.use("/api/subscriptions", require("./routes/subscriptionRoutes"));
app.use("/api/payments",      require("./routes/paymentRoutes"));
app.use("/api/revenue",       require("./routes/revenueRoutes"));
app.use("/api/search",        require("./routes/searchRoutes"));

// ── Vendor ─────────────────────────────────────────────────────
app.use("/api/vendor",        require("./routes/vendorRoutes"));

// ── Core modules ───────────────────────────────────────────────
app.use("/api/attendees",     require("./routes/attendeeRoutes"));
app.use("/api/tasks",         require("./routes/taskRoutes"));
app.use("/api/staff",         require("./routes/staffRoutes"));
app.use("/api/clients",       require("./routes/clientRoutes"));

// ── Audit / Notifications ──────────────────────────────────────
app.use("/api/misc",          require("./routes/auditNotificationRoutes"));
app.use("/api/notifications", require("./routes/notifications"));

// ── Support / Settings ────────────────────────────────────────
app.use("/api/support",       require("./routes/supportTicketRoutes"));
app.use("/api/settings",      require("./routes/systemSettingsRoutes"));

// ── Files / Roles / Security ──────────────────────────────────
app.use("/api/files",         require("./routes/fileRoutes"));
app.use("/api/roles",         require("./routes/rolesRoutes"));
app.use("/api/security",      require("./routes/securityRoutes"));

// ── Health ─────────────────────────────────────────────────────
app.get("/",           (req, res) => res.send("API Running ✅"));
app.get("/api/health", (req, res) => res.json({ status: "OK", message: "API is healthy", timestamp: new Date() }));

const PORT = process.env.PORT || 5000;

// ── Razorpay key self-test on boot ───────────────────────────
(function checkRazorpayKeys() {
  const kid = process.env.RAZORPAY_KEY_ID;
  const ksec = process.env.RAZORPAY_KEY_SECRET;
  const looksLikePlaceholder = (v) =>
    !v || (typeof v === "string" && v.toLowerCase().includes("xxxxxxxx"));
  if (looksLikePlaceholder(kid) || looksLikePlaceholder(ksec)) {
    console.warn(
      "⚠️  WARNING: RAZORPAY_KEY_ID and/or RAZORPAY_KEY_SECRET are still PLACEHOLDER values. Razorpay checkout/confirm/check payment actions will return 503/401."
    );
  } else {
    console.log("✅ Razorpay keys loaded — keyId:", kid, "| secret:", ksec.slice(0, 4) + "****");
  }
})();

module.exports = app;

if (require.main === module) {
  connectDB();
  app.listen(PORT, () => console.log("Server running on port " + PORT));
}

