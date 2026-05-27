const express = require("express");
const router  = express.Router();
const c = require("../controllers/billingController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const canAccess = (req, res, next) => {
  if (req.user.role === "superadmin" || req.user.role === "admin" || req.user.role === "vendor") return next();
  return res.status(403).json({ message: "Access denied" });
};

// Create invoice
router.post("/invoices",              protect, authorizeRoles("superadmin"), c.createInvoice);

// List invoices
router.get("/invoices",               protect, canAccess, c.listInvoices);

// Get single
router.get("/invoices/:id",           protect, canAccess, c.getInvoice);

// Quick mark as paid
router.put("/invoices/:id/pay",       protect, authorizeRoles("superadmin"), c.markPaid);

// FULL update (status, paymentMethod, amount, date) — used by Revenue Edit modal
router.put("/invoices/:id",           protect, authorizeRoles("superadmin"), c.updateInvoice);

// Delete
router.delete("/invoices/:id",        protect, authorizeRoles("superadmin"), c.deleteInvoice);

// Transactions list
router.get("/transactions",           protect, canAccess, c.listTransactions);

module.exports = router;
