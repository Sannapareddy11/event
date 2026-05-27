import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Users, MoreHorizontal, Eye, Edit, Trash2, Calendar, ChevronLeft, ChevronRight, RefreshCw, X, Download, Grid, List } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { attendeesAPI, eventsAPI } from "@/lib/api";
import { useRole } from "@/contexts/RoleContext";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

const EMPTY = { name:"", email:"", phone:"", ticketType:"Regular", eventId:"", checkInStatus:"pending" };

// ✅ OUTSIDE the parent component — prevents remount on every render
const AttendeeForm = ({ f, setF, errors, setErrors, events }) => (
  <div className="space-y-3">
    <div className="space-y-1.5">
      <Label htmlFor="name" className="text-sm font-medium">
        Name<span className="text-red-500">*</span>
      </Label>
      <Input
        id="name"
        type="text"
        value={f.name}
        onChange={e=>{
          const value = e.target.value;
          setF(p=>({...p,name:value}));
          setErrors(p=>({...p,name:""}));
        }}
        className={`h-10 ${errors.name?"border-red-500":""}`}
        placeholder="Enter attendee name"
      />
      {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
    </div>
    
    <div className="space-y-1.5">
      <Label htmlFor="email" className="text-sm font-medium">
        Email<span className="text-red-500">*</span>
      </Label>
      <Input
        id="email"
        type="email"
        value={f.email}
        onChange={e=>{
          const value = e.target.value;
          setF(p=>({...p,email:value}));
          setErrors(p=>({...p,email:""}));
        }}
        className={`h-10 ${errors.email?"border-red-500":""}`}
        placeholder="Enter email address"
      />
      {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
    </div>
    
    <div className="space-y-1.5">
      <Label htmlFor="phone" className="text-sm font-medium">
        Phone<span className="text-red-500">*</span>
      </Label>
      <Input
        id="phone"
        type="text"
        value={f.phone}
        onChange={e=>{
          const value = e.target.value.replace(/\D/g, "").slice(0, 10);
          setF(p=>({...p,phone:value}));
          setErrors(p=>({...p,phone:""}));
        }}
        className={`h-10 ${errors.phone?"border-red-500":""}`}
        placeholder="Enter phone number"
      />
      {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
    </div>
    
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        Ticket Type<span className="text-red-500">*</span>
      </Label>
      <select 
        value={f.ticketType} 
        onChange={e=>{ 
          console.log('Ticket type changed to:', e.target.value);
          setF(p=>({...p,ticketType:e.target.value})); 
          setErrors(p=>({...p,ticketType:""})); 
        }}
        className={`w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors.ticketType?"border-red-500":""}`}
      >
        <option value="">Select ticket type</option>
        <option value="Regular">Regular</option>
        <option value="VIP">VIP</option>
        <option value="Premium">Premium</option>
      </select>
      {errors.ticketType && <p className="text-xs text-red-500 mt-1">{errors.ticketType}</p>}
    </div>
    
    <div className="space-y-1.5">
      <Label htmlFor="event" className="text-sm font-medium">
        Event<span className="text-red-500">*</span>
      </Label>
      <select
        id="event"
        value={f.eventId}
        onChange={e=>{
          setF(p=>({...p,eventId:e.target.value}));
          setErrors(p=>({...p,eventId:""}));
        }}
        className={`w-full h-10 px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors.eventId?"border-red-500":""}`}
      >
        <option value="">Select event</option>
        {events.map(e=><option key={e._id} value={e._id}>{e.title}</option>)}
      </select>
      {errors.eventId && <p className="text-xs text-red-500">{errors.eventId}</p>}
    </div>
    
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        Check-in Status<span className="text-red-500">*</span>
      </Label>
      <select 
        value={f.checkInStatus} 
        onChange={e=>{ 
          console.log('Check-in status changed to:', e.target.value);
          setF(p=>({...p,checkInStatus:e.target.value})); 
          setErrors(p=>({...p,checkInStatus:""})); 
        }}
        className={`w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${errors.checkInStatus?"border-red-500":""}`}
      >
        <option value="">Select check-in status</option>
        <option value="pending">Pending</option>
        <option value="checked-in">Checked In</option>
        <option value="not-checked-in">Not Checked In</option>
      </select>
      {errors.checkInStatus && <p className="text-xs text-red-500 mt-1">{errors.checkInStatus}</p>}
    </div>
  </div>
);

export default function AttendeeManagement() {
  const [attendees, setAttendees] = useState([]);
  const [events,    setEvents]    = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [search,    setSearch]    = useState("");
  const [page,      setPage]      = useState(1);
  const ITEMS = 20;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState("create"); // "create", "edit", "view"
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [viewOpen,   setViewOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selected,   setSelected]   = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [editForm,   setEditForm]   = useState(EMPTY);
  const [viewMode, setViewMode] = useState("list"); // "list" or "grid"
  const [saving,     setSaving]     = useState(false);
  const [errors,     setErrors]     = useState({});

  // Stable callbacks prevent AttendeeForm from remounting when parent re-renders
  const setFormStable    = useCallback((v) => setForm(v), []);
  const setEditFormStable = useCallback((v) => setEditForm(v), []);
  const setErrorsStable  = useCallback((v) => setErrors(v), []);

  const load = async () => {
    setLoading(true);
    try {
      // Backend scopes attendees & events by role automatically
      const [at, ev] = await Promise.all([attendeesAPI.getAll(), eventsAPI.getAll()]);
      setAttendees(Array.isArray(at) ? at : []);
      setEvents(Array.isArray(ev) ? ev : []);
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = attendees.filter(a => {
    const q = search.toLowerCase();
    return !q || (a.name||"").toLowerCase().includes(q) || (a.email||"").toLowerCase().includes(q) || (a.phone||"").includes(q);
  });
  const total = Math.ceil(filtered.length / ITEMS);
  const paged = filtered.slice((page-1)*ITEMS, page*ITEMS);

  const validate = (f) => {
    const e = {};
    if (!f.name?.trim())  e.name  = "Name is required";
    if (!f.email?.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Valid email required";
    if (!f.phone?.trim()) e.phone = "Phone is required";
    if (!f.ticketType)    e.ticketType = "Ticket type required";
    if (!f.eventId)       e.eventId = "Event is required";
    if (!f.checkInStatus) e.checkInStatus = "Check-in status is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    if (!validate(form)) return;
    setSaving(true);
    try {
      await attendeesAPI.create({ name:form.name, email:form.email, phone:form.phone, ticketType:form.ticketType, event:form.eventId||undefined, checkInStatus:form.checkInStatus });
      toast({ title: "✅ Attendee Added",
                        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }   
       });
      setSheetOpen(false); setForm(EMPTY); setErrors({});
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!validate(editForm)) return;
    setSaving(true);
    try {
      await attendeesAPI.update(selected._id, { name:editForm.name, email:editForm.email, phone:editForm.phone, ticketType:editForm.ticketType, event:editForm.eventId||undefined, checkInStatus:editForm.checkInStatus });
      toast({ title: "✅ Attendee Updated" ,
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
      await attendeesAPI.delete(selected._id);
      toast({ title: "✅ Attendee Deleted" ,
                        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }   
      });
      setDeleteOpen(false); setSelected(null);
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleCheckIn = async (a) => {
    try {
      await attendeesAPI.checkIn(a._id);
      toast({ title: "✅ Checked In", description: `${a.name} checked in successfully.`,
                        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }   
       });
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
  };

  const exportToCSV = () => {
    const headers = ["Name", "Email", "Phone", "Ticket Type", "Event", "Check-in Status", "Check-in Time"];
    const csvData = filtered.map(a => [
      a.name || "",
      a.email || "",
      a.phone || "",
      a.ticketType || "Regular",
      evName(a),
      a.checkInStatus || "pending",
      a.checkInTime ? new Date(a.checkInTime).toLocaleString("en-IN") : "—"
    ]);
    const csvContent = [headers, ...csvData].map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `attendees_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "✅ CSV Exported", description: `${filtered.length} attendees exported.`, style: { backgroundColor: "rgb(23, 107, 105)", color: "white" } });
  };

  const openCreate = () => {
    setForm(EMPTY);
    setErrors({});
    setSheetMode("create");
    setSheetOpen(true);
  };

  const openEdit = (a) => {
    setSelected(a);
    setEditForm({ name:a.name||"", email:a.email||"", phone:a.phone||"", ticketType:a.ticketType||"Regular", eventId:a.event?._id||a.event||"", checkInStatus:a.checkInStatus||"pending" });
    setErrors({}); setSheetMode("edit"); setSheetOpen(true);
  };

  const openView = (a) => {
    setSelected(a);
    setSheetMode("view");
    setSheetOpen(true);
  };

  const statusColor = (s) => ({ "checked-in":"bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800","pending":"bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800","not-checked-in":"bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800" }[s]||"bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300");
  const ticketColor = (t) => ({ VIP:"bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800",Premium:"bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",Regular:"bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300" }[t]||"bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300");
  const evName = (a) => a.event?.title || events.find(e=>e._id===(a.event?._id||a.event))?.title || "—";

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb><BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator/>
                <BreadcrumbItem><BreadcrumbPage>Attendee Management</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList></Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Attendee Management</h1>
            </div>
            <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-1"/>Add Attendee
            </Button>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex gap-3">
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
                <Input placeholder="Search attendees…" className="pl-8 h-9 text-sm" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
              </div>
              <Button variant="outline" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading?"animate-spin":""}`}/>
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center border rounded-md p-0.5">
                <Button variant={viewMode === "list" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("list")} className="h-7 px-2">
                  <List className="h-4 w-4"/>
                </Button>
                <Button variant={viewMode === "grid" ? "default" : "ghost"} size="sm" onClick={() => setViewMode("grid")} className="h-7 px-2">
                  <Grid className="h-4 w-4"/>
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={exportToCSV} disabled={filtered.length === 0}>
                <Download className="h-4 w-4 mr-1"/>Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          {viewMode === "list" && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Name</th>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground hidden xs:table-cell">Email</th>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Phone</th>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Ticket</th>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground hidden md:table-cell">Event</th>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Check-in</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Loading…</td></tr>}
                  {!loading && paged.length===0 && <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No attendees found.</td></tr>}
                  {!loading && paged.map(a=>(
                    <tr key={a._id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-2 px-2 font-medium max-w-[100px] truncate">{a.name}</td>
                      <td className="py-2 px-2 hidden xs:table-cell max-w-[120px] truncate text-muted-foreground">{a.email}</td>
                      <td className="py-2 px-2 hidden sm:table-cell font-mono text-xs">{a.phone||"—"}</td>
                      <td className="py-2 px-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ticketColor(a.ticketType)}`}>{a.ticketType||"Regular"}</span>
                      </td>
                      <td className="py-2 px-2 hidden md:table-cell max-w-[100px] truncate">{evName(a)}</td>
                      <td className="py-2 px-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(a.checkInStatus)}`}>
                          {a.checkInStatus==="checked-in"?"Checked In":a.checkInStatus==="not-checked-in"?"Not Checked In":"Pending"}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4"/></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={()=>openView(a)}><Eye className="h-4 w-4 mr-2"/>View</DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>openEdit(a)}><Edit className="h-4 w-4 mr-2"/>Edit</DropdownMenuItem>
                            {a.checkInStatus !== "checked-in" && (
                              <DropdownMenuItem onClick={()=>handleCheckIn(a)}><Calendar className="h-4 w-4 mr-2"/>Check In</DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={()=>{setSelected(a);setDeleteOpen(true);}} className="text-red-600"><Trash2 className="h-4 w-4 mr-2"/>Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {loading && Array.from({length:4}).map((_,i)=>(
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted rounded mb-2"></div>
                    <div className="h-3 bg-muted rounded mb-1 w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </CardContent>
                </Card>
              ))}
              {!loading && paged.map(a => (
                <Card key={a._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-sm truncate">{a.name}</h3>
                        <p className="text-xs text-muted-foreground truncate">{a.email}</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6"><MoreHorizontal className="h-3 w-3"/></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={()=>openView(a)}><Eye className="h-3 w-3 mr-2"/>View</DropdownMenuItem>
                          <DropdownMenuItem onClick={()=>openEdit(a)}><Edit className="h-3 w-3 mr-2"/>Edit</DropdownMenuItem>
                          {a.checkInStatus !== "checked-in" && (
                            <DropdownMenuItem onClick={()=>handleCheckIn(a)}><Calendar className="h-3 w-3 mr-2"/>Check In</DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={()=>{setSelected(a);setDeleteOpen(true);}} className="text-red-600"><Trash2 className="h-3 w-3 mr-2"/>Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Phone:</span>
                        <span className="font-mono">{a.phone||"—"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Ticket:</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ticketColor(a.ticketType)}`}>{a.ticketType||"Regular"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Event:</span>
                        <span className="truncate max-w-[100px]">{evName(a)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Status:</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(a.checkInStatus)}`}>
                          {a.checkInStatus==="checked-in"?"Checked In":a.checkInStatus==="not-checked-in"?"Not":"Pending"}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          
          {filtered.length > 0 && (
            <div className="flex items-center justify-between mt-4">
              <span className="text-sm text-muted-foreground">Showing {(page-1)*ITEMS+1}–{Math.min(page*ITEMS,filtered.length)} of {filtered.length}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="h-8 w-8 p-0"><ChevronLeft className="h-4 w-4"/></Button>
                {Array.from({length:Math.min(total,4)},(_,i)=>i+1).map(n=>(
                  <Button key={n} variant={page===n?"default":"outline"} size="sm" className="min-w-[32px] h-8 w-8 p-0 text-xs" onClick={()=>setPage(n)}>{n}</Button>
                ))}
                <Button variant="outline" size="sm" onClick={()=>setPage(p=>Math.min(total,p+1))} disabled={page===total} className="h-8 w-8 p-0"><ChevronRight className="h-4 w-4"/></Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md max-h-[75vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary"/>Add New Attendee</DialogTitle></DialogHeader>
          <div className="py-2">
            <AttendeeForm f={form} setF={setFormStable} errors={errors} setErrors={setErrorsStable} events={events}/>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding…":"Add Attendee"}</Button>
            <Button variant="outline" onClick={()=>setCreateOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Attendee</DialogTitle></DialogHeader>
          <div className="py-2">
            <AttendeeForm f={editForm} setF={setEditFormStable} errors={errors} setErrors={setErrorsStable} events={events}/>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleUpdate} disabled={saving} className="flex-1">{saving?"Updating…":"Update"}</Button>
            <Button variant="outline" onClick={()=>setEditOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] ">
          <DialogHeader><DialogTitle>Attendee Details</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-3 py-1">
              {[["Name",selected.name],["Email",selected.email],["Phone",selected.phone||"—"],["Ticket Type",selected.ticketType||"Regular"],["Event",evName(selected)],["Check-in Time",selected.checkInTime?new Date(selected.checkInTime).toLocaleString("en-IN"):"—"]].map(([l,v])=>(
                <div key={l}>
                  <Label className="text-xs text-muted-foreground">{l}</Label>
                  <p className="text-sm font-medium bg-muted/50 px-1 py-1 rounded mt-1">{v}</p>
                </div>
              ))}
              <div>
                <Label className="text-xs text-muted-foreground">Check-in Status</Label>
                <div className="mt-1">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(selected.checkInStatus)}`}>
                    {selected.checkInStatus==="checked-in"?"Checked In":selected.checkInStatus==="not-checked-in"?"Not Checked In":"Pending"}
                  </span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={()=>setViewOpen(false)} className="flex-1">Close</Button>
            <Button onClick={()=>{setViewOpen(false); openEdit(selected);}} className="flex-1">Edit</Button>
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
                {sheetMode === "create" && "Add New Attendee"}
                {sheetMode === "edit" && "Edit Attendee"}
                {sheetMode === "view" && "Attendee Details"}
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
                  <AttendeeForm f={form} setF={setFormStable} errors={errors} setErrors={setErrorsStable} events={events}/>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="py-2">
                  <AttendeeForm f={editForm} setF={setEditFormStable} errors={errors} setErrors={setErrorsStable} events={events}/>
                </div>
              )}
              
              {sheetMode === "view" && selected && (
                <div className="py-2">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Name</Label>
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
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.phone || "N/A"}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Ticket Type</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.ticketType || "Regular"}</div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Event</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm">{evName(selected)}</div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Check-in Status</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${statusColor(selected.checkInStatus)}`}>
                          {selected.checkInStatus}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Check-in Time</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.checkInTime?new Date(selected.checkInTime).toLocaleString("en-IN"):"—"}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              {sheetMode === "create" && (
                <div className="flex gap-2">
                  <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding...":"Add Attendee"}</Button>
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
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 " style={{margin:"0px"}}
          onClick={() => setSheetOpen(false)}
        />
      )}

      {/* Delete */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="h-5 w-5"/>Delete Attendee</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Delete <strong>{selected?.name}</strong>? This cannot be undone.</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving?"Deleting…":"Delete"}</Button>
            <Button variant="outline" onClick={()=>setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}