import React, { useContext, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { AppContext } from '../context/AppContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  GitCompare, ArrowLeft, ArrowUpRight, ArrowDownRight, Activity, 
  ShieldCheck, AlertTriangle, Bug, ShieldBan
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, Cell
} from 'recharts';

export default function CompareReportsPage() {
  const { id1, id2 } = useParams<{ id1: string, id2: string }>();
  const { reports } = useContext(AppContext);

  // We assume report1 is older and report2 is newer based on date, but let's just take them as A and B
  const repA = reports.find((r: any) => r.id === id1);
  const repB = reports.find((r: any) => r.id === id2);

  if (!repA || !repB) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <GitCompare className="w-16 h-16 text-slate-700 mb-4" />
        <h2 className="text-2xl font-bold text-white">Reports Not Found</h2>
        <p className="text-slate-400">One or both of the selected reports could not be found in the database.</p>
        <Link to="/reports">
          <Button className="mt-4 bg-indigo-600 hover:bg-indigo-500">Back to History</Button>
        </Link>
      </div>
    );
  }

  // Calculate Deltas
  const scoreDiff = repB.riskScore - repA.riskScore;
  const isScoreWorse = scoreDiff > 0;
  
  const compDiff = repB.complianceScore - repA.complianceScore;
  const isCompBetter = compDiff >= 0;

  // Vulnerability Delta
  const idsA = new Set(repA.criticalFindings.map((f: any) => f.id));
  const idsB = new Set(repB.criticalFindings.map((f: any) => f.id));
  
  const resolvedIssues = repA.criticalFindings.filter((f: any) => !idsB.has(f.id));
  const newIssues = repB.criticalFindings.filter((f: any) => !idsA.has(f.id));

  // Chart Data
  const chartData = [
    { name: 'Critical', [repA.name]: repA.severityDistribution.critical, [repB.name]: repB.severityDistribution.critical },
    { name: 'High', [repA.name]: repA.severityDistribution.high, [repB.name]: repB.severityDistribution.high },
    { name: 'Medium', [repA.name]: repA.severityDistribution.medium, [repB.name]: repB.severityDistribution.medium },
    { name: 'Low', [repA.name]: repA.severityDistribution.low, [repB.name]: repB.severityDistribution.low },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <PageContainer>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-16">
        {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <Link to="/reports" className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center mb-3 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to History
          </Link>
          <h1 className="text-4xl font-black text-white tracking-tight flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.3)] border border-indigo-400/30">
              <GitCompare className="w-8 h-8 text-white" />
            </div>
            Comparison Dashboard
          </h1>
          <p className="text-slate-400 mt-2 text-lg">Analyzing differential data between <span className="text-white font-bold">{repA.name}</span> and <span className="text-white font-bold">{repB.name}</span></p>
        </div>
      </div>

      <motion.div 
        variants={containerVariants} 
        initial="hidden" 
        animate="show" 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {/* Risk Delta Card */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="h-full bg-slate-900/60 border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5"><Activity className="w-32 h-32" /></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-400 text-sm font-bold uppercase tracking-widest">Risk Score Delta</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between pt-4">
              <div className="text-center">
                <div className="text-sm text-slate-500 font-bold mb-1">{repA.name}</div>
                <div className="text-4xl font-black font-mono text-slate-300">{repA.riskScore}</div>
              </div>
              
              <div className="flex flex-col items-center px-4">
                <div className={cn(
                  "flex items-center justify-center w-16 h-16 rounded-full border-4 mb-2 shadow-lg",
                  scoreDiff === 0 ? "border-slate-500 text-slate-400 bg-slate-500/10" :
                  isScoreWorse ? "border-red-500 text-red-400 bg-red-500/10" : "border-green-500 text-green-400 bg-green-500/10"
                )}>
                  {scoreDiff === 0 ? <Activity className="w-6 h-6" /> : isScoreWorse ? <ArrowUpRight className="w-8 h-8" /> : <ArrowDownRight className="w-8 h-8" />}
                </div>
                <span className={cn(
                  "font-bold text-lg font-mono",
                  scoreDiff === 0 ? "text-slate-400" : isScoreWorse ? "text-red-400" : "text-green-400"
                )}>
                  {scoreDiff > 0 ? '+' : ''}{scoreDiff} pts
                </span>
              </div>

              <div className="text-center">
                <div className="text-sm text-slate-500 font-bold mb-1">{repB.name}</div>
                <div className="text-4xl font-black font-mono text-white">{repB.riskScore}</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Compliance Delta Card */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="h-full bg-slate-900/60 border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5"><ShieldCheck className="w-32 h-32" /></div>
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-400 text-sm font-bold uppercase tracking-widest">Compliance Shift</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between pt-4">
              <div className="text-center">
                <div className="text-sm text-slate-500 font-bold mb-1">{repA.name}</div>
                <div className="text-4xl font-black font-mono text-slate-300">{repA.complianceScore}%</div>
              </div>
              
              <div className="flex flex-col items-center px-4">
                <div className={cn(
                  "flex items-center justify-center w-16 h-16 rounded-full border-4 mb-2 shadow-lg",
                  compDiff === 0 ? "border-slate-500 text-slate-400 bg-slate-500/10" :
                  !isCompBetter ? "border-orange-500 text-orange-400 bg-orange-500/10" : "border-green-500 text-green-400 bg-green-500/10"
                )}>
                  {compDiff === 0 ? <Activity className="w-6 h-6" /> : isCompBetter ? <ArrowUpRight className="w-8 h-8" /> : <ArrowDownRight className="w-8 h-8" />}
                </div>
                <span className={cn(
                  "font-bold text-lg font-mono",
                  compDiff === 0 ? "text-slate-400" : isCompBetter ? "text-green-400" : "text-orange-400"
                )}>
                  {compDiff > 0 ? '+' : ''}{compDiff}%
                </span>
              </div>

              <div className="text-center">
                <div className="text-sm text-slate-500 font-bold mb-1">{repB.name}</div>
                <div className="text-4xl font-black font-mono text-white">{repB.complianceScore}%</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Severity Distribution Comparison Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-4">
          <Card className="bg-slate-900/60 border-white/10 backdrop-blur-xl shadow-2xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="text-slate-200 flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-400" /> Severity Trend Comparison
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[350px] pt-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', backdropFilter: 'blur(8px)' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey={repA.name} fill="#475569" radius={[4, 4, 0, 0]} />
                  <Bar dataKey={repB.name} fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Resolved Issues */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="h-full bg-green-900/10 border-green-500/20 backdrop-blur-xl shadow-2xl">
            <CardHeader className="border-b border-green-500/10 bg-green-500/5">
              <CardTitle className="flex items-center gap-2 text-green-400">
                <ShieldCheck className="w-5 h-5" /> Resolved Issues ({resolvedIssues.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {resolvedIssues.length === 0 ? (
                <div className="p-8 text-center text-slate-500 flex flex-col items-center">
                  <ShieldBan className="w-8 h-8 mb-2 opacity-50" />
                  No issues were resolved between these reports.
                </div>
              ) : (
                <div className="divide-y divide-green-500/10">
                  {resolvedIssues.map((issue: any) => (
                    <div key={issue.id} className="p-4 hover:bg-green-500/5 transition-colors">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-green-400 font-bold text-sm bg-green-500/10 px-2 py-0.5 rounded border border-green-500/20">{issue.id}</span>
                        <span className="text-slate-300 text-sm font-bold">{issue.vendor}</span>
                      </div>
                      <p className="text-slate-400 text-sm">{issue.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* New Issues */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="h-full bg-red-900/10 border-red-500/20 backdrop-blur-xl shadow-2xl">
            <CardHeader className="border-b border-red-500/10 bg-red-500/5">
              <CardTitle className="flex items-center gap-2 text-red-400">
                <Bug className="w-5 h-5" /> New Vulnerabilities ({newIssues.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {newIssues.length === 0 ? (
                <div className="p-8 text-center text-slate-500 flex flex-col items-center">
                  <ShieldCheck className="w-8 h-8 mb-2 opacity-50" />
                  No new critical issues were introduced!
                </div>
              ) : (
                <div className="divide-y divide-red-500/10">
                  {newIssues.map((issue: any) => (
                    <div key={issue.id} className="p-4 hover:bg-red-500/5 transition-colors">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-red-400 font-bold text-sm bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">{issue.id}</span>
                        <span className="text-slate-300 text-sm font-bold">{issue.vendor}</span>
                      </div>
                      <p className="text-slate-400 text-sm">{issue.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        </motion.div>
      </div>
    </PageContainer>
  );
}
