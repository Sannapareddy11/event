import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { auditAPI } from "@/lib/api";
import { Search, Eye, Trash2, ChevronLeft, ChevronRight, RefreshCw, Grid, List, Download, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

const PAGE_SIZE = 15;

export default function AuditLogs() {
  const [logs,        setLogs]        = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [searchTerm,  setSearchTerm]  = useState("");
  const [viewingLog,  setViewingLog]  = useState(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // View state
  const [viewMode, setViewMode] = useState('list');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await auditAPI.getAll();
      setLogs(Array.isArray(data) ? data : data.logs || []);
    } catch (err) {
      toast({ title: "Failed to load audit logs", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const filtered = logs.filter(l => {
    const s = searchTerm.toLowerCase();
    const matchesSearch = [l.action, l.user, l.resource, l.ipAddress].some(f =>
      (f || "").toLowerCase().includes(s)
    );
    
    return matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleDelete = async (id) => {
    try {
      await auditAPI.delete(id);
      setLogs(prev => prev.filter(l => l._id !== id));
      toast({ title: "Log deleted" });
    } catch (err) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Timestamp', 'User', 'Action', 'Resource', 'IP Address', 'Severity', 'Details'],
      ...filtered.map(log => [
        log.createdAt ? new Date(log.createdAt).toLocaleString() : '',
        log.user || log.userId || 'System',
        log.action || '',
        log.resource || '',
        log.ipAddress || '',
        log.severity || 'low',
        log.details || ''
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle view mode
  const toggleViewMode = () => {
    setViewMode(prev => prev === 'list' ? 'grid' : 'list');
  };

  const severityColor = (s) => {
    if (!s) return "secondary";
    const m = { low: "secondary", medium: "default", high: "destructive", critical: "destructive" };
    return m[s.toLowerCase()] || "secondary";
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Audit Logs</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Audit Logs</h1>
          </div>
          <div className="flex sm:justify-end">
            <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />Refresh
            </Button>
          </div>
        </div>
      </div>

      
      <Card>
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          {/* Single row: Search (left) + Controls (right) */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search..."
                className="pl-8 h-9 text-sm w-full"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={toggleViewMode} variant="outline" size="sm" className="h-9">
                {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
                <span className="ml-2 text-xs">{viewMode === 'grid' ? 'List' : 'Grid'}</span>
              </Button>
              <Button onClick={handleExport} variant="outline" size="sm" className="h-9">
                <Download className="h-4 w-4" />
                <span className="ml-2 text-xs">Export</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          {viewMode === 'list' ? (
            <div className="space-y-4">
              {/* Desktop Table View */}
              <div className="hidden sm:block overflow-x-auto">
                <div className="min-w-[600px]">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b sticky top-0 bg-card z-10">
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground min-w-[150px]">Timestamp</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground min-w-[100px]">User</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground min-w-[200px]">Action</th>
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground min-w-[100px]">Severity</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground min-w-[100px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && (
                        <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Loading audit logs...</td></tr>
                      )}
                      {!loading && paginated.length === 0 && (
                        <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">
                          {searchTerm ? "No logs match your search." : "No audit logs found."}
                        </td></tr>
                      )}
                      {!loading && paginated.map(log => (
                        <tr key={log._id} className="border-b last:border-0 hover:bg-muted/50">
                          <td className="py-3 px-3 whitespace-nowrap text-xs text-muted-foreground">
                            <div className="max-w-[150px] truncate">
                              {log.createdAt ? new Date(log.createdAt).toLocaleString('en-US', { 
                                month: 'short', 
                                day: 'numeric', 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              }) : "â"}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="max-w-[100px] truncate font-medium text-sm">{log.user || log.userId || "System"}</div>
                          </td>
                          <td className="py-3 px-3 font-medium">
                            <div className="max-w-[200px] truncate" title={log.action || ""}>
                              {log.action || "â"}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <Badge variant={severityColor(log.severity)} className="text-xs">{log.severity || "low"}</Badge>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex gap-2 justify-center">
                              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setViewingLog(log); setViewOpen(true); }}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => handleDelete(log._id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {/* Mobile Card View */}
              <div className="sm:hidden space-y-3">
                {loading && (
                  <div className="py-8 text-center text-muted-foreground">Loading audit logs...</div>
                )}
                {!loading && paginated.length === 0 && (
                  <div className="py-8 text-center text-muted-foreground">
                    {searchTerm ? "No logs match your search." : "No audit logs found."}
                  </div>
                )}
                {!loading && paginated.map(log => (
                  <div key={log._id} className="bg-white dark:bg-card border dark:border-border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-mono text-xs text-gray-500 dark:text-gray-400 mb-1">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString('en-US', { 
                            month: 'short', 
                            day: 'numeric', 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          }) : "â"}
                        </div>
                        <h3 className="font-semibold text-sm mb-1 line-clamp-2 text-gray-800 dark:text-foreground" title={log.action || ""}>{log.action || "No Action"}</h3>
                        <p className="text-xs text-muted-foreground">{log.user || log.userId || "System"}</p>
                      </div>
                      <Badge variant={severityColor(log.severity)} className="text-xs flex-shrink-0 ml-2">{log.severity || "low"}</Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs mb-3">
                      {log.resource && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Resource:</span>
                          <span className="truncate ml-2 max-w-[120px]">{log.resource}</span>
                        </div>
                      )}
                      {log.ipAddress && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">IP:</span>
                          <span className="font-mono truncate max-w-[120px]">{log.ipAddress}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex justify-end pt-3 border-t">
                      <div className="flex gap-2">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setViewingLog(log); setViewOpen(true); }}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(log._id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {loading && (
                <div className="col-span-full py-8 text-center text-muted-foreground">Loading audit logs...</div>
              )}
              {!loading && paginated.length === 0 && (
                <div className="col-span-full py-8 text-center text-muted-foreground">
                  {searchTerm ? "No logs match your search." : "No audit logs found."}
                </div>
              )}
              {!loading && paginated.map(log => (
                <div key={log._id} className="bg-white dark:bg-card border dark:border-border rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-xs text-gray-500 dark:text-gray-400 mb-1 truncate">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        }) : "â"}
                      </div>
                      <h3 className="font-semibold text-sm mb-1 line-clamp-2 text-gray-800 dark:text-foreground" title={log.action || ""}>{log.action || "No Action"}</h3>
                      <p className="text-xs text-muted-foreground truncate">{log.user || log.userId || "System"}</p>
                    </div>
                    <Badge variant={severityColor(log.severity)} className="text-xs flex-shrink-0 ml-2">{log.severity || "low"}</Badge>
                  </div>
                  
                  <div className="space-y-2 text-xs mb-3">
                    {log.resource && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Resource:</span>
                        <span className="truncate ml-2 max-w-[100px]">{log.resource}</span>
                      </div>
                    )}
                    {log.ipAddress && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">IP:</span>
                        <span className="font-mono truncate max-w-[100px]">{log.ipAddress}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex justify-end pt-3 border-t">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setViewingLog(log); setViewOpen(true); }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(log._id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
              <span className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} entries
              </span>
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <Button size="sm" variant="outline" disabled={currentPage === 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="h-8 w-8 p-0">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                {/* Smart pagination with limited page numbers */}
                {(() => {
                  const maxVisiblePages = 5;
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
                    <Button
                      key={pageNum}
                      size="sm"
                      variant={currentPage === pageNum ? "default" : "outline"}
                      onClick={() => setCurrentPage(pageNum)}
                      className="h-8 w-8 p-0 text-xs"
                    >
                      {pageNum}
                    </Button>
                  ));
                })()}
                
                <Button size="sm" variant="outline" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className="h-8 w-8 p-0">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/*  VIEW HALF CANVAS  */}
      <div className={`fixed top-0 right-0 z-[60] w-full h-full sm:w-11/12 sm:h-auto sm:top-1/2 sm:-translate-y-1/2 sm:max-w-lg lg:w-2/5 bg-white dark:bg-background shadow-2xl transform transition-transform duration-700 ease-in-out ${
        viewOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-full sm:h-[80vh] sm:max-h-[80vh]">
          <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <Eye className="h-4 w-4 text-white" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-foreground">Audit Log Details</h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setViewOpen(false); setViewingLog(null); }}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
            <div className="p-4 flex-1 overflow-y-auto">
              {viewingLog && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(viewingLog).filter(([k]) => k !== "__v").map(([k, v]) => (
                    <div key={k} className="relative">
                      <div className="relative group">
                        <textarea
                          readOnly
                          value={typeof v === "object" ? JSON.stringify(v, null, 2) : String(v)}
                          className="w-full px-4 py-3 pt-6 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-background focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none min-h-[80px]"
                          placeholder=" "
                        />
                        <label className="absolute left-4 top-2 text-xs font-medium text-gray-600 dark:text-gray-400 transition-all duration-200 pointer-events-none">
                          {k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, ' $1').trim()}
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Backdrop overlay */}
      {viewOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[50] transition-opacity duration-700" style={{margin:"0px"}}
          onClick={() => { setViewOpen(false); setViewingLog(null); }}
        />
      )}
    </div>
  );
}
