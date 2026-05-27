import { Building2, Users, Calendar, IndianRupee, UserCheck, UserX, TrendingUp, Activity, CheckCircle, Plus, Clock, TrendingDown, MessageSquare, AlertCircle } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { adminAPI, usersAPI, eventsAPI, billingAPI, supportTicketsAPI, revenueAPI, subscriptionAPI } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from "recharts";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect } from "react";
import { formatINR, formatINRCompact } from "../../lib/utils";

const COLORS = ["hsl(172,66%,30%)", "hsl(152,55%,40%)", "hsl(197,71%,48%)", "hsl(0,72%,51%)"];

export default function SuperAdminDashboard() {
  const isMobile = useIsMobile();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    totalTenants: 0,
    totalUsers: 0,
    totalCompanies: 0,
    totalIndividualUsers: 0,
    activeEvents: 0,
    totalRevenue: 0,
    newSignups: 0,
    recentCompanies: [],
    recentIndividualUsers: [],
    monthlyRevenue: [],
    eventDistribution: [],
    tenantGrowth: [],
    recentActivity: [],
    // New fields for individual dashboard features
    allEvents: [],
    eventSummaries: {},
    totalBudget: 0,
    totalExpenses: 0,
    totalIncome: 0,
    // Support ticket stats
    supportTickets: {
      total: 0,
      open: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      pending: 0
    }
  });

  // Fetch dashboard data from backend
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all data in parallel
      const [dashboardStats, allUsers, allEvents, allTransactions, supportTicketStats, allInvoices, subscriptionPlans] = await Promise.all([
        adminAPI.getDashboard().catch(() => ({})),
        usersAPI.getAll().catch(() => []),
        eventsAPI.getAll().catch(() => []),
        billingAPI.getTransactions().catch(() => []),
        supportTicketsAPI.getStats().catch(() => ({ total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0, pending: 0 })),
        revenueAPI.getAll().catch(() => []),
        subscriptionAPI.getPlans().catch(() => [])
      ]);

      // Calculate real stats
      const tenants = allUsers.filter(u => u.role === 'admin' || u.role === 'vendor' || u.role === 'user');
      // Use backend company count to match TenantManagement filtering
      const companyCount = dashboardStats.totalCompanies || 0;
      const individualCount = dashboardStats.totalIndividuals || 0;

      // Calculate arrays for recent items
      const companiesArray = allUsers.filter(u => u.role === 'admin' && u.type === 'company');
      const individualUsersArray = allUsers.filter(u => u.type === 'individual' && (u.role === 'admin' || u.role === 'user'));
      const totalEvents = allEvents.length;
      const activeEvents = allEvents.filter(e => e.status === 'active' || e.status === 'upcoming').length;
      const currentMonth = new Date().getMonth();
      const newSignups = allUsers.filter(u => {
        const createdAt = new Date(u.createdAt);
        return createdAt.getMonth() === currentMonth;
      }).length;

      // Calculate total revenue from paid invoices
      const paidInvoiceRevenue = allInvoices
        .filter(inv => inv.status === 'paid' && inv.amount)
        .reduce((sum, inv) => {
          const amount = parseFloat(inv.amount) || 0;
          return sum + amount;
        }, 0);
      
      // Calculate subscription revenue from PAID tenants only
      let subscriptionRevenue = 0;
      if (subscriptionPlans.length > 0) {
        // Find tenants with paid invoices
        const paidTenantIds = allInvoices
          .filter(inv => inv.status === 'paid')
          .map(inv => inv.vendor?._id || inv.vendor);
        
        subscriptionRevenue = tenants
          .filter(tenant => paidTenantIds.includes(tenant._id || tenant.id))
          .reduce((sum, tenant) => {
            const planAmount = subscriptionPlans.find(p => p.name?.toLowerCase() === tenant.plan?.toLowerCase())?.price || 0;
            return sum + parseFloat(planAmount);
          }, 0);
      }
      
      // Total revenue = only from paid subscriptions
      const totalRevenue = subscriptionRevenue;
      
      // Debug: log revenue calculation
      const paidTenantIds = allInvoices
        .filter(inv => inv.status === 'paid')
        .map(inv => inv.vendor?._id || inv.vendor);
      const paidTenants = tenants.filter(tenant => paidTenantIds.includes(tenant._id || tenant.id));
      
      console.log('Revenue Debug:', {
        totalInvoices: allInvoices.length,
        paidInvoices: allInvoices.filter(inv => inv.status === 'paid').length,
        paidInvoicesWithAmount: allInvoices.filter(inv => inv.status === 'paid' && inv.amount).length,
        paidInvoiceRevenue: paidInvoiceRevenue,
        subscriptionPlansCount: subscriptionPlans.length,
        tenantsCount: tenants.length,
        paidTenantsCount: paidTenants.length,
        paidTenantIds: paidTenantIds,
        subscriptionRevenue: subscriptionRevenue,
        totalRevenue: totalRevenue,
        allInvoicesData: allInvoices.map(inv => ({
          id: inv._id,
          amount: inv.amount,
          status: inv.status,
          vendor: inv.vendor?.name || inv.vendor,
          parsedAmount: parseFloat(inv.amount) || 0
        })),
        subscriptionPlans: subscriptionPlans.map(p => ({ name: p.name, price: p.price })),
        tenantsWithPlans: tenants.map(t => ({ name: t.name, plan: t.plan }))
      });

      // Load event summaries for financial data
      const eventSummaries = {};
      const totalBudget = allEvents.reduce((sum, e) => sum + (e.budget || 0), 0);
      let totalExpenses = 0;
      let totalIncome = 0;

      for (const event of allEvents.slice(0, 10)) {
        try {
          const summary = await eventsAPI.getSummary(event._id);
          eventSummaries[event._id] = summary.totals;
          totalExpenses += summary.totals?.totalExpense || 0;
          totalIncome += summary.totals?.totalIncome || 0;
        } catch (_) {}
      }

      // Prepare chart data
      const monthlyRevenue = generateMonthlyRevenueData(allInvoices);
      const eventDistribution = generateEventDistributionData(allEvents);
      const tenantGrowth = generateTenantGrowthData(companiesArray, individualUsersArray);
      const recentActivity = generateRecentActivityData(allUsers);

      setDashboardData({
        totalTenants: tenants.length,
        totalUsers: allUsers.length,
        totalCompanies: companyCount,
        totalIndividualUsers: individualCount,
        totalEvents: totalEvents,
        activeEvents,
        totalRevenue,
        newSignups,
        recentCompanies: companiesArray.slice(0, 5),
        recentIndividualUsers: individualUsersArray.slice(0, 5),
        monthlyRevenue,
        eventDistribution,
        tenantGrowth,
        recentActivity,
        // New fields
        allEvents,
        eventSummaries,
        totalBudget,
        totalExpenses,
        totalIncome,
        // Support ticket stats
        supportTickets: supportTicketStats
      });
      
      // Debug logging
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  // Helper functions to generate chart data
  const generateMonthlyRevenueData = (invoices) => {
    if (!invoices || invoices.length === 0) {
      // Return empty data for all months if no invoices
      return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(month => ({
        month,
        revenue: 0
      }));
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((month, index) => {
      const monthRevenue = invoices.filter(inv => {
        if (!inv.createdAt) return false;
        const date = new Date(inv.createdAt);
        return !isNaN(date.getTime()) && date.getMonth() === index && inv.status === 'paid';
      }).reduce((sum, inv) => {
        const amount = inv.amount || 0;
        return sum + (parseFloat(amount) || 0);
      }, 0);

      return {
        month,
        revenue: monthRevenue
      };
    });
  };

  const generateEventDistributionData = (events) => {
    if (!events || events.length === 0) return [];
    
    // Get all unique event statuses from actual data
    const eventStatuses = {};
    events.forEach(event => {
      const status = event.status || "unknown";
      eventStatuses[status] = (eventStatuses[status] || 0) + 1;
    });
    
    // Convert to chart format and sort by count
    return Object.entries(eventStatuses)
      .map(([status, count]) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: count
      }))
      .sort((a, b) => b.value - a.value);
  };

  const generateTenantGrowthData = (companies, individualUsers) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const currentYear = new Date().getFullYear();
    
    return months.map((month, index) => {
      const monthIndex = index + 1; // 1-12 for months
      const companiesCount = companies.filter(c => {
        if (!c.createdAt) return false;
        const createdDate = new Date(c.createdAt);
        return createdDate.getFullYear() === currentYear && 
               createdDate.getMonth() + 1 === monthIndex;
      }).length;
      
      const individualsCount = individualUsers.filter(u => {
        if (!u.createdAt) return false;
        const createdDate = new Date(u.createdAt);
        return createdDate.getFullYear() === currentYear && 
               createdDate.getMonth() + 1 === monthIndex;
      }).length;
      
      return { month, companies: companiesCount, individuals: individualsCount };
    });
  };

  const generateRecentActivityData = (users) => {
    return users
      .filter(u => u.createdAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6)
      .map(u => ({
        id: u._id,
        action: `New ${u.role} created`,
        user: u.name,
        module: 'User Management',
        timestamp: new Date(u.createdAt).toLocaleString()
      }));
  };

  const handleRefresh = (cardTitle) => {
    // Add refresh logic here
  };

  const handleExport = (cardTitle) => {
    // Add export logic here
  };

  const handleViewDetails = (cardTitle) => {
    // Add navigation logic here
  };

  const handleSettings = (cardTitle) => {
    // Add settings logic here
  };

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/super-admin">Super Admin</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Dashboard</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold break-words">Platform Overview</h1>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
          <div className="col-span-1 xs:col-span-1 sm:col-span-1">
            <StatCard 
              title="Companies" 
              value={dashboardData.totalCompanies} 
              icon={Building2} 
              loading={loading}
            />
          </div>
          <div className="col-span-1 xs:col-span-1 sm:col-span-1">
            <StatCard 
              title="Individual Users" 
              value={dashboardData.totalIndividualUsers} 
              icon={Users} 
              loading={loading}
            />
          </div>
          <div className="col-span-1 xs:col-span-1 sm:col-span-1">
            <StatCard 
              title="Total Events" 
              value={dashboardData.totalEvents} 
              icon={Calendar} 
              loading={loading}
            />
          </div>
          <div className="col-span-1 xs:col-span-1 sm:col-span-1">
            <StatCard 
              title="Total Revenue" 
              value={formatINRCompact(dashboardData.totalRevenue)} 
              icon={IndianRupee} 
              loading={loading}
            />
          </div>
          <div className="col-span-1 xs:col-span-1 sm:col-span-1">
            <StatCard
              title="New Signups"
              value={dashboardData.newSignups}
              icon={TrendingUp}
              loading={loading}
            />
          </div>
          {/* <div className="col-span-1 xs:col-span-1 sm:col-span-1">
            <StatCard
              title="Open Tickets"
              value={dashboardData.supportTickets.open}
              icon={MessageSquare}
              loading={loading}
            />
          </div> */}

        </div>
      </div>

      {/* Charts Row */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
          <Card className="lg:col-span-2 w-full">
            <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
              <CardTitle className="text-xs sm:text-sm md:text-base">Monthly Revenue</CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 md:px-6">
              <div className="h-[200px] sm:h-[240px] md:h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dashboardData.monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: isMobile ? 10 : 12 }} />
                    <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: isMobile ? 10 : 12 }} tickFormatter={v => formatINRCompact(v)} />
                    <Tooltip formatter={(v) => [`${formatINR(v)}`, "Revenue"]} />
                    <Line type="monotone" dataKey="revenue" stroke="hsl(172,66%,30%)" strokeWidth={2} dot={{ fill: "hsl(172,66%,30%)", r: isMobile ? 3 : 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="w-full">
            <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
              <CardTitle className="text-xs sm:text-sm md:text-base">Events by Status</CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 md:px-6">
              <div className="h-[200px] sm:h-[240px] md:h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboardData.eventDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={isMobile ? 32 : 55}
                      outerRadius={isMobile ? 58 : 85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {dashboardData.eventDistribution.map((entry, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 md:gap-3 justify-center -mt-2 sm:-mt-4">
                  {dashboardData.eventDistribution.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-1 text-xs">
                      <div className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                      <span className="hidden xs:inline">{isMobile ? d.name.slice(0, 3) : d.name.slice(0, 4)}</span>
                      <span className="xs:hidden sm:inline">{d.name}</span>
                      ({d.value})
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tenant Growth + Recent Activity */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          <Card className="w-full">
            <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
              <CardTitle className="text-xs sm:text-sm md:text-base">Tenant Growth</CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 md:px-6">
              <div className="h-[180px] sm:h-[200px] md:h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardData.tenantGrowth} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: isMobile ? 9 : 11 }} />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: isMobile ? 9 : 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: isMobile ? 10 : 12 }} />
                    <Bar dataKey="companies" fill="hsl(172,66%,30%)" radius={[4, 4, 0, 0]} name="Companies" />
                    <Bar dataKey="individuals" fill="hsl(152,55%,40%)" radius={[4, 4, 0, 0]} name="Individuals" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="w-full">
            <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
              <CardTitle className="text-xs sm:text-sm md:text-base">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 md:px-6">
              <div className="space-y-2 sm:space-y-3 max-h-[180px] sm:max-h-[200px] md:max-h-[220px] overflow-y-auto">
                {dashboardData.recentActivity.map(log => (
                  <div key={log.id} className="flex items-start justify-between gap-2 text-xs sm:text-sm border-b pb-2 last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{log.action}</p>
                      <p className="text-xs text-muted-foreground truncate">{log.user} · {log.module}</p>
                    </div>
                    <p className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">{log.timestamp.split(" ")[1]}</p>
                  </div>
                ))}
                {dashboardData.recentActivity.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-4">No recent activity</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>



      {/* Recent Companies Table */}
      <div className="px-1 sm:px-2 md:px-0">
        <Card className="w-full">
          <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
            <CardTitle className="text-xs sm:text-sm md:text-base">Recent Companies</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-4 md:px-6">
            <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
              <div className="min-w-[320px] sm:min-w-full">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b sticky top-0 bg-card z-10">
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Name</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Email</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden xs:table-cell">Type</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Status</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.recentCompanies.map(c => (
                      <tr key={c._id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-2 px-2 sm:px-3 font-medium max-w-[80px] xs:max-w-[100px] sm:max-w-none truncate">
                          <span className="block" title={c.name}>{c.name}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 max-w-[120px] truncate">
                          <span className="block" title={c.email}>{c.email}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 hidden xs:table-cell capitalize">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            c.type === 'company' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {c.type === 'company' ? 'Company' : 'Individual'}
                          </span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 hidden sm:table-cell">
                          <StatusBadge status={c.status || 'active'} />
                        </td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden md:table-cell text-xs">
                          {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                    {dashboardData.recentCompanies.length === 0 && (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-muted-foreground">
                          No companies found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Individual Users Table */}
      <div className="px-1 sm:px-2 md:px-0">
        <Card className="w-full">
          <CardHeader className="pb-2 px-3 sm:px-4 md:px-6">
            <CardTitle className="text-xs sm:text-sm md:text-base">Recent Individual Users</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-4 md:px-6">
            <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
              <div className="min-w-[320px] sm:min-w-full">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b sticky top-0 bg-card z-10">
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Name</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Email</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Status</th>
                      <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden lg:table-cell">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.recentIndividualUsers.map(u => (
                      <tr key={u._id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-2 px-2 sm:px-3 font-medium max-w-[100px] truncate">
                          <span className="block" title={u.name}>{u.name}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 max-w-[120px] truncate">
                          <span className="block" title={u.email}>{u.email}</span>
                        </td>
                        <td className="py-2 px-2 sm:px-3 hidden sm:table-cell">
                          <StatusBadge status={u.status || 'active'} />
                        </td>
                        <td className="py-2 px-2 sm:px-3 text-muted-foreground hidden lg:table-cell text-xs">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                    {dashboardData.recentIndividualUsers.length === 0 && (
                      <tr>
                        <td colSpan="4" className="py-8 text-center text-muted-foreground">
                          No individual users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
