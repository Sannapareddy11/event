import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Search, Plus, Sparkles, Trash2, Users, MoreHorizontal,
  ChevronLeft, ChevronRight, Calendar, MapPin, Clock,
  IndianRupee, Tag, FileText, Wallet, Eye, Edit,
  Grid, List, Download, Filter, X
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { eventsAPI, staffAPI } from "@/lib/api";
import { Checkbox } from "@/components/ui/checkbox";
import { useRole } from "@/contexts/RoleContext";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { formatINR } from "../../lib/utils";
import UpgradePlanModal from "@/components/plans/UpgradePlanModal";

// ── Constants ──────────────────────────────────────────────────────────────────
const TODAY = new Date().toISOString().split("T")[0];
const EMPTY_FORM = {
  title: "", type: "", location: "", startDate: "", endDate: "",
  organizer: "", description: "", budget: "", status: "",
  guests: "", durationValue: "", durationUnit: "hours",
  allocated: "",
};

const formatDateForAPI = (dateString) => {
  if (!dateString) return "";
  if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) return dateString;
  return new Date(dateString).toISOString().split("T")[0];
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

// ── Reusable form field with icon ─────────────────────────────────────────────
function FormField({ label, required, icon: Icon, error, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />}
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {children}
      {error && <p className="text-red-500 text-xs flex items-center gap-1">{error}</p>}
    </div>
  );
}

// ── View info row ─────────────────────────────────────────────────────────────
function ViewRow({ icon: Icon, label, value, color = "text-primary" }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-primary/10 p-2 shrink-0 mt-0.5">
        <Icon className={`h-4 w-4 ${color}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm font-semibold mt-0.5 break-words">{value || "—"}</p>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function EventManagement() {
  const { role, user } = useRole();
  const navigate = useNavigate();
  const [events,      setEvents]      = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [search,      setSearch]      = useState("");
  const [statusFilter,setStatus]      = useState("all");
  const [dateFilter,  setDateFilter]  = useState("all");
  const [currentPage, setPage]        = useState(1);
  const [viewMode, setViewMode]        = useState("table"); // "table", "grid", "list"
  const [showCustomDates, setShowCustomDates] = useState(false);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const ITEMS = 20;
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [checkingLimit, setCheckingLimit] = useState(false);

  const [createOpen,  setCreateOpen]  = useState(false);
  const [editOpen,    setEditOpen]    = useState(false);
  const [viewOpen,    setViewOpen]    = useState(false);
  const [deleteOpen,  setDeleteOpen]  = useState(false);
  const [assignOpen,  setAssignOpen]  = useState(false);

  const [selected,               setSelected]               = useState(null);
  const [selectedEventForAction, setSelectedEventForAction] = useState(null);
  const [form,                   setForm]                   = useState(EMPTY_FORM);
  const [editForm,               setEditForm]               = useState(EMPTY_FORM);
  const [saving,                 setSaving]                 = useState(false);
  const [errors,                 setErrors]                 = useState({});
  const [editErrors,             setEditErrors]             = useState({});

  const [staff,        setStaff]        = useState([]);
  const [assignSearch, setAssignSearch] = useState("");

  // Check event limit before opening create dialog
  const checkEventLimitAndOpenDialog = async () => {
    setCheckingLimit(true);
    try {
      const eventLimit = user?.subscription?.plan?.eventLimit;
      const hasPlan = user?.subscription?.plan;
      console.log("🔍 EventManagement - Checking event limit:", { eventLimit, eventsCount: events.length, hasPlan });

      // If user has no subscription plan, show upgrade modal
      if (!hasPlan) {
        console.log("⚠️ No subscription plan - showing upgrade modal");
        setUpgradeModalOpen(true);
        return;
      }

      if (!eventLimit || eventLimit === 0) {
        // Unlimited events or no limit set - open create dialog
        console.log("✅ Unlimited events - opening create dialog");
        setForm(EMPTY_FORM);
        setErrors({});
        setCreateOpen(true);
        return;
      }

      // Reload events to get accurate count
      const allEvents = await eventsAPI.getAll();
      const actualEventCount = Array.isArray(allEvents) ? allEvents.length : 0;
      console.log("📊 Actual event count from API:", actualEventCount, "Limit:", eventLimit);

      // Check if current events count has reached the limit
      if (actualEventCount >= eventLimit) {
        // Limit reached - show upgrade modal, NOT create dialog
        console.log("⚠️ Limit reached - showing upgrade modal");
        setUpgradeModalOpen(true);
        setEvents(allEvents);
        return;
      } else {
        // Limit not reached - open create dialog
        console.log("✅ Limit not reached - opening create dialog");
        setForm(EMPTY_FORM);
        setErrors({});
        setCreateOpen(true);
        setEvents(allEvents);
      }
    } catch (error) {
      console.error("Error checking event limit:", error);
      // On error, allow opening the dialog (backend will enforce limit)
      setForm(EMPTY_FORM);
      setErrors({});
      setCreateOpen(true);
    } finally {
      setCheckingLimit(false);
    }
  };

  // ── Load ──────────────────────────────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      // Build query parameters for server-side filtering
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== 'all') params.append('status', statusFilter);
      if (dateFilter && dateFilter !== 'all') params.append('dateFilter', dateFilter);
      if (dateFilter === 'custom' && customStartDate && customEndDate) {
        params.append('startDate', customStartDate);
        params.append('endDate', customEndDate);
      }
      if (search) params.append('search', search);

      const eventsData = await eventsAPI.getAll(params.toString());

      // Only manager/admin can list staff directory (staff users are forbidden by API)
      const staffData = (role === "admin" || role === "manager")
        ? await staffAPI.getAll()
        : [];

      const currentStaff = (Array.isArray(staffData) ? staffData : []).map(s => ({ ...s, id: s._id }));
      setStaff(currentStaff);
      const emailToName = {};
      currentStaff.forEach(s => { emailToName[s.email] = s.name; });

      const mapped = (Array.isArray(eventsData) ? eventsData : []).map(e => {
        const assignedEmails = e.assignedStaff || [];
        const staffNames = assignedEmails.map(email => emailToName[email] || email);
        return {
          ...e,
          id: e._id,
          type: e.type || "Corporate",
          assignedManager: staffNames.join(", ") || "—",
          staffBudgets: e.staffBudgets || {},
        };
      });
      
            
      setEvents(mapped);
      return mapped;
    } catch (e) {
      toast({ title: "Error loading events", description: e.message, variant: "destructive" });
      return [];
    } finally { setLoading(false); }
  };

  useEffect(() => {
    load();
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Refetch data when filters change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    load();
  }, [statusFilter, dateFilter, customStartDate, customEndDate]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // ── Filters ───────────────────────────────────────────────────────────────────
  const filtered = events; // Filtering is now server-side

  useEffect(() => { setPage(1); }, [statusFilter, dateFilter, customStartDate, customEndDate]);

  const totalPages    = Math.max(1, Math.ceil(filtered.length / ITEMS));
  const paginatedData = filtered.slice((currentPage - 1) * ITEMS, currentPage * ITEMS);

  // ── Validation ────────────────────────────────────────────────────────────────
  const validate = (f) => {
    const e = {};
    if (!f.title?.trim())     e.title     = "Event name is required.";
    if (!f.type?.trim())      e.type      = "Event type is required.";
    if (!f.location?.trim())  e.location  = "Location is required.";
    if (!f.startDate?.trim()) e.startDate = "Start date is required.";
    if (!f.endDate?.trim())   e.endDate   = "End date is required.";
    if (!f.organizer?.trim()) e.organizer = "Organizer is required.";
    if (!f.status?.trim())    e.status    = "Status is required.";
    if (!f.budget || isNaN(f.budget) || Number(f.budget) <= 0)
      e.budget = "Valid budget is required.";
    if (!f.allocated || isNaN(f.allocated) || Number(f.allocated) < 0)
      e.allocated = "Valid allocated budget is required.";
    // Prevent allocated budget from exceeding total budget
    if (f.budget && f.allocated && !isNaN(f.budget) && !isNaN(f.allocated) && Number(f.allocated) > Number(f.budget))
      e.allocated = "Allocated budget cannot exceed total budget.";
    // Prevent past dates
    if (f.startDate && f.startDate < TODAY)
      e.startDate = "Start date cannot be in the past.";
    if (f.endDate && f.endDate < TODAY)
      e.endDate = "End date cannot be in the past.";
    return e;
  };

  const cls = (err, val) =>
    `text-sm focus-visible:ring-0 focus-visible:ring-offset-0 ${
      err ? "border-red-500" : val ? "border-green-500" : ""
    }`;

  // ── Export Function ───────────────────────────────────────────────────────────
  const exportToCSV = async () => {
    try {
      // Build query parameters for server-side filtering
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== 'all') params.append('status', statusFilter);
      if (dateFilter && dateFilter !== 'all') params.append('dateFilter', dateFilter);
      if (dateFilter === 'custom' && customStartDate && customEndDate) {
        params.append('startDate', customStartDate);
        params.append('endDate', customEndDate);
      }
      if (search) params.append('search', search);

      const eventsData = await eventsAPI.getAll(params.toString());

      const headers = ["Event Name", "Type", "Location", "Start Date", "End Date", "Organizer", "Budget", "Allocated", "Status", "Assignees"];
      const csvData = eventsData.map(ev => [
        ev.title || "",
        ev.type || "",
        ev.location || "",
        fmtDate(ev.startDate || ev.date) || "",
        fmtDate(ev.endDate || ev.date) || "",
        ev.organizer || "",
        ev.budget || "",
        ev.allocated || "",
        ev.status || "",
        ev.assignedStaff?.join("; ") || ""
      ]);

      const csvContent = [
        headers.join(","),
        ...csvData.map(row => row.map(cell => `"${cell}"`).join(","))
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `events_${new Date().toISOString().split("T")[0]}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({ title: "✅ Export Successful", description: `Exported ${eventsData.length} events to CSV file.` });
    } catch (e) {
      toast({ title: "Export Failed", description: e.message, variant: "destructive" });
    }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const formToPayload = (f) => ({
    title:       f.title.trim(),
    type:        f.type.trim(),
    location:    f.location.trim(),
    startDate:   formatDateForAPI(f.startDate),
    endDate:     formatDateForAPI(f.endDate),
    organizer:   f.organizer.trim(),
    description: f.description.trim(),
    budget:      Number(f.budget),
    status:      f.status,
    guests:      Number(f.guests) || 0,
    duration:    f.durationValue ? `${f.durationValue} ${f.durationUnit}` : "",
    allocated: Number(f.allocated) || 0,
    client: { name: "—", contact: "—" },
  });

  const eventToForm = (ev) => {
    // parse duration back to value + unit
    const durStr    = ev.duration || "";
    const durMatch  = durStr.match(/^(\d+\.?\d*)\s*(hours?|days?)$/i);
    return {
      title:          ev.title          || "",
      type:           ev.type           || "",
      location:       ev.location       || "",
      startDate:      (ev.startDate || ev.date || "").slice(0, 10),
      endDate:        (ev.endDate   || ev.date || "").slice(0, 10),
      organizer:      ev.organizer      || "",
      description:    ev.description    || "",
      budget:         ev.budget?.toString() || "",
      status:         ev.status         || "",
      guests:         ev.guests?.toString() || "",
      durationValue:  durMatch ? durMatch[1] : "",
      durationUnit:   durMatch ? (durMatch[2].startsWith("d") ? "days" : "hours") : "hours",
      allocated: ev.allocated?.toString() || "",
    };
  };

  // ── Create ────────────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const created = await eventsAPI.create(formToPayload(form));
      setEvents(prev => [{ ...created, id: created._id, assignedStaff: [], staffBudgets: {} }, ...prev]);
      setForm(EMPTY_FORM);
      setErrors({});
      setCreateOpen(false);
      toast({ title: "✅ Event Created", description: `"${form.title}" created successfully.` });
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  // ── Edit ──────────────────────────────────────────────────────────────────────
  const openEdit = (ev) => {
    setSelectedEventForAction(ev);
    setSelected(ev.id);
    setEditForm(eventToForm(ev));
    setEditErrors({});
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    const errs = validate(editForm);
    setEditErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await eventsAPI.update(selectedEventForAction.id, formToPayload(editForm));
      const fresh = await load();
      const freshEv = fresh.find(e => e.id === selectedEventForAction.id);
      if (freshEv) setSelectedEventForAction(freshEv);
      setEditOpen(false);
      toast({ title: "✅ Event Updated", description: `"${editForm.title}" updated.` });
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  // ── Delete ────────────────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    try {
      await eventsAPI.delete(selectedEventForAction.id);
      setEvents(prev => prev.filter(e => e.id !== selectedEventForAction.id));
      setDeleteOpen(false);
      setSelectedEventForAction(null);
      setSelected(null);
      toast({ title: "✅ Event Deleted" });
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  // ── Assign Staff ──────────────────────────────────────────────────────────────
  const handleAssignToggle = (eventId, staffEmail) => {
    setEvents(prev => prev.map(e => {
      if (e.id !== eventId) return e;
      const current = e.assignedStaff || [];
      const updated = current.includes(staffEmail)
        ? current.filter(s => s !== staffEmail)
        : [...current, staffEmail];
      const staffNames = updated.map(em => staff.find(s => s.email === em)?.name || em);
      const updatedEv = { ...e, assignedStaff: updated, assignedManager: staffNames.join(", ") || "—" };
      eventsAPI.update(eventId, { assignedStaff: updated, assignedManager: updatedEv.assignedManager })
        .catch(err => console.error(err));
      return updatedEv;
    }));
  };

  const handleStaffBudget = async (eventId, staffEmail, budget) => {
    const ev = events.find(e => e.id === eventId);
    if (!ev) {
      console.error("❌ Event not found for budget update:", eventId);
      return;
    }
    
    // Create staff budgets object with proper structure for Mongoose Map
    const currentBudgets = ev.staffBudgets || {};
    const updatedBudgets = { ...currentBudgets };
    
    // Update or add the staff member's budget using safe email for local state
    const safeEmail = staffEmail.replace(/\./g, "_");
    if (Number(budget) > 0) {
      updatedBudgets[safeEmail] = Number(budget);
    } else {
      // Remove the staff member's budget if it's 0 or empty
      delete updatedBudgets[safeEmail];
    }
    
    // Update local state immediately for better UX
    setEvents(prev => prev.map(e => e.id === eventId ? { ...e, staffBudgets: updatedBudgets } : e));
    
    try {
      // Use safe email (replace dots with underscores) for MongoDB Map compatibility
      const safeEmail = staffEmail.replace(/\./g, "_");
      const response = await eventsAPI.update(eventId, { 
        $set: { [`staffBudgets.${safeEmail}`]: Number(budget) || 0 }
      });
      
      // Show success message to user
      toast({ 
        title: "✅ Budget Updated", 
        description: `Budget for ${staffEmail} has been set to ₹${formatINR(Number(budget) || 0)}` 
      });
      
      // Reload data to ensure consistency
      await load();
      
    } catch (error) {
      console.error("❌ Failed to update staff budget:", error);
      
      // Show error message to user
      toast({ 
        title: "❌ Update Failed", 
        description: `Failed to update budget: ${error.message || "Unknown error"}`, 
        variant: "destructive" 
      });
      
      // Revert local state on error
      setEvents(prev => prev.map(e => e.id === eventId ? { ...e, staffBudgets: ev.staffBudgets || {} } : e));
    }
  };

  const currentAssigned = events.find(e => e.id === selected)?.assignedStaff || [];
  const rawBudgets  = events.find(e => e.id === selected)?.staffBudgets  || {};
  
  // Convert safe email keys back to original emails for display
  const currentBudgets = {};
  Object.keys(rawBudgets).forEach(safeEmail => {
    const originalEmail = safeEmail.replace(/_/g, ".");
    currentBudgets[originalEmail] = rawBudgets[safeEmail];
  });
  const filteredStaff   = staff.filter(s =>
    s.name.toLowerCase().includes(assignSearch.toLowerCase()) ||
    s.email.toLowerCase().includes(assignSearch.toLowerCase()) ||
    (s.role || "").toLowerCase().includes(assignSearch.toLowerCase())
  );

  // Helper function to convert staff emails to names
  const getStaffNamesFromEmails = (emails) => {
    if (!emails || !Array.isArray(emails)) return [];
    return emails.map(email => {
      const staffMember = staff.find(s => s.email === email);
      return staffMember ? staffMember.name : email;
    });
  };


  // ── Form UI (shared for create + edit) ───────────────────────────────
  const renderForm = (f, setF, errs) => (
    <div className="space-y-4 py-2">

      {/* Row 1 — Event Name + Event Type */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="Event Name" required icon={Tag} error={errs.title}>
          <Input
            placeholder="e.g. Annual Gala Dinner"
            value={f.title}
            onChange={e => { setF(p => ({ ...p, title: e.target.value })); errs.title && (errs.title = ""); }}
            className={cls(errs.title, f.title)}
          />
        </FormField>
        <FormField label="Event Type" required icon={Tag} error={errs.type}>
          <Input
            placeholder="e.g. Wedding, Conference"
            value={f.type}
            onChange={e => setF(p => ({ ...p, type: e.target.value }))}
            className={cls(errs.type, f.type)}
          />
        </FormField>
      </div>

      {/* Row 2 — Start Date + End Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="Start Date" required icon={Calendar} error={errs.startDate}>
          <Input
            type="date"
            min={TODAY}
            value={f.startDate}
            onChange={e => setF(p => ({ ...p, startDate: e.target.value }))}
            className={cls(errs.startDate, f.startDate)}
          />
        </FormField>
        <FormField label="End Date" required icon={Calendar} error={errs.endDate}>
          <Input
            type="date"
            min={f.startDate || TODAY}
            value={f.endDate}
            onChange={e => setF(p => ({ ...p, endDate: e.target.value }))}
            className={cls(errs.endDate, f.endDate)}
          />
        </FormField>
      </div>

      {/* Row 3 — Location + Organizer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="Location" required icon={MapPin} error={errs.location}>
          <Input
            placeholder="Venue name or address"
            value={f.location}
            onChange={e => setF(p => ({ ...p, location: e.target.value }))}
            className={cls(errs.location, f.location)}
          />
        </FormField>
        <FormField label="Organizer" required icon={Users} error={errs.organizer}>
          <Input
            placeholder="Organizer name"
            value={f.organizer}
            onChange={e => setF(p => ({ ...p, organizer: e.target.value }))}
            className={cls(errs.organizer, f.organizer)}
          />
        </FormField>
      </div>

      {/* Row 4 — Guests + Duration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="No. of Guests" icon={Users}>
          <Input
            type="number" placeholder="e.g. 200"
            value={f.guests}
            onChange={e => setF(p => ({ ...p, guests: e.target.value }))}
            className="text-sm"
          />
        </FormField>
        <FormField label="Duration" icon={Clock}>
          <div className="flex gap-2">
            <Input
              type="number" placeholder="e.g. 4"
              value={f.durationValue}
              onChange={e => setF(p => ({ ...p, durationValue: e.target.value }))}
              className="text-sm flex-1"
            />
            <select
              value={f.durationUnit}
              onChange={e => setF(p => ({ ...p, durationUnit: e.target.value }))}
              className="px-2 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring shrink-0"
            >
              <option value="hours">Hours</option>
              <option value="days">Days</option>
            </select>
          </div>
        </FormField>
      </div>

      {/* Row 5 — Budget + Allocated Budget */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="Budget (₹)" required icon={IndianRupee} error={errs.budget}>
          <Input
            type="number" placeholder="e.g. 500000"
            value={f.budget}
            onChange={e => {
              const val = e.target.value;
              setF(p => ({ ...p, budget: val }));
              if (errs.budget) errs.budget = "";
              if (val && f.allocated && !isNaN(f.allocated) && Number(f.allocated) > Number(val)) {
                errs.allocated = "Allocated budget cannot exceed total budget.";
              }
            }}
            className={cls(errs.budget, f.budget)}
          />
        </FormField>
        <FormField label="Allocated Budget (₹)" required icon={Wallet} error={errs.allocated}>
          <Input
            type="number" placeholder="e.g. 200000"
            value={f.allocated}
            onChange={e => {
              const val = e.target.value;
              setF(p => ({ ...p, allocated: val }));
              if (errs.allocated) errs.allocated = "";
              if (val && f.budget && !isNaN(f.budget) && Number(val) > Number(f.budget)) {
                errs.allocated = "Allocated budget cannot exceed total budget.";
              }
            }}
            className={cls(errs.allocated, f.allocated)}
          />
        </FormField>
      </div>

      {/* Row 6 — Status */}
      <FormField label="Status" required icon={Tag} error={errs.status}>
        <select
          value={f.status}
          onChange={e => setF(p => ({ ...p, status: e.target.value }))}
          className={`w-full px-3 py-2 border bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errs.status ? "border-red-500" : f.status ? "border-green-500" : "border-input"}`}
        >
          <option value="">Select status</option>
          <option value="upcoming">Upcoming</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </FormField>

      {/* Row 7 — Description */}
      <FormField label="Description" icon={FileText}>
        <textarea
          placeholder="Brief description of the event…"
          value={f.description}
          rows={3}
          onChange={e => setF(p => ({ ...p, description: e.target.value }))}
          className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </FormField>

    </div>
  );

  // ── View Modal content ────────────────────────────────────────────────────────
  const renderView = (ev) => {
    const durStr = ev.duration || "";
    return (
      <div className="space-y-5 py-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ViewRow icon={Tag}          label="Event Name"        value={ev.title} />
          <ViewRow icon={Tag}          label="Event Type"        value={ev.type} />
          <ViewRow icon={Calendar}     label="Start Date"        value={fmtDate(ev.startDate || ev.date)} />
          <ViewRow icon={Calendar}     label="End Date"          value={fmtDate(ev.endDate   || ev.date)} />
          <ViewRow icon={MapPin}       label="Location"          value={ev.location} />
          <ViewRow icon={Users}        label="Organizer"         value={ev.organizer} />
          <ViewRow icon={Users}        label="No. of Guests"     value={ev.guests ? ev.guests.toLocaleString() : null} />
          <ViewRow icon={Clock}        label="Duration"          value={durStr || null} />
          <ViewRow icon={IndianRupee}  label="Budget"            value={ev.budget ? formatINR(ev.budget) : null} color="text-red-500" />
          <ViewRow icon={Wallet}       label="Allocated Budget"  value={ev.allocated ? formatINR(ev.allocated) : null} color="text-blue-500" />
        </div>

        {/* Status */}
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2 shrink-0">
            <Tag className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Status</p>
            <div className="mt-0.5"><StatusBadge status={ev.status} /></div>
          </div>
        </div>

        {/* Description */}
        {ev.description && (
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 shrink-0 mt-0.5">
              <FileText className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Description</p>
              <p className="text-sm mt-0.5 text-muted-foreground leading-relaxed">{ev.description}</p>
            </div>
          </div>
        )}

        {/* Assigned Staff - Hidden for user role */}
        {role !== "user" && (
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 shrink-0 mt-0.5">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Assigned Staff</p>
              {ev.assignedStaff?.length > 0 ? (
                <div className="mt-1.5 space-y-1">
                  {ev.assignedStaff.map((email, i) => {
                    const s = staff.find(st => st.email === email);
                    const safeEmail = email.replace(/\./g, "_"); // Safe email for MongoDB Map
                    return (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <span className="w-2 h-2 bg-teal-500 rounded-full" />
                        <span className="font-medium">{s?.name || email}</span>
                        {ev.staffBudgets?.[safeEmail] > 0 && (
                          <span className="text-xs text-muted-foreground ml-auto">
                            {formatINR(ev.staffBudgets[safeEmail])}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-0.5">No staff assigned</p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full min-w-0 space-y-4 md:space-y-6">

      {/* ── Header ── */}
      <div className="rounded-lg border bg-card/50 px-4 py-4">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Event Management</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-2">
          <h1 className="text-xl sm:text-2xl font-bold">Event Management </h1>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline">
                  <Download className="h-4 w-4 mr-1" /> Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={exportToCSV}>
                  <Download className="h-4 w-4 mr-2" /> Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" onClick={checkEventLimitAndOpenDialog} disabled={checkingLimit} className="w-full sm:w-56">
              <Plus className="h-4 w-4 mr-1" /> {checkingLimit ? "Checking..." : "Create Event"}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Table Card ── */}
      <Card className="w-full">
        <CardHeader className="pb-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search events…"
                className="pl-8 h-9 text-sm"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center border rounded-md p-1 bg-muted">
                <Button
                  size="sm"
                  variant={viewMode === "table" ? "default" : "ghost"}
                  onClick={() => setViewMode("table")}
                  className="h-7 w-7 p-0"
                  title="Table View"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  onClick={() => navigate("/allevents")}
                  className="h-7 w-7 p-0"
                  title="Grid View"
                >
                  <Grid className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex gap-2">
                <select
                  value={statusFilter}
                  onChange={e => setStatus(e.target.value)}
                  className="px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select
                  value={dateFilter}
                  onChange={e => {
                    setDateFilter(e.target.value);
                    if (e.target.value === "custom") {
                      setShowCustomDates(true);
                    } else {
                      setShowCustomDates(false);
                    }
                  }}
                  className="px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">All Dates</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                  <option value="today">Today</option>
                  <option value="custom">Custom Dates</option>
                </select>
              </div>
            </div>
          </div>
        </CardHeader>

        {/* Custom Date Range Picker */}
        {showCustomDates && (
          <div className="px-6 pb-4 border-b">
            <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
              <div>
                <Label className="text-xs font-medium text-muted-foreground">Start Date</Label>
                <Input
                  type="date"
                  value={customStartDate}
                  onChange={e => setCustomStartDate(e.target.value)}
                  className="h-9 text-sm mt-1"
                  max={customEndDate || ""}
                />
              </div>
              <div className="flex items-center pt-6">
                <span className="text-muted-foreground">to</span>
              </div>
              <div>
                <Label className="text-xs font-medium text-muted-foreground">End Date</Label>
                <Input
                  type="date"
                  value={customEndDate}
                  onChange={e => setCustomEndDate(e.target.value)}
                  className="h-9 text-sm mt-1"
                  min={customStartDate || ""}
                />
              </div>
              {customStartDate && customEndDate && (
                <div className="flex-1 flex items-center justify-end">
                  <p className="text-sm text-blue-600 font-medium">
                    Filtering: {new Date(customStartDate).toLocaleDateString()} - {new Date(customEndDate).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <CardContent>
          {/* Table View */}
          {viewMode === "table" && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">Event Name</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Location</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Start Date</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden lg:table-cell">End Date</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden lg:table-cell">Organizer</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden xl:table-cell">Allocated</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">Status</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Assignees</th>
                  <th className="text-center py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-muted-foreground">Loading…</td>
                  </tr>
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-muted-foreground">No events found</td>
                  </tr>
                ) : paginatedData.map(ev => (
                  <tr key={ev.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-2.5 px-3 font-medium max-w-[140px] truncate" title={ev.title}>{ev.title}</td>
                    <td className="py-2.5 px-3 hidden md:table-cell max-w-[100px] truncate">{ev.location || "—"}</td>
                    <td className="py-2.5 px-3 text-muted-foreground hidden md:table-cell whitespace-nowrap">
                      {fmtDate(ev.startDate || ev.date)}
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                      {fmtDate(ev.endDate || ev.date)}
                    </td>
                    <td className="py-2.5 px-3 hidden lg:table-cell max-w-[100px] truncate">{ev.organizer || "—"}</td>
                   
                    <td className="py-2.5 px-3 text-muted-foreground hidden xl:table-cell whitespace-nowrap">
                      {ev.allocated ? formatINR(ev.allocated) : "—"}
                    </td>
                    <td className="py-2.5 px-3"><StatusBadge status={ev.status} /></td>
                    <td className="py-2.5 px-3 hidden md:table-cell">
                      {ev.assignedStaff?.length > 0 ? (
                        <span className="text-xs text-muted-foreground">
                          {(() => {
                            const staffNames = getStaffNamesFromEmails(ev.assignedStaff);
                            return staffNames.length <= 2
                              ? staffNames.join(", ")
                              : `${staffNames.slice(0, 2).join(", ")} +${staffNames.length - 2}`;
                          })()}
                        </span>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setSelectedEventForAction(ev); setViewOpen(true); }}>
                            <Eye className="h-3.5 w-3.5 mr-2 text-blue-500" />View
                          </DropdownMenuItem>
                          {ev.status !== "completed" && (
                            <DropdownMenuItem onClick={() => openEdit(ev)}>
                              <Edit className="h-3.5 w-3.5 mr-2 text-teal-500" />Edit
                            </DropdownMenuItem>
                          )}
                          {ev.status !== "cancelled" && ev.status !== "completed" && role !== "user" && (
                            <DropdownMenuItem onClick={() => { setSelected(ev.id); setAssignOpen(true); }}>
                              <Users className="h-3.5 w-3.5 mr-2 text-purple-500" />Assign
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => { setSelectedEventForAction(ev); setDeleteOpen(true); }}
                            className="text-red-600 focus:text-red-600 focus:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}

          {/* Grid View */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                [1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="rounded-xl border bg-card animate-pulse">
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                      <div className="h-3 bg-muted rounded w-2/3" />
                    </div>
                  </div>
                ))
              ) : paginatedData.length === 0 ? (
                <div className="col-span-full text-center py-14 border-2 border-dashed border-muted-foreground/30 rounded-xl">
                  <Calendar className="h-12 w-12 mx-auto text-muted-foreground opacity-40 mb-3" />
                  <p className="text-lg font-medium mb-1">
                    {search ? "No events match your search" : "No events found"}
                  </p>
                </div>
              ) : (
                paginatedData.map((ev) => (
                  <Card key={ev.id} className="rounded-xl border hover:shadow-lg transition-all duration-200 hover:scale-[1.02] cursor-pointer">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-snug line-clamp-2 font-semibold">{ev.title}</CardTitle>
                        <StatusBadge status={ev.status} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{ev.location || "—"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4 shrink-0 text-primary" />
                          <span>{fmtDate(ev.startDate || ev.date)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{ev.organizer || "No organizer"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <IndianRupee className="h-4 w-4 shrink-0 text-primary" />
                          <span className="font-medium">{formatINR(ev.allocated || 0)}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2 border-t">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 text-xs"
                          onClick={() => { setSelectedEventForAction(ev); setViewOpen(true); }}
                        >
                          <Eye className="h-3 w-3 mr-1" /> View
                        </Button>
                        {ev.status !== "completed" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 h-8 text-xs"
                            onClick={() => openEdit(ev)}
                          >
                            <Edit className="h-3 w-3 mr-1" /> Edit
                          </Button>
                        )}
                        {ev.status !== "cancelled" && ev.status !== "completed" && role !== "user" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 h-8 text-xs"
                            onClick={() => { setSelected(ev.id); setAssignOpen(true); }}
                          >
                            <Users className="h-3 w-3 mr-1" /> Assign
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 text-xs text-red-600 hover:text-red-700"
                          onClick={() => { setSelectedEventForAction(ev); setDeleteOpen(true); }}
                        >
                          <Trash2 className="h-3 w-3 mr-1" /> Delete
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* List View */}
          {viewMode === "list" && (
            <div className="space-y-3">
              {loading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="rounded-xl border bg-card p-4 animate-pulse">
                    <div className="space-y-3">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                      <div className="h-3 bg-muted rounded w-2/3" />
                    </div>
                  </div>
                ))
              ) : paginatedData.length === 0 ? (
                <div className="text-center py-14 border-2 border-dashed border-muted-foreground/30 rounded-xl">
                  <Calendar className="h-12 w-12 mx-auto text-muted-foreground opacity-40 mb-3" />
                  <p className="text-lg font-medium mb-1">
                    {search ? "No events match your search" : "No events found"}
                  </p>
                </div>
              ) : (
                paginatedData.map((ev) => (
                  <Card key={ev.id} className="rounded-xl border hover:shadow-lg transition-all duration-200 cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="font-semibold text-base truncate">{ev.title}</h3>
                            <StatusBadge status={ev.status} />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate">{ev.location || "—"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4 shrink-0 text-primary" />
                              <span>{fmtDate(ev.startDate || ev.date)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Users className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate">{ev.organizer || "No organizer"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <IndianRupee className="h-4 w-4 shrink-0 text-primary" />
                              <span className="font-medium">{formatINR(ev.allocated || 0)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs"
                            onClick={() => { setSelectedEventForAction(ev); setViewOpen(true); }}
                          >
                            <Eye className="h-3 w-3 mr-1" /> View
                          </Button>
                          {ev.status !== "completed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-3 text-xs"
                              onClick={() => openEdit(ev)}
                            >
                              <Edit className="h-3 w-3 mr-1" /> Edit
                            </Button>
                          )}
                          {ev.status !== "cancelled" && ev.status !== "completed" && role !== "user" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-3 text-xs"
                              onClick={() => { setSelected(ev.id); setAssignOpen(true); }}
                            >
                              <Users className="h-3 w-3 mr-1" /> Assign
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs text-red-600 hover:text-red-700"
                            onClick={() => { setSelectedEventForAction(ev); setDeleteOpen(true); }}
                          >
                            <Trash2 className="h-3 w-3 mr-1" /> Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="py-3 border-t">
          <div className="flex items-center justify-between w-full">
            <p className="text-sm text-muted-foreground">
              {filtered.length > 0
                ? `Showing ${(currentPage - 1) * ITEMS + 1}–${Math.min(currentPage * ITEMS, filtered.length)} of ${filtered.length} events`
                : "No events found"}
            </p>
            {totalPages > 1 && (
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                  <Button key={p} variant={currentPage === p ? "default" : "outline"} size="sm"
                    className="h-8 w-8 p-0 text-xs" onClick={() => setPage(p)}>{p}</Button>
                ))}
                {totalPages > 5 && <span className="px-2 text-muted-foreground">…</span>}
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardFooter>
      </Card>

      {/* ── CREATE MODAL ── */}
      <Dialog open={createOpen} onOpenChange={o => { if (!o) { setCreateOpen(false); setErrors({}); } }}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center">
                <Plus className="h-4 w-4 text-white" />
              </span>
              Create New Event
            </DialogTitle>
            <DialogDescription>Fill in the details below to create a new event.</DialogDescription>
          </DialogHeader>
          {renderForm(form, setForm, errors)}
          <DialogFooter className="flex gap-2">
            <Button onClick={handleCreate} disabled={saving} className="flex-1">
              {saving ? "Creating…" : "Create Event"}
            </Button>
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── VIEW HALF CANVAS ── */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-white dark:bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        viewOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[90vh] max-h-[90vh]">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
                <Eye className="h-4 w-4 text-white" />
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-foreground">Event Details </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setViewOpen(false); setSelectedEventForAction(null); }}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
              {selectedEventForAction && renderView(selectedEventForAction)}
            </div>
            
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              <div className="flex gap-2">
                {selectedEventForAction?.status !== "completed" && (
                  <Button 
                    onClick={() => { setViewOpen(false); openEdit(selectedEventForAction); }} 
                    variant="outline" 
                    className="flex-1"
                  >
                    <Edit className="h-4 w-4 mr-2" />Edit
                  </Button>
                )}
                <Button 
                  onClick={() => { setViewOpen(false); setSelectedEventForAction(null); }} 
                  className="flex-1"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop overlay for View */}
      {viewOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"style={{margin:"0px"}}
          onClick={() => { setViewOpen(false); setSelectedEventForAction(null); }}
        />
      )}

      {/* ── EDIT HALF CANVAS ── */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-white dark:bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        editOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[95vh] max-h-[95vh]">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center">
                <Edit className="h-4 w-4 text-white" />
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-foreground">Edit Event</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setEditOpen(false); setEditErrors({}); }}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
              {renderForm(editForm, setEditForm, editErrors)}
            </div>
            
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              <div className="flex gap-2">
                <Button onClick={handleUpdate} disabled={saving} className="flex-1">
                  {saving ? "Updating…" : "Update Event"}
                </Button>
                <Button variant="outline" onClick={() => { setEditOpen(false); setViewOpen(true); }} className="flex-1">
                  View
                </Button>
                <Button variant="outline" onClick={() => setEditOpen(false)} className="flex-1">Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop overlay for Edit */}
      {editOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"style={{margin:"0px"}}
          onClick={() => { setEditOpen(false); setEditErrors({}); }}
        />
      )}

      {/* ── DELETE MODAL ── */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />Delete Event
            </DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete "<strong>{selectedEventForAction?.title}</strong>"? All expenses and income will also be removed.
          </p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={confirmDelete} className="flex-1">Delete</Button>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── ASSIGN STAFF MODAL ── */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center">
                <Users className="h-4 w-4 text-white" />
              </span>
              Assign Staff
            </DialogTitle>
            <DialogDescription>Select staff members and set their budget allocation.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search staff…"
                value={assignSearch}
                onChange={e => setAssignSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="max-h-[50vh] overflow-y-auto space-y-1">
              {filteredStaff.length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">
                  {assignSearch ? "No staff match your search." : "No staff found."}
                </p>
              ) : filteredStaff.map(s => (
                <div key={s._id || s.id} className="p-2.5 rounded-lg hover:bg-muted/50 space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Checkbox
                      checked={currentAssigned.includes(s.email)}
                      onCheckedChange={() => selected && handleAssignToggle(selected, s.email)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{s.email} · {s.role?.name || 'Staff'}</p>
                    </div>
                  </label>
{currentAssigned.includes(s.email) && (
                    <div className="ml-7 flex items-center gap-2">
                      <span className="text-xs text-muted-foreground shrink-0">
                        Budget (₹)
                      </span>
                      <Input
                        type="number" min="0" placeholder="Optional"
                        className="h-7 text-xs w-32"
                        value={currentBudgets[s.email] || ""}
                        onChange={e => selected && handleStaffBudget(selected, s.email, e.target.value)}
                        
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
          <Button
  onClick={() => {
    // Budget is now optional for staff assignment
    setAssignOpen(false);

    toast({
      title: "✅ Staff Assigned",
    });
  }}
  className="w-full"
>
  Done
</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade Plan Modal */}
      <UpgradePlanModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        currentPlan={user?.subscription?.plan}
        userRole={role}
        onUpgrade={async (selectedPlan) => {
          toast({
            title: "Plan Upgrade Initiated",
            description: `You selected ${selectedPlan.name}. Payment integration will be added next.`,
          });
        }}
      />

    </div>
  );
}