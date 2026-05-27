import { useState, useEffect } from "react";
import { IndianRupee, TrendingUp, TrendingDown, FileText, RefreshCw } from "lucide-react";
import { eventsAPI, billingAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { formatINR, formatINRCompact } from "../../lib/utils";
import { StatCard } from "@/components/dashboard/StatCard";

export default function RevenuePage() {
  const [events, setEvents]     = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading]   = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const evs = await eventsAPI.getAll();
      setEvents(evs||[]);
      const sums = {};
      for (const ev of (evs || [])) {
        try {
          const s = await eventsAPI.getSummary(ev._id);
          sums[ev._id] = s.totals;
        } catch(_) {}
      }
      setSummaries(sums);
    } catch (e) { toast({ title: "Error", description: e.message, variant: "destructive" }); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  // Company-side budgeting:
  // - Event Budget = `event.budget` (original plan budget)
  // - Allocated Budget = `event.allocated` (the amount you actually allocated for spending)
  // Balance formula:
  //   Budget - Expenses + Income
  const totalAllocated = events.reduce(
    (s, e) => s + Number(e.allocated || 0),
    0
  );
  const totalEventBudget = events.reduce(
    (s, e) => s + Number(e.budget || 0),
    0
  );
  const totalExpenses = Object.values(summaries).reduce(
    (s, t) => s + Number(t?.totalExpense || 0),
    0
  );
  const totalIncome = Object.values(summaries).reduce(
    (s, t) => s + Number(t?.totalIncome || 0),
    0
  );
  const balance =
    totalEventBudget -
    totalExpenses +
    totalIncome;

  // Debug logging
  console.log({
    totalEventBudget,
    totalExpenses,
    totalIncome,
    balance
  });

  const chartData = events.slice(0,8).map(e => ({
    event: (e.title || "").slice(0,12),
    budget: Number(e.budget || 0),
    expenses: Number(summaries[e._id]?.totalExpense || 0),
    income: Number(summaries[e._id]?.totalIncome || 0),
  }));

  const cards = [
    { label:"Total Event Budget",   value:formatINRCompact(totalEventBudget), icon:IndianRupee, color:"bg-blue-50  text-blue-700" },
    { label:"Total Allocated Budget", value:formatINRCompact(totalAllocated), icon:IndianRupee, color:"bg-sky-50 text-sky-700" },
    { label:"Total Income",   value:formatINRCompact(totalIncome),   icon:TrendingUp,  color:"bg-green-50 text-green-700" },
    { label:"Total Expenses", value:formatINRCompact(totalExpenses), icon:TrendingDown,color:"bg-red-50   text-red-700" },
    { label:"Balance (Budget - Expenses + Income)", value:formatINRCompact(balance), icon:FileText, color: balance>=0?"bg-green-50 text-green-700":"bg-red-50 text-red-700" },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-lg border bg-card/50 px-4 py-3">
        <Breadcrumb><BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator/>
          <BreadcrumbItem><BreadcrumbPage>Revenue</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList></Breadcrumb>
        <div className="flex items-center justify-between mt-1">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Revenue Management </h1>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
        <StatCard title="Total Event Budget" value={formatINRCompact(totalEventBudget)} icon={IndianRupee} />
        <StatCard title="Total Allocated Budget" value={formatINRCompact(totalAllocated)} icon={IndianRupee} />
        <StatCard title="Total Income" value={formatINRCompact(totalIncome)} icon={TrendingUp} />
        <StatCard title="Total Expenses" value={formatINRCompact(totalExpenses)} icon={TrendingDown} />
        <StatCard
          title="Balance (Budget - Expenses + Income)"
          value={formatINRCompact(balance)}
          icon={FileText}
          color={balance >= 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}
        />
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Budget, Expenses & Income by Event</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[250px] sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="event"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                    tickFormatter={v => `₹${v / 1000}K`}
                  />
                  <Tooltip formatter={v => `${formatINR(v)}`} />
                  <Legend wrapperStyle={{fontSize:11}}/>
                  <Bar dataKey="budget" fill="hsl(172,66%,30%)" radius={[4, 4, 0, 0]} name="Budget" />
                  <Bar dataKey="expenses" fill="hsl(43,96%,50%)" radius={[4, 4, 0, 0]} name="Expenses" />
                  <Bar dataKey="income" fill="hsl(142,71%,45%)" radius={[4, 4, 0, 0]} name="Income" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Event Breakdown Table */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Event Balance (Budget - Expenses + Income)</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center text-muted-foreground py-6"><RefreshCw className="h-5 w-5 animate-spin mx-auto"/></div>
          ) : events.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No events. <Link to="/events" className="text-primary underline">Create one</Link></p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Event</th>
                    <th className="text-right py-2 px-2 font-medium text-muted-foreground">Budget</th>
                    <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Expenses</th>
                    <th className="text-right py-2 px-2 font-medium text-muted-foreground hidden sm:table-cell">Income</th>
                    <th className="text-right py-2 px-2 font-medium text-muted-foreground">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(e => {
                    const inc = Number(summaries[e._id]?.totalIncome || 0);
                    const exp = Number(summaries[e._id]?.totalExpense || 0);
                    const bal =
                      Number(e.budget || 0) -
                      exp +
                      inc;

                    // Detailed debug logging for business logic
                    console.log("EVENT DEBUG", {
                      event: e.title,
                      budget: e.budget,
                      expense: exp,
                      income: inc,
                      formula: `${e.budget} - ${exp} + ${inc}`,
                      balance: bal
                    });
                    
                    // Raw data inspection for one event
                    console.log("RAW EVENT DATA", e);
                    console.log("RAW SUMMARY DATA", summaries[e._id]);
                    
                    return (
                      <tr key={e._id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="py-2 px-2 font-medium max-w-[120px] truncate">{e.title}</td>
                        <td className="py-2 px-2 text-right text-muted-foreground">{formatINR((e.budget||0))}</td>
                        <td className="py-2 px-2 text-right text-red-600 hidden sm:table-cell">{formatINR(exp)}</td>
                        <td className="py-2 px-2 text-right text-primary hidden sm:table-cell">{formatINR(inc)}</td>
                        <td className={`py-2 px-2 text-right font-semibold ${bal>=0?"text-primary":"text-red-600"}`}>{formatINR(bal)}</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 font-semibold">
                    <td className="py-2 px-2">Total</td>
                    <td className="py-2 px-2 text-right">{formatINR(totalEventBudget)}</td>
                    <td className="py-2 px-2 text-right text-red-600 hidden sm:table-cell">{formatINR(totalExpenses)}</td>
                    <td className="py-2 px-2 text-right text-primary hidden sm:table-cell">{formatINR(totalIncome)}</td>
                    <td className={`py-2 px-2 text-right ${balance>=0?"text-primary":"text-red-600"}`}>{formatINR(balance)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
