import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { subscriptionAPI } from "@/lib/api";
import {
  Plus, Check, Crown, Users, TrendingUp, RefreshCw,
  Search, ChevronLeft, ChevronRight, BarChart2, Activity,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { formatINR } from "../../lib/utils";

const USERS_PER_PAGE = 20;

// Predefined features for quick selection
const PREDEFINED_FEATURES = [
  "Staff Management",
  "Task Management", 
  "Vendor Management",
  "Attendee Management",
  "Client Management",
  "Reports",
  "File Manager",
];

const formSchema = z.object({
  name:           z.string().min(1, "Plan name is required"),
  description:    z.string().optional(),
  price:          z.string().min(1, "Price is required").refine(v => !isNaN(parseInt(v)), { message: "Must be a number" }),
  duration:       z.string().min(1, "Duration is required"),
  userLimit:      z.string().min(1, "User limit is required").refine(v => !isNaN(parseInt(v)), { message: "Must be a number" }),
  eventLimit:     z.string().min(1, "Event limit is required").refine(v => !isNaN(parseInt(v)), { message: "Must be a number" }),
  storageLimitGB: z.string().min(1, "Storage limit is required").refine(v => !isNaN(parseInt(v)), { message: "Must be a number" }),
  features:       z.string().min(1, "Features are required"),
  status:         z.string().min(1, "Status is required"),
  targetRole:     z.string().optional(),
  // Module access restrictions
  allowStaffManagement: z.boolean().optional(),
  allowTaskManagement: z.boolean().optional(),
  allowVendorManagement: z.boolean().optional(),
  allowAttendeeManagement: z.boolean().optional(),
  allowClientManagement: z.boolean().optional(),
  allowReports: z.boolean().optional(),
  allowFileManager: z.boolean().optional(),
});

export default function SubscriptionPlans() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan]   = useState(null);
  const [isEditMode, setIsEditMode]     = useState(false);
  const [plans, setPlans]               = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab]       = useState("plans");
  const [selectedFeatures, setSelectedFeatures] = useState([]);

  const [stats, setStats] = useState({
    totalSubscriptions: 0, activeSubscriptions: 0,
    totalRevenue: 0, monthlyRevenue: 0,
  });

  const [planUsers, setPlanUsers]                   = useState({});
  const [usersLoading, setUsersLoading]             = useState(false);
  const [selectedPlanFilter, setSelectedPlanFilter] = useState("all");
  const [userSearch, setUserSearch]                 = useState("");
  const [usersPage, setUsersPage]                   = useState(1);

  useEffect(() => { fetchPlans(); fetchStats(); }, []);

  useEffect(() => {
    if (activeTab === "users") fetchPlanUsers();
  }, [activeTab]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const data = await subscriptionAPI.getPlans();
      setPlans(data || []);
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch subscription plans", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await subscriptionAPI.getStats();
      setStats(data || { totalSubscriptions: 0, activeSubscriptions: 0, totalRevenue: 0, monthlyRevenue: 0 });
    } catch (_) {}
  };

  const fetchPlanUsers = async () => {
    setUsersLoading(true);
    try {
      const data = await subscriptionAPI.getSubscribedUsers?.();
      if (data && data.length > 0) {
        const grouped = {};
        data.forEach(entry => {
          grouped[entry.planId] = { planName: entry.planName, users: entry.users || [] };
        });
        setPlanUsers(grouped);
      } else {
        setPlanUsers({});
      }
    } catch (_) {
      setPlanUsers({});
    } finally {
      setUsersLoading(false);
    }
  };

  const refreshAll = () => { fetchPlans(); fetchStats(); if (activeTab === "users") fetchPlanUsers(); };

  // Handle predefined feature selection
  const handleFeatureToggle = (feature) => {
    const newSelectedFeatures = selectedFeatures.includes(feature)
      ? selectedFeatures.filter(f => f !== feature)
      : [...selectedFeatures, feature];
    
    setSelectedFeatures(newSelectedFeatures);
    
    // Update the form features field
    const currentFeatures = form.getValues("features") || "";
    const featuresArray = currentFeatures ? currentFeatures.split(",").map(f => f.trim()).filter(Boolean) : [];
    
    if (newSelectedFeatures.includes(feature)) {
      // Add feature if not already present
      if (!featuresArray.includes(feature)) {
        featuresArray.push(feature);
      }
    } else {
      // Remove feature
      const index = featuresArray.indexOf(feature);
      if (index > -1) {
        featuresArray.splice(index, 1);
      }
    }
    
    form.setValue("features", featuresArray.join(", "));
  };

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "", description: "", price: "", duration: "monthly", userLimit: "",
      eventLimit: "", storageLimitGB: "", features: "", status: "active",
      targetRole: "both",
      // Module access restrictions defaults
      allowStaffManagement: false,
      allowTaskManagement: false,
      allowVendorManagement: false,
      allowAttendeeManagement: false,
      allowClientManagement: false,
      allowReports: false,
      allowFileManager: false,
    },
  });

  const onSubmit = async (values) => {
    try {
      setSaving(true);   // ← use saving, NOT loading

      const parsed = {
        name:           values.name,
        description:    values.description || "",
        targetRole:     values.targetRole || "both",
        price:          parseInt(values.price),
        userLimit:      parseInt(values.userLimit),
        eventLimit:     parseInt(values.eventLimit),
        storageLimitGB: parseInt(values.storageLimitGB),
        durationDays:   values.duration === "monthly" ? 30
                      : values.duration === "yearly"  ? 365
                      : 90,
        features: values.features.split(",").map(f => f.trim()).filter(Boolean),
        status:   values.status,
        // Module access restrictions
        allowStaffManagement: values.allowStaffManagement || false,
        allowTaskManagement: values.allowTaskManagement || false,
        allowVendorManagement: values.allowVendorManagement || false,
        allowAttendeeManagement: values.allowAttendeeManagement || false,
        allowClientManagement: values.allowClientManagement || false,
        allowReports: values.allowReports || false,
        allowFileManager: values.allowFileManager || false,
      };

      if (isEditMode && editingPlan) {
        const planId = editingPlan._id || editingPlan.id;
        await subscriptionAPI.updatePlan(planId, parsed);
      } else {
        await subscriptionAPI.createPlan(parsed);
      }

      // fetch fresh — using getPlans directly, no setLoading conflict
      const freshPlans = await subscriptionAPI.getPlans();
      setPlans(freshPlans || []);
      fetchStats(); // fire and forget, don't await

      setIsDialogOpen(false);
      setIsEditMode(false);
      setEditingPlan(null);
      form.reset();

      toast({
        title: isEditMode ? "✅ Plan Updated" : "✅ Plan Added",
        description: isEditMode ? "Plan updated successfully." : "Plan added successfully.",
                style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }

      });

    } catch (error) {
      toast({ title: "Error", description: error.message || "Failed to save plan", variant: "destructive" });
    } finally {
      setSaving(false);  // ← only saving state, plans grid unaffected
    }
  };

  const handleEditPlan = (plan) => {
    setEditingPlan(plan);
    setIsEditMode(true);
    let duration = "monthly";
    if (plan.durationDays === 365) duration = "yearly";
    else if (plan.durationDays === 90) duration = "quarterly";
    
    // Set selected features from existing plan
    const existingFeatures = Array.isArray(plan.features) ? plan.features : (plan.features || "").split(",").map(f => f.trim()).filter(Boolean);
    setSelectedFeatures(existingFeatures);
    
    form.reset({
      name:           plan.name || "",
      description:    plan.description || "",
      price:          (plan.price ?? "").toString(),
      duration,
      userLimit:      (plan.userLimit ?? "").toString(),
      eventLimit:     (plan.eventLimit ?? "").toString(),
      storageLimitGB: (plan.storageLimitGB ?? "").toString(),
      features:       Array.isArray(plan.features) ? plan.features.join(", ") : (plan.features || ""),
      status:         plan.status || "active",
      targetRole:     plan.targetRole || "both",
      // Module access restrictions
      allowStaffManagement: plan.allowStaffManagement || false,
      allowTaskManagement: plan.allowTaskManagement || false,
      allowVendorManagement: plan.allowVendorManagement || false,
      allowAttendeeManagement: plan.allowAttendeeManagement || false,
      allowClientManagement: plan.allowClientManagement || false,
      allowReports: plan.allowReports || false,
      allowFileManager: plan.allowFileManager || false,
    });
    setIsDialogOpen(true);
  };

  const handleAddNewPlan = () => {
    setEditingPlan(null);
    setIsEditMode(false);
    setSelectedFeatures([]);
    form.reset({ 
      name: "", description: "", price: "", duration: "monthly", userLimit: "", 
      eventLimit: "", storageLimitGB: "", features: "", status: "active",
      targetRole: "both",
      // Module access restrictions defaults
      allowStaffManagement: false,
      allowTaskManagement: false,
      allowVendorManagement: false,
      allowAttendeeManagement: false,
      allowClientManagement: false,
      allowReports: false,
      allowFileManager: false,
    });
    setIsDialogOpen(true);
  };

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Delete "${plan.name}"?`)) return;
    try {
      setSaving(true);
      await subscriptionAPI.deletePlan(plan._id || plan.id);
      const freshPlans = await subscriptionAPI.getPlans();
      setPlans(freshPlans || []);
      fetchStats();
      toast({ title: "✅ Plan Deleted", description: "Plan deleted successfully." });
    } catch (error) {
      toast({ title: "Error", description: error.message || "Failed to delete plan", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const getDurationDisplay = (plan) => {
    if (plan.durationDays === 365) return "year";
    if (plan.durationDays === 90)  return "quarter";
    return "month";
  };

  // Users filtering + pagination
  const allPlanUsers = Object.entries(planUsers).flatMap(([planId, { planName, users }]) =>
    users.map(u => ({ ...u, planId, planName }))
  );
  const afterPlanFilter = selectedPlanFilter === "all"
    ? allPlanUsers
    : allPlanUsers.filter(u => u.planId === selectedPlanFilter);
  const afterSearch = userSearch.trim()
    ? afterPlanFilter.filter(u =>
        (u.name || "").toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.email || "").toLowerCase().includes(userSearch.toLowerCase())
      )
    : afterPlanFilter;
  const totalUserPages = Math.ceil(afterSearch.length / USERS_PER_PAGE);
  const pagedUsers     = afterSearch.slice((usersPage - 1) * USERS_PER_PAGE, usersPage * USERS_PER_PAGE);

  const handleFilterChange = (val) => { setSelectedPlanFilter(val); setUsersPage(1); };
  const handleUserSearch   = (val) => { setUserSearch(val); setUsersPage(1); };

  // Analytics
  const activePercent = stats.totalSubscriptions > 0
    ? Math.round((stats.activeSubscriptions / stats.totalSubscriptions) * 100) : 0;
  const expiredCount  = stats.totalSubscriptions - stats.activeSubscriptions;

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Subscription Plans</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Subscription Management</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refreshAll} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" onClick={handleAddNewPlan}>
                  <Plus className="h-4 w-4 mr-1.5" /> Add Plan
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[97vw] sm:max-w-[950px] max-h-[96vh] overflow-y-auto bg-background shadow-2xl border border-gray-300 dark:border-border">
                <DialogHeader className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 border-b border-gray-300 dark:border-border p-2 rounded-t-lg">
                  <DialogTitle className="text-xl font-semibold text-foreground">{isEditMode ? "Edit Subscription Plan" : "Add New Subscription Plan"}</DialogTitle>
                  <DialogDescription className="text-muted-foreground mt-1">
                    Create or update a plan and choose which modules are available.
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                    <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Plan Name <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input placeholder="e.g., Professional" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl><Input placeholder="e.g., Best for growing businesses" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price (₹) <span className="text-red-500">*</span></FormLabel>
                          <FormControl><Input type="number" placeholder="e.g., 999" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="duration" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <select {...field} className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring">
                              <option value="monthly">Monthly</option>
                              <option value="yearly">Yearly</option>
                              <option value="quarterly">Quarterly</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="userLimit" render={({ field }) => (
                        <FormItem>
                          <FormLabel>User Limit <span className="text-red-500">*</span></FormLabel>
                          <FormControl><Input type="number" placeholder="e.g., 10" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="eventLimit" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Event Limit <span className="text-red-500">*</span></FormLabel>
                          <FormControl><Input type="number" placeholder="e.g., 100" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="storageLimitGB" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Storage (GB) <span className="text-red-500">*</span></FormLabel>
                          <FormControl><Input type="number" placeholder="e.g., 50" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="status" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <select {...field} className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring">
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="pending">Pending</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="targetRole" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Visible To</FormLabel>
                          <FormControl>
                            <select {...field} className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring">
                              <option value="both">Both (Users & Admins)</option>
                              <option value="user">Users Only</option>
                              <option value="admin">Admins Only</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    
                    {/* Module Access Restrictions */}
                    <div className="border-t pt-4 mt-4">
                      <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Module Access Restrictions</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField control={form.control} name="allowStaffManagement" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">Staff Management</FormLabel>
                              <p className="text-xs text-muted-foreground">Manage staff assignments and roles</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="allowTaskManagement" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">Task Management</FormLabel>
                              <p className="text-xs text-muted-foreground">Create and manage tasks</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="allowVendorManagement" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">Vendor Management</FormLabel>
                              <p className="text-xs text-muted-foreground">Manage vendors and services</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="allowAttendeeManagement" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">Attendee Management</FormLabel>
                              <p className="text-xs text-muted-foreground">Manage event attendees</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="allowClientManagement" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">Client Management</FormLabel>
                              <p className="text-xs text-muted-foreground">Manage client information</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="allowReports" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">Reports</FormLabel>
                              <p className="text-xs text-muted-foreground">Access reports and analytics</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="allowFileManager" render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border dark:border-border p-3">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm font-medium">File Manager</FormLabel>
                              <p className="text-xs text-muted-foreground">Upload and manage files</p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )} />
                      </div>
                    </div>
                    
                    {/* Predefined Features */}
                    <div className="border-t pt-4 mt-4">
                      <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Quick Feature Selection</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-32 overflow-y-auto">
                        {PREDEFINED_FEATURES.map((feature) => (
                          <div key={feature} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`feature-${feature}`}
                              checked={selectedFeatures.includes(feature)}
                              onChange={() => handleFeatureToggle(feature)}
                              className="h-3 w-3 rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary"
                            />
                            <label htmlFor={`feature-${feature}`} className="text-xs text-muted-foreground cursor-pointer">
                              {feature}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <FormField control={form.control} name="features" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Features <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input placeholder="e.g., Advanced analytics, Priority support" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={saving}>
  {saving ? (isEditMode ? "Updating..." : "Adding...") : (isEditMode ? "Update Plan" : "Add Plan")}
</Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4 text-center">
          <Users    className="h-8 w-8 mx-auto text-blue-500" />
          <p className="text-2xl font-bold text-blue-600">{stats.totalSubscriptions}</p>
          <p className="text-sm text-muted-foreground">Total Subscriptions</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <Activity className="h-8 w-8 mx-auto text-green-500" />
          <p className="text-2xl font-bold text-primary">{stats.activeSubscriptions}</p>
          <p className="text-sm text-muted-foreground">Active Subscriptions</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <Crown    className="h-8 w-8 mx-auto text-amber-500" />
          <p className="text-2xl font-bold text-amber-600">{formatINR(stats.totalRevenue)}</p>
          <p className="text-sm text-muted-foreground">Total Revenue</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <TrendingUp className="h-8 w-8 mx-auto text-purple-500" />
          <p className="text-2xl font-bold text-purple-600">{formatINR(stats.monthlyRevenue)}</p>
          <p className="text-sm text-muted-foreground">Monthly Revenue</p>
        </CardContent></Card>
      </div>

      {/* Tabs */}
      <div className="rounded-xl border bg-card/50">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="plans"     className="flex items-center gap-2"><Crown     className="h-4 w-4" />Subscription Plans</TabsTrigger>
            <TabsTrigger value="users"     className="flex items-center gap-2"><Users     className="h-4 w-4" />Users by Plan</TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2"><BarChart2 className="h-4 w-4" />Analytics</TabsTrigger>
          </TabsList>

          {/* Plans tab */}
          <TabsContent value="plans" className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {plans.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <Crown className="h-12 w-12 mx-auto text-muted-foreground/30" />
                  <p className="mt-4 text-lg font-semibold text-muted-foreground">No Subscription Plans</p>
                  <Button className="mt-4" onClick={handleAddNewPlan}><Plus className="h-4 w-4 mr-2" />Create First Plan</Button>
                </div>
              ) : plans.map(plan => (
                <Card key={plan._id || plan.id}
                  className={`relative overflow-hidden hover:shadow-lg transition-shadow ${plan.name?.toLowerCase() === "enterprise" ? "border-primary" : ""}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{plan.name}</CardTitle>
                      <Badge variant={plan.status === "active" ? "default" : "secondary"}>{plan.status}</Badge>
                    </div>
                    <div className="flex items-baseline mt-2">
                      <p className="text-2xl font-bold text-primary">{formatINR(Number(plan.price))}</p>
                      <p className="text-sm text-muted-foreground ml-1">/{getDurationDisplay(plan)}</p>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-1 text-sm mb-3">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Events:</span>
                        <span className="font-medium">{plan.eventLimit === -1 ? "Unlimited" : plan.eventLimit}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Users:</span>
                        <span className="font-medium">{plan.userLimit}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Storage:</span>
                        <span className="font-medium">{plan.storageLimitGB}GB</span>
                      </div>
                    </div>
                    <div className="pt-2 space-y-1.5 border-t">
                      <p className="text-xs text-muted-foreground font-medium mt-2">Features:</p>
                      {(Array.isArray(plan.features) ? plan.features : []).map((f, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-green-500 flex-shrink-0 mt-0.5" />
                          <span className="text-xs text-muted-foreground">{f}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2 mt-4 pt-3 border-t">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => handleEditPlan(plan)}>Edit</Button>
                      <Button variant="outline" size="sm" className="flex-1 text-red-600 hover:text-red-700" onClick={() => handleDeletePlan(plan)}>Delete</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Users tab */}
          <TabsContent value="users" className="p-4 space-y-4">
            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-sm font-medium text-muted-foreground">Filter:</span>
                <Button size="sm" variant={selectedPlanFilter === "all" ? "default" : "outline"}
                  onClick={() => handleFilterChange("all")}>All Plans</Button>
                {plans.map(p => (
                  <Button key={p._id || p.id} size="sm"
                    variant={selectedPlanFilter === (p._id || p.id) ? "default" : "outline"}
                    onClick={() => handleFilterChange(p._id || p.id)}>{p.name}</Button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search by name or email…" className="pl-8 h-9 text-sm"
                  value={userSearch} onChange={e => handleUserSearch(e.target.value)} />
              </div>
            </div>

            {usersLoading ? (
              <div className="flex flex-col items-center justify-center h-40 gap-2">
                <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
                <p className="text-sm text-muted-foreground">Loading users...</p>
              </div>
            ) : afterSearch.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto text-muted-foreground/30" />
                <p className="mt-4 text-lg font-semibold text-muted-foreground">No Users Found</p>
                <p className="text-sm text-muted-foreground">
                  {userSearch ? "No users match your search." :
                    selectedPlanFilter === "all" ? "No users subscribed to any plan yet." : "No users on this plan."}
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 border-b">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">#</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Email</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Plan</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Expires</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedUsers.map((user, idx) => (
                        <tr key={user._id || user.id || idx} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {(usersPage - 1) * USERS_PER_PAGE + idx + 1}
                          </td>
                          <td className="px-4 py-3 font-medium">{user.name || user.companyName || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs hidden sm:table-cell">{user.email || "—"}</td>
                          <td className="px-4 py-3"><Badge variant="outline">{user.planName}</Badge></td>
                          <td className="px-4 py-3">
                            <Badge className={user.subscriptionStatus === "active"
                              ? "bg-green-100 text-green-700 border-green-200"
                              : "bg-red-100 text-red-700 border-red-200"}>
                              {user.subscriptionStatus || "active"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell">
                            {user.subscriptionExpiry
                              ? new Date(user.subscriptionExpiry).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalUserPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                    <p className="text-sm text-muted-foreground">
                      Showing {(usersPage - 1) * USERS_PER_PAGE + 1}–{Math.min(usersPage * USERS_PER_PAGE, afterSearch.length)} of {afterSearch.length} users
                      &nbsp;· {USERS_PER_PAGE}/page
                    </p>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                        onClick={() => setUsersPage(p => Math.max(p - 1, 1))} disabled={usersPage === 1}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      
                      {/* Smart pagination with limited page numbers */}
                      {(() => {
                        const maxVisiblePages = 10;
                        let startPage = 1;
                        let endPage = totalUserPages;
                        
                        if (totalUserPages > maxVisiblePages) {
                          const halfVisible = Math.floor(maxVisiblePages / 2);
                          
                          if (usersPage <= halfVisible) {
                            startPage = 1;
                            endPage = maxVisiblePages;
                          } else if (usersPage >= totalUserPages - halfVisible) {
                            startPage = totalUserPages - maxVisiblePages + 1;
                            endPage = totalUserPages;
                          } else {
                            startPage = usersPage - halfVisible;
                            endPage = usersPage + halfVisible;
                          }
                        }
                        
                        const pages = [];
                        for (let i = startPage; i <= endPage; i++) {
                          pages.push(i);
                        }
                        
                        return pages.map(pageNum => (
                          <Button key={pageNum} variant={usersPage === pageNum ? "default" : "outline"}
                            size="sm" className="h-8 w-8 p-0 text-xs"
                            onClick={() => setUsersPage(pageNum)}>{pageNum}</Button>
                        ));
                      })()}
                      
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                        onClick={() => setUsersPage(p => Math.min(p + 1, totalUserPages))} disabled={usersPage === totalUserPages}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* Analytics tab */}
          <TabsContent value="analytics" className="p-4 space-y-6">

            {/* KPI summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card><CardContent className="pt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-muted-foreground">Active Rate</span>
                  <Activity className="h-5 w-5 text-green-500" />
                </div>
                <p className="text-3xl font-bold text-primary">{activePercent}%</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.activeSubscriptions} active · {expiredCount} expired/inactive
                </p>
                <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${activePercent}%` }} />
                </div>
              </CardContent></Card>

              <Card><CardContent className="pt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-muted-foreground">Avg. Revenue / Sub</span>
                  <TrendingUp className="h-5 w-5 text-purple-500" />
                </div>
                <p className="text-3xl font-bold text-purple-600">
                  {formatINR(stats.totalSubscriptions > 0 ? Math.round(stats.totalRevenue / stats.totalSubscriptions) : 0)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Based on total revenue ÷ total subscriptions</p>
              </CardContent></Card>

              <Card><CardContent className="pt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-muted-foreground">Total Plans</span>
                  <Crown className="h-5 w-5 text-amber-500" />
                </div>
                <p className="text-3xl font-bold text-amber-600">{plans.length}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {plans.filter(p => p.status === "active").length} active ·{" "}
                  {plans.filter(p => p.status !== "active").length} inactive
                </p>
              </CardContent></Card>
            </div>

            {/* Plan breakdown */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart2 className="h-4 w-4 text-blue-500" /> Plan-wise Subscriber Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                {plans.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No plans created yet.</p>
                ) : (
                  <div className="space-y-4">
                    {plans.map(p => {
                      const pId    = p._id || p.id;
                      const count  = planUsers[pId]?.users?.length ?? 0;
                      const maxCnt = Math.max(...plans.map(pl => planUsers[pl._id || pl.id]?.users?.length ?? 0), 1);
                      const pct    = Math.round((count / maxCnt) * 100);
                      const rev    = count * (p.price || 0);
                      return (
                        <div key={pId} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{p.name}</span>
                              <Badge variant="outline" className="text-xs">{formatINR(p.price)}/{getDurationDisplay(p)}</Badge>
                              <Badge variant={p.status === "active" ? "default" : "secondary"} className="text-xs">{p.status}</Badge>
                            </div>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-muted-foreground">{count} subscribers</span>
                              <span className="font-semibold">{formatINR(rev)}</span>
                            </div>
                          </div>
                          <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Revenue cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card><CardContent className="pt-5">
                <p className="text-sm font-medium text-muted-foreground mb-1">This Month's Revenue</p>
                <p className="text-3xl font-bold">{formatINR(stats.monthlyRevenue)}</p>
                <p className="text-xs text-muted-foreground mt-1">From paid transactions this month</p>
              </CardContent></Card>
              <Card><CardContent className="pt-5">
                <p className="text-sm font-medium text-muted-foreground mb-1">All-time Revenue</p>
                <p className="text-3xl font-bold">{formatINR(stats.totalRevenue)}</p>
                <p className="text-xs text-muted-foreground mt-1">Cumulative from all paid transactions</p>
              </CardContent></Card>
            </div>

          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}