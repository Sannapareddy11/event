const Event   = require("../models/Event");
const Expense = require("../models/Expense");
const Income  = require("../models/Income");
const AuditLog = require("../models/AuditLog");
const { pushNotification } = require("./auditNotificationController");

const log = async (userId, action, ip) => {
  try { await AuditLog.create({ user: userId, action, module: "Event Management", ipAddress: ip || "unknown" }); } catch (_) {}
};

exports.createEvent = async (req, res) => {
  try {
    const User = require("../models/User");
    const userDoc = await User.findById(req.user.id).populate("subscription.plan");
    if (userDoc && userDoc.isStaff) {
      return res.status(403).json({ message: "Staff members cannot create events. Only events assigned by your company admin are visible." });
    }

    // Manager-created events should belong to their company admin
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }

    // Event limit check - enforce limits based on subscription plan
    console.log("🔍 Event limit check for user:", req.user.id, "ownerId:", ownerId);
    console.log("📋 User subscription:", userDoc.subscription);
    console.log("📋 User plan:", userDoc.subscription?.plan);

    if (userDoc.subscription?.plan?.eventLimit && userDoc.subscription.plan.eventLimit > 0) {
      const currentEventCount = await Event.countDocuments({ createdBy: ownerId });
      console.log("📊 Current event count:", currentEventCount, "Limit:", userDoc.subscription.plan.eventLimit);

      if (currentEventCount >= userDoc.subscription.plan.eventLimit) {
        return res.status(403).json({
          message: `Event limit reached. Your ${userDoc.subscription.plan.name} plan allows maximum ${userDoc.subscription.plan.eventLimit} events.`,
          limitReached: true,
          currentCount: currentEventCount,
          limit: userDoc.subscription.plan.eventLimit,
          planName: userDoc.subscription.plan.name
        });
      }
    } else {
      console.log("⚠️ No subscription plan or unlimited events allowed");
    }

    const {
      title, type, startDate, endDate, organizer, location,
      client, budget, allocated, description, guests, duration,
      status  // ✅ FIX: added status
    } = req.body;

    if (!title || !type) return res.status(400).json({ message: "Title and type are required" });
    if (budget && budget <= 0) return res.status(400).json({ message: "Budget must be greater than 0" });
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ message: "Start date cannot be after end date" });
    }

    const event = await Event.create({
      title, type, startDate, endDate, organizer, location,
      client, budget, allocated, description, guests, duration,
      status: status || "upcoming",  // ✅ FIX: save status, fallback to "upcoming"
      createdBy: ownerId
    });

    await log(req.user.id, `Created event: ${title}`, req.ip);
    await pushNotification(req.user.id, "Event Created", `Your event "${title}" has been created successfully.`, "success", "Events");
    res.status(201).json(event);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.addExpense = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { 
  title, 
  category, 
  amount, 
  description, 
  vendor, 
  vendorName, 
  date, 
  status, 
  addedBy, 
  staffEmail, 
  userName
} = req.body;
    
    if (!title || !category || !amount || !date) {
      return res.status(400).json({ message: "Title, category, amount, and date are required" });
    }
    
    // CRITICAL: Budget validation
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    
    // Check total expenses against allocated budget
    const Expense = require("../models/Expense");
    const totalExpenses = await Expense.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    
    const currentTotal = totalExpenses[0]?.total || 0;
    const newExpenseAmount = Number(amount);
    
    const allocatedLimit = (event.allocated && event.allocated > 0) ? event.allocated : event.budget;
    if (currentTotal + newExpenseAmount > allocatedLimit) {
      return res.status(400).json({ 
        message: `Expense exceeds allocated budget. Current: ₹${currentTotal}, Allocated: ₹${allocatedLimit}, Requested: ₹${newExpenseAmount}` 
      });
    }
    
    // Check staff budget allocation (if applicable)
    if (event.staffBudgets && req.user.email) {
      const safeEmail = req.user.email.replace(/\./g, "_"); // Replace dots with underscores
      const staffBudget = event.staffBudgets.get(safeEmail);
      
      if (staffBudget) {
        const staffExpenses = await Expense.aggregate([
          { $match: { event: event._id, createdBy: req.user.id } },
          { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        
        const staffUsed = staffExpenses[0]?.total || 0;
        
        if (staffUsed + newExpenseAmount > staffBudget) {
          return res.status(400).json({
            message: `Exceeds your allocated staff budget. Current: ₹${staffUsed}, Allocated: ₹${staffBudget}, Requested: ₹${newExpenseAmount}`
          });
        }
      }
    }
    
    // Validate vendor ObjectId
    const mongoose = require("mongoose");
    let vendorId = null;
    
    if (vendor && vendor !== "manual-entry") {
      if (!mongoose.Types.ObjectId.isValid(vendor)) {
        return res.status(400).json({ message: "Invalid vendor ID format" });
      }
      vendorId = vendor;
    }
    
    // Auto-category from vendor if vendor is provided
    let finalCategory = category;
    if (vendorId) {
      const User = require("../models/User");
      const v = await User.findById(vendorId);
      if (v) {
        finalCategory = v.serviceType;
      }
    }
    
    const validStatuses = ["pending", "approved", "rejected"];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
    }

    const expense = await Expense.create({ 
      event: eventId, 
      title, 
      category: finalCategory, 
      amount: Number(amount), 
      description, 
      vendor: vendorId,
      vendorName: vendorName || "",
      date: new Date(date),
      status: status || "pending",
      createdBy: req.user.id,
      // IMPORTANT
      addedBy: addedBy || req.user.email,
      staffEmail: staffEmail || req.user.email,
      userName: userName || req.user.name
    });
    
    await log(req.user.id, `Added expense to event`, req.ip);
    res.status(201).json(expense);
  } catch (error) { 
    console.error('Error in addExpense:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: error.message }); 
  }
};

exports.addIncome = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { title, amount, description, category, source, date, status } = req.body;
    if (!title || !amount) return res.status(400).json({ message: "Title and amount are required" });
    const income = await Income.create({ event: eventId, title, amount, description, category: category || "Other", source: source || "", date: date ? new Date(date) : new Date(), status: status || "pending", createdBy: req.user.id });
    await log(req.user.id, `Added income to event`, req.ip);
    res.status(201).json(income);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.getEventSummary = async (req, res) => {
  try {
    console.log('getEventSummary called for event:', req.params.id);
    
    const { id } = req.params;
    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    
    console.log('Event found:', event);
    
    // Handle expenses with mixed vendor formats (string vs ObjectId)
    console.log('Fetching expenses for event:', id);
    let expenses = await Expense.find({ event: id });
    console.log('Found expenses:', expenses.length);
    
    // Manually populate vendor data to avoid ObjectId errors
    const User = require("../models/User");
    expenses = await Promise.all(expenses.map(async (expense, index) => {
      console.log(`Processing expense ${index}:`, expense);
      const expenseObj = expense.toObject();
      
      // Only try to populate if vendor is a valid ObjectId
      if (expense.vendor && expense.vendor.toString().match(/^[0-9a-fA-F]{24}$/)) {
        console.log(`Attempting to populate vendor for expense ${index}:`, expense.vendor);
        try {
          const vendor = await User.findById(expense.vendor).select('name serviceType');
          console.log(`Found vendor for expense ${index}:`, vendor);
          expenseObj.vendor = vendor;
        } catch (err) {
          console.error(`Error populating vendor for expense ${index}:`, err);
          // If populate fails, set vendor to null
          expenseObj.vendor = null;
        }
      } else {
        // If vendor is not a valid ObjectId, set it to null
        console.log(`Invalid vendor ID for expense ${index}:`, expense.vendor);
        expenseObj.vendor = null;
      }
      
      return expenseObj;
    }));
    
    console.log('Successfully processed expenses');
    
    const incomes  = await Income.find({ event: id });
    const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
    const totalIncome  = incomes.reduce((s, i) => s + i.amount, 0);
    const profitLoss   = totalIncome - totalExpense;
    
    console.log('Returning summary:', { 
      expenses: expenses.length, 
      incomes: incomes.length,
      totalExpense, 
      totalIncome, 
      profitLoss 
    });
    
    res.json({ event, totals: { totalExpense, totalIncome, profitLoss }, expenses, incomes });
  } catch (error) { 
    console.error('Error in getEventSummary:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: error.message }); 
  }
};

exports.listEvents = async (req, res) => {
  try {
    const User = require("../models/User");
    const Staff = require("../models/Staff");

    // Build base query based on role
    let baseQuery = {};
    if (req.user.role === "superadmin") {
      baseQuery = {};
    } else if (req.user.role === "admin") {
      const childUsers = await User.find({ createdBy: req.user.id }).select("_id");
      const ids = [req.user.id, ...childUsers.map(u => u._id.toString())];
      baseQuery = { createdBy: { $in: ids } };
    } else if (req.user.role === "vendor") {
      baseQuery = { createdBy: req.user.id };
    } else {
      const userDoc = await User.findById(req.user.id);
      if (userDoc && userDoc.isStaff) {
        if (req.user.role === "manager" && userDoc.createdBy) {
          baseQuery = { createdBy: userDoc.createdBy };
        } else {
          baseQuery = { assignedStaff: userDoc.email };
        }
      } else {
        baseQuery = { createdBy: req.user.id };
      }
    }

    // Apply type filter
    if (req.query.type) baseQuery.type = req.query.type;

    // Apply status filter
    if (req.query.status && req.query.status !== 'all') {
      baseQuery.status = req.query.status;
    }

    // Apply date filter
    if (req.query.dateFilter && req.query.dateFilter !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      switch (req.query.dateFilter) {
        case 'upcoming':
          baseQuery.startDate = { $gte: today.toISOString() };
          break;
        case 'past':
          baseQuery.startDate = { $lt: today.toISOString() };
          break;
        case 'today':
          const endOfDay = new Date(today);
          endOfDay.setHours(23, 59, 59, 999);
          baseQuery.startDate = { $gte: today.toISOString(), $lte: endOfDay.toISOString() };
          break;
        case 'custom':
          if (req.query.startDate && req.query.endDate) {
            const start = new Date(req.query.startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(req.query.endDate);
            end.setHours(23, 59, 59, 999);
            baseQuery.startDate = { $gte: start.toISOString(), $lte: end.toISOString() };
          }
          break;
      }
    }

    // Apply search filter
    if (req.query.search) {
      const searchRegex = { $regex: req.query.search, $options: 'i' };
      baseQuery.$or = [
        { title: searchRegex },
        { location: searchRegex },
        { type: searchRegex },
        { organizer: searchRegex }
      ];
    }

    // Execute query with role-specific population
    let events;
    if (req.user.role === "superadmin") {
      events = await Event.find(baseQuery)
        .populate("createdBy", "name type ownerName company")
        .sort({ createdAt: -1 })
        .limit(500);
    } else {
      events = await Event.find(baseQuery).sort({ createdAt: -1 }).limit(200);
    }

    res.json(events);

  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.getEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("vendor", "name email");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    // ✅ SECURITY: Check ownership
    // - superadmin can update any event
    // - admin can update own events
    // - manager can update events owned by their company admin (createdBy)
    if (req.user.role !== "superadmin") {
      const isOwner = event.createdBy.toString() === req.user.id;
      if (!isOwner) {
        if (req.user.role === "manager") {
          const User = require("../models/User");
          const me = await User.findById(req.user.id).select("createdBy");
          const ownerId = me?.createdBy ? me.createdBy.toString() : null;
          if (!ownerId || event.createdBy.toString() !== ownerId) {
            return res.status(403).json({ message: "Unauthorized to update this event" });
          }
        } else {
          return res.status(403).json({ message: "Unauthorized to update this event" });
        }
      }
    }

    const {
      title, type, startDate, endDate, organizer, location,
      client, budget, allocated, description, guests, duration,
      assignedStaff, assignedManager, staffBudgets,
      status  // ✅ FIX: added status
    } = req.body;

    if (budget !== undefined && budget <= 0) {
      return res.status(400).json({ message: "Budget must be greater than 0" });
    }
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ message: "Start date cannot be after end date" });
    }

    if (title)       event.title       = title;
    if (type)        event.type        = type;
    if (startDate)   event.startDate   = startDate;
    if (endDate)     event.endDate     = endDate;
    if (organizer)   event.organizer   = organizer;
    if (location)    event.location    = location;
    if (client)      event.client      = client;
    if (budget      !== undefined) event.budget      = budget;
    if (allocated   !== undefined) event.allocated   = allocated;
    if (description) event.description = description;
    if (guests      !== undefined) event.guests      = guests;
    if (duration    !== undefined) event.duration    = duration;
    if (assignedStaff   !== undefined) event.assignedStaff   = assignedStaff;
    if (assignedManager !== undefined) event.assignedManager = assignedManager;
    if (status      !== undefined) event.status      = status;  // ✅ FIX: save updated status

    // Handle $set operator for staff budgets (from frontend)
    if (req.body.$set) {
      Object.keys(req.body.$set).forEach((key) => {
        if (key.startsWith("staffBudgets.")) {
          const email = key.replace("staffBudgets.", "");
          const safeEmail = email.replace(/\./g, "_"); // Replace dots with underscores
          event.staffBudgets.set(safeEmail, req.body.$set[key]);
        }
      });
    }

    if (staffBudgets !== undefined) {
      const safeBudgets = {};
      Object.keys(staffBudgets).forEach((email) => {
        const safeEmail = email.replace(/\./g, "_"); // Replace dots with underscores
        safeBudgets[safeEmail] = staffBudgets[email];
      });
      event.staffBudgets = safeBudgets;
    }

    await event.save();
    await log(req.user.id, `Updated event: ${event.title}`, req.ip);
    await pushNotification(req.user.id, "Event Updated", `Your event "${event.title}" has been updated successfully.`, "info", "Events");
    res.json(event);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    // ✅ SECURITY: Check ownership (same policy as update)
    if (req.user.role !== "superadmin") {
      const isOwner = event.createdBy.toString() === req.user.id;
      if (!isOwner) {
        if (req.user.role === "manager") {
          const User = require("../models/User");
          const me = await User.findById(req.user.id).select("createdBy");
          const ownerId = me?.createdBy ? me.createdBy.toString() : null;
          if (!ownerId || event.createdBy.toString() !== ownerId) {
            return res.status(403).json({ message: "Unauthorized to delete this event" });
          }
        } else {
          return res.status(403).json({ message: "Unauthorized to delete this event" });
        }
      }
    }

    // ✅ CASCADE DELETE: Remove associated expenses and incomes
    await Expense.deleteMany({ event: req.params.id });
    await Income.deleteMany({ event: req.params.id });
    
    await Event.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted event: ${event.title}`, req.ip);
    res.json({ message: "Event deleted" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// Expense CRUD operations
exports.updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, category, amount, description, vendor, date, status } = req.body;
    const expense = await Expense.findById(id);
    if (!expense) return res.status(404).json({ message: "Expense not found" });

    const oldAmount = expense.amount;
    
    if (title) expense.title = title;
    if (category) expense.category = category;
    if (amount !== undefined) expense.amount = amount;
    if (description !== undefined) expense.description = description;
    if (vendor !== undefined) expense.vendor = vendor;
    if (date) expense.date = new Date(date);
    if (status !== undefined) {
      const validStatuses = ["pending", "approved", "rejected"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
      }
      expense.status = status;
    }

    // Validate against allocated budget before saving.
    // This prevents total event expenses from exceeding event.allocated (or falls back to event.budget).
    const event = await Event.findById(expense.event);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const allocatedLimit = (event.allocated && event.allocated > 0) ? event.allocated : event.budget;
    const totalExpenses = await Expense.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const currentTotal = totalExpenses[0]?.total || 0;
    const candidateAmount = expense.amount ?? oldAmount;
    const candidateTotal = currentTotal - Number(oldAmount || 0) + Number(candidateAmount || 0);

    if (candidateTotal > allocatedLimit) {
      return res.status(400).json({
        message: `Expense exceeds allocated budget. Current: ₹${currentTotal}, Allocated: ₹${allocatedLimit}, Requested: ₹${candidateAmount}`
      });
    }
    
    await expense.save();
    await log(req.user.id, `Updated expense: ${expense.title}`, req.ip);
    res.json(expense);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await Expense.findById(id);
    if (!expense) return res.status(404).json({ message: "Expense not found" });
    await Expense.findByIdAndDelete(id);
    await log(req.user.id, `Deleted expense: ${expense.title}`, req.ip);
    res.json({ message: "Expense deleted" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.getExpenseById = async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await Expense.findById(id).populate('event', 'title');
    if (!expense) return res.status(404).json({ message: "Expense not found" });
    res.json(expense);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.getAllExpenses = async (req, res) => {
  try {
    const User = require("../models/User");
    let eventFilter = {};

    if (req.user.role === "superadmin") {
      eventFilter = {};
    } else if (req.user.role === "admin") {
      const myEvents = await Event.find({ createdBy: req.user.id }).select("_id");
      eventFilter = { event: { $in: myEvents.map(e => e._id) } };
    } else {
      const userDoc = await User.findById(req.user.id);
      if (userDoc && userDoc.isStaff) {
        const assignedEvents = req.user.role === "manager" && userDoc.createdBy
          ? await Event.find({ createdBy: userDoc.createdBy }).select("_id")
          : await Event.find({ assignedStaff: userDoc.email }).select("_id");
        eventFilter = { event: { $in: assignedEvents.map(e => e._id) } };
      } else {
        const myEvents = await Event.find({ createdBy: req.user.id }).select("_id");
        eventFilter = { event: { $in: myEvents.map(e => e._id) } };
      }
    }

    const expenses = await Expense.find(eventFilter).populate('event', 'title').sort({ createdAt: -1 });
    res.json(expenses);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// ── Income CRUD ───────────────────────────────────────────────
exports.getAllIncomes = async (req, res) => {
  try {
    const User = require("../models/User");
    let eventFilter = {};

    if (req.user.role === "superadmin") {
      // superadmin sees all
    } else if (req.user.role === "admin") {
      const myEvents = await Event.find({ createdBy: req.user.id }).select("_id");
      eventFilter = { event: { $in: myEvents.map(e => e._id) } };
    } else {
      const userDoc = await User.findById(req.user.id);
      if (userDoc && userDoc.isStaff) {
        const assignedEvents = req.user.role === "manager" && userDoc.createdBy
          ? await Event.find({ createdBy: userDoc.createdBy }).select("_id")
          : await Event.find({ assignedStaff: userDoc.email }).select("_id");
        eventFilter = { event: { $in: assignedEvents.map(e => e._id) } };
      } else {
        const myEvents = await Event.find({ createdBy: req.user.id }).select("_id");
        eventFilter = { event: { $in: myEvents.map(e => e._id) } };
      }
    }

    const incomes = await Income.find(eventFilter).populate('event', 'title').sort({ createdAt: -1 });
    res.json(incomes);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

exports.getIncomeById = async (req, res) => {
  try {
    console.log("Getting income by ID:", req.params.id);
    const income = await Income.findById(req.params.id).populate('event', 'title');
    if (!income) {
      console.log("Income not found for ID:", req.params.id);
      return res.status(404).json({ message: "Income not found" });
    }
    console.log("Income found:", income);
    res.json(income);
  } catch (error) {
    console.error("Error in getIncomeById:", error);
    res.status(500).json({ message: error.message });
  }
};

exports.updateIncome = async (req, res) => {
  try {
    const income = await Income.findById(req.params.id);
    if (!income) return res.status(404).json({ message: "Income not found" });

    const { title, amount, category, description, source, date, status } = req.body;

    const validStatuses = ["pending", "received", "cancelled"];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    if (title       !== undefined) income.title       = title;
    if (amount      !== undefined) {
      const numAmount = Number(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ message: "Amount must be a positive number" });
      }
      income.amount = numAmount;
    }
    if (category    !== undefined) income.category    = category;
    if (description !== undefined) income.description = description;
    if (source      !== undefined) income.source      = source;
    if (date        !== undefined && date !== '') {
      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) {
        return res.status(400).json({ message: "Invalid date format" });
      }
      income.date = dateObj;
    }
    if (status !== undefined) income.status = status;

    await income.save();
    await log(req.user.id, `Updated income: ${income.title}`, req.ip);
    res.json(income);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteIncome = async (req, res) => {
  try {
    const income = await Income.findById(req.params.id);
    if (!income) return res.status(404).json({ message: "Income not found" });
    await Income.findByIdAndDelete(req.params.id);
    await log(req.user.id, `Deleted income: ${income.title}`, req.ip);
    res.json({ message: "Income deleted" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

// Public endpoint to get all events for landing page (no authentication required)
exports.listPublicEvents = async (req, res) => {
  try {
    // Fetch all events without any role-based filtering
    // Only return public-safe fields
    const events = await Event.find({})
      .select('_id title name type startDate endDate location description duration status guests budget')
      .sort({ createdAt: -1 });

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};