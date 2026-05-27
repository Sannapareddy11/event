import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { adminAPI, usersAPI, revenueAPI, subscriptionAPI } from "@/lib/api";
import {
  Search, Plus, MoreHorizontal, X, Eye, Edit, Trash2,
  ChevronLeft, ChevronRight, Grid, List, Download, Filter,
  RefreshCw, Settings,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const EMPTY_FORM = {
  name: "", ownerName: "", email: "", phone: "",
  plan: "", status: "active", password: "", role: "admin",
  type: "individual", company: { name: "", phone: "" },
};

export default function TenantManagement() {
  const [tenants, setTenants]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [saving, setSaving]             = useState(false);

  // ── Modal state (single modal, mode = "add" | "edit" | "view" | null) ──
  const [modalMode, setModalMode]       = useState(null);
  const [activeTenant, setActiveTenant] = useState(null);

  const [formData, setFormData]         = useState(EMPTY_FORM);
  const [formErrors, setFormErrors]     = useState({});

  // ── Search & pagination ──
  const [searchTerm, setSearchTerm]     = useState("");
  const [currentPage, setCurrentPage]   = useState(1);
  const ITEMS_PER_PAGE = 10;

  // ── Filters ──
  const [typeFilter, setTypeFilter]     = useState("all");
  const [planFilter, setPlanFilter]     = useState("all");

  // ── Plans for dropdown ──
  const [availablePlans, setAvailablePlans] = useState([]);

  // View and additional functionality
  const [viewMode, setViewMode] = useState("table"); // "table" | "grid"
  const [showFilters, setShowFilters] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => { fetchAdmins(); fetchAvailablePlans(); }, []);

  // Refetch data when filters change
  useEffect(() => {
    if (typeFilter !== 'all' || planFilter !== 'all' || searchTerm) {
      fetchAdmins();
    }
  }, [typeFilter, planFilter, searchTerm]);

  // ── Data fetching ──────────────────────────────────────────────────────
  const fetchAvailablePlans = async () => {
    try {
      const plans = await subscriptionAPI.getPlans();
      setAvailablePlans(plans || []);
      return plans || [];
    } catch (_) { 
      return []; 
    }
  };

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      // Build query parameters for server-side filtering
      const params = new URLSearchParams();
      params.append('role', 'admin');
      
      if (typeFilter !== 'all') {
        params.append('type', typeFilter);
      }
      
      if (planFilter !== 'all') {
        params.append('plan', planFilter);
      }
      
      if (searchTerm) {
        params.append('search', searchTerm);
      }
      
      const url = `/api/users?${params.toString()}`;
      const response = await fetch(`http://localhost:5000${url}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setTenants(data || []);
      } else {
        throw new Error('Failed to fetch admins');
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch admin data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ── Validation ─────────────────────────────────────────────────────────
  const validate = (isNew) => {
    const errors = {};
    if (!formData.name?.trim() || formData.name.trim().length < 2)
      errors.name = "Admin name must be at least 2 characters";
    if (!formData.ownerName?.trim() || formData.ownerName.trim().length < 2)
      errors.ownerName = "Owner name must be at least 2 characters";
    if (!formData.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      errors.email = "Valid email is required";
    if (!formData.phone?.trim() || !/^\d{10}$/.test(formData.phone.replace(/\s/g, "")))
      errors.phone = "Phone must be exactly 10 digits";
    if (!formData.type)  errors.type   = "Type is required";
    if (!formData.plan)  errors.plan   = "Plan is required";
    if (!formData.status) errors.status = "Status is required";
    if (isNew) {
      if (!formData.password?.trim() || formData.password.trim().length < 6)
        errors.password = "Password must be at least 6 characters";
    }
    return errors;
  };

  // ── Open modals ─────────────────────────────────────────────────────────
  const openAdd = async () => {
    const plans = await fetchAvailablePlans();
    setActiveTenant(null);
    setFormErrors({});
    setFormData({ ...EMPTY_FORM, plan: plans[0]?.name?.toLowerCase() || "" });
    setModalMode("add");
  };

  const openEdit = (tenant) => {
    setActiveTenant(tenant);
    setFormErrors({});
    setFormData({
      name:      tenant.name      || "",
      ownerName: tenant.ownerName || "",
      email:     tenant.email     || "",
      phone:     tenant.phone     || tenant.company?.phone || "",
      plan:      tenant.plan      || "",
      status:    tenant.status    || "active",
      password:  "",
      role:      tenant.role      || "admin",
      type:      tenant.type      || "individual",
      company:   tenant.company   || { name: "", phone: "" },
    });
    setModalMode("edit");
  };

  const openView = (tenant) => {
    setActiveTenant(tenant);
    setModalMode("view");
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveTenant(null);
    setFormErrors({});
    setFormData(EMPTY_FORM);
  };

  // ── handleChange ────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) setFormErrors(prev => ({ ...prev, [name]: "" }));
  };

  // ── CREATE ──────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(true);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    try {
      setSaving(true);
      const adminData = {
        name:      formData.name,
        email:     formData.email,
        password:  formData.password,
        role:      formData.role || "admin",
        phone:     formData.phone,
        type:      formData.type,
        ownerName: formData.ownerName,
        plan:      formData.plan,
        status:    formData.status,
        company: {
          name:  formData.type === "company" ? formData.name : formData.ownerName,
          phone: formData.phone,
        },
      };

      const newAdmin = await adminAPI.createAdmin(adminData);

      // Assign subscription plan
      try {
        const plans = await subscriptionAPI.getPlans();
        const planToAssign = plans.find(
          p => p.name.toLowerCase() === formData.plan.toLowerCase()
        );
        if (planToAssign) {
          await subscriptionAPI.assignPlan({
            vendorId: newAdmin._id || newAdmin.id,
            planId:   planToAssign._id,
          });
        }
      } catch (_) {}

      // Initial revenue record
      try {
        await revenueAPI.create({
          vendor: newAdmin._id || newAdmin.id,
          amount: 0,
          description: `Initial revenue record for ${newAdmin.name}`,
          type: "invoice", status: "pending", currency: "INR",
        });
      } catch (_) {}

      await fetchAdmins();
      toast({ 
  title: "✅ Admin Added", 
  description: `"${newAdmin.name}" added successfully.`,
  className: "text-white text-xs",
  style: { backgroundColor: "rgb(23 107 105)" }
});
      closeModal();
    } catch (error) {
      toast({ title: "Error", description: error.message || "Failed to create admin", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ── UPDATE ──────────────────────────────────────────────────────────────
  const handleUpdate = async (e) => {
    e.preventDefault();
    const errors = validate(false);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    if (!activeTenant) return;

    try {
      setSaving(true);
      await usersAPI.update(activeTenant._id || activeTenant.id, {
        name:      formData.name,
        email:     formData.email,
        phone:     formData.phone,
        role:      formData.role || "admin",
        status:    formData.status,
        type:      formData.type,
        ownerName: formData.ownerName,
        plan:      formData.plan?.trim(),   // ← trim here too
      });

      // Update plan subscription if changed
      if (formData.plan?.trim() !== activeTenant.plan?.trim()) {
        try {
          const plans = await subscriptionAPI.getPlans();
          const planToAssign = plans.find(
            p => p.name.toLowerCase().trim() === formData.plan.toLowerCase().trim()
          );
          if (planToAssign) {
            await subscriptionAPI.assignPlan({
              vendorId: activeTenant._id || activeTenant.id,
              planId:   planToAssign._id,
            });
          }
        } catch (_) {}
      }

      await fetchAdmins();   // ← re-fetch full list, no stale merge
      toast({ 
  title: "✅ Admin Updated", 
  description: `"${formData.name}" updated successfully.`,
  className: "text-white text-xs",
  style: { backgroundColor: "rgb(23 107 105)" }
});
      closeModal();
    } catch (error) {
      toast({ title: "Update Failed", description: error.message || "Failed to update admin", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ── DELETE ──────────────────────────────────────────────────────────────
  const handleDelete = async (tenant) => {
    if (!window.confirm(`Are you sure you want to delete admin "${tenant.name}"?`)) return;
    try {
      setLoading(true);
      await usersAPI.delete(tenant._id || tenant.id);
      setTenants(prev => prev.filter(t => (t._id || t.id) !== (tenant._id || tenant.id)));
      toast({ 
  title: "✅ Admin Deleted", 
  description: `"${tenant.name}" deleted successfully.`,
  className: "text-white text-xs",
  style: { backgroundColor: "rgb(23 107 105)" }
});
    } catch (error) {
      toast({ title: "Error", description: error.message || "Failed to delete admin", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Additional functionality
  const handleViewToggle = () => {
    setViewMode(prev => prev === "table" ? "grid" : "table");
  };

  const handleExport = async () => {
  try {
    // Build query parameters for server-side filtering
    const params = new URLSearchParams();
    params.append('role', 'admin');
    
    if (typeFilter !== 'all') {
      params.append('type', typeFilter);
    }
    
    if (planFilter !== 'all') {
      params.append('plan', planFilter);
    }
    
    if (searchTerm) {
      params.append('search', searchTerm);
    }
    
    const url = `/api/users?${params.toString()}`;
    const response = await fetch(`http://localhost:5000${url}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      const exportData = data.map(tenant => ({
        Name: tenant.name || "",
        "Owner Name": tenant.ownerName || "",
        Email: tenant.email || "",
        Phone: tenant.phone || "",
        Type: tenant.type || "",
        Plan: tenant.plan || "",
        Status: tenant.status || "",
        "Company Name": tenant.company?.name || "",
        "Company Phone": tenant.company?.phone || "",
      }));

      const csv = [
        Object.keys(exportData[0] || {}).join(","),
        ...exportData.map(row => Object.values(row).map(val => `"${val}"`).join(","))
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tenants_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({ 
  title: "Export Successful", 
  description: `Exported ${exportData.length} tenant(s) to CSV`,
  className: "text-white text-xs",
  style: { backgroundColor: "rgb(23 107 105)" }
});
    } else {
      throw new Error('Failed to fetch data for export');
    }
  } catch (error) {
    toast({ title: "Export Failed", description: error.message || "Failed to export data", variant: "destructive" });
  }
};

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchAdmins();
      toast({ 
  title: "Refreshed", 
  description: "Data refreshed successfully",
  className: "text-white text-xs",
  style: { backgroundColor: "rgb(23 107 105)" }
});
    } catch (error) {
      toast({ title: "Error", description: "Failed to refresh data", variant: "destructive" });
    } finally {
      setIsRefreshing(false);
    }
  };

  const toggleFilters = () => {
    setShowFilters(prev => !prev);
  };

  // Pagination only (filtering is now server-side)
  const filteredTenants = tenants;

  const totalPages      = Math.ceil(filteredTenants.length / ITEMS_PER_PAGE);
  const indexOfFirst    = (currentPage - 1) * ITEMS_PER_PAGE;
  const indexOfLast     = indexOfFirst + ITEMS_PER_PAGE;
  const paginatedTenants = filteredTenants.slice(indexOfFirst, indexOfLast);

  const handleSearchChange = (value) => { setSearchTerm(value); setCurrentPage(1); };

  const handleTypeFilterChange = (value) => { setTypeFilter(value); setCurrentPage(1); };

  const handlePlanFilterChange = (value) => { setPlanFilter(value); setCurrentPage(1); };

  // ── Shared form fields JSX ──────────────────────────────────────────────
  const renderFormFields = (isNew) => (
    <div className="space-y-6">
      {/* First Row: Admin Name and Type */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Admin Name */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Admin Name <span className="text-red-500">*</span></label>
          <Input name="name" value={formData.name} onChange={handleChange}
            placeholder="Enter admin name"
            className={formErrors.name ? "border-red-500" : ""} />
          {formErrors.name && <p className="text-red-500 text-xs">{formErrors.name}</p>}
        </div>

        {/* Type */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Type <span className="text-red-500">*</span></label>
          <select name="type" value={formData.type} onChange={handleChange}
            className={`w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${formErrors.type ? "border-red-500" : ""}`}>
            <option value="slectplan">Select Plan</option>
            <option value="company">Company</option>
            <option value="individual">Individual</option>
          </select>
          {formErrors.type && <p className="text-red-500 text-xs">{formErrors.type}</p>}
        </div>
      </div>

      {/* Second Row: Owner Name and Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Owner Name */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Owner Name <span className="text-red-500">*</span></label>
          <Input name="ownerName" value={formData.ownerName} onChange={handleChange}
            placeholder="Enter owner name"
            className={formErrors.ownerName ? "border-red-500" : ""} />
          {formErrors.ownerName && <p className="text-red-500 text-xs">{formErrors.ownerName}</p>}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Email <span className="text-red-500">*</span></label>
          <Input name="email" type="email" value={formData.email} onChange={handleChange}
            placeholder="Enter email address"
            className={formErrors.email ? "border-red-500" : ""} />
          {formErrors.email && <p className="text-red-500 text-xs">{formErrors.email}</p>}
        </div>
      </div>

      {/* Third Row: Phone and Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Phone */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Phone <span className="text-red-500">*</span></label>
          <Input name="phone" value={formData.phone} onChange={handleChange}
            placeholder="Enter 10-digit phone number" maxLength={10}
            onInput={(e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10); handleChange(e); }}
            className={formErrors.phone ? "border-red-500" : ""} />
          {formErrors.phone && <p className="text-red-500 text-xs">{formErrors.phone}</p>}
        </div>

        {/* Plan always fetched from backend */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Plan <span className="text-red-500">*</span></label>
          <select name="plan" value={formData.plan} onChange={handleChange}
            className={`w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${formErrors.plan ? "border-red-500" : ""}`}>
            <option value="">Select a plan</option>
            {availablePlans.length > 0
              ? availablePlans.map(p => (
                  <option key={p._id} value={p.name.toLowerCase().trim()}>{p.name}</option>
                ))
              : <option value="" disabled>No plans available create one first</option>
            }
          </select>
          {formErrors.plan && <p className="text-red-500 text-xs">{formErrors.plan}</p>}
        </div>
      </div>

      {/* Fourth Row: Status and Password (if new) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Status */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">Status <span className="text-red-500">*</span></label>
          <select name="status" value={formData.status} onChange={handleChange}
            className={`w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${formErrors.status ? "border-red-500" : ""}`}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending</option>
          </select>
          {formErrors.status && <p className="text-red-500 text-xs">{formErrors.status}</p>}
        </div>

        {/* Password only for Add */}
        {isNew && (
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Password <span className="text-red-500">*</span></label>
            <Input name="password" type="password" value={formData.password} onChange={handleChange}
              placeholder="Min 6 characters"
              className={formErrors.password ? "border-red-500" : ""} />
            {formErrors.password && <p className="text-red-500 text-xs">{formErrors.password}</p>}
          </div>
        )}
      </div>
    </div>
  );

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="w-full min-w-0 space-y-4">

      {/* Header */}
      <div className="rounded-lg border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Admin Management</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Admin Management</h1>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Button size="sm" variant="outline" onClick={toggleFilters} className="flex-1 sm:flex-none">
              <Filter className="h-4 w-4 mr-1" /> Filters
            </Button>
            <Button size="sm" variant="outline" onClick={handleViewToggle} className="flex-1 sm:flex-none">
              {viewMode === "table" ? <Grid className="h-4 w-4 mr-1" /> : <List className="h-4 w-4 mr-1" />}
              {viewMode === "table" ? "Grid" : "List"}
            </Button>
            <Button size="sm" variant="outline" onClick={handleRefresh} disabled={isRefreshing} className="flex-1 sm:flex-none">
              <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} /> 
              Refresh
            </Button>
            <Button size="sm" variant="outline" onClick={handleExport} className="flex-1 sm:flex-none">
              <Download className="h-4 w-4 mr-1" /> Export
            </Button>
            <Button size="sm" onClick={openAdd} className="flex-1 sm:flex-none">
              <Plus className="h-4 w-4 mr-1" /> Add Admin
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <Card className="w-full">
        <CardHeader className="pb-3 px-4">
          <div className="space-y-3">
            {/* Search and Filters Row */}
            <div className="flex flex-col lg:flex-row gap-3">
              {/* Search */}
              <div className="flex-1 max-w-xs">
                <Input placeholder="Search admins..." className="pl-8 h-9 text-sm w-full"
                  value={searchTerm} onChange={e => handleSearchChange(e.target.value)} />
              </div>
              
              {/* Conditional Filters */}
              {showFilters && (
                <>
                  {/* Type Filter */}
                  <div className="w-40">
                <select
                  value={typeFilter}
                  onChange={(e) => handleTypeFilterChange(e.target.value)}
                  className="w-full px-4 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">All Types</option>
                  <option value="company">Company</option>
                  <option value="individual">Individual</option>
                </select>
              </div>
              
              {/* Plan Filter */}
              <div className="w-40">
                <select
                  value={planFilter}
                  onChange={(e) => handlePlanFilterChange(e.target.value)}
                  className="w-full px-4 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">All Plans</option>
                  {availablePlans.length > 0 ? (
                    availablePlans.map(plan => (
                      <option key={plan._id} value={plan.name.toLowerCase()}>
                        {plan.name}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>No plans available</option>
                  )}
                </select>
              </div>
                </>
              )}
            </div>
            
            {/* Active Filters Display */}
            {(typeFilter !== 'all' || planFilter !== 'all' || searchTerm) && (
              <div className="flex flex-wrap gap-2 text-xs">
                {typeFilter !== 'all' && (
                  <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                    Type: {typeFilter === 'company' ? 'Company' : 'Individual'}
                  </span>
                )}
                {planFilter !== 'all' && (
                  <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 rounded-full">
                    Plan: {planFilter}
                  </span>
                )}
                {searchTerm && (
                  <span className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-800 rounded-full">
                    Search: {searchTerm}
                  </span>
                )}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-4">
          {viewMode === "table" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-card">
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">ID</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">Admin Name</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Type</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Email</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden lg:table-cell">Phone</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden xl:table-cell">Plan</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">Status</th>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground whitespace-nowrap hidden 2xl:table-cell">Created</th>
                  <th className="text-center py-2 px-3 font-medium text-muted-foreground whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className="text-center py-10 text-muted-foreground">Loading...</td></tr>
                ) : paginatedTenants.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-10 text-muted-foreground">
                    {searchTerm ? "No results found." : "No admins yet. Add your first admin."}
                  </td></tr>
                ) : paginatedTenants.map(t => (
                  <tr key={t._id || t.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-2 px-3 font-mono text-xs">{(t._id || t.id)?.slice(-6)}</td>
                    <td className="py-2 px-3 font-medium max-w-[120px] truncate" title={t.name}>{t.name}</td>
                    <td className="py-2 px-3 hidden sm:table-cell">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        t.type === 'company' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {t.type === 'company' ? 'Company' : 'Individual'}
                      </span>
                    </td>
                    <td className="py-2 px-3 hidden md:table-cell max-w-[200px] truncate">
                      <span className="text-blue-600 text-xs font-medium">{t.email}</span>
                    </td>
                    <td className="py-2 px-3 hidden lg:table-cell">{t.phone || t.company?.phone || "—"}</td>
                    <td className="py-2 px-3 hidden xl:table-cell capitalize">{t.plan || "—"}</td>
                    <td className="py-2 px-3"><StatusBadge status={t.status || "active"} /></td>
                    <td className="py-2 px-3 text-muted-foreground hidden 2xl:table-cell text-xs">
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openView(t)}>
                            <Eye className="h-4 w-4 mr-2" /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(t)}>
                            <Edit className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(t)} className="text-red-600">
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
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedTenants.map((tenant) => (
                <Card key={tenant._id || tenant.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{tenant.name}</h3>
                          <p className="text-xs text-muted-foreground">{tenant.type}</p>
                        </div>
                        <StatusBadge status={tenant.status} />
                      </div>
                      
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Email:</span>
                          <span className="truncate">{tenant.email}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Phone:</span>
                          <span className="truncate">{tenant.phone || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Plan:</span>
                          <span className="truncate">{tenant.plan || 'N/A'}</span>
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
                            <DropdownMenuItem onClick={() => openView(tenant)}>
                              <Eye className="h-4 w-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(tenant)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(tenant)} className="text-red-600">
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

          {/* Pagination */}
          {filteredTenants.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {indexOfFirst + 1}–{Math.min(indexOfLast, filteredTenants.length)} of {filteredTenants.length} admins
                {totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                {/* Smart pagination with limited page numbers */}
                {(() => {
                  const maxVisiblePages = 10;
                  let startPage = 1;
                  let endPage = totalPages;
                  
                  if (totalPages > maxVisiblePages) {
                    const halfVisible = Math.floor(maxVisiblePages / 2);
                    
                    if (currentPage <= halfVisible) {
                      startPage = 1;
                      endPage = maxVisiblePages;
                    } else if (currentPage >= totalPages - halfVisible) {
                      startPage = totalPages - maxVisiblePages + 1;
                      endPage = totalPages;
                    } else {
                      startPage = currentPage - halfVisible;
                      endPage = currentPage + halfVisible;
                    }
                  }
                  
                  const pages = [];
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(i);
                  }
                  
                  return pages.map(pageNum => (
                    <Button key={pageNum} variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm" className="h-8 w-8 p-0 text-xs"
                      onClick={() => setCurrentPage(pageNum)}>{pageNum}</Button>
                  ));
                })()}
                
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Single unified modal with half-canvas animation */}
      {(modalMode === "add" || modalMode === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/50 p-4 modal-backdrop " style={{margin:"0px"}}>
          <div className="bg-background shadow-2xl w-full max-w-2xl max-h-[100vh] overflow-y-auto transform transition-all duration-500 ease-in-out slide-in-from-right">
            <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-background z-10">
              <h2 className="text-lg font-semibold">
                {modalMode === "add" ? "Add New Admin" : `Edit Admin — ${activeTenant?.name}`}
              </h2>
              <Button variant="ghost" size="icon" onClick={closeModal} className="h-8 w-8">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={modalMode === "add" ? handleSubmit : handleUpdate} className="p-5 space-y-0">
              {renderFormFields(modalMode === "add")}
              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-5 mt-4 border-t">
                <Button type="button" variant="outline" onClick={closeModal} disabled={saving}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving
                    ? (modalMode === "add" ? "Creating..." : "Saving...")
                    : (modalMode === "add" ? "Add Admin" : "Update Admin")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW HALF CANVAS */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        modalMode === "view" ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[70vh] max-h-[70vh]">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
             
              <h2 className="text-lg sm:text-xl font-bold text-foreground">Admin Details</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setModalMode(null); setActiveTenant(null); }}
              className="h-8 w-8 sm:h-10 sm:w-10  rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
              {activeTenant && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={(activeTenant._id || activeTenant.id)?.slice(-8) || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Tenant ID
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.status || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Status
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.name || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Admin Name
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.ownerName || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Owner Name
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.type || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Type
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.plan || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Plan
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.email || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Email
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.phone || activeTenant.company?.phone || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Phone
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.usersCount?.toString() || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Users
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.eventsCount?.toString() || ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Events
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={activeTenant.createdAt ? new Date(activeTenant.createdAt).toLocaleDateString() : ''}
                        className="w-full px-3 py-2 pt-5 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-1 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none bg-white dark:bg-background px-1">
                        Created Date
                      </label>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-4 border-t mt-auto">
                <Button variant="outline" onClick={() => { setModalMode(null); setActiveTenant(null); }}>Close</Button>
                <Button onClick={() => { setModalMode(null); setActiveTenant(null); openEdit(activeTenant); }}>Edit Admin</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Backdrop overlay */}
      {modalMode === "view" && (
        <div 
          className="fixed inset-0 bg-black/50 z-[50] transition-opacity duration-700" style={{margin:"0px"}}
          onClick={() => { setModalMode(null); setActiveTenant(null); }}
        />
      )}
    </div>
  );
}