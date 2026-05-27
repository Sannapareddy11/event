import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, Plus, MoreHorizontal, Eye, Edit, Trash2, ChevronLeft, ChevronRight, RefreshCw, Grid, List, Download, Filter, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { vendorAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

const EMPTY = { 
  name:"", 
  email:"", 
  phone:"", 
  serviceType:"", 
  address:"", 
  rating:""
};

// ✅ Moved OUTSIDE VendorManagement to prevent remount on every render
const VendorForm = ({ f, setF, errors, setErrors }) => (
  <div className="space-y-6">
    {[["name","Vendor Name",true],["email","Email",true],["phone","Phone",true],["address","Address",true]].map(([n,l,r])=>(
      <div key={n} className="relative">
        <Input
          id={n}
          value={f[n]}
          onChange={e=>{
            const value = n === "phone"
              ? e.target.value.replace(/\D/g, "").slice(0, 10)
              : e.target.value;
            setF(p=>({...p,[n]:value}));
            setErrors(p=>({...p,[n]:""}));
          }}
          className={`peer h-12 pt-4 ${errors[n]?"border-red-500":"border-gray-300 dark:border-gray-600"} focus:border-blue-500 dark:focus:border-blue-400`}
          placeholder=" "
        />
        <Label 
          htmlFor={n} 
          className={`absolute left-3 transition-all duration-200 pointer-events-none
            ${f[n] ? "text-xs text-blue-500 dark:text-blue-400 -translate-y-2 top-2" : "text-sm text-gray-500 dark:text-gray-400 top-3.5"}
            peer-focus:text-xs peer-focus:text-blue-500 dark:peer-focus:text-blue-400 peer-focus:-translate-y-2 peer-focus:top-2`}
        >
          {l}{r&&<span className="text-red-500"> *</span>}
        </Label>
        {errors[n] && <p className="text-xs text-red-500 mt-1">{errors[n]}</p>}
      </div>
    ))}
    <div className="relative">
      <Input
        id="serviceType"
        value={f.serviceType}
        onChange={e => {
          setF(p => ({ ...p, serviceType: e.target.value }));
          setErrors(p => ({ ...p, serviceType: "" }));
        }}
        className={`peer h-12 pt-4 ${errors.serviceType ? "border-red-500" : "border-gray-300 dark:border-gray-600"} focus:border-blue-500 dark:focus:border-blue-400`}
        placeholder=" "
      />
      <Label 
        htmlFor="serviceType" 
        className={`absolute left-3 transition-all duration-200 pointer-events-none
          ${f.serviceType ? "text-xs text-blue-500 dark:text-blue-400 -translate-y-2 top-2" : "text-sm text-gray-500 dark:text-gray-400 top-3.5"}
          peer-focus:text-xs peer-focus:text-blue-500 dark:peer-focus:text-blue-400 peer-focus:-translate-y-2 peer-focus:top-2`}
      >
        Service Type <span className="text-red-500">*</span>
      </Label>
      {errors.serviceType && <p className="text-xs text-red-500 mt-1">{errors.serviceType}</p>}
    </div>
    <div className="relative">
      <Input
        id="rating"
        type="number"
        step="0.1"
        min="0"
        max="5"
        value={f.rating}
        onChange={e=>setF(p=>({...p,rating:e.target.value}))}
        className="peer h-12 pt-4 border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400"
        placeholder=" "
      />
      <Label 
        htmlFor="rating" 
        className={`absolute left-3 transition-all duration-200 pointer-events-none
          ${f.rating ? "text-xs text-blue-500 dark:text-blue-400 -translate-y-2 top-2" : "text-sm text-gray-500 dark:text-gray-400 top-3.5"}
          peer-focus:text-xs peer-focus:text-blue-500 dark:peer-focus:text-blue-400 peer-focus:-translate-y-2 peer-focus:top-2`}
      >
        Rating (0–5)
      </Label>
    </div>
  </div>
);

export default function VendorManagement() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch]   = useState("");
  const [page, setPage]       = useState(1);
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
    try { setVendors(await vendorAPI.getAll()); }
    catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setLoading(false); }
  };

  // Export Function
  const exportToCSV = () => {
    const headers = ["Name", "Email", "Phone", "Service Type", "Address", "Rating"];
    const csvData = vendors.map(vendor => [
      vendor.name || "",
      vendor.email || "",
      vendor.phone || "",
      vendor.serviceType || "",
      vendor.address || "",
      vendor.rating || ""
    ]);
    
    const csvContent = [
      headers.join(","),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `vendors_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({ title: "Export Successful", description: "Vendors exported to CSV file." });
  };

  useEffect(() => { load(); }, []);

  const filtered = vendors.filter(v => {
    const q = search.toLowerCase();
    return !q || (v.name||"").toLowerCase().includes(q) || (v.email||"").toLowerCase().includes(q) || (v.serviceType||"").toLowerCase().includes(q);
  });
  const total = Math.ceil(filtered.length / ITEMS);
  const paged = filtered.slice((page-1)*ITEMS, page*ITEMS);

  // Debug pagination

  const validate = (f) => {
    const e = {};
    if (!f.name?.trim())  e.name  = "Vendor name is required";
    if (!f.email?.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Valid email required";
    if (!f.phone?.trim())       e.phone       = "Phone is required";
    else if (!/^\d{0,10}$/.test(f.phone.replace(/\D/g,""))) e.phone = "Enter maximum 10 digits";
    if (!f.serviceType)         e.serviceType = "Service type required";
    if (!f.address?.trim())     e.address     = "Address is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    if (!validate(form)) return;
    setSaving(true);
    try {
      await vendorAPI.register({ 
        name:form.name, 
        email:form.email, 
        phone:form.phone, 
        serviceType:form.serviceType, 
        address:form.address, 
        rating:Number(form.rating)||0
      });
      toast({ title: "✅ Vendor Added" });
      setSheetOpen(false); setForm(EMPTY); setErrors({});
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!validate(editForm)) return;
    setSaving(true);
    try {
      const { usersAPI } = await import("@/lib/api");
      await usersAPI.update(selected._id, { 
        name: editForm.name, 
        email: editForm.email, 
        serviceType: editForm.serviceType,
        rating: Number(editForm.rating) || 0,
        company: {
          name: editForm.name,
          address: editForm.address,
          phone: editForm.phone
        }
      });
      toast({ 
        title: "✅ Vendor Updated",
        className: "text-sm text-center",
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
      await vendorAPI.delete(selected._id);
      toast({ title: "✅ Vendor Deleted" });
      setDeleteOpen(false); setSelected(null);
      await load();
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const openEdit = (v) => {
    setSelected(v);
    setEditForm({ 
      name:v.name||"", 
      email:v.email||"", 
      phone:v.company?.phone||v.phone||"", 
      serviceType:v.serviceType||"", 
      address:v.company?.address||v.address||"", 
      rating:v.rating||""
    });
    setErrors({}); setSheetMode("edit"); setSheetOpen(true);
  };

  const openView = (v) => {
    setSelected(v);
    setSheetMode("view"); setSheetOpen(true);
  };

  const openCreate = () => {
    setForm(EMPTY); setErrors({}); setSheetMode("create"); setSheetOpen(true);
  };

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb><BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Vendor Management</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList></Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Vendor Management</h1>
            </div>
            <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-1"/>Add Vendor
            </Button>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between">
              <div className="relative max-w-sm w-full flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
                <Input placeholder="Search vendors..." className="pl-8 h-9 text-sm w-full" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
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
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          {/* Grid View */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {loading && <div className="col-span-full text-center py-8 text-muted-foreground">Loading...</div>}
              {!loading && paged.length===0 && <div className="col-span-full text-center py-8 text-muted-foreground">No vendors found.</div>}
              {!loading && paged.map(v => (
                <Card key={v._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{v.name}</h3>
                          <p className="text-xs text-muted-foreground">{v.serviceType}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-medium"> {v.rating||"-"}</div>
                        </div>
                      </div>
                      
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Email:</span>
                          <span className="truncate">{v.email}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Phone:</span>
                          <span className="truncate">{v.company?.phone||v.phone||'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Location:</span>
                          <span className="truncate">{v.company?.address||v.location||'N/A'}</span>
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
                            <DropdownMenuItem onClick={()=>openView(v)}>
                              <Eye className="h-4 w-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>openEdit(v)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>{setSelected(v);setDeleteOpen(true);}} className="text-red-600">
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
            <div className="space-y-4">
              {/* Table Headers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3 text-sm font-bold text-muted-foreground border-b pb-2">
                <div>Vendor Name</div>
                <div>Email</div>
                <div>Phone</div>
                <div>Address</div>
                <div>Service Type</div>
                <div>Rating</div>
                <div>Actions</div>
              </div>
              
              {loading && <div className="text-center py-8 text-muted-foreground">Loading...</div>}
              {!loading && paged.length===0 && <div className="text-center py-8 text-muted-foreground">No vendors found.</div>}
              {!loading && paged.map(v => (
                <Card key={v._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3 text-xs">
                      <div className="font-medium truncate">{v.name || "N/A"}</div>
                      <div className="truncate">{v.email}</div>
                      <div className="truncate">{v.company?.phone||v.phone||'N/A'}</div>
                      <div className="truncate">{v.company?.address||v.location||'N/A'}</div>
                      <div>
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
                          {v.serviceType || "N/A"}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-muted-foreground"> {v.rating||"-"}</div>
                      <div className="flex justify-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                              <MoreHorizontal className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={()=>openView(v)}>
                              <Eye className="h-3 w-3 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>openEdit(v)}>
                              <Edit className="h-3 w-3 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={()=>{setSelected(v);setDeleteOpen(true);}} className="text-red-600">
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
                <Button variant="outline" size="sm" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="h-8 w-8 p-0">
                  <ChevronLeft className="h-4 w-4"/>
                </Button>
                {Array.from({length:Math.min(total,4)},(_,i)=>i+1).map(n=>(
                  <Button key={n} variant={page===n?"default":"outline"} size="sm" className="min-w-[32px] h-8 w-8 p-0 text-xs" onClick={()=>setPage(n)}>{n}</Button>
                ))}
                <Button variant="outline" size="sm" onClick={()=>setPage(p=>Math.min(total,p+1))} disabled={page===total} className="h-8 w-8 p-0">
                  <ChevronRight className="h-4 w-4"/>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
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
                {sheetMode === "create" && "Add New Vendor"}
                {sheetMode === "edit" && "Edit Vendor"}
                {sheetMode === "view" && "Vendor Details"}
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
                  <VendorForm f={form} setF={setForm} errors={errors} setErrors={setErrors}/>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="py-2">
                  <VendorForm f={editForm} setF={setEditForm} errors={errors} setErrors={setErrors}/>
                </div>
              )}
              
              {sheetMode === "view" && selected && (
                <div className="py-2">
                  <div className="space-y-4">
                    {[["Name",selected.name],["Email",selected.email],["Phone",selected.company?.phone||selected.phone||"—"],["Service Type",selected.serviceType||"—"],["Address",selected.company?.address||selected.address||"—"],["Rating",selected.rating?`⭐ ${selected.rating}`:"—"]].map(([l,v])=>(
                      <div key={l}>
                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">{l}</Label>
                        <p className="text-sm font-medium bg-muted/50 px-3 py-2 rounded mt-1">{v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="p-3 sm:p-4 border-t bg-white dark:bg-background shadow-sm">
              {sheetMode === "create" && (
                <div className="flex gap-2">
                  <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Adding…":"Add Vendor"}</Button>
                  <Button variant="outline" onClick={()=>setSheetOpen(false)} className="flex-1">Cancel</Button>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="flex gap-2">
                  <Button onClick={handleUpdate} disabled={saving} className="flex-1">{saving?"Updating…":"Update"}</Button>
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

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="h-5 w-5"/>Delete Vendor</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Delete <strong>{selected?.name}</strong>?</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving?"Deleting…":"Delete"}</Button>
            <Button variant="outline" onClick={()=>setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}