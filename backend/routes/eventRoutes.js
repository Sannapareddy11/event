const express = require("express");
const router = express.Router();

const eventcontroller = require("../controllers/eventController");
const authcontroller = require("../middleware/authMiddleware");

// Users (and vendors) can create events
router.post("/createevent", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","manager"), eventcontroller.createEvent);

// Public route to get all events for landing page (no authentication required)
router.get('/public/events', eventcontroller.listPublicEvents);

// Extended event management
router.get('/GetAllEvents', authcontroller.protect, authcontroller.authorizeRoles('user','vendor','admin','superadmin','staff','manager'), eventcontroller.listEvents);
router.get('/:id', authcontroller.protect, authcontroller.authorizeRoles('user','vendor','admin','superadmin','staff','manager'), eventcontroller.getEvent);
router.put('/:id', authcontroller.protect, authcontroller.authorizeRoles('user','vendor','admin','superadmin','staff','manager'), eventcontroller.updateEvent);
router.delete('/:id', authcontroller.protect, authcontroller.authorizeRoles('user','vendor','admin','superadmin','staff','manager'), eventcontroller.deleteEvent);

// Add expense or income to an event
router.post("/:eventId/expenses", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.addExpense);
router.post("/:eventId/incomes", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.addIncome);

router.get("/:id/summary", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.getEventSummary);

// Expense CRUD operations
router.get("/expenses/all", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.getAllExpenses);
router.get("/expenses/:id", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.getExpenseById);
router.put("/expenses/:id", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.updateExpense);
router.delete("/expenses/:id", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.deleteExpense);

// Income CRUD operations
router.get("/incomes/all", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.getAllIncomes);
router.get("/incomes/:id", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.getIncomeById);
router.put("/incomes/:id", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.updateIncome);
router.delete("/incomes/:id", authcontroller.protect, authcontroller.authorizeRoles("user","vendor","admin","superadmin","staff","manager"), eventcontroller.deleteIncome);

module.exports = router;
