import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Plus, MoreHorizontal, Eye, Edit, Trash2, ChevronLeft, ChevronRight, RefreshCw, Grid, List, Download, Calendar, Users, Tag, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { tasksAPI, eventsAPI, staffAPI } from "@/lib/api";
import { useRole } from "@/contexts/RoleContext";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

const EMPTY = { title: "", eventId: "", assignedTo: "", deadline: "", priority: "medium", status: "pending", description: "" };

export default function TaskManagement() {
  const [tasks,   setTasks]   = useState([]);
  const [events,  setEvents]  = useState([]);
  const [staff,   setStaff]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [search,  setSearch]  = useState("");
  const [page,    setPage]    = useState(1);
  const [viewMode, setViewMode] = useState("table"); // "table", "grid", "list"
  const ITEMS = 20;

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [viewOpen,   setViewOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sheetOpen,  setSheetOpen]  = useState(false);
  const [sheetMode,  setSheetMode]  = useState("create"); // "create", "edit", "view"
  const [selected,   setSelected]   = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [editForm,   setEditForm]   = useState(EMPTY);
  const [saving,     setSaving]     = useState(false);
  const [createErrors, setCreateErrors] = useState({});
  const [editErrors,   setEditErrors]   = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const [tasksData, eventsData, staffData] = await Promise.all([
        tasksAPI.getAll(),
        eventsAPI.getAll(),
        staffAPI.getAll()
      ]);
      setTasks(  Array.isArray(tasksData)  ? tasksData  : []);
      setEvents( Array.isArray(eventsData) ? eventsData : []);
      setStaff(  Array.isArray(staffData)  ? staffData  : []);
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ✅ FIX: backend populates assignedTo as { _id, name, email } object
  // and event as { _id, title } object — just read directly, no lookup needed
  const getStaffName = (assignedTo) => {
    if (!assignedTo) return "Unassigned";
    if (typeof assignedTo === "object" && assignedTo.name) return assignedTo.name;
    // fallback: match by ID in staff array (for non-populated responses)
    const member = staff.find(s => (s._id || s.id) === assignedTo);
    return member ? member.name : "Unassigned";
  };

  const getEventName = (event) => {
    if (!event) return "No Event";
    if (typeof event === "object" && event.title) return event.title;
    // fallback: match by ID in events array
    const ev = events.find(e => (e._id || e.id) === event);
    return ev ? ev.title : "No Event";
  };

  // ✅ FIX: get the raw ID from a possibly-populated field (for pre-filling dropdowns)
  const getIdFromField = (field) => {
    if (!field) return "";
    if (typeof field === "object") return field._id || field.id || "";
    return field;
  };

  // Helper function to get minimum date for task based on event start date
  const getMinDateForTask = (eventId) => {
    if (!eventId) return "";
    const event = events.find(e => (e._id || e.id) === eventId);
    if (!event || !event.startDate) return "";
    // Return event start date as minimum date for task
    return event.startDate;
  };

  // Export to CSV functionality
  const exportToCSV = () => {
    const headers = ["Task Title", "Event", "Assigned To", "Due Date", "Priority", "Status", "Description"];
    const csvData = filtered.map(task => [
      task.name || task.title || "",
      getEventName(task.event),
      getStaffName(task.assignedTo),
      task.deadline ? new Date(task.deadline).toLocaleDateString() : "No date",
      task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : "Medium",
      task.status || "pending",
      task.description || ""
    ]);
    
    const csvContent = [
      headers.join(","),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `tasks_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({ title: "✅ Export Successful", description: "Tasks exported to CSV file." });
  };

  const filtered = tasks.filter(t => {
    const q = search.toLowerCase();
    return !q ||
      (t.name || t.title || "").toLowerCase().includes(q) ||
      (t.status || "").toLowerCase().includes(q);
  });
  const total = Math.ceil(filtered.length / ITEMS);
  const paginatedData = filtered.slice((page - 1) * ITEMS, page * ITEMS);

  const validateField = (fieldName, value, formData = {}) => {
    if (fieldName === "title"      && !value.trim()) return "Task title is required.";
    if (fieldName === "eventId"    && !value.trim()) return "Please select an event for this task.";
    if (fieldName === "assignedTo" && !value.trim()) return "Please assign this task.";
    if (fieldName === "deadline"   && !value.trim()) return "Due date is required.";
    
    // Validate that task due date is not before event start date
    if (fieldName === "deadline" && value.trim() && formData.eventId) {
      const event = events.find(e => (e._id || e.id) === formData.eventId);
      if (event && event.startDate) {
        const taskDate = new Date(value);
        const eventDate = new Date(event.startDate);
        if (taskDate < eventDate) {
          return `Task due date must be on or after the event start date (${new Date(event.startDate).toLocaleDateString()}).`;
        }
      }
    }
    
    return "";
  };

  // ─── Create ─────────────────────────────────────────────────────────────────
  const handleCreateInput = (field, value) => {
    const newForm = { ...form, [field]: value };
    // Clear deadline if event changes to ensure proper validation
    if (field === 'eventId') {
      newForm.deadline = '';
      setCreateErrors(prev => ({ ...prev, deadline: '' }));
    }
    setForm(newForm);
    setCreateErrors(prev => ({ ...prev, [field]: validateField(field, value, newForm) }));
  };

  const handleCreate = async () => {
    const newErrors = {};
    ["title", "eventId", "assignedTo", "deadline"].forEach(f => {
      const err = validateField(f, form[f], form);
      if (err) newErrors[f] = err;
    });
    if (Object.keys(newErrors).length) {
      setCreateErrors(newErrors);
      toast({ title: "Error", description: "Please fix all validation errors.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await tasksAPI.create({
        name:        form.title,
        description: form.description,
        event:       form.eventId,   // ✅ now required
        assignedTo:  form.assignedTo || undefined,
        deadline:    form.deadline,
        priority:    form.priority,
        status:      form.status,      // ✅ send status
      });
      setCreateOpen(false);
      setForm(EMPTY);
      setCreateErrors({});
      toast({ title: "✅ Task Created", description: `"${form.title}" has been created successfully.` });
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ─── Edit ────────────────────────────────────────────────────────────────────
  const handleEditInput = (field, value) => {
    const newForm = { ...editForm, [field]: value };
    // Clear deadline if event changes to ensure proper validation
    if (field === 'eventId') {
      newForm.deadline = '';
      setEditErrors(prev => ({ ...prev, deadline: '' }));
    }
    setEditForm(newForm);
    setEditErrors(prev => ({ ...prev, [field]: validateField(field, value, newForm) }));
  };

  const handleEdit = (task) => {
    setSelected(task);
    setEditForm({
      title:       task.name        || task.title || "",
      eventId:     getIdFromField(task.event),       // ✅ extract ID from populated object
      assignedTo:  getIdFromField(task.assignedTo),  // ✅ extract ID from populated object
      deadline:    task.deadline ? task.deadline.split("T")[0] : "",
      priority:    task.priority    || "medium",
      status:      task.status      || "pending",
      description: task.description || ""
    });
    setEditErrors({});
    setSheetMode("edit");
    setSheetOpen(true);
  };

  const handleUpdate = async () => {
    if (!selected) return;
    const newErrors = {};
    ["title", "eventId", "assignedTo", "deadline"].forEach(f => {
      const err = validateField(f, editForm[f], editForm);
      if (err) newErrors[f] = err;
    });
    if (Object.keys(newErrors).length) {
      setEditErrors(newErrors);
      toast({ title: "Error", description: "Please fix all validation errors.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await tasksAPI.update(selected._id || selected.id, {
        name:        editForm.title,
        description: editForm.description,
        event:       editForm.eventId,   // ✅ now required
        assignedTo:  editForm.assignedTo || undefined,
        deadline:    editForm.deadline,
        priority:    editForm.priority,
        status:      editForm.status,   // ✅ send status
      });
      setEditOpen(false);
      setSelected(null);
      setEditErrors({});
      toast({ title: "✅ Task Updated", description: `"${editForm.title}" has been updated successfully.`,
        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" } });
      await load(); // ✅ reload so table + view modal reflect latest data
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ─── View ────────────────────────────────────────────────────────────────────
  const handleView = (task) => {
    setSelected(task);
    setSheetMode("view");
    setSheetOpen(true);
  };

  // ─── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await tasksAPI.delete(selected._id || selected.id);
      setTasks(prev => prev.filter(t => (t._id || t.id) !== (selected._id || selected.id)));
      setDeleteOpen(false);
      setSelected(null);
      toast({ title: "✅ Task Deleted", description: "Task has been deleted successfully." });
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ─── Form fields (shared by create + edit) ───────────────────────────────────
  const renderFormFields = (formData, onInput, errors) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Task Title <span className="text-red-500">*</span></Label>
        <Input
          placeholder="Enter task title"
          value={formData.title}
          onChange={e => onInput("title", e.target.value)}
          className={errors.title ? "border-red-500" : ""}
        />
        {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Event <span className="text-red-500">*</span></Label>
        <select
          value={formData.eventId}
          onChange={e => onInput("eventId", e.target.value)}
          className={`w-full px-3 py-2 border bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors.eventId ? "border-red-500" : "border-input"}`}
        >
          <option value="">Select an event</option>
          {events.map(event => (
            <option key={event._id || event.id} value={event._id || event.id}>{event.title}</option>
          ))}
        </select>
        {errors.eventId && <p className="text-xs text-red-500">{errors.eventId}</p>}
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Assigned To <span className="text-red-500">*</span></Label>
        <select
          value={formData.assignedTo}
          onChange={e => onInput("assignedTo", e.target.value)}
          className={`w-full px-3 py-2 border bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors.assignedTo ? "border-red-500" : "border-input"}`}
        >
          <option value="">Select staff member</option>
          {staff.map(s => (
            <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
          ))}
        </select>
        {errors.assignedTo && <p className="text-xs text-red-500">{errors.assignedTo}</p>}
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Due Date <span className="text-red-500">*</span></Label>
        <Input
          type="date"
          value={formData.deadline}
          onChange={e => onInput("deadline", e.target.value)}
          className={errors.deadline ? "border-red-500" : ""}
          min={getMinDateForTask(formData.eventId)}
        />
        {errors.deadline && <p className="text-xs text-red-500">{errors.deadline}</p>}
        {formData.eventId && (
          <p className="text-xs text-muted-foreground">
            Task must be due on or after the event start date
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Priority</Label>
        <select
          value={formData.priority}
          onChange={e => onInput("priority", e.target.value)}
          className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Status</Label>
        <select
          value={formData.status}
          onChange={e => onInput("status", e.target.value)}
          className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <div className="space-y-2 md:col-span-2">
        <Label className="text-sm font-medium">Description</Label>
        <textarea
          placeholder="Enter task description"
          value={formData.description}
          onChange={e => onInput("description", e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>
    </div>
  );

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Task Management</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Task Management</h1>
            </div>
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
              <Button size="sm" onClick={() => { setForm(EMPTY); setCreateErrors({}); setSheetMode("create"); setSheetOpen(true); }} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-1" /> Add Task
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search tasks…" className="pl-8 h-9 text-xs sm:text-sm" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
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
                  onClick={() => setViewMode("grid")}
                  className="h-7 w-7 p-0"
                  title="Grid View"
                >
                  <Grid className="h-4 w-4" />
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-3 sm:px-4 md:px-6">
          {/* Table View */}
          {viewMode === "table" && (
            <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Task Title</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden xs:table-cell">Event</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Assigned To</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Due Date</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Priority</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Status</th>
                    <th className="text-center py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Loading…</td></tr>
                  )}
                  {!loading && paginatedData.length === 0 && (
                    <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No tasks found.</td></tr>
                  )}
                  {!loading && paginatedData.map(task => (
                    <tr key={task._id || task.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="py-2 px-2 sm:px-3 font-medium max-w-[100px] sm:max-w-none truncate">
                        <span className="block truncate" title={task.name || task.title}>{task.name || task.title}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden xs:table-cell max-w-[80px] truncate">
                        <span className="block truncate">{getEventName(task.event)}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden sm:table-cell max-w-[100px] truncate">
                        <span className="block truncate">{getStaffName(task.assignedTo)}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden sm:table-cell text-xs whitespace-nowrap">
                        {task.deadline ? new Date(task.deadline).toLocaleDateString() : "No date"}
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden md:table-cell">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                          task.priority === "high"   ? "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800" :
                          task.priority === "medium" ? "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800" :
                                               "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800"
                        }`}>
                          {task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : "—"}
                        </span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden md:table-cell">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="py-2 px-2 sm:px-3 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleView(task)}>
                              <Eye className="h-4 w-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(task)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelected(task); setDeleteOpen(true); }} className="text-red-600">
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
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
                  <Tag className="h-12 w-12 mx-auto text-muted-foreground opacity-40 mb-3" />
                  <p className="text-lg font-medium mb-1">
                    {search ? "No tasks match your search" : "No tasks found"}
                  </p>
                </div>
              ) : (
                paginatedData.map((task) => (
                  <Card key={task._id || task.id} className="rounded-xl border hover:shadow-lg transition-all duration-200 hover:scale-[1.02] cursor-pointer">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base leading-snug line-clamp-2 font-semibold">{task.name || task.title}</h3>
                        <StatusBadge status={task.status} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{task.deadline ? new Date(task.deadline).toLocaleDateString() : "No date"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{getStaffName(task.assignedTo)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Tag className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate">{getEventName(task.event)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                            task.priority === "high"   ? "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800" :
                            task.priority === "medium" ? "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800" :
                                                 "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800"
                          }`}>
                            {task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : "Medium"}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2 border-t">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 text-xs"
                          onClick={() => handleView(task)}
                        >
                          <Eye className="h-3 w-3 mr-1" /> View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 text-xs"
                          onClick={() => handleEdit(task)}
                        >
                          <Edit className="h-3 w-3 mr-1" /> Edit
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
                  <Tag className="h-12 w-12 mx-auto text-muted-foreground opacity-40 mb-3" />
                  <p className="text-lg font-medium mb-1">
                    {search ? "No tasks match your search" : "No tasks found"}
                  </p>
                </div>
              ) : (
                paginatedData.map((task) => (
                  <Card key={task._id || task.id} className="rounded-xl border hover:shadow-lg transition-all duration-200 cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="font-semibold text-base truncate">{task.name || task.title}</h3>
                            <StatusBadge status={task.status} />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate">{task.deadline ? new Date(task.deadline).toLocaleDateString() : "No date"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Users className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate">{getStaffName(task.assignedTo)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Tag className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate">{getEventName(task.event)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                                task.priority === "high"   ? "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800" :
                                task.priority === "medium" ? "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800" :
                                                     "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800"
                              }`}>
                                {task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : "Medium"}
                              </span>
                            </div>
                          </div>
                          {task.description && (
                            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{task.description}</p>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs"
                            onClick={() => handleView(task)}
                          >
                            <Eye className="h-3 w-3 mr-1" /> View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs"
                            onClick={() => handleEdit(task)}
                          >
                            <Edit className="h-3 w-3 mr-1" /> Edit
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

        <CardFooter className="px-3 sm:px-4 md:px-6 py-3 border-t">
          <div className="flex items-center justify-between w-full">
            <span className="text-sm text-muted-foreground">
              {filtered.length > 0
                ? `Showing ${(page - 1) * ITEMS + 1}–${Math.min(page * ITEMS, filtered.length)} of ${filtered.length} tasks`
                : "No tasks found"}
            </span>
            {filtered.length > 0 && (
              <div className="flex gap-1">
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="h-8 w-8 p-0">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: Math.min(total, 4) }, (_, i) => i + 1).map(n => (
                  <Button key={n} variant={page === n ? "default" : "outline"} size="sm" className="min-w-[32px] h-8 w-8 p-0 text-xs" onClick={() => setPage(n)}>
                    {n}
                  </Button>
                ))}
                {total > 4 && <span className="px-2 self-center">…</span>}
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(total, p + 1))} disabled={page === total || total === 0} className="h-8 w-8 p-0">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardFooter>
      </Card>

      
      
      
      {/* ── HALF CANVAS ── */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-white dark:bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        sheetOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[95vh] max-h-[95vh]">
          {/* Header */}
          <div className={`flex items-center justify-between p-3 sm:p-4 border-b shadow-sm flex-shrink-0 ${
            sheetMode === "create" ? "bg-gradient-to-r from-teal-50 to-green-50 dark:from-teal-950 dark:to-green-950" :
            sheetMode === "edit" ? "bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950" :
            "bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950"
          }`}>
            <div className="flex items-center gap-3">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                sheetMode === "create" ? "bg-teal-600" :
                sheetMode === "edit" ? "bg-amber-500" :
                "bg-blue-600"
              }`}>
                {sheetMode === "create" && <Plus className="h-4 w-4 text-white" />}
                {sheetMode === "edit" && <Edit className="h-4 w-4 text-white" />}
                {sheetMode === "view" && <Eye className="h-4 w-4 text-white" />}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-foreground">
                {sheetMode === "create" && "Create New Task"}
                {sheetMode === "edit" && "Edit Task"}
                {sheetMode === "view" && "Task Details"}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSheetOpen(false)}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          {/* Content */}
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
              {sheetMode === "create" && (
                <div className="py-2">
                  {renderFormFields(form, handleCreateInput, createErrors)}
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="py-2">
                  {renderFormFields(editForm, handleEditInput, editErrors)}
                </div>
              )}
              
              {sheetMode === "view" && selected && (
                <div className="py-2">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Task Title</Label>
                        <p className="font-medium mt-1">{selected.name || selected.title}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Event</Label>
                        <p className="font-medium mt-1">{getEventName(selected.event)}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Assigned To</Label>
                        <p className="font-medium mt-1">{getStaffName(selected.assignedTo)}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Due Date</Label>
                        <p className="font-medium mt-1">{selected.deadline ? new Date(selected.deadline).toLocaleDateString() : "No date"}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Priority</Label>
                        <p className="font-medium capitalize mt-1">{selected.priority || "medium"}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                        <div className="mt-1"><StatusBadge status={selected.status} /></div>
                      </div>
                      {selected.description && (
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                          <p className="font-medium mt-1">{selected.description}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              {sheetMode === "create" && (
                <div className="flex gap-2">
                  <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Creating...":"Create Task"}</Button>
                  <Button variant="outline" onClick={()=>setSheetOpen(false)} className="flex-1">Cancel</Button>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="flex gap-2">
                  <Button onClick={handleUpdate} disabled={saving} className="flex-1">{saving?"Updating...":"Update Task"}</Button>
                  <Button variant="outline" onClick={()=>setSheetOpen(false)} className="flex-1">Cancel</Button>
                </div>
              )}
              
              {sheetMode === "view" && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={()=>setSheetOpen(false)} className="flex-1">Close</Button>
                  <Button onClick={()=>{setSheetMode("edit");}} className="flex-1">Edit</Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop overlay */}
      {sheetOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"style={{margin:"0px"}}
          onClick={() => setSheetOpen(false)}
        />
      )}

      {/* ── Delete Modal ── */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Trash2 className="h-5 w-5 text-red-500" /> Delete Task
            </DialogTitle>
            <DialogDescription>Are you sure you want to delete this task? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              Task: <span className="font-medium text-foreground">{selected?.name || selected?.title}</span>
            </p>
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleDelete} disabled={saving} variant="destructive" className="w-full sm:w-auto">
              {saving ? "Deleting…" : "Delete Task"}
            </Button>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} className="w-full sm:w-auto">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}