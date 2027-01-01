import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PageContainer } from '@/components/layout/PageContainer';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  LineChart, Line, BarChart, Bar
} from 'recharts';
import { 
  ShieldAlert, Activity, Shield, AlertTriangle, 
  Search, Zap, Lock, ClipboardList, Clock, FileWarning, Download
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import api from '../services/api';

// --- MOCK DATA FOR CHARTS ---
const networkTrafficData = [
  { time: '00:00', in: 4000, out: 2400 },
  { time: '04:00', in: 3000, out: 1398 },
  { time: '08:00', in: 2000, out: 9800 },
  { time: '12:00', in: 2780, out: 3908 },
  { time: '16:00', in: 1890, out: 4800 },
  { time: '20:00', in: 2390, out: 3800 },
  { time: '24:00', in: 3490, out: 4300 },
];

const threatTrendsData = [
  { day: 'Mon', malware: 40, phishing: 24, ddos: 24 },
  { day: 'Tue', malware: 30, phishing: 13, ddos: 22 },
  { day: 'Wed', malware: 20, phishing: 58, ddos: 22 },
  { day: 'Thu', malware: 27, phishing: 39, ddos: 20 },
  { day: 'Fri', malware: 18, phishing: 48, ddos: 21 },
  { day: 'Sat', malware: 23, phishing: 38, ddos: 25 },
  { day: 'Sun', malware: 34, phishing: 43, ddos: 21 },
];

const severityData = [
  { name: 'Low', count: 120, fill: '#3b82f6' },
  { name: 'Medium', count: 80, fill: '#f59e0b' },
  { name: 'High', count: 40, fill: '#ef4444' },
  { name: 'Critical', count: 12, fill: '#991b1b' },
];

const PIE_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899', '#10b981'];

const activityTimeline = [
  { time: '10 mins ago', title: 'Unauthorized login attempt blocked', type: 'alert' },
  { time: '1 hour ago', title: 'Weekly system scan completed', type: 'success' },
  { time: '3 hours ago', title: 'Firewall rules updated', type: 'info' },
  { time: '5 hours ago', title: 'Suspicious payload detected in DB', type: 'warning' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function Dashboard() {
  const [stats, setStats] = useState<{
    total: number; resolved: number; pending: number;
    chartData: { name: string; value: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const statsRes = await api.get('/complaints/stats', { timeout: 12000 });
        if (statsRes?.data?.data) {
          setStats(statsRes.data.data);
        }
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh]">
      <div className="w-8 h-8 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
      <p className="text-gray-400 font-medium animate-pulse">Syncing with Intelligence Database...</p>
    </div>
  );

  return (
    <PageContainer>
      <div className="space-y-6 pb-12">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-1 flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/10 p-2.5 rounded-xl border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)]">
              <Shield className="w-7 h-7 text-blue-400" />
            </div>
            Global Command Center
          </h2>
          <p className="text-slate-400 text-xs md:text-sm mt-0.5">Real-time threat monitoring and network health overview.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            System Live
          </div>
          <Button variant="outline" className="border-white/10 bg-slate-900/60 hover:bg-white/5 text-xs text-slate-300 font-medium rounded-xl h-10 px-4">
            <Download className="w-3.5 h-3.5 mr-2" /> Export Report
          </Button>
        </div>
      </div>

      <motion.div 
        variants={containerVariants} 
        initial="hidden" 
        animate="show" 
        className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6"
      >
        {/* KPI: Risk Score */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-red-500/20 bg-gradient-to-br from-red-950/30 to-slate-950/80 backdrop-blur-xl h-full relative overflow-hidden shadow-xl">
            <div className="absolute -right-6 -top-6 opacity-10"><ShieldAlert className="w-36 h-36 text-red-500" /></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-widest">Overall Risk Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl md:text-6xl font-black text-red-500 tracking-tighter">78</span>
                <span className="text-xl text-slate-500 font-medium">/100</span>
              </div>
              <p className="text-xs text-red-400 mt-3 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> ELEVATED RISK STATE
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* KPI: User cases */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-full flex flex-col justify-between shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-white/20">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-widest">My open cases</CardTitle>
              <ClipboardList className="w-4 h-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold text-white mb-2">{stats?.pending ?? 'Unavailable'}</div>
              <div className="flex items-center gap-6 text-xs mt-4 pt-4 border-t border-white/10">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Total filed</span>
                  <span className="text-slate-200 font-extrabold text-lg">{stats?.total ?? "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Resolved</span>
                  <span className="text-emerald-400 font-extrabold text-lg">{stats?.resolved ?? "N/A"}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* KPI: Health & Compliance */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-full flex flex-col justify-between shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-white/20">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-widest">System Health</CardTitle>
              <Activity className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold text-white mb-2">94.2%</div>
              <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/10">
                <span className="text-xs text-slate-400 uppercase font-bold">Security Grade</span>
                <span className="text-xs font-extrabold text-emerald-400 border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 rounded-md">98 (A+)</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* CHART: Network Traffic (Area) */}
        <motion.div variants={itemVariants} className="lg:col-span-4">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-full shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2 text-white">
                <Activity className="w-4.5 h-4.5 text-blue-400" /> Network Traffic Analysis (24h)
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[270px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={networkTrafficData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `${val/1000}k`} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="in" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorIn)" />
                  <Area type="monotone" dataKey="out" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorOut)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* WIDGET: Quick Actions */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-full flex flex-col shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2 text-white">
                <Zap className="w-4.5 h-4.5 text-amber-400" /> Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-3 justify-center">
              <Button className="w-full justify-start text-left bg-blue-600 hover:bg-blue-500 text-white font-bold h-12 rounded-xl text-xs shadow-md">
                <Search className="w-4 h-4 mr-2.5" /> Initiate Deep Threat Scan
              </Button>
              <Button variant="outline" className="w-full justify-start text-left border-red-500/30 text-red-400 hover:bg-red-500/10 font-bold h-12 rounded-xl text-xs">
                <Lock className="w-4 h-4 mr-2.5 text-red-500" /> Emergency Network Lockdown
              </Button>
              <Button variant="outline" className="w-full justify-start text-left border-white/10 hover:bg-white/5 h-12 text-slate-300 font-bold rounded-xl text-xs">
                <FileWarning className="w-4 h-4 mr-2.5" /> Generate Audit Report
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* CHART: Threat Trends (Line) */}
        <motion.div variants={itemVariants} className="lg:col-span-3">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-full shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold text-white">Threat Detection Trends (7 Days)</CardTitle>
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={threatTrendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
                  <Line type="monotone" dataKey="malware" stroke="#ef4444" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="phishing" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="ddos" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* CHART: Severity Distribution (Bar) */}
        <motion.div variants={itemVariants} className="lg:col-span-3">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-full shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold text-white">Severity Distribution</CardTitle>
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={severityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* CHART: Incident categories */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-[360px] flex flex-col shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold text-white">My cases by type</CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
              {stats?.chartData?.length ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={stats.chartData}
                      cx="50%"
                      cy="45%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {stats.chartData.map((entry, index) => (
                        <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle"/>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-slate-400">
                  {stats ? 'No complaints filed yet.' : 'Case information is unavailable.'}
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* WIDGET: Activity Timeline */}
        <motion.div variants={itemVariants} className="lg:col-span-4">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl h-[360px] flex flex-col shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2 text-white">
                <Clock className="w-4.5 h-4.5 text-purple-400" /> Live Threat & Event Feed
              </CardTitle>
              <CardDescription className="text-slate-400 text-xs">Real-time system events stream</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto pr-4">
              <div className="space-y-4">
                {activityTimeline.map((activity, i) => (
                  <div key={i} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/60 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-2.5 h-2.5 rounded-full shrink-0", 
                        activity.type === 'alert' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse' : 
                        activity.type === 'success' ? 'bg-emerald-500' :
                        activity.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
                      )} />
                      <span className="font-bold text-slate-200 text-sm">{activity.title}</span>
                    </div>
                    <time className="text-xs text-slate-400 font-mono shrink-0 ml-4">{activity.time}</time>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* WIDGET: Recent Intelligence Reports (Full Width Table) */}
        <motion.div variants={itemVariants} className="lg:col-span-6">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl flex flex-col shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-white">Recent Intelligence Reports</CardTitle>
                <CardDescription className="text-slate-400 text-xs mt-0.5">Automated threat findings and classification history</CardDescription>
              </div>
              <span className="text-xs text-blue-400 font-semibold cursor-pointer hover:underline">View All Reports →</span>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">AI Confidence</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {[1, 2, 3, 4, 5].map((_, idx) => (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 text-slate-300 font-mono text-xs">Today, 10:{idx+1}0 AM</td>
                      <td className="py-3.5 px-4 font-bold text-white">{['Phishing Scam', 'Ransomware Attack', 'PII Data Leak', 'DDoS Flood', 'Unauthorized Login'][idx]}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-full bg-white/10 rounded-full h-2 max-w-[100px] overflow-hidden">
                            <div 
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" 
                              style={{ width: `${Math.floor(82 + idx * 3)}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-400 font-mono font-bold">{Math.floor(82 + idx * 3)}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={cn("px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider border", 
                          idx % 2 === 0 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        )}>
                          {idx % 2 === 0 ? 'Reviewing' : 'Resolved'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>
      </div>
    </PageContainer>
  );
}
