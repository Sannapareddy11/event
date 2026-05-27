const Transaction = require("../models/Transaction");
const User        = require("../models/User");
const AuditLog    = require("../models/AuditLog");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Billing", ipAddress: ip || "unknown" }); } catch (_) {}
};

// ── Create invoice ────────────────────────────────────────────
// Frontend sends { vendor, amount, description, type, status, paymentMethod, paymentDate }
exports.createInvoice = async (req, res) => {
  try {
    const { vendor, vendorId, amount, description, type, status, paymentMethod, paymentDate, currency, metadata } = req.body;
    const vendorRef = vendor || vendorId;
    if (!vendorRef || !amount) return res.status(400).json({ message: "vendor and amount are required" });

    const tx = await Transaction.create({
      vendor:        vendorRef,
      amount:        parseFloat(amount),
      currency:      currency || "INR",
      type:          type          || "invoice",
      status:        status        || "pending",
      description,
      paymentMethod: paymentMethod || null,
      paymentDate:   paymentDate   ? new Date(paymentDate) : null,
      metadata:      metadata      || {}
    });

    // Populate vendor for immediate response
    await tx.populate("vendor", "name email role plan status");
    await log(req.user.id, `Created invoice for vendor`, req.ip);
    res.status(201).json(tx);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── Quick mark-paid ───────────────────────────────────────────
exports.markPaid = async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    tx.status      = "paid";
    tx.paymentDate = new Date();
    await tx.save();
    await tx.populate("vendor", "name email role plan status");
    await log(req.user.id, `Marked invoice as paid`, req.ip);
    res.json(tx);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── Full update (status, paymentMethod, amount, date …) ────────
// This is what the Revenue Management Edit modal calls
exports.updateInvoice = async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: "Transaction not found" });

    const { status, amount, paymentMethod, paymentDate, description, type, metadata } = req.body;
    if (status        !== undefined) tx.status        = status;
    if (amount        !== undefined) tx.amount        = parseFloat(amount);
    if (paymentMethod !== undefined) tx.paymentMethod = paymentMethod;
    if (paymentDate   !== undefined) tx.paymentDate   = paymentDate ? new Date(paymentDate) : null;
    if (description   !== undefined) tx.description   = description;
    if (type          !== undefined) tx.type          = type;
    if (metadata      !== undefined) tx.metadata      = { ...tx.metadata, ...metadata };

    await tx.save();
    await tx.populate("vendor", "name email role plan status");
    await log(req.user.id, `Updated invoice`, req.ip);
    res.json(tx);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── List transactions (revenue page) ──────────────────────────
exports.listTransactions = async (req, res) => {
  try {
    const q = {};
    if (req.query.vendorId) q.vendor = req.query.vendorId;
    if (req.query.status)   q.status = req.query.status;
    if (req.user.role === "vendor") q.vendor = req.user.id;
    const txs = await Transaction.find(q)
      .populate("vendor", "name email role plan status company phone type ownerName")
      .sort({ createdAt: -1 });
    res.json(txs);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── List invoices (same as transactions but filtered to type=invoice) ──
exports.listInvoices = async (req, res) => {
  try {
    const q = {};
    if (req.query.vendorId) q.vendor = req.query.vendorId;
    if (req.query.status)   q.status = req.query.status;
    if (req.user.role === "vendor") q.vendor = req.user.id;
    const txs = await Transaction.find(q)
      .populate("vendor", "name email role plan status company phone type ownerName")
      .sort({ createdAt: -1 });
    res.json(txs);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── Get single invoice ────────────────────────────────────────
exports.getInvoice = async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id)
      .populate("vendor", "name email role plan status");
    if (!tx) return res.status(404).json({ message: "Invoice not found" });
    res.json(tx);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── Delete invoice ────────────────────────────────────────────
exports.deleteInvoice = async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: "Invoice not found" });
    await Transaction.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted invoice`, req.ip);
    res.json({ message: "Invoice deleted" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};
