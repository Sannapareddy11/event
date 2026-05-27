import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { revenueAPI, usersAPI, subscriptionAPI } from "@/lib/api";
import { Search, MoreHorizontal, X, Eye, Edit, Trash2, ChevronLeft, ChevronRight, Plus, Grid, List, Download, Filter } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatINR } from "../../lib/utils";

export default function RevenueManagement() {
  const [rows, setRows] = useState([]);
  const [tenantList, setTenantList] = useState([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS = 20;

  // Helper function to get plan amount from subscription plans
  const getPlanAmount = (planName) => {
    if (!planName) return 0;
    const plan = subscriptionPlans.find(p => p.name?.toLowerCase() === planName?.toLowerCase());
    return plan ? parseFloat(plan.price) : 0;
  };

  // View and Filter states
  const [viewMode, setViewMode] = useState('list');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);

  // Modal states
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState({
    _editStatus: 'pending',
    _editAmount: '',
    _editPaymentMethod: 'cash',
    _editPaymentDate: ''
  });

  // Add-revenue form
  const [addForm, setAddForm] = useState({ vendor: "", amount: "", description: "", type: "invoice", status: "pending" });
  const [addErrors, setAddErrors] = useState({});

  // Fetch data
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [usersData, invoicesData, plansData] = await Promise.all([
        usersAPI.getAll(),
        revenueAPI.getAll(),
        subscriptionAPI.getPlans(),
      ]);

      const tenants = usersData.filter(u => u.role === "admin");
      setTenantList(tenants);
      setSubscriptionPlans(plansData || []);

      const merged = tenants.map(tenant => {
        const tid = tenant._id || tenant.id;
        const invoice = invoicesData.find(inv => {
          const vid = inv.vendor?._id || inv.vendor;
          return vid?.toString() === tid?.toString();
        });
        return { ...tenant, invoice: invoice || null };
      });

      setRows(merged);
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to load revenue data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // Filter logic
  const filtered = rows.filter(r => {
    const name = r.name || r.company?.name || "";
    const email = r.email || "";
    const status = r.invoice?.status || "pending";
    const plan = r.plan || "";
    const s = searchTerm.toLowerCase();
    
    const matchesSearch = name.toLowerCase().includes(s) || email.toLowerCase().includes(s) ||
                         status.includes(s) || plan.includes(s);
    const matchesStatus = filterStatus === 'all' || status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filtered.length / ITEMS);
  const paginated = filtered.slice((currentPage - 1) * ITEMS, currentPage * ITEMS);

  const handleSearch = (v) => { setSearchTerm(v); setCurrentPage(1); };

  // Export functionality
  const handleExport = () => {
    const csvContent = [
      ['Tenant Name', 'Email', 'Plan', 'Plan Amount', 'Status', 'Payment Date', 'Payment Method', 'Created Date'],
      ...filtered.map(row => [
        row.name || '',
        row.email || '',
        row.plan || 'basic',
        getPlanAmount(row.plan),
        row.invoice?.status || 'pending',
        row.invoice?.paymentDate ? fmtDate(row.invoice.paymentDate) : 'Not paid',
        row.invoice?.paymentMethod || '---',
        fmtDate(row.createdAt)
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `revenue_management_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle view mode
  const toggleViewMode = () => {
    setViewMode(prev => prev === 'list' ? 'grid' : 'list');
  };

  // View function
  const handleView = (row) => { setViewing(row); setViewOpen(true); };

  // Edit function
  const handleEdit = (row) => {
    setEditing({
      ...row,
      _editStatus: row.invoice?.status || "pending",
      _editAmount: row.invoice?.amount || getPlanAmount(row.plan),
      _editPaymentMethod: row.invoice?.paymentMethod || "cash",
      _editPaymentDate: row.invoice?.paymentDate
        ? new Date(row.invoice.paymentDate).toISOString().split("T")[0]
        : "",
    });
    setEditOpen(true);
  };

  // Save edit
  const handleSaveEdit = async () => {
    if (!editing) return;
    setLoading(true);
    try {
      const payload = {
        status: editing._editStatus,
        amount: parseFloat(editing._editAmount) || getPlanAmount(editing.plan),
        paymentMethod: editing._editPaymentMethod,
        paymentDate: editing._editPaymentDate || null,
      };

      const invoiceId = editing.invoice?._id || editing.invoice?.id;

      if (invoiceId) {
        await revenueAPI.update(invoiceId, payload);
        toast({ 
        title: "✅ Payment Updated", 
        description: "Payment status saved successfully.",
        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }
      });
      } else {
        await revenueAPI.create({
          vendor: editing._id || editing.id,
          amount: payload.amount,
          status: payload.status,
          paymentMethod: payload.paymentMethod,
          paymentDate: payload.paymentDate,
          description: `Invoice for ${editing.name}`,
          type: "invoice",
          currency: "INR",
        });
        toast({ 
        title: "✅ Invoice Created", 
        description: "Payment record created successfully.",
        style: { backgroundColor: "rgb(23, 107, 105)", color: "white" }
      });
      }

      setEditOpen(false);
      setEditing(null);
      await fetchAll();
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to save", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Delete function
  const handleDelete = async (row) => {
    const name = row.name || "this tenant";
    if (!window.confirm(`Delete "${name}" and remove all subscription data? This action cannot be undone.`)) return;
    
    setLoading(true);
    try {
      const userId = row._id || row.id;
      const invoiceId = row.invoice?._id || row.invoice?.id;
      
      // Delete invoice if it exists
      if (invoiceId) {
        await revenueAPI.delete(invoiceId);
      }
      
      // Delete the user completely from database
      if (userId) {
        await usersAPI.delete(userId);
      }
      
      toast({ 
        title: "User Deleted Successfully", 
        description: `"${name}" and all subscription data have been permanently removed.` 
      });
      await fetchAll();
    } catch (err) {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Add revenue
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!addForm.vendor) errors.vendor = "Tenant is required";
    if (!addForm.amount) errors.amount = "Amount is required";
    if (!addForm.description) errors.description = "Description is required";
    if (Object.keys(errors).length) { setAddErrors(errors); return; }

    setLoading(true);
    try {
      await revenueAPI.create({
        vendor: addForm.vendor,
        amount: parseFloat(addForm.amount),
        description: addForm.description,
        type: addForm.type,
        status: addForm.status,
        currency: "INR",
      });
      toast({ title: "Revenue Created", description: "Invoice record created successfully." });
      setAddOpen(false);
      setAddForm({ vendor: "", amount: "", description: "", type: "invoice", status: "pending" });
      setAddErrors({});
      await fetchAll();
    } catch (err) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString() : " ";

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      {/* Header */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem><BreadcrumbPage>Revenue Management </BreadcrumbPage></BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Revenue Management</h1>
            </div>
            {/* <Button size="sm" onClick={() => setAddOpen(true)} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-1" /> Add Revenue
            </Button> */}
          </div>
        </div>
      </div>

      {/* Table card */}
      <Card className="w-full">
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-start sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center w-full">
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, plan, status..."
                  className="pl-8 h-9 text-xs sm:text-sm"
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>
              <div className="relative">
                <DropdownMenu open={filterOpen} onOpenChange={setFilterOpen}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-9">
                      <Filter className="h-4 w-4 mr-2" />
                      {filterStatus === 'all' ? 'All Status' : filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1)}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => { setFilterStatus('all'); setFilterOpen(false); }}>
                      All Status
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('pending'); setFilterOpen(false); }}>
                      Pending
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('paid'); setFilterOpen(false); }}>
                      Paid
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('overdue'); setFilterOpen(false); }}>
                      Overdue
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('failed'); setFilterOpen(false); }}>
                      Failed
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('cancelled'); setFilterOpen(false); }}>
                      Cancelled
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={toggleViewMode} variant="outline" size="sm" className="h-9">
                {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
              </Button>
              <Button onClick={handleExport} variant="outline" size="sm" className="h-9">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-3 sm:px-4 md:px-6">
          {viewMode === 'list' ? (
            <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b sticky top-0 bg-card z-10">
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Tenant</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground hidden xs:table-cell">Email</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Plan</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Plan Amount</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground hidden sm:table-cell">Payment Date</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground hidden md:table-cell">Payment Mode</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-center py-2 px-2 sm:px-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">Loading...</td></tr>
                  )}
                  {!loading && paginated.length === 0 && (
                    <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">
                      {searchTerm ? "No results found." : "No tenants found. Add admins first."}
                    </td></tr>
                  )}
                  {!loading && paginated.map(row => {
                    const inv = row.invoice;
                    const planAmt = getPlanAmount(row.plan);
                    const status = inv?.status || "pending";
                    const paidDate = inv?.paymentDate ? fmtDate(inv.paymentDate) : "Not paid";
                    const paidMode = inv?.paymentMethod || "";
                    return (
                      <tr key={row._id || row.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-2 px-2 sm:px-3 font-medium max-w-[120px] truncate">
                          <span title={row.name}>{row.name}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden xs:table-cell max-w-[140px] truncate">
                          <span title={row.email}>{row.email}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 capitalize">{row.plan || "basic"}</td>
                        <td className="py-2 px-2 sm:px-3 font-medium text-blue-600">{formatINR(planAmt)}</td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden sm:table-cell whitespace-nowrap">{paidDate}</td>
                        <td className="py-2 px-2 sm:px-3 hidden md:table-cell capitalize">{paidMode}</td>
                        <td className="py-2 px-2 sm:px-3"><StatusBadge status={status} /></td>
                        <td className="py-2 px-2 sm:px-3 text-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                                <MoreHorizontal className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleView(row)}>
                                <Eye className="h-4 w-4 mr-2" /> View
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEdit(row)}>
                                <Edit className="h-4 w-4 mr-2" /> Edit Payment
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(row)} className="text-red-600">
                                <Trash2 className="h-4 w-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading && (
                <div className="col-span-full py-8 text-center text-muted-foreground">Loading...</div>
              )}
              {!loading && paginated.length === 0 && (
                <div className="col-span-full py-8 text-center text-muted-foreground">
                  {searchTerm ? "No results found." : "No tenants found. Add admins first."}
                </div>
              )}
              {!loading && paginated.map(row => {
                const inv = row.invoice;
                const planAmt = getPlanAmount(row.plan);
                const status = inv?.status || "pending";
                const paidDate = inv?.paymentDate ? fmtDate(inv.paymentDate) : "Not paid";
                const paidMode = inv?.paymentMethod || "---";
                
                return (
                  <div key={row._id || row.id} className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-sm">{row.name}</h3>
                        <p className="text-xs text-muted-foreground">{row.email}</p>
                      </div>
                      <StatusBadge status={status} />
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Plan:</span>
                        <span className="capitalize">{row.plan || "basic"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Amount:</span>
                        <span className="font-medium text-blue-600">{formatINR(planAmt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Payment:</span>
                        <span>{paidDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Method:</span>
                        <span className="capitalize">{paidMode}</span>
                      </div>
                    </div>
                    
                    <div className="flex justify-end mt-3 pt-3 border-t">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleView(row)}>
                            <Eye className="h-4 w-4 mr-2" /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEdit(row)}>
                            <Edit className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(row)} className="text-red-600">
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {filtered.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
              <span className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * ITEMS + 1} {Math.min(currentPage * ITEMS, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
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
                    <Button key={pageNum} size="sm" className="h-8 w-8 p-0 text-xs"
                      variant={currentPage === pageNum ? "default" : "outline"}
                      onClick={() => setCurrentPage(pageNum)}>{pageNum}
                    </Button>
                  ));
                })()}
                
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* VIEW HALF CANVAS */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        viewOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[80vh] max-h-[80vh]">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <Eye className="h-4 w-4 text-white" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground">Revenue Details</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setViewOpen(false); setViewing(null); }}
              className="h-8 w-8 sm:h-10 sm:w-10  rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 flex-1 ">
              {viewing && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.name || ''}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Tenant Name
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.email || ''}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Email
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.plan || 'basic'}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Plan
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={formatINR(getPlanAmount(viewing.plan))}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Plan Amount
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.invoice?.status || "pending"}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Payment Status
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.invoice?.paymentMethod || ''}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Payment Method
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.invoice?.paymentDate ? fmtDate(viewing.invoice.paymentDate) : "Not paid"}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Payment Date
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={formatINR((viewing.invoice?.amount || getPlanAmount(viewing.plan)))}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Invoice Amount
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={fmtDate(viewing.createdAt)}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Created Date
                      </label>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="relative group">
                      <input
                        type="text"
                        readOnly
                        value={viewing.phone || viewing.company?.phone || ''}
                        className="w-full px-3 py-3 pt-6 text-sm text-foreground border border-gray-200 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder=" "
                      />
                      <label className="absolute left-3 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                        Phone
                      </label>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-4 border-t mt-4">
                <Button variant="outline" onClick={() => { setViewOpen(false); setViewing(null); }}>Close</Button>
                <Button onClick={() => { setViewOpen(false); handleEdit(viewing); }}>Edit Payment</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Backdrop overlay */}
      {viewOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[50] transition-opacity duration-700" style={{margin:'0px'}}
          onClick={() => { setViewOpen(false); setViewing(null); }}
        />
      )}

      {/* EDIT PAYMENT HALF CANVAS */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        editOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[80vh] max-h-[80vh]">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <Edit className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground">Edit Payment</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{editing?.name} · {editing?.plan || "basic"} plan</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setEditOpen(false); setEditing(null); }}
              className="h-8 w-8 sm:h-10 sm:w-10  rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <form onSubmit={handleSaveEdit} className="p-3 sm:p-4 space-y-3 flex-1 flex flex-col overflow-hidden">
              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="space-y-1">
                  <div className="relative">
                    <select
                      value={editing?._editStatus || 'pending'}
                      onChange={e => setEditing(prev => ({ ...prev, _editStatus: e.target.value }))}
                      className="w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer bg-background"
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="failed">Failed</option>
                    </select>
                    <label className="absolute left-2 top-[-10px] text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-10px] peer-focus:text-xs peer-focus:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap">
                      Payment Status <span className="text-red-500">*</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="space-y-1">
                  <div className="relative">
                    <Input
                      type="number"
                      value={editing?._editAmount || ''}
                      onChange={e => setEditing(prev => ({ ...prev, _editAmount: e.target.value }))}
                      placeholder={`e.g. ${getPlanAmount(editing?.plan)}`}
                      className="text-xs"
                    />
                    <label className="absolute left-2 top-[-10px] text-xs text-gray-500 dark:text-gray-400 transition-all bg-white dark:bg-background px-1 whitespace-nowrap">
                      Amount (Rs) <span className="text-muted-foreground text-xs">(default: {formatINR(getPlanAmount(editing?.plan))})</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="space-y-1">
                  <div className="relative">
                    <select
                      value={editing?._editPaymentMethod || 'cash'}
                      onChange={e => setEditing(prev => ({ ...prev, _editPaymentMethod: e.target.value }))}
                      className="w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer bg-background"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="credit_card">Credit Card</option>
                      <option value="debit_card">Debit Card</option>
                      <option value="cheque">Cheque</option>
                    </select>
                    <label className="absolute left-2 top-[-10px] text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-10px] peer-focus:text-xs peer-focus:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap">
                      Payment Method <span className="text-red-500">*</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="space-y-1">
                  <div className="relative">
                    <Input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={editing?._editPaymentDate || ''}
                      onChange={e => setEditing(prev => ({ ...prev, _editPaymentDate: e.target.value }))}
                      className="text-xs"
                    />
                    <label className="absolute left-2 top-[-10px] text-xs text-gray-500 dark:text-gray-400 transition-all bg-white dark:bg-background px-1 whitespace-nowrap">
                      Payment Date
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-border mt-auto">
                <Button variant="outline" className="flex-1"
                  onClick={() => { setEditOpen(false); setEditing(null); }}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSaveEdit} disabled={loading}>
                  {loading ? "Saving" : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
      
      {/* Backdrop overlay */}
      {editOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[50] transition-opacity duration-700" style={{margin:"0px"}}
          onClick={() => { setEditOpen(false); setEditing(null); }}
        />
      )}

      {/* ADD REVENUE HALF CANVAS */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-background shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        addOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[80vh] max-h-[80vh]">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <Plus className="h-4 w-4 text-white" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground">Add Revenue Record</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setAddOpen(false); setAddErrors({}); }}
              className="h-8 w-8 sm:h-10 sm:w-10  rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <form onSubmit={handleAddSubmit} className="p-3 sm:p-4 space-y-3 flex-1 flex flex-col overflow-hidden">
              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-blue-600">T</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="relative">
                    <select
                      value={addForm.vendor}
                      onChange={e => setAddForm(p => ({ ...p, vendor: e.target.value }))}
                      className={`w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer bg-background ${addErrors.vendor ? "border-red-500" : "border-gray-300"}`}
                    >
                      <option value="" disabled></option>
                      {tenantList.map(t => (
                        <option key={t._id || t.id} value={t._id || t.id}>
                          {t.name} ({t.plan || "basic"})
                        </option>
                      ))}
                    </select>
                    <label className={`absolute left-2 top-0 text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap ${addForm.vendor ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                      Choose tenant <span className="text-red-500">*</span>
                    </label>
                  </div>
                  {addErrors.vendor && <p className="text-xs text-red-500">{addErrors.vendor}</p>}
                </div>
              </div>

              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-primary">F</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="relative">
                      <Input
                        type="number"
                        value={addForm.amount}
                        onChange={e => setAddForm(p => ({ ...p, amount: e.target.value }))}
                        placeholder=""
                        className={`text-xs peer pt-3 ${addErrors.amount ? "border-red-500" : "border-gray-300"}`}
                      />
                      <label className={`absolute left-2 text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap ${addForm.amount ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Amount <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {addErrors.amount && <p className="text-xs text-red-500">{addErrors.amount}</p>}
                  </div>
                  <div className="space-y-1">
                    <div className="relative">
                      <select
                        value={addForm.type}
                        onChange={e => setAddForm(p => ({ ...p, type: e.target.value }))}
                        className="w-full px-2 py-2 border border-gray-300 text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer bg-background"
                      >
                        <option value="" disabled></option>
                        <option value="invoice">Invoice</option>
                        <option value="payment">Payment</option>
                      </select>
                      <label className={`absolute left-2 top-0 text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap ${addForm.type ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Type
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-purple-600">D</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="relative">
                    <Input
                      value={addForm.description}
                      onChange={e => setAddForm(p => ({ ...p, description: e.target.value }))}
                      placeholder=""
                      className={`text-xs peer pt-3 ${addErrors.description ? "border-red-500" : "border-gray-300"}`}
                    />
                    <label className={`absolute left-2 text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap ${addForm.description ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                      Description <span className="text-red-500">*</span>
                    </label>
                  </div>
                  {addErrors.description && <p className="text-xs text-red-500">{addErrors.description}</p>}
                </div>
              </div>

              <div className="bg-white dark:bg-card rounded-xl shadow-sm border border-gray-100 dark:border-border p-2">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-orange-600">S</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="relative">
                    <select
                      value={addForm.status}
                      onChange={e => setAddForm(p => ({ ...p, status: e.target.value }))}
                      className="w-full px-2 py-2 border border-gray-300 text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer bg-background"
                    >
                      <option value="" disabled></option>
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                      <option value="failed">Failed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <label className={`absolute left-2 top-0 text-xs text-gray-500 dark:text-gray-400 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white dark:bg-background px-1 whitespace-nowrap ${addForm.status ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                      Status
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-gray-200 dark:border-border mt-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setAddOpen(false); setAddErrors({}); }}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? "Creating" : "Create Invoice"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
      
      {/* Backdrop overlay */}
      {addOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[50] transition-opacity duration-700" style={{margin:"0px"}}
          onClick={() => { setAddOpen(false); setAddErrors({}); }}
        />
      )}
    </div>
  );
}
