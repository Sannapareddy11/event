import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { supportTicketsAPI } from "@/lib/api";
import { Search, MoreHorizontal, X, Eye, Edit, Trash2, Plus, ChevronLeft, ChevronRight, Grid, List, Download, Filter } from "lucide-react";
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

const PRIORITY_COLORS = {
  critical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
  urgent:   "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800",
  high:     "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800",
  medium:   "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
  low:      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
};
const PRIORITY_LABELS = { low:"Low", medium:"Medium", high:"High", urgent:"Urgent", critical:"Critical" };
const ITEMS = 20;

const EMPTY_FORM = {
  tenant: "", issueTitle: "", description: "",
  priority: "medium", status: "open",
  assignedTo: "Support Team", category: "Technical", notes: ""
};

export default function SupportTickets() {
  const [tickets,     setTickets]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [searchTerm,  setSearchTerm]  = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // View and Filter states
  const [viewMode, setViewMode] = useState('list');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);

  // Modal states
  const [viewOpen,  setViewOpen]  = useState(false);
  const [formOpen,  setFormOpen]  = useState(false);   // add + edit share one modal
  const [isEdit,    setIsEdit]    = useState(false);
  const [viewing,   setViewing]   = useState(null);
  const [editingId, setEditingId] = useState(null);

  // Form
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving,     setSaving]     = useState(false);

  // ── Load tickets ────────────────────────────────────────────
  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await supportTicketsAPI.getAll();
      setTickets(data);
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to load tickets", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTickets(); }, []);

  // ── Filter + Paginate ───────────────────────────────────────
  const filtered = tickets.filter(t => {
    const s = searchTerm.toLowerCase();
    const matchesSearch = (t.ticketId || "").toLowerCase().includes(s) ||
                          (t.tenant   || "").toLowerCase().includes(s) ||
                          (t.issueTitle || "").toLowerCase().includes(s) ||
                          (t.status   || "").toLowerCase().includes(s) ||
                          (t.category || "").toLowerCase().includes(s);
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });
  const totalPages = Math.ceil(filtered.length / ITEMS);
  const paginated  = filtered.slice((currentPage - 1) * ITEMS, currentPage * ITEMS);
  const handleSearch = (v) => { setSearchTerm(v); setCurrentPage(1); };

  // Export functionality
  const handleExport = () => {
    const csvContent = [
      ['Ticket ID', 'Tenant', 'Issue Title', 'Priority', 'Status', 'Category', 'Assigned To', 'Created Date', 'Resolved Date'],
      ...filtered.map(ticket => [
        ticket.ticketId || '',
        ticket.tenant || '',
        ticket.issueTitle || '',
        PRIORITY_LABELS[ticket.priority] || ticket.priority || '',
        ticket.status || '',
        ticket.category || '',
        ticket.assignedTo || '',
        fmtDate(ticket.createdAt),
        fmtDate(ticket.resolvedAt)
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `support_tickets_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle view mode
  const toggleViewMode = () => {
    setViewMode(prev => prev === 'list' ? 'grid' : 'list');
  };

  // Debug pagination

  // ── Validate ────────────────────────────────────────────────
  const validate = (f) => {
    const e = {};
    if (!f.tenant?.trim())      e.tenant      = "Tenant name is required";
    if (!f.issueTitle?.trim())  e.issueTitle  = "Issue title is required";
    else if (f.issueTitle.trim().length < 5) e.issueTitle = "At least 5 characters";
    if (!f.description?.trim()) e.description = "Description is required";
    else if (f.description.trim().length < 10) e.description = "At least 10 characters";
    if (!f.priority)            e.priority    = "Priority is required";
    if (!f.status)              e.status      = "Status is required";
    if (!f.assignedTo?.trim())  e.assignedTo  = "Assigned to is required";
    if (!f.category)            e.category    = "Category is required";
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Open Add modal ──────────────────────────────────────────
  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setIsEdit(false);
    setEditingId(null);
    setFormOpen(true);
  };

  // ── Open Edit modal ─────────────────────────────────────────
  const openEdit = (ticket) => {
    setForm({
      tenant:      ticket.tenant      || "",
      issueTitle:  ticket.issueTitle  || "",
      description: ticket.description || "",
      priority:    ticket.priority    || "medium",
      status:      ticket.status      || "open",
      assignedTo:  ticket.assignedTo  || "Support Team",
      category:    ticket.category    || "Technical",
      notes:       ticket.notes       || "",
    });
    setFormErrors({});
    setIsEdit(true);
    setEditingId(ticket._id || ticket.id);
    setFormOpen(true);
  };

  // ── Save (create or update) ─────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    setSaving(true);
    try {
      if (isEdit && editingId) {
        await supportTicketsAPI.update(editingId, form);
        toast({ title: "✅ Ticket Updated", description: `Ticket updated successfully.` });
      } else {
        await supportTicketsAPI.create(form);
        toast({ title: "✅ Ticket Created", description: "New support ticket created." });
      }
      setFormOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await fetchTickets();
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ──────────────────────────────────────────────────
  const handleDelete = async (ticket) => {
    if (!window.confirm(`Delete ticket "${ticket.ticketId || ticket._id}"?`)) return;
    try {
      await supportTicketsAPI.delete(ticket._id || ticket.id);
      toast({ title: "✅ Deleted", description: "Ticket deleted." });
      await fetchTickets();
    } catch (err) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // ── Field helper ────────────────────────────────────────────
  const f = (name) => ({
    value:    form[name],
    onChange: (e) => {
      setForm(p => ({ ...p, [name]: e.target.value }));
      setFormErrors(p => ({ ...p, [name]: "" }));
    },
  });

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString() : "—";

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
                  <BreadcrumbItem><BreadcrumbPage>Support Tickets</BreadcrumbPage></BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Support Tickets </h1>
            </div>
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
                  placeholder="Search by ID, tenant, title, status…"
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
                      {filterStatus === 'all' ? 'All Status' : filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1).replace('_', ' ')}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => { setFilterStatus('all'); setFilterOpen(false); }}>
                      All Status
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('open'); setFilterOpen(false); }}>
                      Open
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('in_progress'); setFilterOpen(false); }}>
                      In Progress
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('pending'); setFilterOpen(false); }}>
                      Pending
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('resolved'); setFilterOpen(false); }}>
                      Resolved
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setFilterStatus('closed'); setFilterOpen(false); }}>
                      Closed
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
              <Button onClick={openAdd} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" /> New Ticket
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
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Ticket ID</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground hidden xs:table-cell">Tenant</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Issue Title</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground hidden sm:table-cell">Priority</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground hidden md:table-cell">Created</th>
                    <th className="text-center py-2 px-2 sm:px-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Loading…</td></tr>
                  )}
                  {!loading && paginated.length === 0 && (
                    <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">
                      {searchTerm ? "No tickets match your search." : "No support tickets yet. Create the first one."}
                    </td></tr>
                  )}
                  {!loading && paginated.map(ticket => (
                    <tr key={ticket._id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-2 px-2 sm:px-3 font-mono text-xs">{ticket.ticketId || "—"}</td>
                      <td className="py-2 px-2 sm:px-3 hidden xs:table-cell max-w-[100px] truncate">
                        <span title={ticket.tenant}>{ticket.tenant}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 font-medium max-w-[140px] truncate">
                        <span title={ticket.issueTitle}>{ticket.issueTitle}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden sm:table-cell">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100 text-gray-700"}`}>
                          {PRIORITY_LABELS[ticket.priority] || ticket.priority}
                        </span>
                      </td>
                      <td className="py-2 px-2 sm:px-3"><StatusBadge status={ticket.status} /></td>
                      <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden md:table-cell whitespace-nowrap">
                        {fmtDate(ticket.createdAt)}
                      </td>
                      <td className="py-2 px-2 sm:px-3 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                              <MoreHorizontal className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setViewing(ticket); setViewOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(ticket)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(ticket)} className="text-red-600">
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading && (
                <div className="col-span-full py-8 text-center text-muted-foreground">Loading…</div>
              )}
              {!loading && paginated.length === 0 && (
                <div className="col-span-full py-8 text-center text-muted-foreground">
                  {searchTerm ? "No tickets match your search." : "No support tickets yet. Create the first one."}
                </div>
              )}
              {!loading && paginated.map(ticket => {
                return (
                  <div key={ticket._id} className="bg-white dark:bg-background border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="font-mono text-xs text-gray-500 mb-1">{ticket.ticketId || "—"}</div>
                        <h3 className="font-semibold text-sm mb-1 line-clamp-2">{ticket.issueTitle}</h3>
                        <p className="text-xs text-muted-foreground">{ticket.tenant}</p>
                      </div>
                      <StatusBadge status={ticket.status} />
                    </div>
                    
                    <div className="space-y-2 text-xs mb-3">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Priority:</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100 text-gray-700"}`}>
                          {PRIORITY_LABELS[ticket.priority] || ticket.priority}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Category:</span>
                        <span>{ticket.category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created:</span>
                        <span>{fmtDate(ticket.createdAt)}</span>
                      </div>
                    </div>
                    
                    <div className="flex justify-end pt-3 border-t">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setViewing(ticket); setViewOpen(true); }}>
                            <Eye className="h-4 w-4 mr-2" /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(ticket)}>
                            <Edit className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(ticket)} className="text-red-600">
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
                Showing {(currentPage - 1) * ITEMS + 1}–{Math.min(currentPage * ITEMS, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-8 w-8 p-0"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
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

      {/* ── VIEW MODAL ─────────────────────────────────────────── */}
      {viewOpen && viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b">
              <h2 className="text-base sm:text-lg font-semibold">Ticket Details</h2>
              <Button variant="ghost" size="icon" onClick={() => setViewOpen(false)} className="h-8 w-8">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-muted-foreground">Ticket ID</p><p className="font-mono font-medium">{viewing.ticketId}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={viewing.status} /></div>
                <div><p className="text-xs text-muted-foreground">Tenant</p><p className="font-medium">{viewing.tenant}</p></div>
                <div><p className="text-xs text-muted-foreground">Category</p><p>{viewing.category}</p></div>
                <div><p className="text-xs text-muted-foreground">Priority</p>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_COLORS[viewing.priority] || ""}`}>
                    {PRIORITY_LABELS[viewing.priority]}
                  </span>
                </div>
                <div><p className="text-xs text-muted-foreground">Assigned To</p><p>{viewing.assignedTo}</p></div>
                <div><p className="text-xs text-muted-foreground">Created</p><p>{fmtDate(viewing.createdAt)}</p></div>
                {viewing.resolvedAt && (
                  <div><p className="text-xs text-muted-foreground">Resolved</p><p>{fmtDate(viewing.resolvedAt)}</p></div>
                )}
              </div>
              <div><p className="text-xs text-muted-foreground mb-1">Issue Title</p><p className="font-medium">{viewing.issueTitle}</p></div>
              <div><p className="text-xs text-muted-foreground mb-1">Description</p><p className="text-sm leading-relaxed">{viewing.description}</p></div>
              {viewing.notes && (
                <div><p className="text-xs text-muted-foreground mb-1">Notes</p><p className="text-sm">{viewing.notes}</p></div>
              )}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
                <Button onClick={() => { setViewOpen(false); openEdit(viewing); }}>Edit Ticket</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ADD / EDIT HALF CANVAS ───────────────────────────────────── */}
      <div className={`fixed top-0 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-white dark:bg-background shadow-2xl transform transition-transform duration-700 ease-in-out ${
        formOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-screen max-h-screen">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <Plus className="h-4 w-4 text-white" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-foreground">
                {isEdit ? "Edit Ticket" : "Create New Ticket"}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setFormOpen(false); setFormErrors({}); }}
              className="h-8 w-8 sm:h-10 sm:w-10  rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <form onSubmit={handleSave} className="p-3 sm:p-4 space-y-3 flex-1 flex flex-col overflow-hidden">
              {/* Tenant Card */}
              <div className="bg-white dark:bg-background rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-blue-600">T</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="relative">
                    <Input
                      {...f("tenant")}
                      placeholder=""
                      className={`text-xs peer pt-3 ${formErrors.tenant ? "border-red-500" : "border-gray-300"}`}
                    />
                    <label className={`absolute left-2 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.tenant ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                      Tenant Name <span className="text-red-500">*</span>
                    </label>
                  </div>
                  {formErrors.tenant && <p className="text-xs text-red-500">{formErrors.tenant}</p>}
                </div>
              </div>

              {/* Issue Details Card */}
              <div className="bg-white dark:bg-background rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-green-600">I</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="relative">
                      <Input
                        {...f("issueTitle")}
                        placeholder=""
                        className={`text-xs peer pt-3 ${formErrors.issueTitle ? "border-red-500" : "border-gray-300"}`}
                      />
                      <label className={`absolute left-2 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.issueTitle ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Issue Title <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {formErrors.issueTitle && <p className="text-xs text-red-500">{formErrors.issueTitle}</p>}
                  </div>
                  <div className="space-y-1">
                    <div className="relative">
                      <textarea
                        value={form.description}
                        onChange={(e) => { setForm(p => ({ ...p, description: e.target.value })); setFormErrors(p => ({ ...p, description: "" })); }}
                        placeholder=""
                        rows={3}
                        className={`w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer resize-none ${formErrors.description ? "border-red-500" : "border-gray-300"}`}
                      />
                      <label className={`absolute left-2 top-2 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.description ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Description <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {formErrors.description && <p className="text-xs text-red-500">{formErrors.description}</p>}
                  </div>
                </div>
              </div>

              {/* Priority & Status Card */}
              <div className="bg-white dark:bg-background rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-orange-600">P</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="relative">
                      <select
                        {...f("priority")}
                        className={`w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer ${formErrors.priority ? "border-red-500" : "border-gray-300"}`}
                      >
                        <option value="" disabled></option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                        <option value="critical">Critical</option>
                      </select>
                      <label className={`absolute left-2 top-0 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.priority ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Priority <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {formErrors.priority && <p className="text-xs text-red-500">{formErrors.priority}</p>}
                  </div>
                  <div className="space-y-1">
                    <div className="relative">
                      <select
                        {...f("status")}
                        className={`w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer ${formErrors.status ? "border-red-500" : "border-gray-300"}`}
                      >
                        <option value="" disabled></option>
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="pending">Pending</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <label className={`absolute left-2 top-0 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.status ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Status <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {formErrors.status && <p className="text-xs text-red-500">{formErrors.status}</p>}
                  </div>
                </div>
              </div>

              {/* Assignment & Category Card */}
              <div className="bg-white dark:bg-background rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-purple-600">A</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="relative">
                      <Input
                        {...f("assignedTo")}
                        placeholder=""
                        className={`text-xs peer pt-3 ${formErrors.assignedTo ? "border-red-500" : "border-gray-300"}`}
                      />
                      <label className={`absolute left-2 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.assignedTo ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Assigned To <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {formErrors.assignedTo && <p className="text-xs text-red-500">{formErrors.assignedTo}</p>}
                  </div>
                  <div className="space-y-1">
                    <div className="relative">
                      <select
                        {...f("category")}
                        className={`w-full px-2 py-2 border text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer ${formErrors.category ? "border-red-500" : "border-gray-300"}`}
                      >
                        <option value="" disabled></option>
                        <option value="Technical">Technical</option>
                        <option value="Billing">Billing</option>
                        <option value="Access">Access</option>
                        <option value="Performance">Performance</option>
                        <option value="Other">Other</option>
                      </select>
                      <label className={`absolute left-2 top-0 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.category ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                        Category <span className="text-red-500">*</span>
                      </label>
                    </div>
                    {formErrors.category && <p className="text-xs text-red-500">{formErrors.category}</p>}
                  </div>
                </div>
              </div>

              {/* Notes Card */}
              <div className="bg-white dark:bg-background rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-gray-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-gray-600">N</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="relative">
                    <textarea
                      value={form.notes}
                      onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))}
                      placeholder=""
                      rows={2}
                      className="w-full px-2 py-2 border border-gray-300 text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 peer resize-none"
                    />
                    <label className={`absolute left-2 top-2 text-xs text-gray-500 transition-all peer-focus:top-[-8px] peer-focus:text-xs peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[-8px] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-blue-500 bg-white px-1 whitespace-nowrap ${form.notes ? "top-[-8px] text-xs text-blue-500" : "top-2"}`}>
                      Notes (optional)
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-gray-200 mt-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setFormOpen(false); setFormErrors({}); }}
                  className="w-full sm:w-auto border-gray-300 "
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {saving ? (isEdit ? "Updating..." : "Creating...") : (isEdit ? "Update Ticket" : "Create Ticket")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
      
      {/* Backdrop overlay */}
      {formOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[50] transition-opacity duration-700"
          onClick={() => { setFormOpen(false); setFormErrors({}); }}
        />
      )}
    </div>
  );
}