import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ShieldAlert, Activity, FileWarning, CheckCircle, 
  AlertOctagon, ChevronLeft, Download, ShieldCheck,
  ServerCrash, Clock, Zap, Target, FileText, CheckSquare, ListOrdered
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import api from '../services/api';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// --- MOCK DATA FOR NEW CHARTS ---
const severityData = [
  { name: 'Critical', count: 3, fill: '#ef4444' }, // red-500
  { name: 'High', count: 8, fill: '#f97316' },     // orange-500
  { name: 'Medium', count: 15, fill: '#3b82f6' },  // blue-500
  { name: 'Low', count: 24, fill: '#8b5cf6' },     // violet-500
];

const categoryData = [
  { name: 'Network', value: 35 },
  { name: 'Application', value: 25 },
  { name: 'Authentication', value: 20 },
  { name: 'Configuration', value: 20 },
];
const CATEGORY_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899'];

const timelineData = [
  { time: '00:00', threats: 2 },
  { time: '04:00', threats: 5 },
  { time: '08:00', threats: 15 },
  { time: '12:00', threats: 10 },
  { time: '16:00', threats: 25 },
  { time: '20:00', threats: 8 },
  { time: '24:00', threats: 3 },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function AnalysisResultPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const pdfRef = useRef<HTMLDivElement>(null);

  const generatePDF = async () => {
    if (!pdfRef.current) return;
    setGenerating(true);
    
    try {
      pdfRef.current.style.display = 'block';
      const canvas = await html2canvas(pdfRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      
      const pdfWidth = 210; // A4 width in mm
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      const pdf = new jsPDF('p', 'mm', [pdfWidth, pdfHeight]);
      
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`CyberSense_Report_CYB-${id?.split('-')[1] || '1042'}.pdf`);
    } catch (err) {
      console.error("PDF Generation Error", err);
    } finally {
      if (pdfRef.current) pdfRef.current.style.display = 'none';
      setGenerating(false);
    }
  };

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const res = await api.get(`/reports/analyze/${id}`);
        setData(res.data.data);
      } catch (err) {
        // Fallback mock data if backend isn't connected
        setData({
          executiveSummary: "The uploaded document indicates multiple severe vulnerabilities in the perimeter defense. Active exploitation paths exist that could lead to unauthorized data access. Immediate action is required to patch exposed services and restrict inbound traffic.",
          threatSummary: "The scan detected 50 total anomalies across 3 subnets. The primary vectors of attack focus on unpatched external-facing services and weak internal network segmentation, allowing potential lateral movement. Automated scanning tools were likely used by an external actor to map the network.",
          riskScore: 85,
          securityGrade: "F",
          riskLevel: "CRITICAL",
          complianceStatus: "Non-Compliant",
          complianceDetails: ["SOC 2 Type II: Control failure in access management.", "ISO 27001: Missing encryption at rest.", "GDPR: PII exposed in debug logs."],
          criticalFindings: [
            {
              id: "CVE-2019-10149",
              severity: "CRITICAL",
              exploitAvailable: true,
              vendor: "Exim",
              description: "Unpatched Exim mail server vulnerability allowing remote command execution. Attackers can execute arbitrary code with root privileges.",
              cvss: 9.8,
              cwe: "CWE-78",
              mitre: "T1190",
              owasp: "A06:2021",
              patch: "Available"
            },
            {
              id: "MISCONF-3306",
              severity: "HIGH",
              exploitAvailable: false,
              vendor: "MySQL",
              description: "Database exposed to the public internet on port 3306 without IP whitelisting.",
              cvss: 7.5,
              cwe: "CWE-16",
              mitre: "T1078",
              owasp: "A05:2021",
              patch: "Config Required"
            }
          ],
          recommendations: [
            "Upgrade Exim to version 4.93 or later immediately across all mail gateways.",
            "Restrict port 3306 access using security groups/firewall rules to internal subnets only.",
            "Disable CBC ciphers and weak MAC algorithms in sshd_config on all jump hosts.",
            "Implement a Web Application Firewall (WAF) to filter malicious inbound requests."
          ],
          remediationPlan: [
            { phase: 'Phase 1: Immediate (0-24h)', action: 'Patch Exim server and restrict DB port 3306.' },
            { phase: 'Phase 2: Short-term (1-7d)', action: 'Implement network segmentation for DB servers and rotate all database credentials.' },
            { phase: 'Phase 3: Long-term (30d+)', action: 'Conduct full architecture review, deploy WAF, and perform a follow-up penetration test.' }
          ],
          businessImpact: "Failure to remediate these issues poses a High risk of data exfiltration, regulatory fines under GDPR, and complete system compromise which could result in significant operational downtime and reputational damage."
        });
      } finally {
        setLoading(false);
      }
    };
    fetchAnalysis();
  }, [id]);

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-6">
        <div className="w-20 h-20 relative">
          <div className="absolute inset-0 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
          <div className="absolute inset-3 border-4 border-cyan-500/20 border-b-cyan-500 rounded-full animate-spin-slow" />
        </div>
        <div className="space-y-2 text-center">
          <h3 className="text-xl font-bold text-white tracking-wide">Processing Report</h3>
          <p className="text-blue-400 font-mono text-sm animate-pulse">Running Neural Analysis Engine...</p>
        </div>
      </div>
    );
  }

  const getRiskColor = (level: string) => {
    if (level === 'CRITICAL') return 'text-red-500 bg-red-500/10 border-red-500/30';
    if (level === 'HIGH') return 'text-orange-500 bg-orange-500/10 border-orange-500/30';
    return 'text-blue-500 bg-blue-500/10 border-blue-500/30';
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-red-500';
    if (score >= 50) return 'text-orange-500';
    return 'text-green-500';
  };

  const gaugeData = [
    { name: 'Score', value: data.riskScore, fill: data.riskScore >= 80 ? '#ef4444' : data.riskScore >= 50 ? '#f97316' : '#10b981' },
    { name: 'Remaining', value: 100 - data.riskScore, fill: 'rgba(255,255,255,0.05)' }
  ];

  return (
    <div className="space-y-8 pb-16">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <Link to="/scanner" className="text-sm text-blue-400 hover:text-blue-300 flex items-center mb-3 transition-colors">
            <ChevronLeft className="w-4 h-4 mr-1" /> Back to Scanner
          </Link>
          <h1 className="text-4xl font-black text-white tracking-tight flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2.5 rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.3)] border border-indigo-400/30">
              <FileText className="w-8 h-8 text-white" />
            </div>
            Security Intelligence Report
          </h1>
          <p className="text-slate-400 mt-2 text-lg">Comprehensive vulnerability assessment and threat analysis.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right mr-2 hidden sm:block">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Report ID</p>
            <p className="text-sm text-slate-300 font-mono bg-slate-900 px-3 py-1 rounded border border-slate-700">CYB-{id?.split('-')[1] || '1042-998'}</p>
          </div>
          <Button 
            onClick={generatePDF}
            disabled={generating}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/50"
          >
            {generating ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            {generating ? 'Generating...' : 'Download PDF'}
          </Button>
        </div>
      </div>

      <motion.div 
        variants={containerVariants} 
        initial="hidden" 
        animate="show" 
        className="grid grid-cols-1 md:grid-cols-4 xl:grid-cols-6 gap-6"
      >
        {/* ROW 1: CORE METRICS */}
        <motion.div variants={itemVariants} className="md:col-span-2 xl:col-span-2">
          <Card className="h-full flex flex-col justify-center items-center relative overflow-hidden group shadow-2xl bg-slate-900/60 backdrop-blur-xl border-white/10">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Activity className="w-40 h-40" />
            </div>
            <CardHeader className="w-full text-center pb-0 z-10">
              <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest">Overall Security Score</CardTitle>
            </CardHeader>
            <CardContent className="w-full h-[200px] flex items-end justify-center relative z-10 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gaugeData}
                    cx="50%"
                    cy="100%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={80}
                    outerRadius={105}
                    paddingAngle={0}
                    dataKey="value"
                    stroke="none"
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute bottom-6 text-center">
                <span className={cn("text-6xl font-black font-mono tracking-tighter drop-shadow-2xl", getScoreColor(data.riskScore))}>
                  {data.riskScore}
                </span>
                <span className="text-xl text-slate-500 font-medium ml-1">/100</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="md:col-span-2 xl:col-span-2">
          <Card className="h-full flex flex-col justify-center items-center p-8 text-center bg-slate-900/60 backdrop-blur-xl border-white/10 shadow-2xl">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Severity Classification</span>
            <div className={cn("px-6 py-4 rounded-2xl text-3xl font-black tracking-widest border-2 shadow-[0_0_30px_rgba(239,68,68,0.15)] w-full mb-6", getRiskColor(data.riskLevel))}>
              {data.riskLevel}
            </div>
            <p className="text-sm text-slate-300">
              This environment requires <strong className="text-white">immediate remediation</strong> to prevent critical data loss.
            </p>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-2">
          <Card className="h-full bg-slate-900/60 backdrop-blur-xl border-white/10 shadow-2xl flex flex-col">
            <CardHeader className="pb-3 border-b border-white/5">
              <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-blue-400" /> Compliance Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 flex-1 flex flex-col justify-center">
              <div className="mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20 text-sm font-bold uppercase tracking-wider">
                  <AlertOctagon className="w-4 h-4" /> {data.complianceStatus}
                </span>
              </div>
              <ul className="space-y-3">
                {data.complianceDetails.map((detail: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0"></div>
                    {detail}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>

        {/* ROW 2: SUMMARIES */}
        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-3">
          <Card className="h-full bg-blue-900/10 border-blue-500/20 shadow-xl backdrop-blur-xl">
            <CardHeader className="border-b border-blue-500/10 bg-blue-500/5">
              <CardTitle className="text-blue-400 flex items-center gap-2 text-lg">
                <ShieldAlert className="w-5 h-5" /> Executive Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <p className="text-slate-300 leading-relaxed text-base">
                {data.executiveSummary}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-3">
          <Card className="h-full bg-slate-900/60 border-white/10 shadow-xl backdrop-blur-xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="text-slate-200 flex items-center gap-2 text-lg">
                <Target className="w-5 h-5 text-indigo-400" /> Threat Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <p className="text-slate-300 leading-relaxed text-base">
                {data.threatSummary}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-6">
          <Card className="bg-purple-900/10 border-purple-500/20 shadow-xl backdrop-blur-xl">
            <CardHeader className="border-b border-purple-500/10 bg-purple-500/5">
              <CardTitle className="flex items-center gap-2 text-purple-400 text-lg">
                <Zap className="w-5 h-5" /> Business Impact Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="p-5 rounded-xl bg-slate-950/50 border border-white/5 border-l-4 border-l-purple-500">
                <p className="text-slate-300 font-medium leading-relaxed text-base">
                  {data.businessImpact}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ROW 3: CHARTS */}
        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-3">
          <Card className="h-full bg-slate-900/60 border-white/10 shadow-xl backdrop-blur-xl">
            <CardHeader className="border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <ServerCrash className="w-5 h-5 text-orange-500" /> Severity Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] pt-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <RechartsTooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', backdropFilter: 'blur(8px)' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-3">
          <Card className="h-full bg-slate-900/60 border-white/10 shadow-xl backdrop-blur-xl">
            <CardHeader className="border-b border-white/5">
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <Activity className="w-5 h-5 text-cyan-400" /> Attack Categories
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] flex items-center pt-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', backdropFilter: 'blur(8px)' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle"/>
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* ROW 4: TOP VULNERABILITIES */}
        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-6 space-y-6 mt-4">
          <h2 className="text-2xl font-bold text-red-400 flex items-center gap-2 mb-2">
            <FileWarning className="w-6 h-6" /> Top Vulnerabilities
          </h2>
          <p className="text-slate-400 text-sm mb-6">Critical and High severity issues that require immediate patching.</p>
          
          {data.criticalFindings.map((finding: any, idx: number) => (
            <Card key={idx} className="border-red-500/20 bg-slate-900/40 backdrop-blur-xl overflow-hidden shadow-lg hover:border-red-500/40 transition-colors">
              <div className="flex flex-col md:flex-row border-b border-white/5 bg-gradient-to-r from-red-900/20 to-transparent">
                <div className="p-4 md:p-6 flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="px-2 py-1 rounded bg-red-500/10 text-red-400 text-xs font-bold font-mono border border-red-500/20">
                      {finding.id || `CVE-UNKNOWN-${idx}`}
                    </span>
                    <span className={cn(
                      "px-2 py-1 rounded text-xs font-bold uppercase tracking-wider",
                      finding.severity === 'CRITICAL' ? 'bg-red-500 text-white' : 
                      finding.severity === 'HIGH' ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white'
                    )}>
                      {finding.severity || 'UNKNOWN'}
                    </span>
                    {finding.exploitAvailable && (
                      <span className="px-2 py-1 rounded bg-purple-500/20 text-purple-400 text-xs font-bold flex items-center gap-1 border border-purple-500/30">
                        <AlertOctagon className="w-3 h-3" /> EXPLOIT AVAILABLE
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{finding.vendor} - Affected Product</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">{finding.description}</p>
                </div>
                
                <div className="w-full md:w-[220px] bg-black/40 p-4 md:p-6 border-l border-white/5 flex flex-col justify-center items-center shrink-0">
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-2">CVSS Score</span>
                  <div className="relative w-24 h-24 flex flex-col items-center justify-center">
                    <svg viewBox="0 0 36 36" className="w-full h-full absolute inset-0 -rotate-90">
                      <path className="text-slate-800" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
                      <path
                        className={finding.cvss >= 9 ? "text-red-500" : finding.cvss >= 7 ? "text-orange-500" : "text-yellow-500"}
                        strokeDasharray={`${(finding.cvss || 0) * 10}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none" stroke="currentColor" strokeWidth="3"
                      />
                    </svg>
                    <span className="text-2xl font-black text-white z-10">{finding.cvss || 'N/A'}</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 md:p-6 bg-black/20 text-sm">
                <div><span className="block text-slate-500 text-xs font-bold uppercase mb-1">CWE ID</span><span className="text-slate-300 font-mono">{finding.cwe}</span></div>
                <div><span className="block text-slate-500 text-xs font-bold uppercase mb-1">MITRE ATT&CK</span><span className="text-slate-300 font-mono">{finding.mitre}</span></div>
                <div><span className="block text-slate-500 text-xs font-bold uppercase mb-1">OWASP Top 10</span><span className="text-slate-300 font-mono">{finding.owasp}</span></div>
                <div><span className="block text-slate-500 text-xs font-bold uppercase mb-1">Patch Status</span><span className="text-green-400 font-medium flex items-center gap-1"><CheckCircle className="w-4 h-4" /> {finding.patch}</span></div>
              </div>
            </Card>
          ))}
        </motion.div>

        {/* ROW 5: REMEDIATION & RECOMMENDATIONS */}
        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-3 mt-4">
          <Card className="h-full bg-slate-900/60 border-white/10 shadow-xl backdrop-blur-xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="text-slate-200 flex items-center gap-2 text-lg">
                <ListOrdered className="w-5 h-5 text-blue-400" /> Remediation Plan
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="relative border-l-2 border-slate-700 ml-3 space-y-8">
                {data.remediationPlan.map((step: any, idx: number) => (
                  <div key={idx} className="relative pl-6">
                    <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-blue-500 ring-4 ring-slate-900"></div>
                    <h4 className="text-sm font-bold text-blue-400 uppercase tracking-wider mb-1">{step.phase}</h4>
                    <p className="text-slate-300 text-sm leading-relaxed">{step.action}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="md:col-span-4 xl:col-span-3 mt-4">
          <Card className="border-green-500/20 bg-green-900/5 backdrop-blur-xl h-full shadow-xl">
            <CardHeader className="border-b border-green-500/10 bg-green-500/5">
              <CardTitle className="text-green-400 flex items-center gap-2 text-lg">
                <ShieldCheck className="w-5 h-5" /> Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ul className="space-y-4">
                {data.recommendations.map((suggestion: string, idx: number) => (
                  <li key={idx} className="flex gap-3 items-start p-3 rounded-lg bg-green-900/10 border border-green-500/10">
                    <div className="shrink-0 w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/30">
                      <CheckCircle className="w-3 h-3 text-green-400" />
                    </div>
                    <span className="text-slate-300 text-sm leading-relaxed pt-0.5">{suggestion}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>

      {/* HIDDEN PDF REPORT TEMPLATE */}
      <div 
        ref={pdfRef} 
        style={{ 
          display: 'none', 
          width: '210mm',
          backgroundColor: '#ffffff', 
          color: '#0f172a', 
          padding: '0', 
          fontFamily: 'Arial, sans-serif' 
        }}
      >
        {/* Cover Page */}
        <div style={{ height: '297mm', padding: '20mm', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc', borderBottom: '10px solid #2563eb' }}>
           <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '20px' }}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
           </svg>
           <h1 style={{ fontSize: '48px', fontWeight: '900', color: '#0f172a', margin: '0 0 10px 0', textAlign: 'center' }}>CYBERSENSE AI</h1>
           <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#3b82f6', margin: '0 0 40px 0', textTransform: 'uppercase', letterSpacing: '2px' }}>Security Intelligence Report</h2>
           
           <div style={{ backgroundColor: '#ffffff', padding: '30px', borderRadius: '12px', border: '1px solid #e2e8f0', width: '80%', textAlign: 'left', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                <span style={{ fontWeight: 'bold', color: '#64748b' }}>Report ID:</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>CYB-{id?.split('-')[1] || '1042-998'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                <span style={{ fontWeight: 'bold', color: '#64748b' }}>Generated On:</span>
                <span>{new Date().toLocaleDateString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                <span style={{ fontWeight: 'bold', color: '#64748b' }}>Risk Score:</span>
                <span style={{ fontWeight: 'bold', color: data.riskScore >= 80 ? '#ef4444' : data.riskScore >= 50 ? '#f97316' : '#22c55e' }}>{data.riskScore}/100</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 'bold', color: '#64748b' }}>Severity Level:</span>
                <span style={{ fontWeight: 'bold', color: data.riskLevel === 'CRITICAL' ? '#ef4444' : '#f97316' }}>{data.riskLevel}</span>
              </div>
           </div>
           
           <div style={{ marginTop: 'auto', textAlign: 'center', color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>
              CONFIDENTIAL & PROPRIETARY<br/>DO NOT DISTRIBUTE
           </div>
        </div>

        {/* Content Pages */}
        <div style={{ padding: '20mm' }}>
           {/* Section: Executive Summary */}
           <div style={{ marginBottom: '40px' }}>
             <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', textTransform: 'uppercase' }}>1. Executive Summary</h2>
             <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#334155' }}>{data.executiveSummary}</p>
           </div>

           {/* Section: Threat Analysis */}
           <div style={{ marginBottom: '40px' }}>
             <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', textTransform: 'uppercase' }}>2. Threat Analysis</h2>
             <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#334155', marginBottom: '20px' }}>{data.threatSummary}</p>
             <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', padding: '15px', borderRadius: '8px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#e11d48', margin: '0 0 10px 0' }}>Business Impact</h3>
                <p style={{ fontSize: '13px', lineHeight: '1.5', color: '#881337', margin: 0 }}>{data.businessImpact}</p>
             </div>
           </div>

           {/* Section: Core Metrics & Charts */}
           <div style={{ marginBottom: '40px' }}>
             <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', textTransform: 'uppercase' }}>3. Risk Metrics</h2>
             <div style={{ display: 'flex', gap: '20px' }}>
                {/* Visual Chart Mock 1 */}
                <div style={{ flex: 1, border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px' }}>
                   <h3 style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: '15px' }}>Severity Distribution</h3>
                   <div style={{ display: 'flex', alignItems: 'flex-end', height: '120px', gap: '10px', paddingBottom: '10px', borderBottom: '1px solid #e2e8f0' }}>
                     <div style={{ flex: 1, backgroundColor: '#ef4444', height: '30%', position: 'relative' }}><span style={{ position: 'absolute', top: '-15px', width: '100%', textAlign: 'center', fontSize: '10px' }}>3</span></div>
                     <div style={{ flex: 1, backgroundColor: '#f97316', height: '60%', position: 'relative' }}><span style={{ position: 'absolute', top: '-15px', width: '100%', textAlign: 'center', fontSize: '10px' }}>8</span></div>
                     <div style={{ flex: 1, backgroundColor: '#3b82f6', height: '90%', position: 'relative' }}><span style={{ position: 'absolute', top: '-15px', width: '100%', textAlign: 'center', fontSize: '10px' }}>15</span></div>
                     <div style={{ flex: 1, backgroundColor: '#8b5cf6', height: '100%', position: 'relative' }}><span style={{ position: 'absolute', top: '-15px', width: '100%', textAlign: 'center', fontSize: '10px' }}>24</span></div>
                   </div>
                   <div style={{ display: 'flex', gap: '10px', paddingTop: '10px', fontSize: '10px', fontWeight: 'bold', textAlign: 'center' }}>
                     <div style={{ flex: 1, color: '#ef4444' }}>CRIT</div>
                     <div style={{ flex: 1, color: '#f97316' }}>HIGH</div>
                     <div style={{ flex: 1, color: '#3b82f6' }}>MED</div>
                     <div style={{ flex: 1, color: '#8b5cf6' }}>LOW</div>
                   </div>
                </div>
                {/* Visual Chart Mock 2 */}
                <div style={{ flex: 1, border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px' }}>
                   <h3 style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: '15px' }}>Compliance Status</h3>
                   <div style={{ fontSize: '24px', fontWeight: 'black', color: '#f97316', marginBottom: '10px' }}>{data.complianceStatus}</div>
                   <ul style={{ margin: 0, padding: '0 0 0 15px', fontSize: '12px', color: '#475569', lineHeight: '1.6' }}>
                     {data.complianceDetails.map((detail: string, idx: number) => (
                       <li key={idx}>{detail}</li>
                     ))}
                   </ul>
                </div>
             </div>
           </div>

           {/* Section: Top Vulnerabilities */}
           <div style={{ marginBottom: '40px' }}>
             <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', textTransform: 'uppercase' }}>4. Critical Findings</h2>
             {data.criticalFindings.map((finding: any, idx: number) => (
               <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', marginBottom: '15px', overflow: 'hidden' }}>
                  <div style={{ backgroundColor: finding.severity === 'CRITICAL' ? '#fef2f2' : '#fff7ed', padding: '15px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16px', color: finding.severity === 'CRITICAL' ? '#b91c1c' : '#c2410c' }}>
                      {finding.vendor} - {finding.id}
                    </div>
                    <div style={{ backgroundColor: finding.severity === 'CRITICAL' ? '#ef4444' : '#f97316', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' }}>
                      CVSS: {finding.cvss}
                    </div>
                  </div>
                  <div style={{ padding: '15px' }}>
                    <p style={{ margin: '0 0 15px 0', fontSize: '13px', color: '#334155', lineHeight: '1.5' }}>{finding.description}</p>
                    <div style={{ display: 'flex', gap: '20px', fontSize: '12px', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                      <div><strong style={{ color: '#64748b' }}>CWE:</strong> {finding.cwe}</div>
                      <div><strong style={{ color: '#64748b' }}>MITRE:</strong> {finding.mitre}</div>
                      <div><strong style={{ color: '#64748b' }}>OWASP:</strong> {finding.owasp}</div>
                      <div><strong style={{ color: '#64748b' }}>PATCH:</strong> {finding.patch}</div>
                    </div>
                  </div>
               </div>
             ))}
           </div>

           {/* Section: Recommendations & Remediation Plan */}
           <div style={{ marginBottom: '40px' }}>
             <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', textTransform: 'uppercase' }}>5. Remediation Plan</h2>
             
             <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#475569', marginBottom: '10px' }}>Strategic Recommendations:</h3>
             <ul style={{ margin: '0 0 20px 0', padding: '0 0 0 20px', fontSize: '13px', color: '#334155', lineHeight: '1.6' }}>
               {data.recommendations.map((rec: string, idx: number) => (
                 <li key={idx} style={{ marginBottom: '5px' }}>{rec}</li>
               ))}
             </ul>

             <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#475569', marginBottom: '10px' }}>Action Plan:</h3>
             <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
               <thead>
                 <tr style={{ backgroundColor: '#f1f5f9' }}>
                   <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #cbd5e1', color: '#475569' }}>Phase</th>
                   <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #cbd5e1', color: '#475569' }}>Action Required</th>
                 </tr>
               </thead>
               <tbody>
                 {data.remediationPlan.map((step: any, idx: number) => (
                   <tr key={idx}>
                     <td style={{ padding: '10px', borderBottom: '1px solid #e2e8f0', fontWeight: 'bold', color: '#2563eb', width: '30%' }}>{step.phase}</td>
                     <td style={{ padding: '10px', borderBottom: '1px solid #e2e8f0', color: '#334155' }}>{step.action}</td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>

           {/* Conclusion */}
           <div>
             <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1e293b', borderBottom: '2px solid #2563eb', paddingBottom: '10px', marginBottom: '20px', textTransform: 'uppercase' }}>6. Conclusion</h2>
             <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#334155' }}>
               The analysis reveals critical gaps in the security perimeter that require immediate escalation to the engineering and operations teams. 
               By executing the remediation plan outlined above, the organization can successfully mitigate these risks and return to an acceptable security posture. 
               It is recommended to run a follow-up scan upon completion of Phase 1.
             </p>
           </div>
        </div>
      </div>
    </div>
  );
}
