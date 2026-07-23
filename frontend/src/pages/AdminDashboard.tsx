import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageContainer } from '@/components/layout/PageContainer';
import { 
  Shield, Users, Activity, Database, Server, CreditCard, 
  MessageSquare, Search, Filter, MoreVertical, 
  ChevronLeft, ChevronRight, Lock, CheckCircle, XCircle, FileText,
  Cpu, HardDrive, Wifi, AlertTriangle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts';

// --- MOCK DATA ---
const API_USAGE_DATA = Array.from({ length: 14 }, (_, i) => ({
  day: `Day ${i + 1}`,
  calls: Math.floor(Math.random() * 50000) + 10000
}));

const SUBSCRIPTION_DATA = [
  { name: 'Enterprise', value: 45, color: '#4f46e5' }, // indigo-600
  { name: 'Pro', value: 120, color: '#8b5cf6' },       // violet-500
  { name: 'Basic', value: 350, color: '#06b6d4' },       // cyan-500
];

const MOCK_USERS = Array.from({ length: 45 }, (_, i) => ({
  id: `USR-${1000 + i}`,
  name: `User ${i + 1}`,
  email: `user${i + 1}@enterprise.com`,
  role: i % 10 === 0 ? 'Admin' : i % 5 === 0 ? 'Analyst' : 'Viewer',
  status: i % 8 === 0 ? 'Suspended' : 'Active',
  plan: i % 10 === 0 ? 'Enterprise' : i % 5 === 0 ? 'Pro' : 'Basic',
  lastLogin: '2 hours ago'
}));

const MOCK_REPORTS = Array.from({ length: 25 }, (_, i) => {
  const risk = Math.floor(Math.random() * 100);
  return {
    id: `REP-${2000 + i}`,
    target: i % 3 === 0 ? 'api.production.com' : i % 2 === 0 ? 'internal-db-cluster' : 'corp-website',
    generatedBy: `USR-${1000 + (i % 10)}`,
    date: new Date(Date.now() - Math.random() * 10000000000).toLocaleDateString(),
    riskScore: risk,
    riskLevel: risk > 80 ? 'CRITICAL' : risk > 50 ? 'HIGH' : 'LOW',
    status: i % 5 === 0 ? 'Archived' : 'Active'
  }
});

const SYSTEM_LOGS = [
  { time: '10:42:01', level: 'INFO', msg: 'Admin USR-1000 authenticated successfully.' },
  { time: '10:45:12', level: 'WARN', msg: 'API Rate limit approaching for USR-1015 (85% capacity).' },
  { time: '11:02:44', level: 'ERROR', msg: 'Failed login attempt from IP 192.168.1.55 (Blocked).' },
  { time: '11:15:00', level: 'INFO', msg: 'Daily incremental backup sequence completed.' },
  { time: '11:30:22', level: 'CRITICAL', msg: 'Database latency spike detected on cluster-02. Re-routing.' },
  { time: '11:45:10', level: 'INFO', msg: 'Neural Analysis Engine updated to v4.2.1.' },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  
  // User Table State
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Report Table State
  const [reportSearch, setReportSearch] = useState('');
  const [reportPage, setReportPage] = useState(1);

  // Filter Users
  const filteredUsers = MOCK_USERS.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const currentUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Filter Reports
  const filteredReports = MOCK_REPORTS.filter(r => 
    r.id.toLowerCase().includes(reportSearch.toLowerCase()) || 
    r.target.toLowerCase().includes(reportSearch.toLowerCase())
  );
  const reportTotalPages = Math.ceil(filteredReports.length / itemsPerPage);
  const currentReports = filteredReports.slice((reportPage - 1) * itemsPerPage, reportPage * itemsPerPage);

  const TABS = [
    { id: 'overview', label: 'Analytics', icon: Activity },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'reports', label: 'Global Reports', icon: FileText },
    { id: 'system', label: 'System Health', icon: Server },
  ];

  return (
    <PageContainer>
      <div className="space-y-6 pb-16 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 via-orange-500 to-indigo-500" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl border border-white/10 shadow-lg">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">Admin Console</h1>
            <p className="text-slate-400 font-medium">Global platform administration and telemetry.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 relative z-10 bg-black/40 p-1.5 rounded-xl border border-white/5">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all",
                activeTab === tab.id 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/25" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* --- TAB: OVERVIEW & ANALYTICS --- */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Total Users', value: '45,210', icon: Users, color: 'text-blue-400', border: 'border-blue-500/20', bg: 'bg-blue-500/10' },
                  { label: 'Active Subs', value: '12,804', icon: CreditCard, color: 'text-purple-400', border: 'border-purple-500/20', bg: 'bg-purple-500/10' },
                  { label: 'API Calls (24h)', value: '1.2M', icon: Database, color: 'text-indigo-400', border: 'border-indigo-500/20', bg: 'bg-indigo-500/10' },
                  { label: 'System Health', value: '99.9%', icon: Activity, color: 'text-green-400', border: 'border-green-500/20', bg: 'bg-green-500/10' },
                ].map((kpi, i) => (
                  <Card key={i} className={cn("border bg-slate-900/60 backdrop-blur-xl overflow-hidden relative group shadow-xl", kpi.border)}>
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity group-hover:scale-110 duration-500">
                      <kpi.icon className={cn("w-24 h-24", kpi.color)} />
                    </div>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-widest">{kpi.label}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className={cn("text-4xl font-black font-mono tracking-tighter drop-shadow-lg", kpi.color)}>{kpi.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl lg:col-span-2 shadow-xl">
                  <CardHeader className="border-b border-white/5 bg-white/5">
                    <CardTitle className="flex items-center gap-2 text-slate-200">
                      <Database className="w-5 h-5 text-indigo-400" /> Global API Usage (14 Days)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="h-[320px] pt-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={API_USAGE_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Area type="monotone" dataKey="calls" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorCalls)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-xl">
                  <CardHeader className="border-b border-white/5 bg-white/5">
                    <CardTitle className="flex items-center gap-2 text-slate-200">
                      <CreditCard className="w-5 h-5 text-purple-400" /> Subscription Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="h-[320px] pt-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={SUBSCRIPTION_DATA} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={5} dataKey="value" stroke="none">
                          {SUBSCRIPTION_DATA.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                        </Pie>
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} 
                        />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* --- TAB: USERS --- */}
          {activeTab === 'users' && (
            <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-xl">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 bg-white/5">
                <div>
                  <CardTitle className="text-xl font-bold text-slate-200">User Directory</CardTitle>
                  <CardDescription className="text-slate-400">Manage roles, permissions, and account status.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <Input 
                      placeholder="Search users..." 
                      value={searchQuery}
                      onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                      className="pl-9 bg-black/40 border-white/10 w-64 text-slate-200 focus-visible:ring-1 focus-visible:ring-indigo-500"
                    />
                  </div>
                  <Button variant="outline" className="border-white/10 bg-black/40 hover:bg-white/10">
                    <Filter className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-black/40 text-slate-400">
                      <tr>
                        <th className="p-4 font-bold uppercase tracking-widest text-xs">User ID</th>
                        <th className="p-4 font-bold uppercase tracking-widest text-xs">Name / Email</th>
                        <th className="p-4 font-bold uppercase tracking-widest text-xs">Role</th>
                        <th className="p-4 font-bold uppercase tracking-widest text-xs">Plan</th>
                        <th className="p-4 font-bold uppercase tracking-widest text-xs">Status</th>
                        <th className="p-4 font-bold uppercase tracking-widest text-xs text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {currentUsers.map(user => (
                        <tr key={user.id} className="hover:bg-white/5 transition-colors">
                          <td className="p-4 font-mono text-indigo-400 font-bold">{user.id}</td>
                          <td className="p-4">
                            <p className="font-bold text-white">{user.name}</p>
                            <p className="text-slate-500 text-xs">{user.email}</p>
                          </td>
                          <td className="p-4">
                            <span className={cn("px-2 py-1 rounded text-xs font-bold border uppercase tracking-widest", 
                              user.role === 'Admin' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                              user.role === 'Analyst' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'
                            )}>{user.role}</span>
                          </td>
                          <td className="p-4 text-slate-300 font-medium">{user.plan}</td>
                          <td className="p-4">
                            <span className={cn("flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider", user.status === 'Active' ? 'text-green-400' : 'text-red-400')}>
                              {user.status === 'Active' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {user.status}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-white">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {/* Pagination */}
                  <div className="flex items-center justify-between p-4 border-t border-white/5 text-sm text-slate-400 bg-black/20">
                    <span>Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredUsers.length)} to {Math.min(currentPage * itemsPerPage, filteredUsers.length)} of {filteredUsers.length}</span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8 border-white/10 hover:bg-white/10 bg-transparent" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 border-white/10 hover:bg-white/10 bg-transparent" disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage(p => p + 1)}>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* --- TAB: REPORTS --- */}
          {activeTab === 'reports' && (
             <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-xl">
             <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 bg-white/5">
               <div>
                 <CardTitle className="text-xl font-bold text-slate-200">Global Scan Reports</CardTitle>
                 <CardDescription className="text-slate-400">Monitor all vulnerability scans generated across the platform.</CardDescription>
               </div>
               <div className="flex items-center gap-2">
                 <div className="relative">
                   <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                   <Input 
                     placeholder="Search reports or targets..." 
                     value={reportSearch}
                     onChange={(e) => { setReportSearch(e.target.value); setReportPage(1); }}
                     className="pl-9 bg-black/40 border-white/10 w-64 text-slate-200 focus-visible:ring-1 focus-visible:ring-indigo-500"
                   />
                 </div>
                 <Button variant="outline" className="border-white/10 bg-black/40 hover:bg-white/10">
                   <Filter className="w-4 h-4" />
                 </Button>
               </div>
             </CardHeader>
             <CardContent className="p-0">
               <div className="overflow-x-auto">
                 <table className="w-full text-left text-sm whitespace-nowrap">
                   <thead className="bg-black/40 text-slate-400">
                     <tr>
                       <th className="p-4 font-bold uppercase tracking-widest text-xs">Report ID</th>
                       <th className="p-4 font-bold uppercase tracking-widest text-xs">Target Entity</th>
                       <th className="p-4 font-bold uppercase tracking-widest text-xs">Generated By</th>
                       <th className="p-4 font-bold uppercase tracking-widest text-xs">Risk Score</th>
                       <th className="p-4 font-bold uppercase tracking-widest text-xs">Status</th>
                       <th className="p-4 font-bold uppercase tracking-widest text-xs text-center">Action</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-white/5">
                     {currentReports.map(report => (
                       <tr key={report.id} className="hover:bg-white/5 transition-colors">
                         <td className="p-4 font-mono text-indigo-400 font-bold">{report.id}</td>
                         <td className="p-4">
                           <p className="font-bold text-white">{report.target}</p>
                           <p className="text-slate-500 text-xs">{report.date}</p>
                         </td>
                         <td className="p-4 font-mono text-slate-400">{report.generatedBy}</td>
                         <td className="p-4">
                            <span className={cn(
                              "font-black text-lg",
                              report.riskScore >= 80 ? 'text-red-500' : report.riskScore >= 50 ? 'text-orange-500' : 'text-green-500'
                            )}>{report.riskScore}</span><span className="text-slate-500 text-xs font-bold">/100</span>
                            <span className={cn("ml-2 px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-widest", 
                              report.riskLevel === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                              report.riskLevel === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 'bg-green-900/20 text-green-400 border-green-500/20'
                            )}>{report.riskLevel}</span>
                         </td>
                         <td className="p-4">
                           <span className={cn("flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider", report.status === 'Active' ? 'text-blue-400' : 'text-slate-500')}>
                             {report.status}
                           </span>
                         </td>
                         <td className="p-4 text-center">
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-white">
                             <MoreVertical className="w-4 h-4" />
                           </Button>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
                 
                 {/* Pagination */}
                 <div className="flex items-center justify-between p-4 border-t border-white/5 text-sm text-slate-400 bg-black/20">
                   <span>Showing {Math.min((reportPage - 1) * itemsPerPage + 1, filteredReports.length)} to {Math.min(reportPage * itemsPerPage, filteredReports.length)} of {filteredReports.length}</span>
                   <div className="flex gap-2">
                     <Button variant="outline" size="icon" className="h-8 w-8 border-white/10 hover:bg-white/10 bg-transparent" disabled={reportPage === 1} onClick={() => setReportPage(p => p - 1)}>
                       <ChevronLeft className="w-4 h-4" />
                     </Button>
                     <Button variant="outline" size="icon" className="h-8 w-8 border-white/10 hover:bg-white/10 bg-transparent" disabled={reportPage === reportTotalPages || reportTotalPages === 0} onClick={() => setReportPage(p => p + 1)}>
                       <ChevronRight className="w-4 h-4" />
                     </Button>
                   </div>
                 </div>
               </div>
             </CardContent>
           </Card>
          )}

          {/* --- TAB: SYSTEM & LOGS --- */}
          {activeTab === 'system' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* System Health Indicators */}
              <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-xl lg:col-span-1">
                <CardHeader className="border-b border-white/5 bg-white/5">
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-200">
                    <Activity className="w-4 h-4 text-cyan-400" /> Infrastructure Health
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold flex items-center gap-2 text-slate-300"><Cpu className="w-4 h-4 text-blue-400" /> CPU Usage</span>
                      <span className="font-mono text-slate-400">42%</span>
                    </div>
                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-blue-500 w-[42%]" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold flex items-center gap-2 text-slate-300"><HardDrive className="w-4 h-4 text-purple-400" /> Memory (RAM)</span>
                      <span className="font-mono text-slate-400">78%</span>
                    </div>
                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-purple-500 w-[78%]" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold flex items-center gap-2 text-slate-300"><Wifi className="w-4 h-4 text-green-400" /> Network I/O</span>
                      <span className="font-mono text-slate-400">1.2 GB/s</span>
                    </div>
                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-green-500 w-[60%]" />
                    </div>
                  </div>
                  
                  <div className="mt-8 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0" />
                    <p className="text-xs text-orange-300 font-medium">Memory usage is approaching 80% threshold on node-worker-3. Consider horizontal scaling.</p>
                  </div>
                </CardContent>
              </Card>

              {/* Terminal Logs */}
              <Card className="border-white/10 bg-slate-950 backdrop-blur-xl lg:col-span-2 shadow-2xl overflow-hidden font-mono">
                <CardHeader className="border-b border-white/10 bg-slate-900 py-3">
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-400">
                    <Lock className="w-4 h-4" /> /var/log/cybersense/security.log
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 h-[350px] overflow-y-auto space-y-2">
                  {SYSTEM_LOGS.map((log, i) => (
                    <div key={i} className="flex gap-3 text-xs sm:text-sm">
                      <span className="text-slate-600 shrink-0">[{log.time}]</span>
                      <span className={cn("font-bold shrink-0 w-20", 
                        log.level === 'INFO' ? 'text-blue-500' :
                        log.level === 'WARN' ? 'text-yellow-500' :
                        log.level === 'ERROR' ? 'text-orange-500' : 'text-red-500'
                      )}>{log.level}</span>
                      <span className="text-slate-300">{log.msg}</span>
                    </div>
                  ))}
                  <div className="flex gap-3 text-xs sm:text-sm animate-pulse">
                    <span className="text-slate-600">[{new Date().toLocaleTimeString('en-US', { hour12: false })}]</span>
                    <span className="text-slate-500">Awaiting new events...</span>
                  </div>
                </CardContent>
              </Card>

              {/* Feedback Module */}
              <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl lg:col-span-3 shadow-xl mt-2">
                <CardHeader className="border-b border-white/5 bg-white/5">
                  <CardTitle className="flex items-center gap-2 text-slate-200"><MessageSquare className="w-5 h-5 text-green-400" /> Recent User Feedback</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      { user: 'Security Team Alpha', msg: 'The new AI assistant is incredible. Cut analysis time by 40%.', rating: 5 },
                      { user: 'DevOps Lead', msg: 'Need a way to bulk export PDF reports via API.', rating: 4 },
                      { user: 'Network Admin', msg: 'Toolkit UI is slick, but port scanner sometimes hangs on huge subnets.', rating: 3 },
                    ].map((fb, i) => (
                      <div key={i} className="p-5 bg-black/40 border border-white/5 rounded-xl shadow-inner hover:border-white/10 transition-colors">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-slate-200 text-sm">{fb.user}</span>
                          <span className="text-yellow-500 text-xs font-bold">{'★'.repeat(fb.rating)}{'☆'.repeat(5-fb.rating)}</span>
                        </div>
                        <p className="text-slate-400 text-sm leading-relaxed">{fb.msg}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

            </div>
          )}
        </motion.div>
      </AnimatePresence>

      </div>
    </PageContainer>
  );
}
