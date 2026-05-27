import { useState, useEffect } from "react";
import { Calendar, Users, IndianRupee, Wallet, Building2, Clock, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { eventsAPI, staffAPI, tasksAPI, vendorAPI } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { formatINR } from "../../lib/utils";

const COLORS = ["hsl(152,55%,40%)", "hsl(197,71%,48%)", "hsl(43,96%,50%)", "hsl(0,72%,51%)"];

export default function CompanyAdminDashboard() {
  const { userName, user, role } = useRole();
  const [loading, setLoading] = useState(true);
  const [events,  setEvents]  = useState([]);
  const [staff,   setStaff]   = useState([]);
  const [tasks,   setTasks]   = useState([]);
  const [vendors, setVendors] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [monthlyEventData, setMonthlyEventData] = useState([]);
  const [upcomingEventData, setUpcomingEventData] = useState([]);
  const [statusMonth, setStatusMonth] = useState("all");
  const [statusYear,  setStatusYear] = useState("all");

  useEffect(() => {
    const load = async () => {
      try {
        // Backend already scopes all data by role — admin sees only their own
        const ev = await eventsAPI.getAll();
        const [tk, vn] = await Promise.all([tasksAPI.getAll(), vendorAPI.getAll()]);
        const st = (role === "admin" || role === "manager") ? await staffAPI.getAll() : [];
        const myEvents = Array.isArray(ev) ? ev : [];
        setEvents(myEvents);
        setStaff(  Array.isArray(st) ? st : []);
        setTasks(  Array.isArray(tk) ? tk : []);
        setVendors(Array.isArray(vn) ? vn : []);

        // Load per-event summaries for budget chart
        const sums = {};
        for (const e of myEvents.slice(0, 5)) {
          try {
            const s = await eventsAPI.getSummary(e._id);
            sums[e._id] = s.totals || {};
          } catch (_) {}
        }
        setSummaries(sums);
        setMonthlyEventData(generateMonthlyEventsData(myEvents));
        setUpcomingEventData(getUpcomingEvents(myEvents));
      } catch (_) {}
      finally { setLoading(false); }
    };
    load();
  }, []);

  // Helper functions to generate chart data
  const generateMonthlyEventsData = (events) => {
    if (!events || events.length === 0) {
      return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(month => ({
        month,
        events: 0
      }));
    }
    
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((month, index) => {
      const monthEvents = events.filter(e => {
        if (!e.createdAt) return false;
        const date = new Date(e.createdAt);
        return !isNaN(date.getTime()) && date.getMonth() === index;
      });
      
      return {
        month,
        events: monthEvents.length
      };
    });
  };

  const getUpcomingEvents = (events) => {
    if (!events || events.length === 0) return [];
    
    const now = new Date();
    return events
      .filter(e => {
        const eventDate = new Date(e.startDate || e.date);
        return eventDate >= now && (e.status === 'upcoming' || e.status === 'active');
      })
      .sort((a, b) => new Date(a.startDate || a.date) - new Date(b.startDate || b.date))
      .slice(0, 10);
  };
  
// KPI calculations — identical to original mockData version
   const totalBudget      = events.reduce((s, e) => s + (e.budget || 0), 0);
   const totalExpenses    = events.reduce((s, e) => s + (summaries[e._id]?.expenses || summaries[e._id]?.totalExpense || 0), 0);
  const budgetUsedPct    = totalBudget > 0 ? Math.round((totalExpenses / totalBudget) * 100) : 0;

  // Calculate staff allocated budgets across all events
  const staffAllocatedBudgets = {};
  events.forEach(event => {
    if (event.staffBudgets && typeof event.staffBudgets === 'object') {
      Object.entries(event.staffBudgets).forEach(([staffEmail, budget]) => {
        if (budget && budget > 0) {
          staffAllocatedBudgets[staffEmail] = (staffAllocatedBudgets[staffEmail] || 0) + budget;
        }
      });
    }
  });

  // Get staff names for allocated budgets
  const staffWithAllocatedBudgets = Object.entries(staffAllocatedBudgets).map(([email, budget]) => {
    const staffMember = staff.find(s => s.email === email);
    return {
      email,
      name: staffMember ? staffMember.name : email,
      budget,
      role: staffMember?.role?.name || 'Staff'
    };
  }).sort((a, b) => b.budget - a.budget);

  
  const upcomingEventsCount = events.filter(e => e.status === "upcoming").length;
  const completedEvents  = events.filter(e => e.status === "completed").length;
  const activeEvents     = events.filter(e => e.status === "active" || e.status === "ongoing").length;

  // Helper function to generate monthly trend data
  const generateMonthlyTrendData = (events) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    
    return months.slice(0, currentMonth + 1).map((month, index) => {
      const monthEvents = events.filter(e => {
        if (!e.createdAt) return false;
        const eventDate = new Date(e.createdAt);
        return eventDate.getMonth() === index && eventDate.getFullYear() === new Date().getFullYear();
      });
      
      return {
        month,
        events: monthEvents.length,
        budget: monthEvents.reduce((sum, e) => sum + (e.budget || 0), 0),
        expenses: monthEvents.reduce((sum, e) => sum + (summaries[e._id]?.totalExpense || 0), 0)
      };
    });
  };

  // Budget vs Expenses bar chart — same shape as original budgetVsExpensesData
  const budgetVsExpensesData = events.slice(0, 5).map(e => ({
    event:    (e.title || "Event").slice(0, 10),
    budget:   e.budget || 0,
    expenses: summaries[e._id]?.totalExpense || 0,
  }));

  // Task pie chart — same shape as original taskCompletionData
  const taskCompletionData = [
    { name: "Pending",     value: tasks.filter(t => t.status === "pending").length },
    { name: "In Progress", value: tasks.filter(t => t.status === "in_progress").length },
    { name: "Completed",   value: tasks.filter(t => t.status === "completed").length },
    { name: "Overdue",     value: tasks.filter(t => t.status === "overdue").length },
  ].filter(d => d.value > 0);

  // Filtered event status data
  const eventStatusData = (() => {
    const filtered = events.filter(e => {
      const d = new Date(e.startDate || e.date || e.createdAt);
      if (isNaN(d)) return true;
      if (statusMonth !== "all" && d.getMonth() !== Number(statusMonth)) return false;
      if (statusYear  !== "all" && d.getFullYear() !== Number(statusYear))  return false;
      return true;
    });
    return [
      { name: "Upcoming",  value: filtered.filter(e => e.status === "upcoming").length },
      { name: "Active",    value: filtered.filter(e => e.status === "active").length },
      { name: "Completed", value: filtered.filter(e => e.status === "completed").length },
      { name: "Cancelled", value: filtered.filter(e => e.status === "cancelled").length },
    ].filter(d => d.value > 0);
  })();

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-muted-foreground">
      Loading dashboard…
    </div>
  );

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      {/* Header — breadcrumb matches original exactly */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Dashboard</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold break-words">
                {role === "admin" ? "Admin Dashboard" :
                 role === "manager" ? "Manager Dashboard" :
                 role === "staff" ? "Staff Dashboard" :
                 role === "user" ? "User Dashboard" : "Dashboard"}
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards — Mobile Width Optimized */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
        <div className="w-full">
          <StatCard title="Total Events"    value={events.length}   icon={Calendar} />
        </div>
        <div className="w-full">
          <StatCard title="Upcoming Events" value={upcomingEventsCount}   icon={Clock} />
        </div>
        <div className="w-full">
          <StatCard title="Total Staff"     value={staff.length}     icon={Users} />
        </div>
        <div className="w-full">
          <StatCard title="Total Vendors"   value={vendors.length}   icon={Building2} />
        </div>
        <div className="w-full">
          <StatCard title="Budget Used"     value={`${budgetUsedPct}%`} icon={Wallet} />
        </div>
        <div className="w-full">
          <StatCard
            title="Expenses"
            value={`₹${(totalExpenses / 100000).toFixed(1)}L`}
            icon={IndianRupee}
          />
        </div>
      </div>

      {/* Charts — Mobile Optimized */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Budget vs Expenses — TWO bars, same colors as original */}
        <Card className="w-full">
          <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
            <CardTitle className="text-sm sm:text-sm md:text-base">Budget vs Expenses</CardTitle>
          </CardHeader>
          <CardContent className="px-4 sm:px-4 md:px-6">
            <div className="h-[200px] sm:h-[220px] md:h-[250px] w-full">
              {budgetVsExpensesData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                  No events yet. <Link to="/events" className="ml-1 text-primary underline">Create one</Link>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetVsExpensesData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="event"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }}
                      tickFormatter={v => `₹${v / 100000}L`}
                    />
                    <Tooltip formatter={v => `${formatINR(v)}`} />
                    {/* Green bar = Budget, Yellow bar = Expenses — exactly like original */}
                    <Bar dataKey="budget"   fill="hsl(172,66%,30%)" radius={[4, 4, 0, 0]} name="Budget" />
                    <Bar dataKey="expenses" fill="hsl(43,96%,50%)"  radius={[4, 4, 0, 0]} name="Expenses" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Event Status Pie with Month/Year Filters */}
        <Card className="w-full">
          <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-sm sm:text-sm md:text-base">Event Status</CardTitle>
              <div className="flex flex-wrap gap-2">
                <select
                  value={statusMonth}
                  onChange={e => setStatusMonth(e.target.value)}
                  className="text-xs px-2 py-1.5 border border-input bg-background rounded-md focus:outline-none h-8"
                >
                  <option value="all">All months</option>
                  {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
                    .map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
                <select
                  value={statusYear}
                  onChange={e => setStatusYear(e.target.value)}
                  className="text-xs px-2 py-1.5 border border-input bg-background rounded-md focus:outline-none h-8"
                >
                  <option value="all">All years</option>
                  {[2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-4 md:px-6">
            <div className="h-[200px] sm:h-[220px] md:h-[250px] w-full">
              {eventStatusData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                  No events for this period
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={eventStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {eventStatusData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="flex flex-wrap gap-2 justify-center -mt-2">
              {eventStatusData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1 text-xs">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  {d.name} ({d.value})
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Events + Upcoming Events */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          <Card className="lg:col-span-2 w-full">
            <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
              <CardTitle className="text-sm sm:text-sm md:text-base">Monthly Events</CardTitle>
            </CardHeader>
            <CardContent className="px-4 sm:px-4 md:px-6">
              <div className="h-[220px] sm:h-[240px] md:h-[280px] lg:h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyEventData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }} />
                    <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }} />
                    <Tooltip formatter={(v) => [`${v} events`, "Count"]} />
                    <Bar dataKey="events" fill="hsl(197,71%,48%)" radius={[4, 4, 0, 0]} name="Events" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="w-full">
            <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
              <CardTitle className="text-sm sm:text-sm md:text-base">Upcoming Events</CardTitle>
            </CardHeader>
            <CardContent className="px-4 sm:px-4 md:px-6">
              <div className="h-[220px] sm:h-[240px] md:h-[280px] lg:h-[300px] w-full">
                {upcomingEventData.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                    No upcoming events
                  </div>
                ) : (
                  <div className="space-y-2 max-h-full overflow-y-auto">
                    {upcomingEventData.slice(0, 8).map(event => (
                      <div key={event._id} className="flex items-start justify-between gap-2 text-xs border-b pb-2 last:border-0">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate" title={event.title}>{event.title}</p>
                          <p className="text-muted-foreground truncate">
                            {event.location || 'No location'}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {new Date(event.startDate || event.date).toLocaleDateString()}
                          </p>
                        </div>
                        <StatusBadge status={event.status || 'upcoming'} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Staff Budget Allocation */}
      <Card className="w-full">
        <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
          <CardTitle className="text-sm sm:text-sm md:text-base">Staff Budget Allocation</CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-4 md:px-6">
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <div className="min-w-[300px] sm:min-w-full">
              {staffWithAllocatedBudgets.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No staff budgets allocated yet.{" "}
                  <Link to="/events" className="text-primary underline">Allocate budgets in events</Link>
                </p>
              ) : (
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Staff Name</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Role</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Allocated Budget</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffWithAllocatedBudgets.slice(0, 10).map((staff, index) => (
                      <tr key={staff.email} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-2 px-2 sm:px-3 font-medium max-w-[120px] truncate">
                          <span className="block" title={staff.name}>{staff.name}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 hidden sm:table-cell max-w-[100px] truncate">
                          {staff.role}
                        </td>
                        <td className="py-2 px-2 sm:px-3 whitespace-nowrap font-medium text-green-600">
                          ₹{formatINR(staff.budget)}
                        </td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden md:table-cell max-w-[150px] truncate">
                          {staff.email}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          
          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3">
            {staffWithAllocatedBudgets.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No staff budgets allocated yet.{" "}
                <Link to="/events" className="text-primary underline">Allocate budgets in events</Link>
              </p>
            ) : (
              staffWithAllocatedBudgets.slice(0, 10).map((staff, index) => (
                <div key={staff.email} className="border rounded-lg p-3 hover:bg-muted/50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm truncate" title={staff.name}>{staff.name}</p>
                      <p className="text-xs text-muted-foreground">{staff.role}</p>
                    </div>
                    <span className="text-green-600 font-semibold text-sm">₹{formatINR(staff.budget)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{staff.email}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Events table — same columns as original */}
      <Card className="w-full">
        <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
          <CardTitle className="text-sm sm:text-sm md:text-base">Events</CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-4 md:px-6">
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <div className="min-w-[300px] sm:min-w-full">
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No events yet.{" "}
                  <Link to="/events" className="text-primary underline">Create one</Link>
                </p>
              ) : (
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Event</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Location</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Budget</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Status</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.slice(0, 5).map(e => (
                      <tr key={e._id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-2 px-2 sm:px-3 font-medium max-w-[80px] xs:max-w-[100px] sm:max-w-none truncate">
                          <span className="block" title={e.title}>{e.title}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 hidden sm:table-cell max-w-[100px] truncate">{e.location || "—"}</td>
                        <td className="py-2 px-2 sm:px-3 whitespace-nowrap">₹{((e.budget || 0) / 100000).toFixed(1)}L</td>
                        <td className="py-2 px-2 sm:px-3"><StatusBadge status={e.status} /></td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden md:table-cell whitespace-nowrap">
                          {(() => {
                            const eventDate = e.date || e.startDate || e.eventDate || e.createdAt;
                            return eventDate ? new Date(eventDate).toLocaleDateString("en-IN") : "—";
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          
          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3">
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No events yet.{" "}
                <Link to="/events" className="text-primary underline">Create one</Link>
              </p>
            ) : (
              events.slice(0, 5).map(e => (
                <div key={e._id} className="border rounded-lg p-3 hover:bg-muted/50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm truncate" title={e.title}>{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.location || "No location"}</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Budget:</span>
                    <span className="font-medium">₹{((e.budget || 0) / 100000).toFixed(1)}L</span>
                  </div>
                  {(() => {
                    const eventDate = e.date || e.startDate || e.eventDate || e.createdAt;
                    return eventDate ? (
                      <div className="flex justify-between text-xs mt-1">
                        <span className="text-muted-foreground">Date:</span>
                        <span>{new Date(eventDate).toLocaleDateString("en-IN")}</span>
                      </div>
                    ) : null;
                  })()}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Active Tasks table — same columns as original */}
      <Card className="w-full">
        <CardHeader className="pb-3 px-4 sm:px-4 md:px-6">
          <CardTitle className="text-sm sm:text-sm md:text-base">Active Tasks</CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-4 md:px-6">
          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <div className="min-w-[300px] sm:min-w-full">
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No tasks yet.{" "}
                  <Link to="/tasks" className="text-primary underline">Create one</Link>
                </p>
              ) : (
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Task</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Event</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Assigned</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Deadline</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden lg:table-cell">Priority</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.slice(0, 5).map(t => (
                      <tr key={t._id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-2 px-2 sm:px-3 font-medium max-w-[100px] xs:max-w-[120px] sm:max-w-none truncate">
                          <span className="block" title={t.title || t.name}>{t.title || t.name}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 hidden sm:table-cell max-w-[100px] truncate">
                          {(() => {
                            const eventId = t.eventId || t.event || t.eventId?._id;
                            const event = events.find(e => e._id === eventId);
                            return event?.title || t.eventName || t.event?.title || "—";
                          })()}
                        </td>
                        <td className="py-2 px-2 sm:px-3 text-xs sm:text-sm max-w-[80px] truncate">
                          {typeof t.assignedTo === 'object' && t.assignedTo?.name 
                            ? t.assignedTo.name 
                            : typeof t.assignedTo === 'string' 
                            ? t.assignedTo 
                            : "—"}
                        </td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground text-xs whitespace-nowrap">{t.dueDate || t.deadline || "—"}</td>
                        <td className="py-2 px-2 sm:px-3 hidden lg:table-cell"><StatusBadge status={t.priority || "medium"} /></td>
                        <td className="py-2 px-2 sm:px-3"><StatusBadge status={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          
          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3">
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No tasks yet.{" "}
                <Link to="/tasks" className="text-primary underline">Create one</Link>
              </p>
            ) : (
              tasks.slice(0, 5).map(t => (
                <div key={t._id} className="border rounded-lg p-3 hover:bg-muted/50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm truncate" title={t.title || t.name}>{t.title || t.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(() => {
                          const eventId = t.eventId || t.event || t.eventId?._id;
                          const event = events.find(e => e._id === eventId);
                          return event?.title || t.eventName || t.event?.title || "No event";
                        })()}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Assigned:</span>
                      <span className="truncate max-w-[120px]">
                        {typeof t.assignedTo === 'object' && t.assignedTo?.name 
                          ? t.assignedTo.name 
                          : typeof t.assignedTo === 'string' 
                          ? t.assignedTo 
                          : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Deadline:</span>
                      <span>{t.dueDate || t.deadline || "—"}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
