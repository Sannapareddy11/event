import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Bell, CheckCircle, AlertTriangle, Info, X, MoreHorizontal, Trash2, Eye, RefreshCw, BellOff } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { notificationsAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

const TYPE_META = {
  info:    { icon: Info,          color: "text-blue-600 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-950/30",   border: "border-blue-200 dark:border-blue-800"  },
  success: { icon: CheckCircle,   color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-950/30",  border: "border-green-200 dark:border-green-800" },
  warning: { icon: AlertTriangle, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/30",  border: "border-amber-200 dark:border-amber-800" },
  error:   { icon: AlertTriangle, color: "text-red-600 dark:text-red-400",   bg: "bg-red-50 dark:bg-red-950/30",    border: "border-red-200 dark:border-red-800"   },
};

const fmtDate = (d) => {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const dy = Math.floor(h / 24);
  if (dy < 7) return `${dy}d ago`;
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(false);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [viewOpen,      setViewOpen]      = useState(false);
  const [deleteOpen,    setDeleteOpen]    = useState(false);
  const [selected,      setSelected]      = useState(null);
  const [typeFilter,    setTypeFilter]    = useState("all");
  const [readFilter,    setReadFilter]    = useState("all");
  const [saving,        setSaving]        = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, countData] = await Promise.allSettled([
        notificationsAPI.getAll(),
        notificationsAPI.getUnread(),
      ]);
      setNotifications(data.status === "fulfilled" && Array.isArray(data.value) ? data.value : []);
      setUnreadCount(countData.status === "fulfilled" ? (countData.value?.count ?? 0) : 0);
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleMarkRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications(p => p.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(p => Math.max(0, p - 1));
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
  };

  const handleMarkAllRead = async () => {
    setSaving(true);
    try {
      await notificationsAPI.markAllRead();
      setNotifications(p => p.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
      toast({ title: "✅ All marked as read" });
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await notificationsAPI.delete(selected._id);
      setNotifications(p => p.filter(n => n._id !== selected._id));
      if (!selected.read) setUnreadCount(p => Math.max(0, p - 1));
      toast({ title: "✅ Notification deleted" });
      setDeleteOpen(false);
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleClearAll = async () => {
    setSaving(true);
    try {
      await notificationsAPI.clearAll();
      setNotifications([]);
      setUnreadCount(0);
      toast({ title: "✅ All notifications cleared" });
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const openView = (n) => {
    setSelected(n);
    setViewOpen(true);
    if (!n.read) handleMarkRead(n._id);
  };

  // Filtering
  const filtered = notifications.filter(n => {
    if (typeFilter !== "all" && n.type !== typeFilter) return false;
    if (readFilter === "unread" && n.read)   return false;
    if (readFilter === "read"   && !n.read)  return false;
    return true;
  });

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Notifications</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="flex items-center gap-2 mt-1">
              <h1 className="text-2xl font-bold">Notifications</h1>
              {unread > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-red-500 text-white">{unread}</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{notifications.length} total · {unread} unread</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />Refresh
            </Button>
            {unread > 0 && (
              <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={saving}>
                <CheckCircle className="h-4 w-4 mr-1.5" />Mark All Read
              </Button>
            )}
            {notifications.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleClearAll} disabled={saving} className="text-red-600 hover:text-red-700">
                <Trash2 className="h-4 w-4 mr-1.5" />Clear All
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "All",     value: "all"     },
          { label: "Unread",  value: "unread"  },
          { label: "Read",    value: "read"    },
        ].map(f => (
          <button key={f.value} onClick={() => setReadFilter(f.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${readFilter === f.value ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"}`}>
            {f.label}
          </button>
        ))}
        <div className="ml-2 flex gap-1">
          {["all","info","success","warning","error"].map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${typeFilter === t ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications list */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4].map(i => (
            <div key={i} className="rounded-xl border p-4 animate-pulse">
              <div className="flex gap-3">
                <div className="h-10 w-10 rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-1/3" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BellOff className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-lg font-medium">No notifications</p>
            <p className="text-sm text-muted-foreground mt-1">
              {readFilter !== "all" || typeFilter !== "all"
                ? "Try changing your filters"
                : "You're all caught up!"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(n => {
            const meta = TYPE_META[n.type] || TYPE_META.info;
            const Icon = meta.icon;
            return (
              <div key={n._id}
                className={`rounded-xl border p-4 transition-all hover:shadow-sm ${!n.read ? `${meta.bg} ${meta.border}` : "bg-card"}`}>
                <div className="flex items-start gap-3">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${!n.read ? "bg-white shadow-sm" : "bg-muted"}`}>
                    <Icon className={`h-5 w-5 ${meta.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className={`text-sm font-semibold ${!n.read ? "text-foreground" : "text-muted-foreground"}`}>{n.title}</p>
                          {!n.read && <span className="inline-block h-2 w-2 rounded-full bg-primary shrink-0" />}
                          <Badge variant="outline" className={`text-xs px-1.5 py-0 ${meta.color}`}>{n.type}</Badge>
                          {n.module && n.module !== "General" && (
                            <Badge variant="secondary" className="text-xs px-1.5 py-0">{n.module}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">{fmtDate(n.createdAt)}</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openView(n)}>
                            <Eye className="h-4 w-4 mr-2" />View
                          </DropdownMenuItem>
                          {!n.read && (
                            <DropdownMenuItem onClick={() => handleMarkRead(n._id)}>
                              <CheckCircle className="h-4 w-4 mr-2" />Mark as Read
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="text-red-600" onClick={() => { setSelected(n); setDeleteOpen(true); }}>
                            <Trash2 className="h-4 w-4 mr-2" />Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View Modal */}
      <Dialog open={viewOpen} onOpenChange={o => !o && setViewOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />Notification Details
            </DialogTitle>
          </DialogHeader>
          {selected && (() => {
            const meta = TYPE_META[selected.type] || TYPE_META.info;
            const Icon = meta.icon;
            return (
              <div className="space-y-4 py-2">
                <div className={`flex items-center gap-3 p-3 rounded-lg ${meta.bg} ${meta.border} border`}>
                  <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shrink-0">
                    <Icon className={`h-5 w-5 ${meta.color}`} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{selected.title}</p>
                    <div className="flex gap-1.5 mt-0.5 flex-wrap">
                      <Badge variant="outline" className={`text-xs ${meta.color}`}>{selected.type}</Badge>
                      {selected.module && selected.module !== "General" && (
                        <Badge variant="secondary" className="text-xs">{selected.module}</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Message</p>
                  <p className="text-sm">{selected.message}</p>
                </div>
                {selected.link && (
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Link</p>
                    <a href={selected.link} className="text-sm text-primary hover:underline">{selected.link}</a>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">{selected.createdAt ? new Date(selected.createdAt).toLocaleString("en-IN") : ""}</p>
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewOpen(false)} className="w-full">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Modal */}
      <Dialog open={deleteOpen} onOpenChange={o => !o && setDeleteOpen(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />Delete Notification
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Delete <strong className="text-foreground">"{selected?.title}"</strong>? This cannot be undone.</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving ? "Deleting…" : "Delete"}</Button>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
