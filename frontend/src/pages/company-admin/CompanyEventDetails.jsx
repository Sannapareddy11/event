import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, TrendingUp, TrendingDown, Calendar, MapPin,
  Users, Clock, Trash2, X, Plus, Edit, IndianRupee,
  Wallet, Receipt, Tag, FileText, User, Store, AlertCircle,
  ChevronDown, ChevronRight, MoreHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { eventsAPI, vendorAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { formatINR } from "../../lib/utils";
import { useRole } from "@/contexts/RoleContext";

// ── Constants ──────────────────────────────────────────────────────────────────
const CATEGORIES = ["Venue","Catering","Decoration","Equipment","Photography","Printing","Entertainment","Infrastructure","Other"];
const INCOME_CATEGORIES = ["Ticket Sales","Sponsorship","Gifts","Donations","Registration Fees","Merchandise","Advertising","Other"];

const STATUS_COLORS = {
  pending:  { bg: "bg-amber-50 dark:bg-amber-950/30",   text: "text-amber-700 dark:text-amber-300",  border: "border-amber-200 dark:border-amber-800",  dot: "bg-amber-400 dark:bg-amber-600"  },
  approved: { bg: "bg-emerald-50 dark:bg-emerald-950/30", text: "text-emerald-700 dark:text-emerald-300",border: "border-emerald-200 dark:border-emerald-800",dot: "bg-emerald-400 dark:bg-emerald-600" },
  rejected: { bg: "bg-red-50 dark:bg-red-950/30",     text: "text-red-700 dark:text-red-300",    border: "border-red-200 dark:border-red-800",    dot: "bg-red-400 dark:bg-red-600"    },
  received: { bg: "bg-blue-50 dark:bg-blue-950/30",    text: "text-blue-700 dark:text-blue-300",   border: "border-blue-200 dark:border-blue-800",   dot: "bg-blue-400 dark:bg-blue-600"   },
  cancelled:{ bg: "bg-slate-50 dark:bg-slate-950/30",   text: "text-slate-600 dark:text-slate-300",  border: "border-slate-200 dark:border-slate-800",  dot: "bg-slate-400 dark:bg-slate-600"  },
};

function StatusPill({ status }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${s.bg} ${s.text} ${s.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {(status || "pending").charAt(0).toUpperCase() + (status || "pending").slice(1)}
    </span>
  );
}

// ── Field component (defined outside to prevent remount-on-type) ──────────────
function Field({ placeholder, value, onChange, type = "text", error, label }) {
  return (
    <div>
      {label && <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">{label}</p>}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 transition-all bg-background ${
          error
            ? "border-destructive focus:ring-destructive/20"
            : "border-border focus:ring-primary/20 focus:border-primary"
        }`}
      />
      {error && (
        <p className="text-destructive text-xs mt-1 flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />{error}
        </p>
      )}
    </div>
  );
}

// ── Expense list item ──────────────────────────────────────────────────────────
function ExpenseItem({ exp, onDelete, onEdit, onSetStatus }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border bg-card hover:bg-muted/20 transition-colors">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setOpen(o => !o)}
            className="flex-shrink-0 w-6 h-6 rounded-md bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/50 flex items-center justify-center transition-colors"
          >
            {open
              ? <ChevronDown className="h-3.5 w-3.5 text-red-500" />
              : <ChevronRight className="h-3.5 w-3.5 text-red-500" />
            }
          </button>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{exp.title}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="outline" className="text-xs px-1.5 py-0">{exp.category}</Badge>
              {exp.vendor ? (
  <span className="text-xs text-muted-foreground truncate">
    {exp.vendor.name} — {exp.vendor.serviceType}
  </span>
) : (
  exp.vendorName && (
    <span className="text-xs text-muted-foreground truncate">
      {exp.vendorName}
    </span>
  )
)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          <span className="text-sm font-bold text-red-600">{formatINR(exp.amount || 0)}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <MoreHorizontal size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(exp)}>
                <Edit className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
              {/* <DropdownMenuItem onClick={() => onSetStatus(exp, "pending")}>
                Set Pending
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSetStatus(exp, "approved")}>
                Set Approved
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSetStatus(exp, "rejected")}>
                Set Rejected
              </DropdownMenuItem> */}
              <DropdownMenuItem className="text-red-600" onClick={() => onDelete(exp)}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {open && (
        <div className="border-t bg-red-50/40 dark:bg-red-950/20 px-4 py-2.5 space-y-1.5">
          {exp.date && (
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="h-3 w-3 text-red-400" />
              <span className="text-slate-500">Date:</span>
              <span className="font-medium">{new Date(exp.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
            </div>
          )}
          {exp.vendor && (
            <div className="flex items-center gap-2 text-xs">
              <Store className="h-3 w-3 text-red-400" />
              <span className="text-slate-500">Vendor:</span>
              <span className="font-medium">
                {exp.vendor.name} ({exp.vendor.serviceType})
              </span>
            </div>
          )}
          {exp.vendorName && (
            <div className="flex items-center gap-2 text-xs">
              <Store className="h-3 w-3 text-red-400" />
              <span className="text-slate-500">Vendor:</span>
              <span className="font-medium">{exp.vendorName}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Status:</span>
            <StatusPill status={exp.status || "pending"} />
          </div>
          {exp.description && <p className="text-xs text-slate-500">{exp.description}</p>}
        </div>
      )}
    </div>
  );
}

// ── Income list item ───────────────────────────────────────────────────────────
function IncomeItem({ inc, onDelete, onEdit, onSetStatus }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border bg-card hover:bg-muted/20 transition-colors">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setOpen(o => !o)}
            className="flex-shrink-0 w-6 h-6 rounded-md bg-green-50 hover:bg-green-100 dark:bg-green-950/30 dark:hover:bg-green-900/50 flex items-center justify-center transition-colors"
          >
            {open
              ? <ChevronDown className="h-3.5 w-3.5 text-green-500" />
              : <ChevronRight className="h-3.5 w-3.5 text-green-500" />
            }
          </button>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{inc.title || inc.source || "Untitled"}</p>
            {inc.category && (
              <Badge variant="outline" className="text-xs px-1.5 py-0 mt-0.5">{inc.category}</Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          <span className="text-sm font-bold text-green-600">+{formatINR(inc.amount || 0)}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <MoreHorizontal size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(inc)}>
                <Edit className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
              {/* <DropdownMenuItem onClick={() => onSetStatus(inc, "pending")}>
                Set Pending
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSetStatus(inc, "received")}>
                Set Received
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSetStatus(inc, "cancelled")}>
                Set Cancelled
              </DropdownMenuItem> */}
              <DropdownMenuItem className="text-red-600" onClick={() => onDelete(inc)}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {open && (
        <div className="border-t bg-green-50/40 dark:bg-green-950/20 px-4 py-2.5 space-y-1.5">
          {inc.source && (
            <div className="flex items-center gap-2 text-xs">
              <Store className="h-3 w-3 text-green-400" />
              <span className="text-slate-500">Donor/Sponsor:</span>
              <span className="font-medium">{inc.source}</span>
            </div>
          )}
          {inc.date && (
            <div className="flex items-center gap-2 text-xs">
              <Calendar className="h-3 w-3 text-green-400" />
              <span className="text-slate-500">Date:</span>
              <span className="font-medium">{new Date(inc.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Status:</span>
            <StatusPill status={inc.status || "pending"} />
          </div>
          {inc.description && <p className="text-xs text-slate-500">{inc.description}</p>}
        </div>
      )}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function CompanyEventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userName, user, role } = useRole();

  const [event,      setEvent]      = useState(null);
  const [summary,    setSummary]    = useState({ expenses: [], incomes: [], totals: {} });
  const [vendors,    setVendors]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);

  // Expense form
  const [newExp, setNewExp] = useState({
    title: "", category: "", amount: "", date: "",
    description: "", vendor: "", vendorManual: "", status: "pending",
  });
  const [expErrors, setExpErrors] = useState({});

  // Income form
  const [newInc, setNewInc] = useState({
    title: "", amount: "", description: "",
    category: "", source: "", date: "", status: "pending",
  });
  const [incErrors, setIncErrors] = useState({});

  // Delete confirms
  const [deleteConfirm,   setDeleteConfirm]   = useState({ show: false, type: "", item: null });
  const [deleteEventOpen, setDeleteEventOpen] = useState(false);

  // Edit dialogs
  const [editExpenseOpen, setEditExpenseOpen] = useState(false);
  const [editIncomeOpen,  setEditIncomeOpen]  = useState(false);
  const [editingExpense,  setEditingExpense]  = useState(null);
  const [editingIncome,   setEditingIncome]   = useState(null);
  const [editExpForm, setEditExpForm] = useState({ title: "", category: "", amount: "", date: "", description: "", status: "pending" });
  const [editIncForm, setEditIncForm] = useState({ title: "", category: "", amount: "", date: "", source: "", description: "", status: "pending" });

  const load = async () => {
    try {
      const [ev, sum] = await Promise.all([
        eventsAPI.getById(id),
        eventsAPI.getSummary(id),
      ]);
      setEvent(ev);
      setSummary(sum || { expenses: [], incomes: [], totals: {} });

      let vList = [];
      try { vList = await vendorAPI.getAll(); } catch (_) {}
      setVendors(vList || []);
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
      navigate("/allevents");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const vendorOptions = vendors.map(v => ({
    value: v._id,
    label: v.serviceType ? `${v.name} — ${v.serviceType}` : v.name,
    serviceType: v.serviceType || "",
  }));

  // ── Helper function to check staff budget limit ───────────────────────────────
  const checkStaffBudgetLimit = (expenseAmount) => {
    // Only check budget limits for staff roles (not admin/manager)
    if (role === "admin" || role === "manager") {
      return { canAddExpense: true, remainingBudget: Infinity };
    }

    // Get current user's email
    const userEmail = user?.email;
    if (!userEmail) {
      return { canAddExpense: true, remainingBudget: 0 };
    }

    // Get staff's allocated budget for this event
    const staffBudgets = event?.staffBudgets || {};
    const safeEmail = userEmail.replace(/\./g, "_"); // Replace dots with underscores
    const allocatedBudget = staffBudgets[safeEmail] || 0;

    // Calculate current expenses for this staff member
    const userExpenses = summary?.expenses?.filter(exp => 
      exp.addedBy === userEmail || exp.staffEmail === userEmail
    ) || [];
    
    const currentExpenses = userExpenses.reduce((total, exp) => total + (exp.amount || 0), 0) || 0;

    const remainingBudget = allocatedBudget - currentExpenses;
    const newTotalExpenses = currentExpenses + Number(expenseAmount);
    const canAddExpense = newTotalExpenses <= allocatedBudget;

    return {
      canAddExpense,
      remainingBudget,
      allocatedBudget,
      currentExpenses
    };
  };

  // ── Add Expense ──────────────────────────────────────────────────────────────
  const handleAddExpense = async () => {
    const e = {};
    if (!newExp.title.trim())    e.title    = "Title required";
    if (!newExp.category)        e.category = "Category required";
    if (!newExp.amount || isNaN(newExp.amount) || Number(newExp.amount) <= 0) e.amount = "Valid amount required";
    if (!newExp.date)            e.date     = "Date required";

    // Check staff budget limit for non-admin users
    const budgetCheck = checkStaffBudgetLimit(newExp.amount);
    if (!budgetCheck.canAddExpense) {
      e.amount = `Amount exceeds your allocated budget. Remaining: ₹${formatINR(budgetCheck.remainingBudget)}`;
    }

    if (Object.keys(e).length) { 
      setExpErrors(e); 
      return; 
    }

    setSaving(true);
    try {
      const selectedVendorId = newExp.vendor === "manual-entry" ? null : (newExp.vendor || null);
      await eventsAPI.addExpense(id, {
        title: newExp.title, category: newExp.category,
        amount: Number(newExp.amount), date: newExp.date,
        description: newExp.description, 
        vendor: selectedVendorId,
        vendorName: selectedVendorId ? "" : (newExp.vendorManual || ""),
        status: newExp.status,
        // Add staff tracking info
        addedBy: user?.email,
        staffEmail: user?.email,
        userName: userName,
      });
      toast({ title: "✅ Expense added" });
      setNewExp({ title: "", category: "", amount: "", date: "", description: "", vendor: "", vendorManual: "", status: "pending" });
      setExpErrors({});
      await load();
    } catch (err) { 
      toast({ title: "Error", description: err.message, variant: "destructive" }); 
    } finally { 
      setSaving(false); 
    }
  };

  // ── Add Income ───────────────────────────────────────────────────────────────
  const handleAddIncome = async () => {
    const e = {};
    if (!newInc.title.trim()) e.title = "Title required";
    if (!newInc.amount || isNaN(newInc.amount) || Number(newInc.amount) <= 0) e.amount = "Valid amount required";
    if (Object.keys(e).length) { setIncErrors(e); return; }
    setSaving(true);
    try {
      await eventsAPI.addIncome(id, {
        title: newInc.title, amount: Number(newInc.amount),
        description: newInc.description,
        category: newInc.category || "Other",
        source: newInc.source || "",
        date: newInc.date || new Date().toISOString().split("T")[0],
        status: newInc.status,
      });
      toast({ title: "✅ Income added" });
      setNewInc({ title: "", amount: "", description: "", category: "", source: "", date: "", status: "pending" });
      setIncErrors({});
      await load();
    } catch (err) { toast({ title: "Error", description: err.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  // ── Delete Item ──────────────────────────────────────────────────────────────
  const handleDeleteItem = async () => {
    const { type, item } = deleteConfirm;
    setDeleteConfirm({ show: false, type: "", item: null });
    setSaving(true);
    try {
      if (type === "expense") await eventsAPI.deleteExpense(item._id);
      else                    await eventsAPI.deleteIncome(item._id);
      toast({ title: `✅ ${type === "expense" ? "Expense" : "Income"} removed` });
      await load();
    } catch (err) { toast({ title: "Error", description: err.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const openEditExpense = (exp) => {
    setEditingExpense(exp);
    setEditExpForm({
      title: exp.title || "",
      category: exp.category || "",
      amount: String(exp.amount ?? ""),
      date: exp.date ? new Date(exp.date).toISOString().slice(0, 10) : "",
      description: exp.description || "",
      status: exp.status || "pending",
    });
    setEditExpenseOpen(true);
  };

  const openEditIncome = (inc) => {
    setEditingIncome(inc);
    setEditIncForm({
      title: inc.title || "",
      category: inc.category || "",
      amount: String(inc.amount ?? ""),
      date: inc.date ? new Date(inc.date).toISOString().slice(0, 10) : "",
      source: inc.source || "",
      description: inc.description || "",
      status: inc.status || "pending",
    });
    setEditIncomeOpen(true);
  };

  const saveExpenseEdit = async () => {
    if (!editingExpense?._id) return;
    setSaving(true);
    try {
      await eventsAPI.updateExpense(editingExpense._id, {
        title: editExpForm.title,
        category: editExpForm.category,
        amount: Number(editExpForm.amount),
        date: editExpForm.date,
        description: editExpForm.description,
        status: editExpForm.status,
      });
      toast({ title: "✅ Expense updated" });
      setEditExpenseOpen(false);
      setEditingExpense(null);
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  const saveIncomeEdit = async () => {
    if (!editingIncome?._id) return;
    setSaving(true);
    try {
      await eventsAPI.updateIncome(editingIncome._id, {
        title: editIncForm.title,
        category: editIncForm.category,
        amount: Number(editIncForm.amount),
        date: editIncForm.date,
        source: editIncForm.source,
        description: editIncForm.description,
        status: editIncForm.status,
      });
      toast({ title: "✅ Income updated" });
      setEditIncomeOpen(false);
      setEditingIncome(null);
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  const setExpenseStatus = async (exp, status) => {
    if (!exp?._id) return;
    setSaving(true);
    try {
      await eventsAPI.updateExpense(exp._id, { status });
      toast({ title: "✅ Expense status updated" });
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  const setIncomeStatus = async (inc, status) => {
    if (!inc?._id) return;
    setSaving(true);
    try {
      await eventsAPI.updateIncome(inc._id, { status });
      toast({ title: "✅ Income status updated" });
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  // ── Delete Event ─────────────────────────────────────────────────────────────
  const handleDeleteEvent = async () => {
    setSaving(true);
    try {
      await eventsAPI.delete(id);
      toast({ title: "✅ Event deleted" });
      navigate("/allevents");
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-muted-foreground">Loading event…</div>
  );
  if (!event) return (
    <div className="flex items-center justify-center h-64 text-muted-foreground">Event not found.</div>
  );

  const totalExpenses = summary.totals?.totalExpense ?? 0;
  const totalIncome   = summary.totals?.totalIncome  ?? 0;
  const allocatedBudget = event.allocated || 0;
  const balance       = allocatedBudget - totalExpenses + totalIncome;

  // FIX 3 - Filter expenses for staff
  const visibleExpenses = role === "admin" || role === "manager"
    ? (summary.expenses || [])
    : (summary.expenses || []).filter(
        exp => exp.staffEmail === user?.email || exp.addedBy === user?.email
      );

  // FIX 4 - Staff dashboard budget calculations
  const safeEmail = user?.email?.replace(/\./g, "_");
  const myAllocatedBudget = role === "admin" || role === "manager"
    ? allocatedBudget
    : event?.staffBudgets?.[safeEmail] || 0;
  const myExpenses = role === "admin" || role === "manager"
    ? totalExpenses
    : visibleExpenses.reduce(
        (sum, exp) => sum + (exp.amount || 0),
        0
      );
  const myRemainingBudget = myAllocatedBudget - myExpenses + totalIncome;
  const budgetUsed    = allocatedBudget > 0 ? Math.round((totalExpenses / allocatedBudget) * 100) : 0;

  return (
    <div className="space-y-4 md:space-y-6">

      {/* ── Breadcrumb + Header ── */}
      <div className="rounded-lg border bg-card/50 px-4 py-4">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Event Details </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={() => navigate("/allevents")} className="gap-1.5 shrink-0">
              <ArrowLeft size={14} /> Back
            </Button>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold truncate">{event.title}</h1>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <StatusBadge status={event.status} />
                {event.type && <Badge variant="secondary" className="text-xs">{event.type}</Badge>}
              </div>
            </div>
          </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatCard
          title="Allocated Budget"
          value={formatINR(myAllocatedBudget)}
          subtitle={role === "admin" || role === "manager" ? `${budgetUsed}% used` : "Your allocation"}
          icon={IndianRupee}
        />
       
        <StatCard
          title="Total Expenses"
          value={formatINR(myExpenses)}
          subtitle={`${visibleExpenses.length} entries`}
          icon={TrendingDown}
        />
        <StatCard
          title="Total Income"
          value={formatINR(totalIncome)}
          subtitle={`${(summary.incomes || []).length} entries`}
          icon={TrendingUp}
        />
        <StatCard
          title="Balance"
          value={formatINR(Math.abs(myRemainingBudget))}
          subtitle={role === "admin" || role === "manager" ? (balance >= 0 ? "Profit" : "Loss") : "Your remaining"}
          icon={IndianRupee}
          trend={{ value: myRemainingBudget >= 0 ? 1 : -1, label: myRemainingBudget >= 0 ? "positive" : "negative" }}
        />
      </div>

      {/* ── Event Information ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Event Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                <Calendar className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Start Date</p>
                <p className="text-sm font-semibold mt-0.5">
                  {new Date(event.date || event.startDate || event.eventDate || event.createdAt)
                    .toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
            </div>

            {event.location && (
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                  <MapPin className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Location</p>
                  <p className="text-sm font-semibold mt-0.5">{event.location}</p>
                </div>
              </div>
            )}

            {event.guests > 0 && (
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                  <Users className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Guests</p>
                  <p className="text-sm font-semibold mt-0.5">{event.guests.toLocaleString()}</p>
                </div>
              </div>
            )}

            {event.duration && (
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Duration</p>
                  <p className="text-sm font-semibold mt-0.5">{event.duration}</p>
                </div>
              </div>
            )}

            {/* End Date */}
            {event.endDate && (
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                  <Calendar className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">End Date</p>
                  <p className="text-sm font-semibold mt-0.5">
                    {new Date(event.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
              </div>
            )}

          

            {event.organizer && (
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                  <Users className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Organizer</p>
                  <p className="text-sm font-semibold mt-0.5">{event.organizer}</p>
                </div>
              </div>
            )}

          

          
          </div>

          {event.description && (
            <>
              <Separator className="my-4" />
              <p className="text-sm text-muted-foreground leading-relaxed">{event.description}</p>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Expenses + Income ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* ── Expenses Card ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-destructive" />
              Expenses
              <Badge variant="secondary" className="ml-auto">{visibleExpenses.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">

            {/* Add Expense Form */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Add Expense</p>

              <Field
                placeholder="Expense title *"
                value={newExp.title}
                error={expErrors.title}
                onChange={e => { setNewExp(p => ({ ...p, title: e.target.value })); setExpErrors(p => ({ ...p, title: "" })); }}
              />

              {/* Vendor select */}
              <div>
                <Select
                  value={newExp.vendor}
                  onValueChange={v => {
                    const found = vendorOptions.find(opt => opt.value === v);
                    setNewExp(p => ({ ...p, vendor: v, category: found?.serviceType || p.category }));
                  }}
                >
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select vendor (optional)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual-entry">✏️ Manual entry</SelectItem>
                    {vendorOptions.length === 0
                      ? <SelectItem value="no-vendors" disabled>No vendors found</SelectItem>
                      : vendorOptions.map(v => <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>)
                    }
                  </SelectContent>
                </Select>
                {newExp.vendor === "manual-entry" && (
                  <Input
                    className="h-9 mt-1.5 text-sm"
                    placeholder="Type vendor name"
                    value={newExp.vendorManual || ""}
                    onChange={e => setNewExp(p => ({ ...p, vendorManual: e.target.value }))}
                  />
                )}
              </div>

              {/* Category */}
              <div>
                <Select
                  value={newExp.category}
                  onValueChange={v => { 
                    if (v === "custom") {
                      setNewExp(p => ({ ...p, category: p.customCategory || "", isCustomCategory: true })); 
                    } else {
                      setNewExp(p => ({ ...p, category: v, isCustomCategory: false, customCategory: "" })); 
                    }
                    setExpErrors(p => ({ ...p, category: "" })); 
                  }}
                >
                  <SelectTrigger className={`h-9 text-sm ${expErrors.category ? "border-red-400" : ""}`}>
                    <SelectValue placeholder="Service / Category *" />
                  </SelectTrigger>
                  <SelectContent>
                    {[...new Set(vendorOptions.map(v => v.serviceType).filter(Boolean))].length > 0 ? (
                      [...new Set(vendorOptions.map(v => v.serviceType).filter(Boolean))].map(serviceType => (
                        <SelectItem key={serviceType} value={serviceType}>{serviceType}</SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-service-types" disabled>No service types available</SelectItem>
                    )}
                    <SelectItem value="custom">+ Add Custom Category</SelectItem>
                  </SelectContent>
                </Select>
                {(newExp.isCustomCategory || newExp.category === "custom") && (
                  <Input
                    className="h-9 mt-1.5 text-sm"
                    placeholder="Enter custom category"
                    value={newExp.customCategory || newExp.category || ""}
                    onChange={e => setNewExp(p => ({ ...p, category: e.target.value, customCategory: e.target.value }))}
                  />
                )}
                {expErrors.category && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />{expErrors.category}
                  </p>
                )}
              </div>

              {/* Amount + Date */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Field
                    placeholder="Amount (₹) *" value={newExp.amount} type="number" error={expErrors.amount}
                    onChange={e => { setNewExp(p => ({ ...p, amount: e.target.value })); setExpErrors(p => ({ ...p, amount: "" })); }}
                  />
                  {/* Budget indicator for staff users */}
                  {role !== "admin" && role !== "manager" && newExp.amount && (
                    <div className="mt-1 text-xs">
                      {(() => {
                        const budgetCheck = checkStaffBudgetLimit(newExp.amount);
                        if (budgetCheck.allocatedBudget > 0) {
                          return (
                            <div className={`flex items-center gap-1 ${budgetCheck.canAddExpense ? 'text-green-600' : 'text-red-600'}`}>
                              <Wallet className="h-3 w-3" />
                              <span>
                                Remaining: ₹{formatINR(budgetCheck.remainingBudget)}
                                {!budgetCheck.canAddExpense && (
                                  <span className="font-medium"> (Exceeds budget!)</span>
                                )}
                              </span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  )}
                </div>
                <Field
                  placeholder="Date *" value={newExp.date} type="date" error={expErrors.date}
                  onChange={e => { setNewExp(p => ({ ...p, date: e.target.value })); setExpErrors(p => ({ ...p, date: "" })); }}
                />
              </div>

              {/* Status */}
              <Select value={newExp.status} onValueChange={v => setNewExp(p => ({ ...p, status: v }))}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Field
                placeholder="Description (optional)" value={newExp.description}
                onChange={e => setNewExp(p => ({ ...p, description: e.target.value }))}
              />

              <Button className="w-full gap-2" size="sm" onClick={handleAddExpense} disabled={saving}>
                <Plus size={14} /> Add Expense
              </Button>
            </div>

            {/* Expense List */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {visibleExpenses.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <TrendingDown className="h-8 w-8 opacity-30 mb-2" />
                  <p className="text-sm">{role === "admin" || role === "manager" ? "No expenses yet" : "No expenses found"}</p>
                </div>
              ) : visibleExpenses.map((exp, i) => (
                <ExpenseItem
                  key={exp._id || i}
                  exp={exp}
                  onDelete={item => setDeleteConfirm({ show: true, type: "expense", item })}
                  onEdit={openEditExpense}
                  onSetStatus={setExpenseStatus}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Income Card ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              Income
              <Badge variant="secondary" className="ml-auto">{(summary.incomes || []).length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">

            {/* Add Income Form */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Add Income</p>

              <Field
                placeholder="Source / Title (e.g. Client Payment) *"
                value={newInc.title} error={incErrors.title}
                onChange={e => { setNewInc(p => ({ ...p, title: e.target.value })); setIncErrors(p => ({ ...p, title: "" })); }}
              />

              <Field
                placeholder="Donor / Sponsor name (optional)"
                value={newInc.source}
                onChange={e => setNewInc(p => ({ ...p, source: e.target.value }))}
              />

              {/* Income type */}
              <Select value={newInc.category} onValueChange={v => setNewInc(p => ({ ...p, category: v }))}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Income type (optional)" /></SelectTrigger>
                <SelectContent>
                  {INCOME_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>

              {/* Amount + Date */}
              <div className="grid grid-cols-2 gap-2">
                <Field
                  placeholder="Amount (₹) *" value={newInc.amount} type="number" error={incErrors.amount}
                  onChange={e => { setNewInc(p => ({ ...p, amount: e.target.value })); setIncErrors(p => ({ ...p, amount: "" })); }}
                />
                <Field
                  placeholder="Date" value={newInc.date} type="date"
                  onChange={e => setNewInc(p => ({ ...p, date: e.target.value }))}
                />
              </div>

              {/* Status */}
              <Select value={newInc.status} onValueChange={v => setNewInc(p => ({ ...p, status: v }))}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>

              <Field
                placeholder="Notes (optional)" value={newInc.description}
                onChange={e => setNewInc(p => ({ ...p, description: e.target.value }))}
              />

              <Button
                className="w-full gap-2 bg-primary hover:bg-primary/90 text-white"
                size="sm" onClick={handleAddIncome} disabled={saving}
              >
                <Plus size={14} /> Add Income
              </Button>
            </div>

            {/* Income List */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {(summary.incomes || []).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <TrendingUp className="h-8 w-8 opacity-30 mb-2" />
                  <p className="text-sm">No income recorded yet</p>
                </div>
              ) : (summary.incomes || []).map((inc, i) => (
                <IncomeItem
                  key={inc._id || i}
                  inc={inc}
                  onDelete={item => setDeleteConfirm({ show: true, type: "income", item })}
                  onEdit={openEditIncome}
                  onSetStatus={setIncomeStatus}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Edit Expense ── */}
      <Dialog open={editExpenseOpen} onOpenChange={setEditExpenseOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Expense</DialogTitle>
            <DialogDescription>Update the expense details and status.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={editExpForm.title} onChange={e => setEditExpForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={editExpForm.category} onChange={e => setEditExpForm(p => ({ ...p, category: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input type="number" value={editExpForm.amount} onChange={e => setEditExpForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={editExpForm.date} onChange={e => setEditExpForm(p => ({ ...p, date: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={editExpForm.status} onValueChange={v => setEditExpForm(p => ({ ...p, status: v }))}>
                <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={editExpForm.description} onChange={e => setEditExpForm(p => ({ ...p, description: e.target.value }))} />
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setEditExpenseOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={saveExpenseEdit} disabled={saving} className="flex-1">{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Income ── */}
      <Dialog open={editIncomeOpen} onOpenChange={setEditIncomeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Income</DialogTitle>
            <DialogDescription>Update the income details and status.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={editIncForm.title} onChange={e => setEditIncForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={editIncForm.category} onChange={e => setEditIncForm(p => ({ ...p, category: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input type="number" value={editIncForm.amount} onChange={e => setEditIncForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={editIncForm.date} onChange={e => setEditIncForm(p => ({ ...p, date: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={editIncForm.status} onValueChange={v => setEditIncForm(p => ({ ...p, status: v }))}>
                <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Donor/Sponsor</Label>
              <Input value={editIncForm.source} onChange={e => setEditIncForm(p => ({ ...p, source: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={editIncForm.description} onChange={e => setEditIncForm(p => ({ ...p, description: e.target.value }))} />
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setEditIncomeOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={saveIncomeEdit} disabled={saving} className="flex-1">{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Item Confirm ── */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                Confirm Delete
                <button onClick={() => setDeleteConfirm({ show: false, type: "", item: null })}
                  className="p-1 rounded hover:bg-muted text-muted-foreground">
                  <X size={16} />
                </button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Remove this {deleteConfirm.type} entry? This cannot be undone.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm({ show: false, type: "", item: null })}>Cancel</Button>
                <Button variant="destructive" className="flex-1" onClick={handleDeleteItem}>Delete</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Delete Event Confirm ── */}
      {deleteEventOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-destructive flex items-center justify-between">
                Delete Event
                <button onClick={() => setDeleteEventOpen(false)}
                  className="p-1 rounded hover:bg-muted text-muted-foreground">
                  <X size={16} />
                </button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Permanently delete <strong>"{event.title}"</strong>? All expenses and income will also be removed.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setDeleteEventOpen(false)}>Cancel</Button>
                <Button variant="destructive" className="flex-1" disabled={saving} onClick={handleDeleteEvent}>
                  {saving ? "Deleting…" : "Delete Event"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

    </div>
    </div>
  );
}
