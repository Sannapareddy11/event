import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Plus, UserRound, MoreHorizontal, Eye, Edit, Trash2, X, ChevronLeft, ChevronRight, RefreshCw, Calendar } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { staffAPI, eventsAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { formatINR } from "../../lib/utils";

const EMPTY = { name:"", email:"", phone:"", role:"staff", salary:0, status:"active" };
const ROLE_OPTIONS = [
  { value: "staff",   label: "Staff" },
  { value: "manager", label: "Manager" },
];

// Form field component - moved outside to prevent re-renders
const FormField = ({ label, name, type="text", f, setF, required, as, errors, setErrors, roles }) => {
  const handleChange = useCallback((value) => {
    setF(p=>({...p,[name]:value}));
    if (errors[name]) {
      setErrors(p=>({...p,[name]:""}));
    }
  }, [name, setF, errors, setErrors]);

  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}{required&&<span className="text-red-500"> *</span>}</Label>
      {as === "select" ? (
        <select value={f[name]} onChange={e => handleChange(e.target.value)}
          className={`w-full px-3 py-2 border bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors[name]?"border-red-500":"border-input"}`}>
          {name === "role" ? (
            <>
              <option value="">Select role</option>
              {ROLE_OPTIONS.map(r => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </>
          ) : (
            <>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </>
          )}
        </select>
      ) : (
        <Input type={type} value={f[name]} onChange={e => handleChange(e.target.value)}
          className={errors[name]?"border-red-500":""} />
      )}
      {errors[name] && <p className="text-xs text-red-500">{errors[name]}</p>}
    </div>
  );
};

export default function StaffManagement() {
  const [staff, setStaff]         = useState([]);
  const [events, setEvents]       = useState([]);
  const [loading, setLoading]     = useState(false);
  const [search, setSearch]       = useState("");
  const [page, setPage]           = useState(1);
  const ITEMS = 20;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState("create"); // "create", "edit", "view"
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [viewOpen,   setViewOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [selected,   setSelected]   = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [editForm,   setEditForm]   = useState(EMPTY);
  const [saving,     setSaving]     = useState(false);
  const [errors,     setErrors]     = useState({});

  const load = async () => {
    setLoading(true);
    try { 
      const [staffData, eventsData] = await Promise.all([
        staffAPI.getAll(),
        eventsAPI.getAll()
      ]);
      setStaff(staffData);
      setEvents(eventsData);
    }
    catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setLoading(false); }
  };
  useEffect(() => { 
    load(); 
    // Also refresh staff data when component gains focus (user returns from other pages)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        load(); // Refresh data when user returns to this page
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Function to get assigned events for a staff member
  const getAssignedEvents = (staffEmail, staffName) => {
    const assignedEvents = events.filter(event => {
      return event.assignedStaff && event.assignedStaff.includes(staffEmail);
    });
    return {
      events: assignedEvents,
      displayText: assignedEvents.map(event => event.title).join(", ") || "Not assigned"
    };
  };

  const filtered = staff.filter(s => {
    const q = search.toLowerCase();
    const assignedEvents = getAssignedEvents(s.email, s.name);
    return !q || (s.name||"").toLowerCase().includes(q) || (s.email||"").toLowerCase().includes(q) || (s.phone||s.mobileNumber||"").includes(q) || (s.role||"").toLowerCase().includes(q) || assignedEvents.displayText.toLowerCase().includes(q);
  });
  const total = Math.ceil(filtered.length / ITEMS);
  const paged = filtered.slice((page-1)*ITEMS, page*ITEMS);

  // Debug pagination

  const validate = (f, isEdit = false) => {
    const e = {};
    if (!f.name?.trim())  e.name  = "Name is required";
    if (!f.email?.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Valid email required";
    // Password no longer required - will be auto-generated
    if (!f.phone?.trim()) e.phone = "Phone is required";
    else if (!/^\d{0,10}$/.test(f.phone.replace(/\D/g,""))) e.phone = "Enter maximum 10 digits";
    if (!f.role) e.role = "Role is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    if (!validate(form)) return;
    setSaving(true);
    try {
      await staffAPI.create({ name:form.name, email:form.email, phone:form.phone, role:form.role, salary:Number(form.salary)||0, status:form.status });
      toast({ title: "✅ Staff Added", description: `${form.name} added successfully. Password will be sent to their email.` });
      setSheetOpen(false); setForm(EMPTY); setErrors({});
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!validate(editForm, true)) return;
    setSaving(true);
    try {
      await staffAPI.update(selected._id, { name:editForm.name, email:editForm.email, phone:editForm.phone, role:editForm.role, salary:Number(editForm.salary)||0, status:editForm.status });
      toast({ title: "✅ Staff Updated" ,
        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }
      });
      setSheetOpen(false); setSelected(null); setErrors({});
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await staffAPI.delete(selected._id);
      toast({ title: "✅ Staff Deleted" ,
          style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }
      });
      setDeleteOpen(false); setSelected(null);
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handlePhoneChange = useCallback((value, setForm) => {
    const v = value.replace(/\D/g,"");
    if(v.length<=10) {
      setForm(p=>({...p,phone:v}));
      if (errors.phone) {
        setErrors(p=>({...p,phone:""}));
      }
    }
  }, [errors]);

  const openCreate = () => {
    setForm(EMPTY);
    setErrors({});
    setSheetMode("create");
    setSheetOpen(true);
  };

  const openEdit = (s) => {
    setSelected(s);
    setEditForm({ 
      name:s.name||"", 
      email:s.email||"", 
      phone:s.phone||s.mobileNumber||"", 
      role:s.roleName || s.user?.role || "staff",
      salary:s.salary||"", 
      status:s.status||"active" 
    });
    setErrors({}); setSheetMode("edit"); setSheetOpen(true);
  };

  const openView = (s) => {
    setSelected(s);
    setSheetMode("view");
    setSheetOpen(true);
  };

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link to="/dashboard">User</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Staff Management</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Staff Management</h1>
            </div>
            <div className="flex sm:justify-end">
              <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-1" /> Add Staff
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search staff…" className="pl-8 h-9 text-sm" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading?"animate-spin":""}`} /></Button>
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Staff Name</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Role</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground hidden xs:table-cell">Phone</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Email</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground hidden md:table-cell">Assigned Event</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Loading…</td></tr>}
                {!loading && paged.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No staff found.</td></tr>}
                {!loading && paged.map(s => (
                  <tr key={s._id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-2 px-2 font-medium max-w-[80px] xs:max-w-[100px] sm:max-w-none truncate">
                      <span className="block" title={s.name}>{s.name}</span>
                    </td>
                    <td className="py-2 px-2 text-xs sm:text-sm max-w-[80px] truncate">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                        (s.roleName || s.user?.role) === 'manager' ? 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800' :
                        (s.roleName || s.user?.role) === 'admin' ? 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800' :
                        (s.roleName || s.user?.role) === 'staff' ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800' :
                        'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300'
                      }`}>
                        {(s.roleName || s.user?.role || "staff").toString().toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 px-2 hidden xs:table-cell font-mono text-xs">{s.phone || s.mobileNumber || "-"}</td>
                    <td className="py-2 px-2 hidden sm:table-cell max-w-[120px] truncate">
                      <span className="block" title={s.email}>{s.email}</span>
                    </td>
                    <td className="py-2 px-2 hidden md:table-cell max-w-[100px] truncate">
                      {(() => {
                        const assignedData = getAssignedEvents(s.email, s.name);
                        if (assignedData.events.length === 0) {
                          return <span className="block" title={assignedData.displayText}>Not assigned</span>;
                        } else if (assignedData.events.length === 1) {
                          return <span className="block" title={assignedData.displayText}>{assignedData.events[0].title}</span>;
                        } else {
                          return <span className="block" title={assignedData.displayText}>{assignedData.events.length} events</span>;
                        }
                      })()}
                    </td>
                    <td className="py-2 px-2"><StatusBadge status={s.status||"active"} /></td>
                    <td className="py-2 px-2 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openView(s)}><Eye className="h-4 w-4 mr-2" />View</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(s)}><Edit className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelected(s); setEventsOpen(true); }}><Calendar className="h-4 w-4 mr-2" />Events</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelected(s); setDeleteOpen(true); }} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
        {filtered.length > 0 && (
          <CardFooter className="px-3 sm:px-4 md:px-6 py-3 border-t">
            <div className="flex items-center justify-between w-full">
              <span className="text-sm text-muted-foreground">Showing {(page-1)*ITEMS+1}–{Math.min(page*ITEMS, filtered.length)} of {filtered.length}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}><ChevronLeft className="h-4 w-4" /></Button>
                {Array.from({length:Math.min(total,4)},(_,i)=>i+1).map(n=>(
                  <Button key={n} variant={page===n?"default":"outline"} size="sm" className="min-w-[32px]" onClick={()=>setPage(n)}>{n}</Button>
                ))}
                <Button variant="outline" size="sm" onClick={() => setPage(p=>Math.min(total,p+1))} disabled={page===total}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardFooter>
        )}
      </Card>

      {/* CREATE */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary" />Add Employee</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <FormField label="Full Name" name="name" f={form} setF={setForm} required errors={errors} setErrors={setErrors} />
            <FormField label="Email" name="email" type="email" f={form} setF={setForm} required errors={errors} setErrors={setErrors} />
            <FormField label="Role" name="role" f={form} setF={setForm} as="select" errors={errors} setErrors={setErrors} required />
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Phone <span className="text-red-500">*</span></Label>
              <div className={`flex rounded-md border bg-background ${errors.phone?"border-red-500":"border-input"}`}>
                <span className="flex items-center px-3 bg-muted border-r border-input text-sm">+91</span>
                <Input value={form.phone} onChange={e => handlePhoneChange(e.target.value, setForm)}
                  className="border-0 rounded-none shadow-none focus-visible:ring-0" placeholder="10 digit number" />
              </div>
              {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
            </div>
            <FormField label="Salary (₹)" name="salary" type="number" f={form} setF={setForm} errors={errors} setErrors={setErrors} />
            <FormField label="Status" name="status" f={form} setF={setForm} as="select" errors={errors} setErrors={setErrors} />
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding…":"Add Staff"}</Button>
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Edit className="h-5 w-5 text-primary" />Edit Staff</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <FormField label="Full Name" name="name" f={editForm} setF={setEditForm} required errors={errors} setErrors={setErrors} />
            <FormField label="Email" name="email" type="email" f={editForm} setF={setEditForm} required errors={errors} setErrors={setErrors} />
            <FormField label="Role" name="role" f={editForm} setF={setEditForm} as="select" errors={errors} setErrors={setErrors} required />
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Phone <span className="text-red-500">*</span></Label>
              <div className={`flex rounded-md border bg-background ${errors.phone?"border-red-500":"border-input"}`}>
                <span className="flex items-center px-3 bg-muted border-r border-input text-sm">+91</span>
                <Input value={editForm.phone} onChange={e => handlePhoneChange(e.target.value, setEditForm)}
                  className="border-0 rounded-none shadow-none focus-visible:ring-0" />
              </div>
              {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
            </div>
            <FormField label="Salary (₹)" name="salary" type="number" f={editForm} setF={setEditForm} errors={errors} setErrors={setErrors} />
            <FormField label="Status" name="status" f={editForm} setF={setEditForm} as="select" errors={errors} setErrors={setErrors} />
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleUpdate} disabled={saving} className="flex-1">{saving?"Updating…":"Update"}</Button>
            <Button variant="outline" onClick={() => setEditOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VIEW */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Staff Details</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-3 py-2">
              {[
                ["Name",selected.name],
                ["Email",selected.email],
                ["Phone",selected.phone||selected.mobileNumber||"—"],
                ["Role",(selected.roleName || selected.user?.role || "staff").toString().toUpperCase()],
                ["Salary",selected.salary !== undefined && selected.salary !== null ? `${formatINR(Number(selected.salary))}` : "Not specified"]
              ].map(([l,v])=>(
                <div key={l}><Label className="text-xs text-muted-foreground">{l}</Label><p className="text-sm font-medium bg-muted/50 px-3 py-2 rounded mt-1">{v}</p></div>
              ))}
              <div><Label className="text-xs text-muted-foreground">Status</Label><div className="mt-1"><StatusBadge status={selected.status||"active"} /></div></div>
            </div>
          )}
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setViewOpen(false)} className="flex-1">Close</Button>
            <Button onClick={() => { setViewOpen(false); openEdit(selected); }} className="flex-1">Edit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="h-5 w-5" />Delete Staff</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete <strong>{selected?.name}</strong>? This cannot be undone.</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving?"Deleting…":"Delete"}</Button>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EVENTS */}
      <Dialog open={eventsOpen} onOpenChange={setEventsOpen}>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Assigned Events for {selected?.name}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 py-2">
              {(() => {
                const assignedData = getAssignedEvents(selected.email, selected.name);
                if (assignedData.events.length === 0) {
                  return (
                    <div className="text-center py-8">
                      <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground">No events assigned to {selected.name}</p>
                    </div>
                  );
                }
                return (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground mb-3">
                      {selected.name} is assigned to {assignedData.events.length} event{assignedData.events.length > 1 ? 's' : ''}:
                    </p>
                    {assignedData.events.map((event, index) => (
                      <div key={event._id} className="border rounded-lg p-3 space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{event.title}</h4>
                            <p className="text-xs text-muted-foreground mt-1">{event.type}</p>
                          </div>
                          <StatusBadge status={event.status || "upcoming"} className="text-xs" />
                        </div>
                        <div className="grid grid-cols-1 gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">Location:</span>
                            <span className="text-muted-foreground">{event.location || "-"}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">Date:</span>
                            <span className="text-muted-foreground">
                              {event.startDate ? new Date(event.startDate).toLocaleDateString('en-GB', { 
                                day: 'numeric', 
                                month: 'short', 
                                year: 'numeric' 
                              }) : "-"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">Budget:</span>
                            <span className="text-muted-foreground">{formatINR((event.budget || 0))}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setEventsOpen(false)} className="w-full sm:w-auto">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
                {sheetMode === "create" && "Add New Staff"}
                {sheetMode === "edit" && "Edit Staff"}
                {sheetMode === "view" && "Staff Details"}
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Full Name" name="name" f={form} setF={setForm} required errors={errors} setErrors={setErrors} />
                    <FormField label="Email" name="email" type="email" f={form} setF={setForm} required errors={errors} setErrors={setErrors} />
                    <FormField label="Role" name="role" f={form} setF={setForm} as="select" errors={errors} setErrors={setErrors} required />
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Phone <span className="text-red-500">*</span></Label>
                      <div className={`flex rounded-md border bg-background ${errors.phone?"border-red-500":"border-input"}`}>
                        <span className="flex items-center px-3 bg-muted border-r border-input text-sm">+91</span>
                        <Input value={form.phone} onChange={e => handlePhoneChange(e.target.value, setForm)}
                          className="border-0 rounded-none shadow-none focus-visible:ring-0" placeholder="10 digit number" />
                      </div>
                      {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
                    </div>
                    <FormField label="Salary " name="salary" type="number" f={form} setF={setForm} errors={errors} setErrors={setErrors} />
                    <FormField label="Status" name="status" f={form} setF={setForm} as="select" errors={errors} setErrors={setErrors} />
                  </div>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="py-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Full Name" name="name" f={editForm} setF={setEditForm} required errors={errors} setErrors={setErrors} />
                    <FormField label="Email" name="email" type="email" f={editForm} setF={setEditForm} required errors={errors} setErrors={setErrors} />
                    <FormField label="Role" name="role" f={editForm} setF={setEditForm} as="select" errors={errors} setErrors={setErrors} required />
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Phone <span className="text-red-500">*</span></Label>
                      <div className={`flex rounded-md border bg-background ${errors.phone?"border-red-500":"border-input"}`}>
                        <span className="flex items-center px-3 bg-muted border-r border-input text-sm">+91</span>
                        <Input value={editForm.phone} onChange={e => handlePhoneChange(e.target.value, setEditForm)}
                          className="border-0 rounded-none shadow-none focus-visible:ring-0" />
                      </div>
                      {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
                    </div>
                    <FormField label="Salary (¥)" name="salary" type="number" f={editForm} setF={setEditForm} errors={errors} setErrors={setErrors} />
                    <FormField label="Status" name="status" f={editForm} setF={setEditForm} as="select" errors={errors} setErrors={setErrors} />
                  </div>
                </div>
              )}
              
              {sheetMode === "view" && selected && (
                <div className="py-2">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Full Name</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.name}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Email</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.email}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Phone</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.phone || selected.mobileNumber || "N/A"}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Role</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                            selected.roleName === "manager" ? "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800" : "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"
                          }`}>
                            {selected.roleName === "manager" ? "Manager" : "Staff"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Salary</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{formatINR(selected.salary || 0)}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Status</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm"><StatusBadge status={selected.status||"active"} /></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              {sheetMode === "create" && (
                <div className="flex gap-2">
                  <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding...":"Add Staff"}</Button>
                  <Button variant="outline" onClick={()=>setSheetOpen(false)} className="flex-1">Cancel</Button>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="flex gap-2">
                  <Button onClick={handleUpdate} disabled={saving} className="flex-1">{saving?"Updating...":"Update"}</Button>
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
    </div>
  );
}
