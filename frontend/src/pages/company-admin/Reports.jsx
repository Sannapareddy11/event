import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import {
  BarChart3, Calendar, Receipt, Building, Users, Download,
  TrendingUp, TrendingDown, Eye, RefreshCw, FileText, IndianRupee
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { eventsAPI, staffAPI, tasksAPI, vendorAPI, clientsAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, Legend
} from "recharts";
import { formatINR } from "../../lib/utils";

const COLORS = ["hsl(152,55%,40%)","hsl(197,71%,48%)","hsl(43,96%,50%)","hsl(0,72%,51%)","hsl(259,84%,67%)","hsl(311,74%,66%)"];

const REPORT_TYPES = [
  { id:"events",   title:"Event Report",       desc:"Overview of all events with status & budget",         icon:Calendar,  color:"text-blue-600 dark:text-blue-400",  bg:"bg-blue-50 dark:bg-blue-950/30"  },
  { id:"expenses", title:"Expense Report",      desc:"Comprehensive expense tracking across all events",    icon:Receipt,   color:"text-red-600 dark:text-red-400",   bg:"bg-red-50 dark:bg-red-950/30"   },
  { id:"vendors",  title:"Vendor Report",       desc:"Vendor list, service types & ratings",               icon:Building,  color:"text-green-600 dark:text-green-400", bg:"bg-green-50 dark:bg-green-950/30" },
  { id:"staff",    title:"Staff Report",        desc:"Staff details, roles, salary & task completion",      icon:Users,     color:"text-purple-600 dark:text-purple-400",bg:"bg-purple-50 dark:bg-purple-950/30"},
  { id:"clients",  title:"Client Report",       desc:"Client directory and contact summary",                icon:FileText,  color:"text-amber-600 dark:text-amber-400", bg:"bg-amber-50 dark:bg-amber-950/30" },
  { id:"tasks",    title:"Task Report",         desc:"Task status, priorities and completion rates",        icon:BarChart3, color:"text-teal-600 dark:text-teal-400",  bg:"bg-teal-50 dark:bg-teal-950/30"  },
  { id:"revenue",  title:"Revenue Summary",     desc:"Income vs expense per event with profit/loss",        icon:IndianRupee,color:"text-indigo-600 dark:text-indigo-400",bg:"bg-indigo-50 dark:bg-indigo-950/30"},
];

const fmt = (n) => formatINR(n);
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "-";
const statusBadge = (s) => {
  const m = { completed:"default", active:"secondary", upcoming:"outline", cancelled:"destructive", pending:"outline", approved:"default", rejected:"destructive" };
  return <Badge variant={m[s]||"outline"} className="text-xs capitalize">{s||"unknown"}</Badge>;
};

export default function Reports() {
  const [events,    setEvents]    = useState([]);
  const [expenses,  setExpenses]  = useState([]);
  const [incomes,   setIncomes]   = useState([]);
  const [staff,     setStaff]     = useState([]);
  const [tasks,     setTasks]     = useState([]);
  const [vendors,   setVendors]   = useState([]);
  const [clients,   setClients]   = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [selected,  setSelected]  = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [timeRange, setTimeRange] = useState("all");

  const load = async () => {
    setLoading(true);
    try {
      const [er, exr, incr, sr, tr, vr, cr] = await Promise.allSettled([
        eventsAPI.getAll(),
        eventsAPI.getAllExpenses(),
        eventsAPI.getAllIncomes(),
        staffAPI.getAll(),
        tasksAPI.getAll(),
        vendorAPI.getAll(),
        clientsAPI.getAll(),
      ]);
      setEvents(  er.status==="fulfilled"  ? (Array.isArray(er.value)  ? er.value  : []) : []);
      setExpenses(exr.status==="fulfilled" ? (Array.isArray(exr.value) ? exr.value : []) : []);
      setIncomes( incr.status==="fulfilled"? (Array.isArray(incr.value)? incr.value: []) : []);
      setStaff(   sr.status==="fulfilled"  ? (Array.isArray(sr.value)  ? sr.value  : []) : []);
      setTasks(   tr.status==="fulfilled"  ? (Array.isArray(tr.value)  ? tr.value  : []) : []);
      setVendors( vr.status==="fulfilled"  ? (Array.isArray(vr.value)  ? vr.value  : []) : []);
      setClients( cr.status==="fulfilled"  ? (Array.isArray(cr.value)  ? cr.value  : []) : []);
    } catch (e) { 
      toast({title:"Error loading data", description:e.message, variant:"destructive"}); 
    } finally { 
      setLoading(false); 
    }
  };
  useEffect(() => { load(); }, []);

  // Enhanced refresh function with user feedback
  const handleRefresh = async () => {
    setLoading(true);
    try {
      await load();
      toast({ title: "✅ Reports Refreshed", description: "All data has been updated successfully." });
    } catch (e) {
      toast({ title: "Refresh Failed", description: "Could not refresh data. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ── Time filter helper ──────────────────────────────────────
  const filterByTime = (arr, dateField="createdAt") => {
    if (timeRange==="all") return arr;
    const days = { "7":7,"30":30,"90":90,"365":365 }[timeRange] || 9999;
    const cutoff = new Date(Date.now() - days*86400000);
    return arr.filter(item => new Date(item[dateField]||item.createdAt) >= cutoff);
  };

  const filteredEvents   = filterByTime(events,   "startDate");
  const filteredExpenses = filterByTime(expenses,  "date");
  const filteredIncomes  = filterByTime(incomes,   "createdAt");
  const filteredStaff    = filterByTime(staff,     "createdAt");
  const filteredTasks    = filterByTime(tasks,     "createdAt");
  const filteredVendors  = filterByTime(vendors,   "createdAt");
  const filteredClients  = filterByTime(clients,   "createdAt");

  // ── Chart data builders ─────────────────────────────────────
  const eventsByStatus = () => {
    const counts = {};
    filteredEvents.forEach(e => { counts[e.status||"unknown"] = (counts[e.status||"unknown"]||0)+1; });
    return Object.entries(counts).map(([name,value])=>({name,value}));
  };

  const expensesByCategory = () => {
    const sums = {};
    filteredExpenses.forEach(e => { sums[e.category||"Other"] = (sums[e.category||"Other"]||0)+(e.amount||0); });
    return Object.entries(sums).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,value])=>({name,value}));
  };

  const revenueByEvent = () => {
    return filteredEvents.slice(0,8).map(ev => {
      const evExpenses = filteredExpenses.filter(e=>e.event?._id===ev._id||e.event===ev._id).reduce((s,e)=>s+(e.amount||0),0);
      const evIncomes  = filteredIncomes.filter(i=>i.event?._id===ev._id||i.event===ev._id).reduce((s,i)=>s+(i.amount||0),0);
      return { name:(ev.title||"").slice(0,12), income:evIncomes, expense:evExpenses, profit:evIncomes-evExpenses };
    });
  };

  const tasksByStatus = () => {
    const c = {};
    filteredTasks.forEach(t=>{ c[t.status||"pending"]=(c[t.status||"pending"]||0)+1; });
    return Object.entries(c).map(([name,value])=>({name:name.replace("_"," "),value}));
  };

  // ── Download as CSV ─────────────────────────────────────────
  const downloadCSV = (reportId) => {
    let rows = [], headers = [], filename = "";

    if (reportId==="events") {
      headers = ["Title","Type","Status","Start Date","Budget","Guests"];
      rows = filteredEvents.map(e=>[e.title,e.type,e.status,fmtDate(e.startDate),e.budget||0,e.guests||0]);
      filename = "events_report";
    } else if (reportId==="expenses") {
      headers = ["Title","Category","Amount","Vendor","Date","Status","Event"];
      rows = filteredExpenses.map(e=>[e.title,e.category,e.amount||0,e.vendor||"",fmtDate(e.date),e.status,e.event?.title||""]);
      filename = "expenses_report";
    } else if (reportId==="vendors") {
      headers = ["Name","Email","Phone","Service Type","Rating","Status"];
      rows = filteredVendors.map(v=>[v.name,v.email||"",v.phone||"",v.serviceType||"",v.rating||0,v.status]);
      filename = "vendors_report";
    } else if (reportId==="staff") {
      headers = ["Name","Email","Phone","Role","Salary","Department","Status"];
      rows = filteredStaff.map(s=>[s.name,s.email||"",s.phone||"",s.role||"",s.salary||0,s.department||"",s.status]);
      filename = "staff_report";
    } else if (reportId==="clients") {
      headers = ["Name","Company","Email","Phone"];
      rows = filteredClients.map(c=>[c.name,c.company||"",c.email||"",c.phone||""]);
      filename = "clients_report";
    } else if (reportId==="tasks") {
      headers = ["Name","Status","Priority","Deadline","Event","Assigned To"];
      rows = filteredTasks.map(t=>[t.name||t.title,t.status,t.priority,fmtDate(t.deadline),t.event?.title||"",t.assignedTo?.name||""]);
      filename = "tasks_report";
    } else if (reportId==="revenue") {
      headers = ["Event","Total Income","Total Expenses","Net Profit/Loss","Budget"];
      rows = filteredEvents.map(ev=>{
        const evExp = filteredExpenses.filter(e=>e.event?._id===ev._id||e.event===ev._id).reduce((s,e)=>s+(e.amount||0),0);
        const evInc = filteredIncomes.filter(i=>i.event?._id===ev._id||i.event===ev._id).reduce((s,i)=>s+(i.amount||0),0);
        return [ev.title, evInc, evExp, evInc-evExp, ev.budget||0];
      });
      filename = "revenue_report";
    }

    const csv = [headers, ...rows].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${filename}_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    toast({title:"✅ Report downloaded as CSV"});
  };

  // ── Preview content by type ─────────────────────────────────
  const PreviewContent = ({ id }) => {
    if (id==="events") return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[["Total",filteredEvents.length,"text-blue-600"],["Completed",filteredEvents.filter(e=>e.status==="completed").length,"text-green-600"],["Upcoming",filteredEvents.filter(e=>e.status==="upcoming").length,"text-amber-600"]].map(([l,v,c])=>(
            <div key={l} className="text-center p-3 rounded-lg bg-muted/50"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart><Pie data={eventsByStatus()} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name,value})=>`${name}: ${value}`}>
            {eventsByStatus().map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
          </Pie><Tooltip/></PieChart>
        </ResponsiveContainer>
        <div className="rounded-lg border overflow-auto max-h-56">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Event","Type","Status","Budget","Date"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredEvents.slice(0,10).map(e=><tr key={e._id} className="border-t"><td className="py-2 px-3 font-medium">{e.title}</td><td className="py-2 px-3">{e.type||"-"}</td><td className="py-2 px-3">{statusBadge(e.status)}</td><td className="py-2 px-3">{fmt(e.budget)}</td><td className="py-2 px-3">{fmtDate(e.startDate)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );

    if (id==="expenses") return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[["Total",fmt(filteredExpenses.reduce((s,e)=>s+(e.amount||0),0)),"text-red-600"],["Approved",fmt(filteredExpenses.filter(e=>e.status==="approved").reduce((s,e)=>s+(e.amount||0),0)),"text-green-600"],["Pending",fmt(filteredExpenses.filter(e=>e.status==="pending").reduce((s,e)=>s+(e.amount||0),0)),"text-amber-600"]].map(([l,v,c])=>(
            <div key={l} className="text-center p-3 rounded-lg bg-muted/50"><p className={`text-xl font-bold ${c}`}>{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={expensesByCategory()}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name" tick={{fontSize:10}}/><YAxis tick={{fontSize:10}}/><Tooltip formatter={v=>fmt(v)}/><Bar dataKey="value" fill={COLORS[0]} radius={[4,4,0,0]}/></BarChart>
        </ResponsiveContainer>
        <div className="rounded-lg border overflow-auto max-h-56">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Title","Category","Amount","Vendor","Date","Status"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredExpenses.slice(0,10).map(e=><tr key={e._id} className="border-t"><td className="py-2 px-3 font-medium">{e.title}</td><td className="py-2 px-3">{e.category}</td><td className="py-2 px-3 font-semibold text-red-600">{fmt(e.amount)}</td><td className="py-2 px-3">{e.vendor||"-"}</td><td className="py-2 px-3">{fmtDate(e.date)}</td><td className="py-2 px-3">{statusBadge(e.status)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );

    if (id==="vendors") return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[["Total",filteredVendors.length,"text-green-600"],["Active",filteredVendors.filter(v=>v.status==="active").length,"text-blue-600"],["Pending",filteredVendors.filter(v=>v.status==="pending").length,"text-amber-600"]].map(([l,v,c])=>(
            <div key={l} className="text-center p-3 rounded-lg bg-muted/50"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <div className="rounded-lg border overflow-auto max-h-72">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Name","Email","Service","Rating","Status"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredVendors.slice(0,15).map(v=><tr key={v._id} className="border-t"><td className="py-2 px-3 font-medium">{v.name}</td><td className="py-2 px-3">{v.email||"-"}</td><td className="py-2 px-3">{v.serviceType||"-"}</td><td className="py-2 px-3">{"⭐".repeat(Math.round(v.rating||0))||"-"}</td><td className="py-2 px-3">{statusBadge(v.status)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );

    if (id==="staff") return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[["Total",filteredStaff.length,"text-purple-600"],["Active",filteredStaff.filter(s=>s.status==="active").length,"text-green-600"],["Payroll",fmt(filteredStaff.reduce((s,st)=>s+(st.salary||0),0)),"text-blue-600"]].map(([l,v,c])=>(
            <div key={l} className="text-center p-3 rounded-lg bg-muted/50"><p className={`text-xl font-bold ${c}`}>{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <div className="rounded-lg border overflow-auto max-h-72">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Name","Email","Role","Department","Salary","Status"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredStaff.slice(0,15).map(s=><tr key={s._id} className="border-t"><td className="py-2 px-3 font-medium">{s.name}</td><td className="py-2 px-3">{s.email||"-"}</td><td className="py-2 px-3">{s.role||"-"}</td><td className="py-2 px-3">{s.department||"-"}</td><td className="py-2 px-3">{fmt(s.salary)}</td><td className="py-2 px-3">{statusBadge(s.status)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );

    if (id==="clients") return (
      <div className="space-y-4">
        <div className="text-center p-4 rounded-lg bg-muted/50"><p className="text-3xl font-bold text-amber-600">{filteredClients.length}</p><p className="text-sm text-muted-foreground">Total Clients</p></div>
        <div className="rounded-lg border overflow-auto max-h-72">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Name","Company","Email","Phone","Since"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredClients.slice(0,15).map(c=><tr key={c._id} className="border-t"><td className="py-2 px-3 font-medium">{c.name}</td><td className="py-2 px-3">{c.company||"-"}</td><td className="py-2 px-3">{c.email||"-"}</td><td className="py-2 px-3">{c.phone||"-"}</td><td className="py-2 px-3">{fmtDate(c.createdAt)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );

    if (id==="tasks") return (
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-2">
          {[["Total",filteredTasks.length,"text-teal-600"],["Done",filteredTasks.filter(t=>t.status==="completed").length,"text-green-600"],["Active",filteredTasks.filter(t=>t.status==="in_progress").length,"text-blue-600"],["Overdue",filteredTasks.filter(t=>t.status==="overdue").length,"text-red-600"]].map(([l,v,c])=>(
            <div key={l} className="text-center p-2 rounded-lg bg-muted/50"><p className={`text-xl font-bold ${c}`}>{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart><Pie data={tasksByStatus()} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({name,value})=>`${name}: ${value}`}>
            {tasksByStatus().map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
          </Pie><Tooltip/></PieChart>
        </ResponsiveContainer>
        <div className="rounded-lg border overflow-auto max-h-48">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Task","Status","Priority","Deadline","Assigned To"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredTasks.slice(0,10).map(t=><tr key={t._id} className="border-t"><td className="py-2 px-3 font-medium">{t.name||t.title}</td><td className="py-2 px-3">{statusBadge(t.status)}</td><td className="py-2 px-3 capitalize">{t.priority||"-"}</td><td className="py-2 px-3">{fmtDate(t.deadline)}</td><td className="py-2 px-3">{t.assignedTo?.name||"-"}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    );

    if (id==="revenue") return (
      <div className="space-y-4">
        {(() => {
          const totalInc = filteredIncomes.reduce((s,i)=>s+(i.amount||0),0);
          const totalExp = filteredExpenses.reduce((s,e)=>s+(e.amount||0),0);
          const net = totalInc - totalExp;
          return (
            <div className="grid grid-cols-3 gap-3">
              {[["Total Income",fmt(totalInc),"text-green-600"],["Total Expenses",fmt(totalExp),"text-red-600"],["Net P&L",fmt(net),net>=0?"text-blue-600":"text-red-700"]].map(([l,v,c])=>(
                <div key={l} className="text-center p-3 rounded-lg bg-muted/50"><p className={`text-xl font-bold ${c}`}>{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
              ))}
            </div>
          );
        })()}
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={revenueByEvent()}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name" tick={{fontSize:10}}/><YAxis tick={{fontSize:10}}/><Tooltip formatter={v=>fmt(v)}/><Legend/><Bar dataKey="income" name="Income" fill={COLORS[0]} radius={[4,4,0,0]}/><Bar dataKey="expense" name="Expense" fill={COLORS[3]} radius={[4,4,0,0]}/></BarChart>
        </ResponsiveContainer>
        <div className="rounded-lg border overflow-auto max-h-48">
          <table className="w-full text-xs"><thead className="bg-muted"><tr>{["Event","Income","Expenses","Net P/L","Budget"].map(h=><th key={h} className="py-2 px-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{filteredEvents.slice(0,10).map(ev=>{
            const evExp = filteredExpenses.filter(e=>e.event?._id===ev._id||e.event===ev._id).reduce((s,e)=>s+(e.amount||0),0);
            const evInc = filteredIncomes.filter(i=>i.event?._id===ev._id||i.event===ev._id).reduce((s,i)=>s+(i.amount||0),0);
            const net = evInc-evExp;
            return <tr key={ev._id} className="border-t"><td className="py-2 px-3 font-medium">{ev.title}</td><td className="py-2 px-3 text-green-600">{fmt(evInc)}</td><td className="py-2 px-3 text-red-600">{fmt(evExp)}</td><td className={`py-2 px-3 font-semibold ${net>=0?"text-blue-600":"text-red-600"}`}>{fmt(net)}</td><td className="py-2 px-3">{fmt(ev.budget)}</td></tr>;
          })}</tbody>
          </table>
        </div>
      </div>
    );

    return <p className="text-sm text-muted-foreground py-8 text-center">Select a report type to preview data.</p>;
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>Reports</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Reports</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-36"><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="7">Last 7 Days</SelectItem>
                <SelectItem value="30">Last 30 Days</SelectItem>
                <SelectItem value="90">Last 90 Days</SelectItem>
                <SelectItem value="365">Last Year</SelectItem>
              </SelectContent>
            </Select> */}
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading}><RefreshCw className={`h-4 w-4 mr-1.5 ${loading?"animate-spin":""}`}/>Refresh</Button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ["Events",filteredEvents.length,"text-blue-600"],
          ["Staff",filteredStaff.length,"text-purple-600"],
          ["Vendors",filteredVendors.length,"text-green-600"],
          ["Clients",filteredClients.length,"text-amber-600"],
          ["Tasks",filteredTasks.length,"text-teal-600"],
          ["Expenses",fmt(filteredExpenses.reduce((s,e)=>s+(e.amount||0),0)),"text-red-600"],
        ].map(([l,v,c])=>(
          <Card key={l}><CardContent className="pt-4 pb-3 text-center">
            <p className={`text-xl font-bold ${c}`}>{v}</p>
            <p className="text-xs text-muted-foreground">{l}</p>
          </CardContent></Card>
        ))}
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-3">
        {REPORT_TYPES.map(rt => {
          const Icon = rt.icon;
          return (
            <Card key={rt.id} className={`hover:shadow-md transition-shadow cursor-pointer ${selected===rt.id?"ring-2 ring-primary":""}`} onClick={()=>setSelected(rt.id)}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${rt.bg}`}>
                    <Icon className={`h-5 w-5 ${rt.color}`}/>
                  </div>
                  <CardTitle className="text-sm font-semibold">{rt.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0 pb-3">
                <p className="text-xs text-muted-foreground mb-3">{rt.desc}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={(e)=>{e.stopPropagation();setSelected(rt.id);setPreviewOpen(true);}}>
                    <Eye className="h-3.5 w-3.5 mr-1"/>Preview
                  </Button>
                  <Button size="sm" className="flex-1 text-xs" onClick={(e)=>{e.stopPropagation();downloadCSV(rt.id);}}>
                    <Download className="h-3.5 w-3.5 mr-1"/>Export CSV
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={o=>!o&&setPreviewOpen(false)}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary"/>
              {REPORT_TYPES.find(r=>r.id===selected)?.title || "Report Preview"}
            </DialogTitle>
            <DialogDescription>
              Preview the report data before exporting.
            </DialogDescription>
          </DialogHeader>
          {loading ? (
            <div className="py-12 text-center text-muted-foreground">Loading data…</div>
          ) : (
            <PreviewContent id={selected}/>
          )}
          <DialogFooter className="flex gap-2">
            <Button onClick={()=>downloadCSV(selected)} className="flex-1"><Download className="h-4 w-4 mr-2"/>Download CSV</Button>
            <Button variant="outline" onClick={()=>setPreviewOpen(false)} className="flex-1">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
