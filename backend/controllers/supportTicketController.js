const SupportTicket = require("../models/SupportTicket");
const AuditLog      = require("../models/AuditLog");
const { pushNotification } = require("./auditNotificationController");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Support Tickets", ipAddress: ip || "unknown" }); } catch (_) {}
};

// ── List all tickets (with optional filters) ─────────────────
exports.listTickets = async (req, res) => {
  try {
    const q = {};

    // Super admin sees all tickets
    // Other users only see their own tickets (createdBy or matching tenant)
    if (req.user.role !== "superadmin") {
      const User = require("../models/User");
      const userDoc = await User.findById(req.user.id);

      if (userDoc) {
        // For company admin, filter by tenant name matching their company
        if (req.user.role === "admin") {
          q.tenant = userDoc.company?.name || userDoc.name;
        }
        // For staff/manager, filter by createdBy or their tenant
        else if (req.user.role === "staff" || req.user.role === "manager") {
          q.$or = [
            { createdBy: req.user.id },
            { tenant: userDoc.company?.name || userDoc.name }
          ];
        }
        // For regular users
        else {
          q.createdBy = req.user.id;
        }
      } else {
        q.createdBy = req.user.id;
      }
    }

    if (req.query.status)   q.status   = req.query.status;
    if (req.query.priority) q.priority = req.query.priority;
    if (req.query.category) q.category = req.query.category;
    if (req.query.search) {
      const searchCondition = {
        $or: [
          { tenant:     { $regex: req.query.search, $options: "i" } },
          { issueTitle: { $regex: req.query.search, $options: "i" } },
          { ticketId:   { $regex: req.query.search, $options: "i" } },
        ]
      };
      // If we already have a $or condition, combine them
      if (q.$or) {
        q.$and = [ { $or: q.$or }, searchCondition ];
        delete q.$or;
      } else {
        q.$or = searchCondition.$or;
      }
    }
    const tickets = await SupportTicket.find(q)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Get single ticket ─────────────────────────────────────────
exports.getTicket = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id)
      .populate('createdBy', 'name email');
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    // Role-based access control
    if (req.user.role !== "superadmin") {
      const User = require("../models/User");
      const userDoc = await User.findById(req.user.id);

      let hasAccess = false;
      if (userDoc) {
        if (req.user.role === "admin") {
          hasAccess = ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else if (req.user.role === "staff" || req.user.role === "manager") {
          hasAccess = ticket.createdBy?.toString() === req.user.id ||
                     ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else {
          hasAccess = ticket.createdBy?.toString() === req.user.id;
        }
      }

      if (!hasAccess) {
        return res.status(403).json({ message: "You don't have permission to view this ticket" });
      }
    }

    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Create ticket ─────────────────────────────────────────────
exports.createTicket = async (req, res) => {
  try {
    const { tenant, issueTitle, description, priority, status, category, assignedTo, notes } = req.body;

    // Auto-set tenant from user's company if not provided
    let tenantName = tenant;
    if (!tenantName && req.user) {
      const User = require("../models/User");
      const userDoc = await User.findById(req.user.id);
      if (userDoc) {
        tenantName = userDoc.company?.name || userDoc.name || "Unknown";
      }
    }

    // Fallback if tenant is still not set
    if (!tenantName) {
      tenantName = "Unknown";
    }

    if (!issueTitle || !description) {
      return res.status(400).json({ message: "issueTitle and description are required" });
    }

    const ticket = await SupportTicket.create({
      tenant: tenantName,
      issueTitle, description,
      priority:   priority   || "medium",
      status:     status     || "open",
      category:   category   || "Technical",
      assignedTo: assignedTo || "Support Team",
      notes:      notes      || "",
      createdBy:  req.user?.id || null,
    });
    await ticket.populate('createdBy', 'name email');
    await log(req.user?.id, `Created support ticket: ${ticket.ticketId}`, req.ip);
    res.status(201).json(ticket);
  } catch (err) {
    console.error('Error creating support ticket:', err);
    res.status(500).json({ message: err.message });
  }
};

// ── Update ticket (status, priority, assignedTo etc.) ─────────
exports.updateTicket = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    // Role-based access control
    if (req.user.role !== "superadmin") {
      const User = require("../models/User");
      const userDoc = await User.findById(req.user.id);

      let hasAccess = false;
      if (userDoc) {
        if (req.user.role === "admin") {
          hasAccess = ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else if (req.user.role === "staff" || req.user.role === "manager") {
          hasAccess = ticket.createdBy?.toString() === req.user.id ||
                     ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else {
          hasAccess = ticket.createdBy?.toString() === req.user.id;
        }
      }

      if (!hasAccess) {
        return res.status(403).json({ message: "You don't have permission to update this ticket" });
      }

      // Non-superadmin users cannot change tenant field
      if (req.body.tenant !== undefined && req.user.role !== "superadmin") {
        return res.status(403).json({ message: "You don't have permission to change the tenant" });
      }
    }

    const { tenant, issueTitle, description, priority, status, category, assignedTo, notes } = req.body;
    if (tenant      !== undefined) ticket.tenant      = tenant;
    if (issueTitle  !== undefined) ticket.issueTitle  = issueTitle;
    if (description !== undefined) ticket.description = description;
    if (priority    !== undefined) ticket.priority    = priority;
    if (status      !== undefined) ticket.status      = status;
    if (category    !== undefined) ticket.category    = category;
    if (assignedTo  !== undefined) ticket.assignedTo  = assignedTo;
    if (notes       !== undefined) ticket.notes       = notes;

    await ticket.save();
    await ticket.populate('createdBy', 'name email');
    await log(req.user?.id, `Updated ticket ${ticket.ticketId} → status: ${ticket.status}`, req.ip);
    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Delete ticket ─────────────────────────────────────────────
exports.deleteTicket = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    // Role-based access control
    if (req.user.role !== "superadmin") {
      const User = require("../models/User");
      const userDoc = await User.findById(req.user.id);

      let hasAccess = false;
      if (userDoc) {
        if (req.user.role === "admin") {
          hasAccess = ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else if (req.user.role === "staff" || req.user.role === "manager") {
          hasAccess = ticket.createdBy?.toString() === req.user.id ||
                     ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else {
          hasAccess = ticket.createdBy?.toString() === req.user.id;
        }
      }

      if (!hasAccess) {
        return res.status(403).json({ message: "You don't have permission to delete this ticket" });
      }
    }

    await SupportTicket.findByIdAndDelete(req.params.id);
    await log(req.user?.id, `Deleted ticket ${ticket.ticketId}`, req.ip);
    res.json({ message: "Ticket deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Add reply to ticket ───────────────────────────────────────
exports.addReply = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    // Role-based access control
    if (req.user.role !== "superadmin") {
      const User = require("../models/User");
      const userDoc = await User.findById(req.user.id);

      let hasAccess = false;
      if (userDoc) {
        if (req.user.role === "admin") {
          hasAccess = ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else if (req.user.role === "staff" || req.user.role === "manager") {
          hasAccess = ticket.createdBy?.toString() === req.user.id ||
                     ticket.tenant === (userDoc.company?.name || userDoc.name);
        } else {
          hasAccess = ticket.createdBy?.toString() === req.user.id;
        }
      }

      if (!hasAccess) {
        return res.status(403).json({ message: "You don't have permission to reply to this ticket" });
      }
    }

    const reply = {
      message: message.trim(),
      createdBy: req.user?.name || "Support Team",
      userId: req.user?.id || null,
      isAdmin: req.user?.role === "superadmin" || req.user?.role === "admin",
      createdAt: new Date()
    };

    ticket.replies.push(reply);
    await ticket.save();
    await log(req.user?.id, `Added reply to ticket ${ticket.ticketId}`, req.ip);

    // ── Notify the ticket raiser (createdBy) that a super-admin has replied ──
    try {
      const createdById = ticket.createdBy?.toString?.();
      if (createdById) {
        const replierName = req.user?.name || "Support Team";
        const replierRole = req.user?.role || "";
        const roleLabel   = replierRole === "superadmin" ? "Super Admin" : "Admin";
        await pushNotification(
          createdById,
          `New Reply on Ticket ${ticket.ticketId}`,
          `${roleLabel} ${replierName} replied: "${message.trim()}"`,
          "info",
          "Support",
          `/support`   // deep-link back to the user's support page
        );
      }
    } catch (_) { /* notification failure must not break the reply */ }

    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Delete reply from ticket ───────────────────────────────────
exports.deleteReply = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const replyIndex = ticket.replies.findIndex(r => r._id.toString() === req.params.replyId);
    if (replyIndex === -1) return res.status(404).json({ message: "Reply not found" });

    ticket.replies.splice(replyIndex, 1);
    await ticket.save();
    await log(req.user?.id, `Deleted reply from ticket ${ticket.ticketId}`, req.ip);

    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Stats (for dashboard) ─────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const [total, open, inProgress, resolved, closed] = await Promise.all([
      SupportTicket.countDocuments(),
      SupportTicket.countDocuments({ status: "open" }),
      SupportTicket.countDocuments({ status: "in_progress" }),
      SupportTicket.countDocuments({ status: "resolved" }),
      SupportTicket.countDocuments({ status: "closed" }),
    ]);
    res.json({ total, open, inProgress, resolved, closed, pending: total - open - inProgress - resolved - closed });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
