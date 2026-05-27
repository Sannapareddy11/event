import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Plus, MoreHorizontal, Eye, Edit, Trash2, ChevronLeft, ChevronRight, RefreshCw, Grid, List, Download, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { clientsAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

const EMPTY = { name:"", company:"", email:"", phone:"", address:"", notes:"" };

// ✅ OUTSIDE the parent component — prevents remount on every render
const ClientForm = ({ f, setF, errors, setErrors }) => (
  <div className="space-y-3">
    <div className="space-y-1.5">
      <Label htmlFor="name" className="text-sm font-medium">
        Client Name<span className="text-red-500">*</span>
      </Label>
      <Input
        id="name"
        value={f.name}
        onChange={e=>{
          const value = e.target.value;
          setF(p=>({...p,name:value}));
          setErrors(p=>({...p,name:""}));
        }}
        className={`h-10 ${errors.name?"border-red-500":""}`}
        placeholder="Enter client name"
      />
      {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
    </div>

    <div className="space-y-1.5">
      <Label htmlFor="company" className="text-sm font-medium">
        Company
      </Label>
      <Input
        id="company"
        value={f.company}
        onChange={e=>{
          const value = e.target.value;
          setF(p=>({...p,company:value}));
          setErrors(p=>({...p,company:""}));
        }}
        className={`h-10 ${errors.company?"border-red-500":""}`}
        placeholder="Enter company name"
      />
      {errors.company && <p className="text-xs text-red-500">{errors.company}</p>}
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

    <div className="space-y-1.5">
      <Label htmlFor="address" className="text-sm font-medium">
        Address<span className="text-red-500">*</span>
      </Label>
      <Input
        id="address"
        value={f.address}
        onChange={e=>{
          const value = e.target.value;
          console.log('Address field changed:', value);
          setF(p=>({...p,address:value}));
          setErrors(p=>({...p,address:""}));
        }}
        className={`h-10 ${errors.address?"border-red-500":""}`}
        placeholder="Enter address"
      />
      {errors.address && <p className="text-xs text-red-500">{errors.address}</p>}
    </div>

    <div className="space-y-1.5">
      <Label htmlFor="notes" className="text-sm font-medium">
        Notes<span className="text-red-500">*</span>
      </Label>
      <textarea
        id="notes"
        value={f.notes}
        onChange={e=>{
          const value = e.target.value;
          console.log('Notes field changed:', value);
          setF(p=>({...p,notes:value}));
          setErrors(p=>({...p,notes:""}));
        }}
        rows={3}
        className={`w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none ${errors.notes?"border-red-500":""}`}
        placeholder="Enter notes"
      />
      {errors.notes && <p className="text-xs text-red-500">{errors.notes}</p>}
    </div>
  </div>
);

export default function ClientManagement() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch]  = useState("");
  const [page,    setPage]    = useState(1);
  const ITEMS = 20;

  // View state
  const [viewMode, setViewMode] = useState("grid"); // "grid", "list"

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
  const [errors,     setErrors]     = useState({});

  const load = async () => {
    setLoading(true);
    try { 
      const data = await clientsAPI.getAll();
      console.log("Client data structure:", data[0]); // Debug first client
      setClients(data); 
    }
    catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setLoading(false); }
  };

  // Export Function
  const exportToCSV = () => {
    const headers = ["Name", "Company", "Email", "Phone", "Address", "Notes"];
    const csvData = clients.map(client => [
      client.name || "",
      client.company || "",
      client.email || "",
      client.phone || "",
      client.address || "",
      client.notes || ""
    ]);
    
    const csvContent = [
      headers.join(","),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `clients_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({ title: "Export Successful", description: "Clients exported to CSV file." });
  };

  useEffect(() => { load(); }, []);

  const filtered = clients.filter(c => {
    const q = search.toLowerCase();
    return !q || (c.name||"").toLowerCase().includes(q) || (c.company||"").toLowerCase().includes(q) || (c.email||"").toLowerCase().includes(q);
  });
  const total = Math.ceil(filtered.length / ITEMS);
  const paged = filtered.slice((page-1)*ITEMS, page*ITEMS);

  const validate = (f) => {
    const e = {};
    if (!f.name?.trim())  e.name  = "Client name is required";
    if (!f.email?.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Valid email required";
    if (!f.phone?.trim()) e.phone = "Phone is required";
    else if (!/^\d{0,10}$/.test(f.phone.replace(/\D/g,""))) e.phone = "Enter maximum 10 digits";
    if (!f.address?.trim()) e.address = "Address is required";
    if (!f.notes?.trim()) e.notes = "Notes are required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    if (!validate(form)) return;
    setSaving(true);
    try {
      console.log("Form data being sent:", form);
      await clientsAPI.create(form);
      toast({ title: "✅ Client Added" });
      setSheetOpen(false); setForm(EMPTY); setErrors({});
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!validate(editForm)) return;
    setSaving(true);
    try {
      await clientsAPI.update(selected._id, editForm);
      toast({ title: "✅ Client Updated" ,
                        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }

      });
      setEditOpen(false); setSelected(null); setErrors({});
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await clientsAPI.delete(selected._id);
      toast({ title: "✅ Client Deleted" });
      setDeleteOpen(false); setSelected(null);
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const openCreate = () => {
    setForm(EMPTY);
    setErrors({});
    setSheetMode("create");
    setSheetOpen(true);
  };

  const openEdit = (c) => {
    setSelected(c);
    setEditForm({ name:c.name||"", company:c.company||"", email:c.email||"", phone:c.phone||"", address:c.address||"", notes:c.notes||"" });
    setErrors({}); setSheetMode("edit"); setSheetOpen(true);
  };

  const openView = (c) => {
    setSelected(c);
    setSheetMode("view");
    setSheetOpen(true);
  };

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <Breadcrumb><BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Client Management</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList></Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Client Management</h1>
            </div>
            <div className="flex sm:justify-end">
              <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-1"/>Add Client
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex flex-wrap items-center justify-between">
            <div className="relative max-w-sm w-full flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
              <Input placeholder="Search clients…" className="pl-8 h-9 text-sm w-full" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline">
                    {viewMode === "grid" ? <Grid className="h-4 w-4 mr-1" /> : <List className="h-4 w-4 mr-1" />}
                    {viewMode === "grid" ? "Grid" : "List"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setViewMode("grid")}>
                    <Grid className="h-4 w-4 mr-2" /> Grid View
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setViewMode("list")}>
                    <List className="h-4 w-4 mr-2" /> List View
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Button size="sm" variant="outline" onClick={exportToCSV}>
                <Download className="h-4 w-4 mr-1" /> Export
              </Button>
              
              <Button size="sm" variant="outline" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading?"animate-spin":""}`}/>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          {/* Grid View */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {loading && <div className="col-span-full text-center py-8 text-muted-foreground">Loading...</div>}
              {!loading && paged.length===0 && <div className="col-span-full text-center py-8 text-muted-foreground">No clients found.</div>}
              {!loading && paged.map(c => (
                <Card key={c._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{c.name}</h3>
                          <p className="text-xs text-muted-foreground">{c.company}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-medium">⭐</div>
                        </div>
                      </div>
                      
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Email:</span>
                          <span className="truncate">{c.email}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Phone:</span>
                          <span className="truncate">{c.phone || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Address:</span>
                          <span className="truncate">{c.address || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Notes:</span>
                          <span className="truncate">{c.notes || 'N/A'}</span>
                        </div>
                      </div>
                      
                      <div className="flex justify-end pt-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={()=>openView(c)}>
                              <Eye className="h-4 w-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>openEdit(c)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>{setSelected(c);setDeleteOpen(true);}} className="text-red-600">
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === "list" && (
            <div className="space-y-3">
              {/* Table Headers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3 text-sm font-bold text-muted-foreground border-b pb-2">
                <div>Name</div>
                <div>Company</div>
                <div>Email</div>
                <div>Phone</div>
                <div>Address</div>
                <div>Notes</div>
                <div>Actions</div>
              </div>
              
              {loading && <div className="text-center py-8 text-muted-foreground">Loading...</div>}
              {!loading && paged.length===0 && <div className="text-center py-8 text-muted-foreground">No clients found.</div>}
              {!loading && paged.map(c => (
                <Card key={c._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3 text-xs">
                      <div className="font-medium truncate">{c.name || "N/A"}</div>
                      <div className="truncate">{c.company || "N/A"}</div>
                      <div className="truncate">{c.email}</div>
                      <div className="truncate">{c.phone || 'N/A'}</div>
                      <div className="truncate">{c.address || 'N/A'}</div>
                      <div className="truncate">{c.notes || 'N/A'}</div>
                      <div className="flex justify-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                              <MoreHorizontal className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={()=>openView(c)}>
                              <Eye className="h-3 w-3 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>openEdit(c)}>
                              <Edit className="h-3 w-3 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>{setSelected(c);setDeleteOpen(true);}} className="text-red-600">
                              <Trash2 className="h-3 w-3 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
          <DialogHeader><DialogTitle>Add New Client</DialogTitle></DialogHeader>
          <div className="py-2">
            <ClientForm f={form} setF={setForm} errors={errors} setErrors={setErrors}/>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding…":"Add Client"}</Button>
            <Button variant="outline" onClick={()=>setCreateOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md max-h-[70vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Client</DialogTitle></DialogHeader>
          <div className="py-2">
            <ClientForm f={editForm} setF={setEditForm} errors={errors} setErrors={setErrors}/>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleUpdate} disabled={saving} className="flex-1">{saving?"Updating…":"Update"}</Button>
            <Button variant="outline" onClick={()=>setEditOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Client Details</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-3 py-2">
              {[
                ["Name",selected.name],
                ["Company",selected.company||"—"],
                ["Email",selected.email],
                ["Phone",selected.phone||"—"],
                ["Address",selected.address||"—"],
                ["Notes",selected.notes||"—"]
              ].map(([l,v])=>(
                <div key={l}>
                  <Label className="text-xs text-muted-foreground">{l}</Label>
                  <p className="text-sm font-medium bg-muted/50 px-3 py-2 rounded mt-1">{v}</p>
                </div>
              ))}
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
        <div className="flex flex-col h-[100vh] max-h-[100vh]" style={{overflow:"scroll"}}>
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
                {sheetMode === "create" && "Add New Client"}
                {sheetMode === "edit" && "Edit Client"}
                {sheetMode === "view" && "Client Details"}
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
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col ">
            <div className={`p-3 sm:p-4 ${sheetMode === "view" ? "flex-1 overflow-y-auto" : ""}`}>
              {sheetMode === "create" && (
                <div>
                  <ClientForm f={form} setF={setForm} errors={errors} setErrors={setErrors}/>
                </div>
              )}

              {sheetMode === "edit" && (
                <div>
                  <ClientForm f={editForm} setF={setEditForm} errors={errors} setErrors={setErrors}/>
                </div>
              )}
              
              {sheetMode === "view" && selected && (
                <div className="py-2">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Client Name</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.name}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Company</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.company || "N/A"}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Email</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.email}</div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">Phone</Label>
                        <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.phone || "N/A"}</div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Address</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm">{selected.address || "N/A"}</div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Notes</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm min-h-[60px]">{selected.notes || "N/A"}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              {sheetMode === "create" && (
                <div className="flex gap-2">
                  <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding...":"Add Client"}</Button>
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

      {/* Delete */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="h-5 w-5"/>Delete Client</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Delete <strong>{selected?.name}</strong>? This cannot be undone.</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving?"Deleting...":"Delete"}</Button>
            <Button variant="outline" onClick={()=>setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}