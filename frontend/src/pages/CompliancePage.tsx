import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageContainer } from '@/components/layout/PageContainer';
import { 
  ShieldCheck, Download, AlertTriangle, CheckCircle, 
  XCircle, FileText, Activity, Radar, TrendingUp, Shield
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar as RechartsRadar,
  PieChart, Pie, Cell
} from 'recharts';

const FRAMEWORKS = [
  { id: 'owasp', name: 'OWASP Top 10', score: 85, color: '#3b82f6', bg: 'bg-blue-500' },
  { id: 'iso', name: 'ISO 27001', score: 92, color: '#22c55e', bg: 'bg-green-500' },
  { id: 'nist', name: 'NIST CSF', score: 78, color: '#f97316', bg: 'bg-orange-500' },
  { id: 'cis', name: 'CIS Controls', score: 88, color: '#a855f7', bg: 'bg-purple-500' },
  { id: 'pci', name: 'PCI DSS', score: 65, color: '#ef4444', bg: 'bg-red-500' },
];

const TREND_DATA = [
  { month: 'Jan', score: 62 },
  { month: 'Feb', score: 65 },
  { month: 'Mar', score: 71 },
  { month: 'Apr', score: 74 },
  { month: 'May', score: 78 },
  { month: 'Jun', score: 82 },
];

const RECOMMENDATIONS = [
  { framework: 'PCI DSS', req: 'Req 8.3', desc: 'Implement Multi-Factor Authentication (MFA) for all administrative access.', priority: 'High', status: 'Failed' },
  { framework: 'NIST CSF', req: 'PR.DS-2', desc: 'Data-in-transit must be protected using TLS 1.2 or higher.', priority: 'High', status: 'Failed' },
  { framework: 'OWASP', req: 'A03:2021', desc: 'Sanitize all user inputs to prevent SQL Injection in the reporting module.', priority: 'Medium', status: 'Warning' },
  { framework: 'CIS Controls', req: 'Control 4', desc: 'Establish a process for secure configuration of enterprise assets.', priority: 'Medium', status: 'Warning' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function CompliancePage() {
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
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('CyberSense_Compliance_Report.pdf');
    } catch (err) {
      console.error("PDF Generation Error", err);
    } finally {
      if (pdfRef.current) pdfRef.current.style.display = 'none';
      setGenerating(false);
    }
  };

  const getScoreColorClass = (score: number) => {
    if (score >= 90) return 'text-green-500';
    if (score >= 75) return 'text-orange-500';
    return 'text-red-500';
  };

  const overallScore = 81.6;
  const gaugeData = [
    { name: 'Score', value: overallScore, fill: overallScore >= 90 ? '#22c55e' : overallScore >= 75 ? '#f97316' : '#ef4444' },
    { name: 'Remaining', value: 100 - overallScore, fill: 'rgba(255,255,255,0.05)' }
  ];

  return (
    <PageContainer>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/40 p-6 rounded-2xl border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl border border-indigo-400/30 shadow-[0_0_20px_rgba(79,70,229,0.3)]">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white tracking-tight">Compliance Dashboard</h1>
            <p className="text-slate-400 mt-1">Continuous evaluation against global security frameworks.</p>
          </div>
        </div>
        <Button 
          onClick={generatePDF} 
          disabled={generating}
          className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 h-12 px-6 rounded-xl font-bold tracking-wide relative z-10"
        >
          {generating ? (
             <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
          ) : (
            <Download className="w-4 h-4 mr-2" /> 
          )}
          {generating ? 'Generating PDF...' : 'Download Full Report'}
        </Button>
      </div>

      <motion.div 
        variants={containerVariants} 
        initial="hidden" 
        animate="show" 
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Overall Posture Gauge */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="h-full border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-[0_0_30px_rgba(0,0,0,0.3)] flex flex-col justify-center items-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5"><Activity className="w-48 h-48" /></div>
            <CardHeader className="w-full text-center pb-0 z-10 mt-4">
              <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2">
                <Shield className="w-4 h-4" /> Overall Posture
              </CardTitle>
            </CardHeader>
            <CardContent className="w-full h-[220px] flex items-end justify-center relative z-10 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gaugeData}
                    cx="50%"
                    cy="100%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={90}
                    outerRadius={120}
                    paddingAngle={0}
                    dataKey="value"
                    stroke="none"
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute bottom-6 text-center">
                <span className={cn("text-6xl font-black font-mono tracking-tighter drop-shadow-2xl", getScoreColorClass(overallScore))}>
                  {overallScore}%
                </span>
                <span className="block text-sm text-indigo-400 font-bold tracking-widest mt-1 uppercase">Grade B</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Framework Radar Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="h-full border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Radar className="w-4 h-4 text-indigo-400" /> Coverage Radar
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px] pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={FRAMEWORKS}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 'bold' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <RechartsRadar name="Compliance %" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Trend Area Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="h-full border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-400" /> 6-Month Trend
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px] pt-6">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={TREND_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  />
                  <Area type="monotone" dataKey="score" stroke="#22c55e" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Framework Breakdown */}
        <motion.div variants={itemVariants} className="lg:col-span-3">
          <Card className="border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="text-slate-200 text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" /> Framework Readiness
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {FRAMEWORKS.map(fw => (
                  <div key={fw.id} className="space-y-3 p-4 bg-black/40 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold text-slate-200 uppercase tracking-wide">{fw.name}</span>
                      <span className={cn("font-black text-lg", getScoreColorClass(fw.score))}>{fw.score}%</span>
                    </div>
                    <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden shadow-inner border border-slate-800">
                      <div className="h-full transition-all duration-1000 relative" style={{ width: `${fw.score}%`, backgroundColor: fw.color }}>
                         <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%,transparent_100%)] bg-[length:1rem_1rem] opacity-50" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recommendations */}
        <motion.div variants={itemVariants} className="lg:col-span-3">
          <Card className="border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-xl">
            <CardHeader className="border-b border-white/5 bg-white/5">
              <CardTitle className="flex items-center gap-2 text-lg text-slate-200">
                <AlertTriangle className="w-5 h-5 text-orange-500" /> Actionable Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-black/40 text-slate-400">
                    <tr>
                      <th className="p-5 font-bold uppercase tracking-widest text-xs">Framework</th>
                      <th className="p-5 font-bold uppercase tracking-widest text-xs">Requirement</th>
                      <th className="p-5 font-bold uppercase tracking-widest text-xs">Description</th>
                      <th className="p-5 font-bold uppercase tracking-widest text-xs">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {RECOMMENDATIONS.map((rec, i) => (
                      <tr key={i} className="hover:bg-white/5 transition-colors">
                        <td className="p-5 font-black text-slate-300">{rec.framework}</td>
                        <td className="p-5 font-mono text-indigo-400 bg-indigo-500/5">{rec.req}</td>
                        <td className="p-5 text-slate-300 leading-relaxed">{rec.desc}</td>
                        <td className="p-5">
                          <span className={cn("px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest flex items-center gap-2 w-fit border", 
                            rec.status === 'Failed' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                          )}>
                            {rec.status === 'Failed' ? <XCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />} {rec.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* --- HIDDEN PDF TEMPLATE --- */}
      <div ref={pdfRef} style={{ display: 'none', width: '210mm', minHeight: '297mm', backgroundColor: 'white', color: 'black', padding: '20mm', fontFamily: 'Arial, sans-serif' }}>
        {/* PDF Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #4f46e5', paddingBottom: '20px', marginBottom: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>CyberSense AI</h1>
          </div>
          <div style={{ textAlign: 'right', color: '#64748b' }}>
            <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>COMPLIANCE & THREAT REPORT</p>
            <p style={{ margin: 0, fontSize: '12px' }}>Generated: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        {/* Executive Summary & Score */}
        <div style={{ display: 'flex', gap: '20px', marginBottom: '40px' }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px', marginBottom: '10px' }}>Executive Summary</h2>
            <p style={{ fontSize: '12px', lineHeight: '1.6', color: '#334155' }}>
              This document outlines the current security posture and compliance status of the enterprise infrastructure as analyzed by the CyberSense platform. 
              The analysis encompasses major global frameworks including OWASP, ISO 27001, NIST CSF, CIS Controls, and PCI DSS. 
              Critical vulnerabilities and deviations from compliance standards require immediate remediation to mitigate risk and ensure regulatory alignment.
            </p>
          </div>
          <div style={{ width: '150px', backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <p style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', margin: '0 0 10px 0', textTransform: 'uppercase' }}>Overall Risk Score</p>
            <h1 style={{ fontSize: '36px', fontWeight: '900', color: '#4f46e5', margin: 0 }}>81.6%</h1>
            <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#ef4444', margin: '5px 0 0 0' }}>Grade: B</p>
          </div>
        </div>

        {/* Compliance Breakdown */}
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px', marginBottom: '15px' }}>Compliance Breakdown</h2>
          {FRAMEWORKS.map(fw => (
            <div key={fw.id} style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px', color: '#334155' }}>
                <span>{fw.name}</span>
                <span>{fw.score}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${fw.score}%`, backgroundColor: fw.score >= 90 ? '#22c55e' : fw.score >= 75 ? '#f97316' : '#ef4444' }} />
              </div>
            </div>
          ))}
        </div>

        {/* Recommendations */}
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px', marginBottom: '15px' }}>Actionable Recommendations</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f1f5f9', color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '8px', borderBottom: '1px solid #cbd5e1' }}>Framework</th>
                <th style={{ padding: '8px', borderBottom: '1px solid #cbd5e1' }}>Requirement</th>
                <th style={{ padding: '8px', borderBottom: '1px solid #cbd5e1' }}>Description</th>
                <th style={{ padding: '8px', borderBottom: '1px solid #cbd5e1' }}>Priority</th>
              </tr>
            </thead>
            <tbody>
              {RECOMMENDATIONS.map((rec, i) => (
                <tr key={i}>
                  <td style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', fontWeight: 'bold', color: '#0f172a' }}>{rec.framework}</td>
                  <td style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', color: '#4f46e5', fontWeight: 'bold' }}>{rec.req}</td>
                  <td style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', color: '#334155' }}>{rec.desc}</td>
                  <td style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', color: rec.priority === 'High' ? '#ef4444' : '#f97316', fontWeight: 'bold' }}>{rec.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={{ marginTop: '50px', textAlign: 'center', fontSize: '10px', color: '#94a3b8', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
          CONFIDENTIAL - Generated by CyberSense Security Operations Center
        </div>
      </div>
      
      </div>
    </PageContainer>
  );
}
