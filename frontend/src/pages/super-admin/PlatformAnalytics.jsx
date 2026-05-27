import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usersAPI, eventsAPI, billingAPI } from "@/lib/api";
import { TrendingUp, Users, Building2, Calendar, IndianRupee, BarChart3, RefreshCw } from "lucide-react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import { formatINR } from "../../lib/utils";

const COLORS = ["hsl(172,66%,30%)", "hsl(152,55%,40%)", "hsl(197,71%,48%)", "hsl(0,72%,51%)", "hsl(259,84%,67%)"];

export default function PlatformAnalytics() {
  const [users,     setUsers]     = useState([]);
  const [events,    setEvents]    = useState([]);
  const [invoices,  setInvoices]  = useState([]);
  const [loading,   setLoading]   = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [u, e, inv] = await Promise.allSettled([
        usersAPI.getAll(), eventsAPI.getAll(), billingAPI.getInvoices()
      ]);
      if (u.status === "fulfilled") setUsers(Array.isArray(u.value) ? u.value : u.value.users || []);
      if (e.status === "fulfilled") setEvents(Array.isArray(e.value) ? e.value : e.value.events || []);
      if (inv.status === "fulfilled") setInvoices(Array.isArray(inv.value) ? inv.value : inv.value.invoices || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  // Derived stats
  const totalRevenue    = invoices.reduce((s, i) => s + (i.amount || 0), 0);
  const activeTenants   = users.filter(u => u.role === "admin" && u.status === "active").length;
  const totalEvents     = events.length;
  const activeUsers     = users.filter(u => u.status === "active").length;

  // Role distribution
  const roleCounts = users.reduce((acc, u) => { acc[u.role] = (acc[u.role] || 0) + 1; return acc; }, {});
  const roleData   = Object.entries(roleCounts).map(([name, value]) => ({ name, value }));

  // Event status distribution
  const statusCounts = events.reduce((acc, e) => { const s = e.status || "unknown"; acc[s] = (acc[s] || 0) + 1; return acc; }, {});
  const statusData   = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  // Monthly revenue from invoices
  const monthlyRev = invoices.reduce((acc, inv) => {
    if (!inv.createdAt) return acc;
    const month = new Date(inv.createdAt).toLocaleString("default", { month: "short", year: "2-digit" });
    acc[month] = (acc[month] || 0) + (inv.amount || 0);
    return acc;
  }, {});
  const revenueData = Object.entries(monthlyRev).slice(-8).map(([month, revenue]) => ({ month, revenue }));

  // Event types
  const typeCounts = events.reduce((acc, e) => { const t = e.type || e.eventType || "Other"; acc[t] = (acc[t] || 0) + 1; return acc; }, {});
  const typeData   = Object.entries(typeCounts).slice(0, 6).map(([name, count]) => ({ name, count }));

  const StatCard = ({ title, value, icon: Icon, sub }) => (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Platform Analytics</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Platform Analytics</h1>
          </div>
          <div className="flex sm:justify-end">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />Refresh
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">Loading analytics…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Revenue" value={`${formatINR(totalRevenue)}`} icon={IndianRupee} sub="From all invoices" />
            <StatCard title="Active Tenants" value={activeTenants} icon={Building2} sub="Company admins" />
            <StatCard title="Total Events" value={totalEvents} icon={Calendar} sub="All events" />
            <StatCard title="Active Users" value={activeUsers} icon={Users} sub="On the platform" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Monthly Revenue */}
            <Card>
              <CardHeader><CardTitle className="text-base">Monthly Revenue</CardTitle></CardHeader>
              <CardContent>
                {revenueData.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No invoice data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => [`${formatINR(v)}`, "Revenue"]} />
                      <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Event Types */}
            <Card>
              <CardHeader><CardTitle className="text-base">Events by Type</CardTitle></CardHeader>
              <CardContent>
                {typeData.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No event data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={typeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* User Role Distribution */}
            <Card>
              <CardHeader><CardTitle className="text-base">User Distribution by Role</CardTitle></CardHeader>
              <CardContent>
                {roleData.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No user data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={roleData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {roleData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Event Status */}
            <Card>
              <CardHeader><CardTitle className="text-base">Events by Status</CardTitle></CardHeader>
              <CardContent>
                {statusData.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No event data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
