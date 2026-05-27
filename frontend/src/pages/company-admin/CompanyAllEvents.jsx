import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Calendar, MapPin, Users, Search, Eye, RefreshCw, IndianRupee, Grid, List, Download, Tag, ChevronLeft, ChevronRight, Plus, Clock, Wallet, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { eventsAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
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

export default function CompanyAllEvents() {
  const navigate = useNavigate();
  const { role, user } = useRole();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // "grid", "list"
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [showCustomDates, setShowCustomDates] = useState(false);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const ITEMS = 20;
  const [page, setPage] = useState(1);
  const [checkingLimit, setCheckingLimit] = useState(false);

  // Create event dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Check event limit before opening create dialog
  const checkEventLimitAndOpenDialog = async () => {
    setCheckingLimit(true);
    try {
      const eventLimit = user?.subscription?.plan?.eventLimit;
      const hasPlan = user?.subscription?.plan;
      console.log("🔍 Checking event limit:", { eventLimit, eventsCount: events.length, hasPlan, user: user?.subscription });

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
        console.log("🚫 NOT opening create dialog");
        setUpgradeModalOpen(true);
        // Update local events state
        setEvents(allEvents);
        // Do NOT open create dialog
        return;
      } else {
        // Limit not reached - open create dialog
        console.log("✅ Limit not reached - opening create dialog");
        setForm(EMPTY_FORM);
        setErrors({});
        setCreateOpen(true);
        // Update local events state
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

  // Validation
  const validate = (f) => {
    const e = {};
    if (!f.title?.trim())     e.title     = "Event name is required.";
    if (!f.type?.trim())      e.type      = "Event type is required.";
    if (!f.startDate?.trim()) e.startDate = "Start date is required.";
    if (!f.endDate?.trim())   e.endDate   = "End date is required.";
    if (!f.budget || isNaN(f.budget) || Number(f.budget) <= 0)
      e.budget = "Valid budget is required.";

    // Only validate these fields for non-user roles
    if (role !== "user") {
      if (!f.location?.trim())  e.location  = "Location is required.";
      if (!f.organizer?.trim()) e.organizer = "Organizer is required.";
      if (!f.status?.trim())    e.status    = "Status is required.";
      if (!f.allocated || isNaN(f.allocated) || Number(f.allocated) < 0)
        e.allocated = "Valid allocated budget is required.";
      if (f.budget && f.allocated && !isNaN(f.budget) && !isNaN(f.allocated) && Number(f.allocated) > Number(f.budget))
        e.allocated = "Allocated budget cannot exceed total budget.";
    }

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

  // Handle create event
  const handleCreate = async () => {
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const formToPayload = (f) => {
        const payload = {
          title:       f.title.trim(),
          type:        f.type.trim(),
          startDate:   formatDateForAPI(f.startDate),
          endDate:     formatDateForAPI(f.endDate),
          description: f.description.trim(),
          budget:      Number(f.budget),
          guests:      Number(f.guests) || 0,
          client: { name: "—", contact: "—" },
        };

        // Only add these fields for non-user roles
        if (role !== "user") {
          payload.location = f.location.trim();
          payload.organizer = f.organizer.trim();
          payload.status = f.status;
          payload.duration = f.durationValue ? `${f.durationValue} ${f.durationUnit}` : "";
          payload.allocated = Number(f.allocated) || 0;
        } else {
          // Set defaults for user role
          payload.location = "TBD";
          payload.organizer = f.title.trim();
          payload.status = "upcoming";
          payload.duration = "";
          payload.allocated = Number(f.budget);
        }

        return payload;
      };
      const created = await eventsAPI.create(formToPayload(form));
      setEvents(prev => [{ ...created, id: created._id }, ...prev]);
      setForm(EMPTY_FORM);
      setErrors({});
      setCreateOpen(false);
      toast({ title: "✅ Event Created", description: `"${form.title}" created successfully.` });
    } catch (e) {
      // Check if error is due to event limit
      if (e.limitReached) {
        setUpgradeModalOpen(true);
        toast({
          title: "Event Limit Reached",
          description: `You've reached your ${e.planName} plan limit of ${e.limit} events. Please upgrade to continue.`,
          variant: "destructive"
        });
      } else {
        toast({ title: "Error", description: e.message, variant: "destructive" });
      }
    } finally { setSaving(false); }
  };

  const load = async () => {
    setLoading(true);
    try {
      setEvents(await eventsAPI.getAll());
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Export to CSV functionality
  const exportToCSV = () => {
    const headers = ["Event Title", "Type", "Location", "Start Date", "End Date", "Organizer", "Budget", "Allocated", "Status"];
    const csvData = filtered.map(ev => {
      const start = ev.date || ev.startDate || ev.eventDate;
      const end = ev.endDate || ev.date || ev.eventDate;
      const formattedStart = start
        ? new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
        : "—";
      const formattedEnd = end
        ? new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
        : "—";

      return [
        ev.title || "",
        ev.type || "Corporate",
        ev.location || "",
        formattedStart,
        formattedEnd,
        ev.organizer || "",
        ev.budget || "",
        ev.allocated || "",
        ev.status || ""
      ];
    });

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

    toast({ title: "✅ Export Successful", description: "Events exported to CSV file." });
  };

  const filtered = events.filter((e) => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (e.title || "").toLowerCase().includes(q) ||
      (e.location || "").toLowerCase().includes(q) ||
      (e.type || "").toLowerCase().includes(q) ||
      (e.organizer || "").toLowerCase().includes(q);

    const matchStatus = statusFilter === "all" || e.status === statusFilter;
    const matchType = typeFilter === "all" || e.type === typeFilter;

    const matchDate = dateFilter === "all" || (() => {
      const today = new Date();
      const d = e.date || e.startDate || e.eventDate;
      if (!d) return false;
      const ed = new Date(d);
      switch (dateFilter) {
        case "upcoming": return ed > today;
        case "past": return ed < today;
        case "today": return ed.toDateString() === today.toDateString();
        case "custom": 
          if (!customStartDate || !customEndDate) return true;
          const start = new Date(customStartDate);
          const end = new Date(customEndDate);
          start.setHours(0, 0, 0, 0); // Start of day
          end.setHours(23, 59, 59, 999); // End of day
          return ed >= start && ed <= end;
        default: return true;
      }
    })();

    return matchSearch && matchStatus && matchType && matchDate;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS));
  const paginatedData = filtered.slice((page - 1) * ITEMS, page * ITEMS);

  useEffect(() => { setPage(1); }, [search, statusFilter, typeFilter, dateFilter, customStartDate, customEndDate]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>All Events</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-2">
          <h1 className="text-xl sm:text-2xl font-bold">All Events</h1>
          {(role === "admin" || role === "manager" || role === "user") && (
            <Button size="sm" onClick={checkEventLimitAndOpenDialog} disabled={checkingLimit} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-1" /> {checkingLimit ? "Checking..." : "Create Event"}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {/* Single Row: Search (left) + Controls (right) */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          {/* Search Bar - Smaller */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search…"
              className="pl-9 h-9 text-sm w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          {/* Controls: View Toggle + Status + Date + Export */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* View Toggle */}
            <div className="flex items-center border rounded-md p-1 bg-muted gap-0.5">
              <Button
                size="sm"
                variant={viewMode === "grid" ? "default" : "ghost"}
                onClick={() => setViewMode("grid")}
                className="h-8 w-8 p-0"
                title="Grid View"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant={viewMode === "list" ? "default" : "ghost"}
                onClick={() => setViewMode("list")}
                className="h-8 w-8 p-0"
                title="List View"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-2 py-1.5 border border-input bg-background text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-ring h-8"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            
            {/* Date Filter */}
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
              className="px-2 py-1.5 border border-input bg-background text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-ring h-8"
            >
              <option value="all">All Dates</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
              <option value="today">Today</option>
              <option value="custom">Custom</option>
            </select>
            
            {/* Export Button */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline" className="h-8">
                  <Download className="h-3.5 w-3.5" />
                  <span className="ml-1.5 text-xs hidden sm:inline">Export</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={exportToCSV}>
                  <Download className="h-4 w-4 mr-2" /> Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        {/* Custom Date Inputs */}
        {showCustomDates && (
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring h-9"
            />
            <Input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring h-9"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-3"}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-xl border bg-card animate-pulse">
              <div className="p-4 space-y-3">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : paginatedData.length === 0 ? (
        <div className="text-center py-14 border-2 border-dashed border-muted-foreground/30 rounded-xl">
          <Calendar className="h-12 w-12 mx-auto text-muted-foreground opacity-40 mb-3" />
          <p className="text-lg font-medium mb-1">
            {search || statusFilter !== "all" || typeFilter !== "all" || dateFilter !== "all" ? "No events match your filters" : "No events found"}
          </p>
        </div>
      ) : (
        <>
          {/* Grid View */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {paginatedData.map((ev) => {
                const start = ev.date || ev.startDate || ev.eventDate;
                const end = ev.endDate || ev.date || ev.eventDate;
                const formattedStart = start
                  ? new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : "—";
                const formattedEnd = end
                  ? new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : "—";

                return (
                  <Card
                    key={ev._id}
                    className="rounded-xl border hover:shadow-lg transition-all duration-200 hover:scale-[1.02] cursor-pointer"
                  >
                    <CardHeader className="pb-3 px-4 sm:px-6">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-sm sm:text-base leading-snug line-clamp-2 flex-1">{ev.title}</CardTitle>
                        <StatusBadge status={ev.status} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2.5 sm:space-y-3 px-4 sm:px-6" onClick={() => navigate(`/events/${ev._id}`)}>
                      <div className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                          <span className="truncate">{ev.location || "—"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                          <span className="truncate">{formattedStart} - {formattedEnd}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                          <span className="truncate">{ev.organizer || "No organizer"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Tag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                          <span className="truncate">{ev.type || "Corporate"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                          <span className="truncate">Allocated: {formatINR(ev.allocated || 0)}</span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full h-8 sm:h-9 text-xs sm:text-sm"
                        
                      >
                        <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5" /> View Details
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* List View */}
          {viewMode === "list" && (
            <div className="space-y-3">
              {/* Table Title */}
              <div className="rounded-lg border bg-muted/30 px-4 py-3">
                <h2 className="text-base sm:text-lg font-semibold text-foreground">Events List</h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  {filtered.length} {filtered.length === 1 ? 'event' : 'events'} found
                  {statusFilter !== "all" && ` · Status: ${statusFilter}`}
                  {typeFilter !== "all" && ` · Type: ${typeFilter}`}
                  {dateFilter !== "all" && ` · Date: ${dateFilter}`}
                  {search && ` · Search: "${search}"`}
                </p>
              </div>
              {paginatedData.map((ev) => {
                const start = ev.date || ev.startDate || ev.eventDate;
                const end = ev.endDate || ev.date || ev.eventDate;
                const formattedStart = start
                  ? new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : "—";
                const formattedEnd = end
                  ? new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : "—";

                return (
                  <Card key={ev._id} className="rounded-xl border hover:shadow-lg transition-all duration-200 cursor-pointer">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 sm:mb-3">
                            <h3 className="font-semibold text-sm sm:text-base truncate flex-1">{ev.title}</h3>
                            <StatusBadge status={ev.status} />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3 text-xs sm:text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                              <span className="truncate">{ev.location || "—"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                              <span className="truncate">{formattedStart}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                              <span className="truncate">{ev.organizer || "No organizer"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Tag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                              <span className="truncate">{ev.type || "Corporate"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-primary" />
                              <span className="truncate">{formatINR(ev.allocated || 0)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex sm:flex-col gap-2 shrink-0 sm:self-center">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs"
                            onClick={() => navigate(`/events/${ev._id}`)}
                          >
                            <Eye className="h-3 w-3 mr-1" /> View
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {filtered.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full pt-4 border-t">
              <span className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
                {filtered.length > 0
                  ? `Showing ${(page - 1) * ITEMS + 1}–${Math.min(page * ITEMS, filtered.length)} of ${filtered.length} events`
                  : "No events found"}
              </span>
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="h-8 w-8 p-0">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(n => (
                  <Button key={n} variant={page === n ? "default" : "outline"} size="sm" className="min-w-[32px] h-8 w-8 p-0 text-xs" onClick={() => setPage(n)}>
                    {n}
                  </Button>
                ))}
                {totalPages > 5 && <span className="px-2 self-center text-xs sm:text-sm">…</span>}
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || totalPages === 0} className="h-8 w-8 p-0">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── CREATE EVENT DIALOG ── */}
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
          <div className="space-y-4 py-2">
            {/* Row 1 — Event Name + Event Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Event Name" required icon={Tag} error={errors.title}>
                <Input
                  placeholder="e.g. Annual Gala Dinner"
                  value={form.title}
                  onChange={e => { setForm(p => ({ ...p, title: e.target.value })); errors.title && (errors.title = ""); }}
                  className={cls(errors.title, form.title)}
                />
              </FormField>
              <FormField label="Event Type" required icon={Tag} error={errors.type}>
                <Input
                  placeholder="e.g. Wedding, Conference"
                  value={form.type}
                  onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                  className={cls(errors.type, form.type)}
                />
              </FormField>
            </div>

            {/* Row 2 — Start Date + End Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Start Date" required icon={Calendar} error={errors.startDate}>
                <Input
                  type="date"
                  min={TODAY}
                  value={form.startDate}
                  onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))}
                  className={cls(errors.startDate, form.startDate)}
                />
              </FormField>
              <FormField label="End Date" required icon={Calendar} error={errors.endDate}>
                <Input
                  type="date"
                  min={form.startDate || TODAY}
                  value={form.endDate}
                  onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))}
                  className={cls(errors.endDate, form.endDate)}
                />
              </FormField>
            </div>

            {/* Row 3 — Location + Organizer (Hidden for user role) */}
            {role !== "user" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Location" required icon={MapPin} error={errors.location}>
                  <Input
                    placeholder="Venue name or address"
                    value={form.location}
                    onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
                    className={cls(errors.location, form.location)}
                  />
                </FormField>
                <FormField label="Organizer" required icon={Users} error={errors.organizer}>
                  <Input
                    placeholder="Organizer name"
                    value={form.organizer}
                    onChange={e => setForm(p => ({ ...p, organizer: e.target.value }))}
                    className={cls(errors.organizer, form.organizer)}
                  />
                </FormField>
              </div>
            )}

            {/* Row 4 — Guests + Duration (Duration hidden for user role) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="No. of Guests" icon={Users}>
                <Input
                  type="number" placeholder="e.g. 200"
                  value={form.guests}
                  onChange={e => setForm(p => ({ ...p, guests: e.target.value }))}
                  className="text-sm"
                />
              </FormField>
              {role !== "user" && (
                <FormField label="Duration" icon={Clock}>
                  <div className="flex gap-2">
                    <Input
                      type="number" placeholder="e.g. 4"
                      value={form.durationValue}
                      onChange={e => setForm(p => ({ ...p, durationValue: e.target.value }))}
                      className="text-sm flex-1"
                    />
                    <select
                      value={form.durationUnit}
                      onChange={e => setForm(p => ({ ...p, durationUnit: e.target.value }))}
                      className="px-2 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring shrink-0"
                    >
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                    </select>
                  </div>
                </FormField>
              )}
            </div>

            {/* Row 5 — Budget + Allocated Budget (Allocated hidden for user role) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Budget (₹)" required icon={IndianRupee} error={errors.budget}>
                <Input
                  type="number" placeholder="e.g. 500000"
                  value={form.budget}
                  onChange={e => {
                    const val = e.target.value;
                    setForm(p => ({ ...p, budget: val }));
                    if (errors.budget) errors.budget = "";
                    if (val && form.allocated && !isNaN(form.allocated) && Number(form.allocated) > Number(val)) {
                      errors.allocated = "Allocated budget cannot exceed total budget.";
                    }
                  }}
                  className={cls(errors.budget, form.budget)}
                />
              </FormField>
              {role !== "user" && (
                <FormField label="Allocated Budget (₹)" required icon={Wallet} error={errors.allocated}>
                  <Input
                    type="number" placeholder="e.g. 200000"
                    value={form.allocated}
                    onChange={e => {
                      const val = e.target.value;
                      setForm(p => ({ ...p, allocated: val }));
                      if (errors.allocated) errors.allocated = "";
                      if (val && form.budget && !isNaN(form.budget) && Number(val) > Number(form.budget)) {
                        errors.allocated = "Allocated budget cannot exceed total budget.";
                      }
                    }}
                    className={cls(errors.allocated, form.allocated)}
                  />
                </FormField>
              )}
            </div>

            {/* Row 6 — Status (Hidden for user role) */}
            {role !== "user" && (
              <FormField label="Status" required icon={Tag} error={errors.status}>
                <select
                  value={form.status}
                  onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
                  className={`w-full px-3 py-2 border bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors.status ? "border-red-500" : form.status ? "border-green-500" : "border-input"}`}
                >
                  <option value="">Select status</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </FormField>
            )}

            {/* Row 7 — Description */}
            <FormField label="Description" icon={FileText}>
              <textarea
                placeholder="Brief description of the event…"
                value={form.description}
                rows={3}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              />
            </FormField>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleCreate} disabled={saving} className="flex-1">
              {saving ? "Creating…" : "Create Event"}
            </Button>
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="flex-1">Cancel</Button>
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
          // For now, just show a success message
          // In production, this would integrate with Razorpay payment flow
          toast({
            title: "Plan Upgrade Initiated",
            description: `You selected ${selectedPlan.name}. Payment integration will be added next.`,
          });
          // TODO: Integrate with Razorpay payment flow
          // After successful payment, update user's subscription
        }}
      />
    </div>
  );
}