import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRole } from "@/contexts/RoleContext";
import { notificationsAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import {
  Bell, CheckCircle, AlertTriangle, Info,
  Trash2, RefreshCw, CheckCheck, XCircle, ChevronLeft, ChevronRight
} from "lucide-react";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

// Map type → icon + colour classes
const TYPE_CONFIG = {
  success: { Icon: CheckCircle, bg: "bg-primary/10  dark:bg-primary/30",  text: "text-primary  dark:text-primary/80"  },
  warning: { Icon: AlertTriangle,bg: "bg-yellow-100 dark:bg-yellow-900/30", text: "text-yellow-600 dark:text-yellow-400" },
  error:   { Icon: XCircle,      bg: "bg-red-100    dark:bg-red-900/30",    text: "text-red-600    dark:text-red-400"    },
  info:    { Icon: Info,         bg: "bg-blue-100   dark:bg-blue-900/30",   text: "text-blue-600   dark:text-blue-400"   },
};

const ITEMS_PER_PAGE = 10;

const DASHBOARD_LINKS = {
  superadmin: "/super-admin",
  admin:      "/dashboard",
  manager:    "/dashboard",
  staff:      "/dashboard",
  user:       "/dashboard",
  vendor:     "/dashboard",
};

const fmtTime = (d) => {
  if (!d) return "—";
  const diff = Math.floor((Date.now() - new Date(d)) / 1000);
  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400)return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
};

export default function NotificationsPage() {
  const { role } = useRole();
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState("all"); // all | unread | read
  const [page,          setPage]          = useState(1);

  const dashLink = DASHBOARD_LINKS[role] || "/";

  // ── Fetch from backend ────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await notificationsAPI.getAll();
      setNotifications(data);
    } catch (err) {
      toast({ title: "Could not load notifications", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Mark one as read ──────────────────────────────────────
  const handleMarkRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    } catch (err) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // ── Mark all as read ──────────────────────────────────────
  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      toast({ title: "✅ All notifications marked as read" });
    } catch (err) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // ── Delete one ────────────────────────────────────────────
  const handleDelete = async (id) => {
    try {
      await notificationsAPI.delete(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
      toast({ title: "Notification deleted" });
    } catch (err) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // ── Clear all ─────────────────────────────────────────────
  const handleClearAll = async () => {
    if (!window.confirm("Clear all notifications?")) return;
    try {
      await notificationsAPI.clearAll();
      setNotifications([]);
      toast({ title: "✅ All notifications cleared" });
    } catch (err) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // ── Filtered list ─────────────────────────────────────────
  const filtered = notifications.filter(n => {
    if (filter === "unread") return !n.read;
    if (filter === "read")   return  n.read;
    return true;
  });

  // ── Pagination logic ───────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paged = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Reset page when filter changes
  useEffect(() => { setPage(1); }, [filter]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-4 max-w-4xl mx-auto">

      {/* Header */}
      <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={dashLink}>Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Notifications</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center justify-between mt-2">
          <div>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold">Notifications</h1>
            <p className="text-sm text-muted-foreground">Your personal activity feed</p>
          </div>
          {unreadCount > 0 && (
            <Badge variant="secondary" className="shrink-0">{unreadCount} unread</Badge>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto">
          {/* Filter tabs */}
          <div className="flex gap-1 p-1 bg-muted rounded-lg">
            {["all","unread","read"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-colors
                  ${filter === f ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {f} {f === "unread" && unreadCount > 0 ? `(${unreadCount})` : ""}
              </button>
            ))}
          </div>

          {/* Pagination info */}
          <div className="text-sm text-muted-foreground">
            {filtered.length > 0 && (
              <span>
                {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4 mr-1" /> Mark all read
            </Button>
          )}
          {notifications.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleClearAll}
              className="text-red-600 hover:text-red-700 border-red-200">
              <Trash2 className="h-4 w-4 mr-1" /> Clear all
            </Button>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-muted-foreground">
          <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading…
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Bell className="h-12 w-12 text-muted-foreground mb-4 opacity-40" />
            <h3 className="text-lg font-medium mb-1">
              {filter === "unread" ? "No unread notifications" :
               filter === "read"   ? "No read notifications"   :
               "No notifications yet"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {filter === "all"
                ? "Notifications will appear here when there is activity on your account."
                : `Switch to "All" to see all notifications.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2">
            {paged.map(n => {
            const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.info;
            const { Icon } = cfg;
            return (
              <Card key={n._id}
                className={`transition-colors hover:bg-muted/30 ${!n.read ? "border-l-4 border-l-primary" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className={`rounded-full p-2 flex-shrink-0 ${cfg.bg}`}>
                      <Icon className={`h-4 w-4 ${cfg.text}`} />
                    </div>

                    {/* Body */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                        {/* Actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {!n.read && (
                            <Button size="sm" variant="ghost" title="Mark as read"
                              className="h-7 w-7 p-0" onClick={() => handleMarkRead(n._id)}>
                              <CheckCircle className="h-4 w-4 text-primary" />
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" title="Delete"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-red-600"
                            onClick={() => handleDelete(n._id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{fmtTime(n.createdAt)}</span>
                          {n.module && n.module !== "General" && (
                            <Badge variant="outline" className="text-xs py-0">{n.module}</Badge>
                          )}
                        </div>
                        {n.read && (
                          <Badge variant="secondary" className="text-xs">Read</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <span className="text-sm text-muted-foreground">
              {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(n => (
                <Button key={n} variant={page === n ? "default" : "outline"} size="sm" className="min-w-[32px]" onClick={() => setPage(n)}>{n}</Button>
              ))}
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        </>
      )}
    </div>
  );
}