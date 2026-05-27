import { useState, useEffect, useCallback } from "react";
import { Bell, Search, ChevronDown, Settings, LogOut, UserCircle, Calendar, Users, CheckCircle, AlertTriangle, Info, XCircle, RefreshCw, Ticket, Building2, ClipboardList, User as UserIcon } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useRole } from "@/contexts/RoleContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate } from "react-router-dom";
import { notificationsAPI, searchAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

const roleLabels = {
  superadmin: "Super Admin",
  admin:      "User", // Changed from "Company Admin" to "User"
};

const roleDashboardPaths = {
  superadmin: "/super-admin",
  admin:      "/dashboard", // Changed from "/user" to "/dashboard"
};

const roleSettingsPaths = {
  superadmin: "/super-admin/settings",
  admin:      "/settings", // Changed from "/user/settings" to "/settings"
  manager:    "/settings", // Added for manager role
  staff:      "/settings", // Added for staff role
};

export function AppHeader() {
  const { role, setRole, userName, tenantName, avatarUrl, logout } = useRole();
  const navigate = useNavigate();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  // Global search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState(null);

  // ── Load notifications ──────────────────────────────────────
  const loadNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    try {
      const data = await notificationsAPI.getAll();
      setNotifications(data.slice(0, 5)); // Show only 5 latest in header
      setUnreadCount(data.filter(n => !n.read).length);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoadingNotifications(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    // Refresh notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  // ── Notification type config ─────────────────────────────────
  const TYPE_CONFIG = {
    success: { Icon: CheckCircle, bg: "bg-green-100", text: "text-green-600" },
    warning: { Icon: AlertTriangle, bg: "bg-yellow-100", text: "text-yellow-600" },
    error: { Icon: XCircle, bg: "bg-red-100", text: "text-red-600" },
    info: { Icon: Info, bg: "bg-blue-100", text: "text-blue-600" },
  };

  const fmtTime = (d) => {
    if (!d) return "—";
    const diff = Math.floor((Date.now() - new Date(d)) / 1000);
    if (diff < 60)   return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400)return `${Math.floor(diff/3600)}h ago`;
    return `${Math.floor(diff/86400)}d ago`;
  };

  const initials = (userName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("") || "U";

  const handleRoleSwitch = (newRole) => {
    setRole(newRole);
    navigate(roleDashboardPaths[newRole]);
  };

  const handleOpenSettings = () => {
    const path = roleSettingsPaths[role] || "/settings";
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleOpenProfile = () => {
    navigate("/profile");
  };

  const handleOpenNotifications = () => {
    navigate("/notifications");
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      toast({ title: "Error", description: "Failed to mark as read", variant: "destructive" });
    }
  };

  const runSearch = useCallback(async (q) => {
    const query = String(q || "").trim();
    if (!query) { setSearchResults(null); return; }
    setSearchLoading(true);
    try {
      const res = await searchAPI.search(query, 6);
      setSearchResults(res?.results || null);
    } catch (e) {
      setSearchResults(null);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  // Debounce search while typing in dialog
  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => runSearch(searchQuery), 250);
    return () => clearTimeout(t);
  }, [searchQuery, searchOpen, runSearch]);

  const openResult = (type, item) => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults(null);
    if (type === "event") return navigate(`/events/${item._id}`);
    if (type === "staff") return navigate("/staff");
    if (type === "vendor") return navigate("/vendors");
    if (type === "client") return navigate("/clients");
    if (type === "attendee") return navigate("/attendees");
    if (type === "task") return navigate("/tasks");
    return;
  };

  const events = searchResults?.events || [];
  const staff = searchResults?.staff || [];
  const vendors = searchResults?.vendors || [];
  const clients = searchResults?.clients || [];
  const attendees = searchResults?.attendees || [];
  const tasks = searchResults?.tasks || [];

  return (
    <>
    <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
      <CommandInput
        placeholder="Search events, staff, vendors, clients, attendees, tasks…"
        value={searchQuery}
        onValueChange={setSearchQuery}
      />
      <CommandList>
        <CommandEmpty>
          {searchLoading ? "Searching…" : (searchQuery.trim() ? "No results found." : "Type to search.")}
        </CommandEmpty>

        {events.length > 0 && (
          <CommandGroup heading="Events">
            {events.map(ev => (
              <CommandItem key={ev._id} value={`${ev.title || ""} ${ev.location || ""}`} onSelect={() => openResult("event", ev)}>
                <Calendar className="mr-2 h-4 w-4" />
                <div className="min-w-0">
                  <div className="truncate">{ev.title || "Untitled Event"}</div>
                  <div className="text-xs text-muted-foreground truncate">{ev.location || ev.type || "—"}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {(events.length > 0) && <CommandSeparator />}

        {staff.length > 0 && (
          <CommandGroup heading="Staff">
            {staff.map(s => (
              <CommandItem key={s._id} value={`${s.name || ""} ${s.email || ""} ${s.phone || ""}`} onSelect={() => openResult("staff", s)}>
                <Users className="mr-2 h-4 w-4" />
                <div className="min-w-0">
                  <div className="truncate">{s.name || s.email || "Staff"}</div>
                  <div className="text-xs text-muted-foreground truncate">{s.email || s.phone || "—"}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {(staff.length > 0) && <CommandSeparator />}

        {vendors.length > 0 && (
          <CommandGroup heading="Vendors">
            {vendors.map(v => (
              <CommandItem key={v._id} value={`${v.name || ""} ${v.email || ""} ${v.phone || ""} ${v.company?.name || ""}`} onSelect={() => openResult("vendor", v)}>
                <Building2 className="mr-2 h-4 w-4" />
                <div className="min-w-0">
                  <div className="truncate">{v.name || v.company?.name || "Vendor"}</div>
                  <div className="text-xs text-muted-foreground truncate">{v.serviceType || v.email || "—"}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {(vendors.length > 0) && <CommandSeparator />}

        {clients.length > 0 && (
          <CommandGroup heading="Clients">
            {clients.map(c => (
              <CommandItem key={c._id} value={`${c.name || ""} ${c.email || ""} ${c.phone || ""} ${c.company || ""}`} onSelect={() => openResult("client", c)}>
                <UserIcon className="mr-2 h-4 w-4" />
                <div className="min-w-0">
                  <div className="truncate">{c.name || c.email || "Client"}</div>
                  <div className="text-xs text-muted-foreground truncate">{c.company || c.phone || "—"}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {(clients.length > 0) && <CommandSeparator />}

        {attendees.length > 0 && (
          <CommandGroup heading="Attendees">
            {attendees.map(a => (
              <CommandItem key={a._id} value={`${a.name || ""} ${a.email || ""} ${a.phone || ""}`} onSelect={() => openResult("attendee", a)}>
                <Ticket className="mr-2 h-4 w-4" />
                <div className="min-w-0">
                  <div className="truncate">{a.name || a.email || "Attendee"}</div>
                  <div className="text-xs text-muted-foreground truncate">{a.email || a.phone || "—"}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {(attendees.length > 0) && <CommandSeparator />}

        {tasks.length > 0 && (
          <CommandGroup heading="Tasks">
            {tasks.map(t => (
              <CommandItem key={t._id} value={`${t.name || ""} ${t.description || ""}`} onSelect={() => openResult("task", t)}>
                <ClipboardList className="mr-2 h-4 w-4" />
                <div className="min-w-0">
                  <div className="truncate">{t.name || "Task"}</div>
                  <div className="text-xs text-muted-foreground truncate">{t.status || "—"}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>

    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card px-4">
      <SidebarTrigger className="shrink-0" />

      <div className="hidden md:flex items-center gap-2 flex-1 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search events, staff, vendors, clients…"
            className="h-8 pl-8 bg-muted/50 border-0 cursor-pointer"
            readOnly
            onClick={() => setSearchOpen(true)}
          />
        </div>
      </div>

      <div className="flex-1" />

      <DropdownMenu open={notificationOpen} onOpenChange={setNotificationOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative h-9 w-9">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-xs text-white flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="text-xs font-medium">{unreadCount} unread</span>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="max-h-96 overflow-y-auto">
            {loadingNotifications ? (
              <div className="flex items-center justify-center p-4 text-muted-foreground">
                <RefreshCw className="h-4 w-4 animate-spin mr-2" /> Loading...
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-4 text-center text-muted-foreground">
                <Bell className="h-8 w-8 mb-2 opacity-40" />
                <p className="text-sm">No notifications yet</p>
                <p className="text-xs">Notifications will appear here</p>
              </div>
            ) : (
              <div className="p-2">
                {notifications.map(n => {
                  const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.info;
                  const { Icon } = cfg;
                  return (
                    <div key={n._id} className={`flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer ${!n.read ? 'bg-muted/30' : ''}`}>
                      <div className={`rounded-full p-1.5 flex-shrink-0 ${cfg.bg}`}>
                        <Icon className={`h-3 w-3 ${cfg.text}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{n.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">{fmtTime(n.createdAt)}</p>
                      </div>
                      {!n.read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(n._id);
                          }}
                          className="flex-shrink-0 p-1 rounded hover:bg-muted transition-colors"
                          title="Mark as read"
                        >
                          <CheckCircle className="h-3 w-3 text-green-600" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleOpenNotifications} className="text-center justify-center text-xs text-muted-foreground">
            View all notifications
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ThemeToggle />

      {/* User Avatar */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="flex items-center gap-2 pl-2 border-l text-left">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold overflow-hidden">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium leading-none">{userName}</p>
              <p className="text-xs text-muted-foreground">{tenantName}</p>
            </div>
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="text-xs text-muted-foreground">Account</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleOpenProfile}>
            <UserCircle className="mr-2 h-4 w-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleOpenSettings} className="settings-text">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
    </>
  );
}

