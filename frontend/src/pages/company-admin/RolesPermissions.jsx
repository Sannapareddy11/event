import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Shield, Plus, MoreHorizontal, Edit, Trash2, Users, Eye, RefreshCw, Crown } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { rolesAPI, usersAPI, staffAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ALL_PERMISSIONS = {
  EventManagement: "",
  Events:"",
  ClientManagement: "",
  AttendeeManagement: "",
  VendorManagement: "",
  TaskManagement: "",
  StaffManagement: "",
  RevenueManagement: "",
  Reports: "",
  RolesAndPermissions: "",
  FileManager: "",
  Notifications: "",
  Settings: "",
};

const COLOR_OPTIONS = ["blue","green","amber","red","purple","gray","teal","pink"];
const BADGE_COLORS = {
  blue:"bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800", 
  green:"bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
  amber:"bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800", 
  red:"bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
  purple:"bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800", 
  gray:"bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300",
  teal:"bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800", 
  pink:"bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800",
};

function RoleBadge({ color, label }) {
  const cls = BADGE_COLORS[color] || BADGE_COLORS.gray;
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cls}`}>{label}</span>;
}

const EMPTY_FORM = { name:"", description:"", permissions:[] };

// ── Outside component to prevent remount on every keystroke ──────────────────
function PermissionsGrid({ value, onChange }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
      {Object.entries(ALL_PERMISSIONS).map(([key, desc]) => (
        <div key={key} className="flex items-center justify-between p-2 rounded-lg border hover:bg-muted/50">
          <div className="min-w-0">
            <p className="text-sm font-medium capitalize">{key}</p>
            <p className="text-xs text-muted-foreground truncate">{desc}</p>
          </div>
          <Switch checked={value.includes(key)} onCheckedChange={() => onChange(key)} className="ml-2 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ── RoleForm as top-level component — prevents focus loss on every keystroke ──
function RoleForm({ form, setForm, errors, setErrors, togglePerm }) {
  return (
    <div className="space-y-4 py-2">
      <div>
        <Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Role Name <span className="text-red-500">*</span></Label>
        <Input value={form.name} onChange={e=>{setForm(p=>({...p,name:e.target.value}));setErrors(p=>({...p,name:""}));}} placeholder="e.g. Event Coordinator" className={errors.name?"border-red-400":""}/>
        {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
      </div>
      <div>
        <Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Description</Label>
        <Input value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="Brief description…"/>
      </div>
      <div>
        <Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">
          Permissions ({form.permissions.length} selected)
        </Label>
        <PermissionsGrid value={form.permissions} onChange={togglePerm}/>
      </div>
    </div>
  );
}

export default function RolesPermissions() {
  const [roles,       setRoles]       = useState([]);
  const [users,       setUsers]       = useState([]);
  const [staff,       setStaff]       = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [createOpen,  setCreateOpen]  = useState(false);
  const [editOpen,    setEditOpen]    = useState(false);
  const [viewOpen,    setViewOpen]    = useState(false);
  const [deleteOpen,  setDeleteOpen]  = useState(false);
  const [selected,    setSelected]    = useState(null);
  const [form,        setForm]        = useState(EMPTY_FORM);
  const [saving,      setSaving]      = useState(false);
  const [errors,      setErrors]      = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const [rr, ur, sr] = await Promise.allSettled([rolesAPI.getAll(), usersAPI.getAll(), staffAPI.getAll()]);
      setRoles(rr.status==="fulfilled" ? (Array.isArray(rr.value)?rr.value:[]) : []);
      setUsers(ur.status==="fulfilled" ? (Array.isArray(ur.value)?ur.value:[]) : []);
      setStaff(sr.status==="fulfilled" ? (Array.isArray(sr.value)?sr.value:[]) : []);
    } catch (e) { toast({title:"Error", description:e.message, variant:"destructive"}); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  // useCallback prevents RoleForm from getting new props on every render (fixes input focus loss)
  const togglePerm = useCallback((perm) => {
    setForm(p => ({
      ...p,
      permissions: p.permissions.includes(perm)
        ? p.permissions.filter(x => x !== perm)
        : [...p.permissions, perm],
    }));
  }, []);

  const setFormStable   = useCallback((v) => setForm(v),   []);
  const setErrorsStable = useCallback((v) => setErrors(v), []);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Role name is required";
    return e;
  };

  const handleCreate = async () => {
    const e = validate(); if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      await rolesAPI.create(form);
      toast({title:"✅ Role created"});
      setCreateOpen(false); setForm(EMPTY_FORM); setErrors({});
      await load();
    } catch (e) { toast({title:"Error", description:e.message, variant:"destructive"}); }
    finally { setSaving(false); }
  };

  const openEdit = (role) => {
    setSelected(role);
    setForm({ name:role.name, description:role.description||"", permissions:[...(role.permissions||[])] });
    setErrors({});
    setEditOpen(true);
  };

  const handleEdit = async () => {
    const e = validate(); if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      await rolesAPI.update(selected._id, form);
      toast({title:"✅ Role updated"});
      setEditOpen(false); await load();
    } catch (e) { toast({title:"Error", description:e.message, variant:"destructive"}); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await rolesAPI.delete(selected._id);
      toast({title:"✅ Role deleted"});
      setDeleteOpen(false); await load();
    } catch (e) { toast({title:"Error", description:e.message, variant:"destructive"}); }
    finally { setSaving(false); }
  };





  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>Roles & Permissions</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Roles & Permissions</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{roles.length} role{roles.length!==1?"s":""} configured</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className={`h-4 w-4 mr-1.5 ${loading?"animate-spin":""}`}/>Refresh</Button>
            <Button size="sm" onClick={()=>{setForm(EMPTY_FORM);setErrors({});setCreateOpen(true);}}><Plus className="h-4 w-4 mr-1.5"/>New Role</Button>
          </div>
        </div>
      </div>

      {/* Roles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3].map(i=><div key={i} className="rounded-xl border bg-card animate-pulse h-48"/>)}
        </div>
      ) : roles.length === 0 ? (
        <Card><CardContent className="py-16 text-center">
          <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-3"/>
          <p className="text-lg font-medium">No roles yet</p>
          <p className="text-sm text-muted-foreground mt-1">Create your first role to manage permissions</p>
          <Button className="mt-4" onClick={()=>{setForm(EMPTY_FORM);setErrors({});setCreateOpen(true);}}><Plus className="h-4 w-4 mr-2"/>Create Role</Button>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {roles.map(role => (
            <Card key={role._id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      {role.isSystem ? <Crown className="h-4 w-4 text-primary"/> : <Shield className="h-4 w-4 text-primary"/>}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <CardTitle className="text-base">{role.name}</CardTitle>
                      </div>
                      {role.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{role.description}</p>}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0"><MoreHorizontal className="h-4 w-4"/></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={()=>{setSelected(role);setViewOpen(true);}}><Eye className="h-4 w-4 mr-2"/>View Details</DropdownMenuItem>
                      {!role.isSystem && <>
                        <DropdownMenuItem onClick={()=>openEdit(role)}><Edit className="h-4 w-4 mr-2"/>Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600" onClick={()=>{setSelected(role);setDeleteOpen(true);}}><Trash2 className="h-4 w-4 mr-2"/>Delete</DropdownMenuItem>
                      </>}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Permissions ({(role.permissions||[]).length})</p>
                  <div className="flex flex-wrap gap-1">
                    {(role.permissions||[]).slice(0,6).map(p=>(
                      <span key={p} className="text-xs px-1.5 py-0.5 rounded bg-muted capitalize">{p}</span>
                    ))}
                    {(role.permissions||[]).length > 6 && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">+{(role.permissions||[]).length-6} more</span>
                    )}
                    {(role.permissions||[]).length === 0 && <span className="text-xs text-muted-foreground">No permissions assigned</span>}
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={()=>openEdit(role)} disabled={role.isSystem}>
                    <Edit className="h-3.5 w-3.5 mr-1"/>{role.isSystem?"Protected":"Edit"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Dialog open={createOpen} onOpenChange={o=>!o&&setCreateOpen(false)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><span className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center"><Plus className="h-4 w-4 text-primary-foreground"/></span>Create Role</DialogTitle></DialogHeader>
          <RoleForm form={form} setForm={setFormStable} errors={errors} setErrors={setErrorsStable} togglePerm={togglePerm}/>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleCreate} disabled={saving} className="flex-1">{saving?"Creating…":"Create Role"}</Button>
            <Button variant="outline" onClick={()=>setCreateOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={editOpen} onOpenChange={o=>!o&&setEditOpen(false)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Edit className="h-5 w-5 text-primary"/>Edit Role</DialogTitle></DialogHeader>
          <RoleForm form={form} setForm={setFormStable} errors={errors} setErrors={setErrorsStable} togglePerm={togglePerm}/>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleEdit} disabled={saving} className="flex-1">{saving?"Saving…":"Save Changes"}</Button>
            <Button variant="outline" onClick={()=>setEditOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Modal */}
      <Dialog open={viewOpen} onOpenChange={o=>!o&&setViewOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Eye className="h-5 w-5 text-primary"/>Role Details</DialogTitle></DialogHeader>
          {selected&&(
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  {selected.isSystem?<Crown className="h-6 w-6 text-primary"/>:<Shield className="h-6 w-6 text-primary"/>}
                </div>
                <div><h3 className="text-lg font-semibold">{selected.name}</h3></div>
              </div>
              {selected.description&&<p className="text-sm text-muted-foreground">{selected.description}</p>}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Permissions ({(selected.permissions||[]).length}/{Object.keys(ALL_PERMISSIONS).length})</p>
                <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto">
                  {Object.entries(ALL_PERMISSIONS).map(([key])=>(
                    <div key={key} className={`flex items-center gap-1.5 text-xs px-2 py-1.5 rounded ${(selected.permissions||[]).includes(key)?"bg-green-50 text-green-700":"bg-muted/50 text-muted-foreground"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${(selected.permissions||[]).includes(key)?"bg-green-500":"bg-muted-foreground/30"}`}/>
                      <span className="capitalize">{key}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={()=>setViewOpen(false)} className="w-full">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Modal */}
      <Dialog open={deleteOpen} onOpenChange={o=>!o&&setDeleteOpen(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="h-5 w-5"/>Delete Role</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Delete role <strong className="text-foreground">"{selected?.name}"</strong>? This cannot be undone.</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving?"Deleting…":"Delete"}</Button>
            <Button variant="outline" onClick={()=>setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
