import React, { useState, useContext, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext, AI_MAPPING } from '../context/AppContext';
import { ToastContext } from '../context/ToastContext';
import { PageContainer } from '@/components/layout/PageContainer';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  ShieldAlert, UserX, CreditCard, Bug, MessageSquareWarning, Fingerprint, 
  CloudUpload, FileText, X, ArrowRight, BrainCircuit, MessageSquare,
  Shield, Check, Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CRIME_TYPES = [
  { type: 'Phishing',        icon: ShieldAlert,          desc: 'Email, SMS, or link scams' },
  { type: 'Account Hack',    icon: UserX,                 desc: 'Unauthorized account access' },
  { type: 'Financial Fraud', icon: CreditCard,            desc: 'Banking or payment theft' },
  { type: 'Malware',         icon: Bug,                   desc: 'Ransomware or virus infection' },
  { type: 'Harassment',      icon: MessageSquareWarning,  desc: 'Cyberstalking or bullying' },
  { type: 'Identity Theft',  icon: Fingerprint,           desc: 'Stolen identity or PII' },
];

const PREDICTIVE: Record<string, string> = {
  'Phishing':        'Tip: Mention the exact email or SMS sender details and the fake link.',
  'Account Hack':    'Tip: Mention when you lost access and if 2FA was enabled.',
  'Financial Fraud': 'Tip: Include the exact transaction amount, date, and destination account.',
  'Malware':         'Tip: Note any ransom demands or strange file extensions.',
  'Harassment':      'Tip: Mention the platform and frequency of messages.',
  'Identity Theft':  'Tip: List what documents were compromised.',
};

const LEVEL_COLORS: Record<string, string> = { 
  'CRITICAL': 'text-red-500 bg-red-500', 
  'HIGH RISK': 'text-orange-500 bg-orange-500', 
  'MEDIUM': 'text-blue-500 bg-blue-500' 
};

const STEPS = [
  { num: 1, label: 'Crime Type' },
  { num: 2, label: 'Details' },
  { num: 3, label: 'Evidence' },
  { num: 4, label: 'Review' },
];

export default function AnalyzePage() {
  const { addCase, setChatOpen } = useContext(AppContext);
  const { showToast } = useContext(ToastContext);

  const [step, setStep] = useState(1);
  const [crimeType, setCrimeType] = useState('Phishing');
  const [isAnon, setIsAnon] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [platform, setPlatform] = useState('');
  const [desc, setDesc] = useState('');
  const [loss, setLoss] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [analyzeState, setAnalyze] = useState<'idle' | 'loading' | 'result'>('idle');
  const [result, setResult] = useState<any>(null);

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 2) {
      if (!isAnon && !fullName) e.fullName = 'Please enter your full name.';
      if (!isAnon && (!email || !/\S+@\S+\.\S+/.test(email))) e.email = 'Please enter a valid email.';
      if (!platform) e.platform = 'Please specify the platform.';
      if (desc.length < 50) e.desc = 'Minimum 50 characters required.';
    }
    if (s === 4 && !consent) e.consent = 'You must consent to submit.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate(step)) setStep(s => Math.min(s + 1, 4)); };
  const prev = () => setStep(s => Math.max(s - 1, 1));

  const handleFiles = (fl: FileList | null) => {
    if (!fl) return;
    Array.from(fl).forEach(f => {
      if (files.length >= 5) { showToast('Max 5 files allowed', 'error'); return; }
      if (f.size > 10 * 1024 * 1024) { showToast('File too large (max 10MB)', 'error'); return; }
      setFiles(prev => [...prev, f]);
    });
  };

  const submit = () => {
    if (!validate(4)) return;
    setAnalyze('loading');

    setTimeout(() => {
      const data = AI_MAPPING[crimeType as keyof typeof AI_MAPPING];
      const caseId = 'CY-2026-' + Math.floor(10000 + Math.random() * 90000);
      addCase({ id: caseId, type: crimeType, severity: data.level, status: 'Under Review', date: new Date().toISOString().split('T')[0], loss: loss || 0 });
      setResult({ ...data, caseId, filesCount: files.length });
      setAnalyze('result');
      showToast('Complaint analyzed successfully!', 'success');
    }, 500);
  };

  const resetForm = () => {
    setStep(1);
    setAnalyze('idle');
    setResult(null);
  };

  return (
    <PageContainer className="p-4 md:p-8 max-w-[1500px] mx-auto flex flex-col justify-start">
      <div className="w-full max-w-[1450px] mx-auto">
        
        {/* EXPANDED FULL-WIDTH COMPLAINT FORM CARD */}
        <Card className="flex flex-col border border-white/10 bg-slate-950/80 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden w-full transition-all duration-300 min-h-[620px]">
          
          {/* HEADER */}
          <CardHeader className="bg-slate-900/40 border-b border-white/10 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Shield className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                    AI Complaint Center
                    <span className="px-2.5 py-0.5 text-xs font-extrabold tracking-widest rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30">
                      PRO
                    </span>
                  </h2>
                  <p className="text-xs md:text-sm text-slate-400 mt-1">Submit security incidents for immediate AI-powered threat classification</p>
                </div>
              </div>

              {/* ANONYMOUS TOGGLE */}
              <div className="flex items-center gap-3 group relative bg-slate-900 border border-white/10 px-4 py-2 rounded-xl shrink-0">
                <span 
                  className="text-xs md:text-sm font-medium text-slate-300 group-hover:text-white transition-colors cursor-pointer select-none"
                  onClick={() => setIsAnon(!isAnon)}
                >
                  Anonymous
                </span>
                <button 
                  type="button" 
                  role="switch" 
                  aria-checked={isAnon}
                  onClick={() => setIsAnon(!isAnon)}
                  className={cn(
                    "relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                    isAnon ? "bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.8)]" : "bg-slate-800 border-white/10"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out mt-0.5",
                      isAnon ? "translate-x-5" : "translate-x-0.5"
                    )}
                  />
                </button>
                <div className="absolute right-0 top-12 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none bg-slate-900 text-slate-300 text-xs px-3 py-1.5 rounded-md border border-white/10 shadow-lg whitespace-nowrap z-50">
                  Identity will remain hidden during analysis.
                </div>
              </div>
            </div>

            {/* FULL WIDTH STEP PROGRESS BAR */}
            {analyzeState !== 'result' && (
              <div className="mt-8 relative">
                <div className="absolute top-4 left-5 right-5 h-0.5 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" 
                    initial={{ width: '0%' }}
                    animate={{ width: `${((step - 1) / 3) * 100}%` }}
                    transition={{ type: "spring", stiffness: 120, damping: 22 }}
                  />
                </div>

                <div className="relative flex justify-between items-center px-1">
                  {STEPS.map((s) => {
                    const isCompleted = step > s.num;
                    const isActive = step === s.num;
                    return (
                      <div 
                        key={s.num} 
                        className="flex items-center gap-3 cursor-pointer group" 
                        onClick={() => s.num < step && setStep(s.num)}
                      >
                        <div className={cn(
                          "w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-200 z-10 border",
                          isCompleted 
                            ? "bg-blue-600 border-blue-500 text-white" 
                            : isActive 
                              ? "bg-slate-950 border-blue-500 text-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.6)] ring-2 ring-blue-500/20" 
                              : "bg-slate-900 border-white/10 text-slate-500"
                        )}>
                          {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : s.num}
                        </div>
                        <span className={cn(
                          "text-xs md:text-sm font-semibold hidden sm:inline transition-colors",
                          isActive ? "text-blue-400 font-bold" : isCompleted ? "text-slate-300" : "text-slate-500"
                        )}>
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardHeader>

          {/* BODY CONTENT */}
          <CardContent className="p-6 md:p-10 flex flex-col justify-between min-h-[580px] pb-10 flex-1">
            {analyzeState === 'result' && result ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-8 w-full py-2 flex flex-col justify-between flex-1"
              >
                <div className="p-8 md:p-10 rounded-2xl bg-slate-900/80 border border-white/10 space-y-8 w-full shadow-inner">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-white/10 pb-6">
                    <div>
                      <span className="text-xs md:text-sm font-bold tracking-widest text-slate-400 uppercase">Threat Level</span>
                      <div className={cn("text-3xl md:text-5xl font-black uppercase tracking-tight mt-1.5", LEVEL_COLORS[result.level]?.split(' ')[0])}>
                        {result.level}
                      </div>
                    </div>
                    <div className="text-left md:text-right">
                      <span className="text-xs md:text-sm font-bold tracking-widest text-slate-400 uppercase">Generated Case ID</span>
                      <div className="text-2xl md:text-4xl font-mono font-extrabold text-blue-400 mt-1.5">{result.caseId}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
                      <span className="text-xs md:text-sm font-bold text-slate-400 uppercase tracking-wider block">AI Threat Score</span>
                      <div className="text-3xl md:text-4xl font-mono font-extrabold text-white">
                        {result.score}<span className="text-slate-500 text-lg">/100</span>
                      </div>
                      <ThreatBar score={result.score} level={result.level} />
                    </div>

                    <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
                      <span className="text-xs md:text-sm font-bold text-slate-400 uppercase tracking-wider block">Confidence Metrics</span>
                      <div className="flex justify-between items-center text-sm md:text-base mt-2">
                        <span className="text-slate-400">Pattern Match Confidence</span>
                        <span className="text-blue-400 font-bold">92%</span>
                      </div>
                      <div className="flex justify-between items-center text-sm md:text-base">
                        <span className="text-slate-400">Evidence Quality Score</span>
                        <span className="text-blue-400 font-bold">{result.filesCount > 0 ? '85%' : '30%'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <span className="text-xs md:text-sm font-bold text-slate-400 uppercase tracking-wider block">Recommended Incident Response Actions</span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {result.steps.map((s: string, i: number) => (
                        <div key={i} className="p-5 rounded-2xl bg-slate-950/60 border border-white/10 flex gap-3.5 items-start text-xs md:text-sm">
                          <div className="shrink-0 w-7 h-7 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center text-xs font-bold mt-0.5">
                            {i + 1}
                          </div>
                          <span className="text-slate-200 font-medium leading-relaxed">{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <Button variant="outline" className="flex-1 h-14 md:h-16 text-slate-300 border-white/10 hover:bg-white/5 rounded-2xl text-sm md:text-base font-extrabold" onClick={resetForm}>
                    Submit Another Complaint
                  </Button>
                  <Button className="flex-1 h-14 md:h-16 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-sm md:text-base font-extrabold shadow-xl shadow-blue-600/25" onClick={() => setChatOpen(true)}>
                    <MessageSquare className="w-5 h-5 mr-2" /> Ask Follow-up AI Assistant
                  </Button>
                </div>
              </motion.div>
            ) : (
              <AnimatePresence mode="wait">
                {/* STEP 1: CATEGORIES */}
                {step === 1 && (
                  <motion.div 
                    key="step1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <label className="text-xs md:text-sm font-bold text-slate-400 uppercase tracking-wider block">
                        Select Incident Category
                      </label>
                      <span className="text-xs md:text-sm text-slate-500">Choose the option that best matches your incident</span>
                    </div>

                    {/* EXPANDED 2x3 GRID */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
                      {CRIME_TYPES.map(c => {
                        const Icon = c.icon;
                        const isSelected = crimeType === c.type;
                        return (
                          <motion.button 
                            key={c.type}
                            type="button" 
                            whileHover={{ y: -4, scale: 1.015 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setCrimeType(c.type)}
                            className={cn(
                              "relative flex flex-col items-center justify-center p-8 rounded-2xl border text-center transition-all duration-200 group h-52 md:h-56",
                              isSelected 
                                ? "border-blue-500/90 bg-blue-500/10 text-white shadow-[0_0_25px_rgba(59,130,246,0.25)] ring-1 ring-blue-500/40" 
                                : "border-white/10 bg-slate-900/50 text-slate-400 hover:border-white/20 hover:bg-slate-900/90 hover:text-slate-200"
                            )}
                          >
                            {isSelected && (
                              <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center shadow-md">
                                <Check className="w-4 h-4 text-white stroke-[3]" />
                              </div>
                            )}

                            <div className={cn(
                              "p-4 rounded-2xl mb-4 transition-colors duration-200",
                              isSelected ? "bg-blue-500/20 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)]" : "bg-white/5 text-slate-400 group-hover:bg-blue-500/10 group-hover:text-blue-400"
                            )}>
                              <Icon className="w-10 h-10" />
                            </div>
                            <span className="text-base md:text-lg font-black text-black dark:text-slate-100 tracking-tight">{c.type}</span>
                            <span className="text-xs md:text-sm text-slate-500 mt-1 line-clamp-1 group-hover:text-slate-400 transition-colors">
                              {c.desc}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: DETAILS */}
                {step === 2 && (
                  <motion.div 
                    key="step2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    {!isAnon && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-xs md:text-sm font-semibold text-slate-300">Full Name</label>
                          <Input 
                            type="text" 
                            value={fullName} 
                            onChange={e => setFullName(e.target.value)} 
                            placeholder="John Doe" 
                            className={cn(
                              "bg-slate-950/80 border-white/10 text-sm md:text-base h-12 md:h-13 focus-visible:ring-blue-500/50 rounded-xl",
                              errors.fullName ? "border-red-500" : ""
                            )}
                          />
                          {errors.fullName && <p className="text-xs text-red-400">{errors.fullName}</p>}
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs md:text-sm font-semibold text-slate-300">Email Address</label>
                          <Input 
                            type="email" 
                            value={email} 
                            onChange={e => setEmail(e.target.value)} 
                            placeholder="john@example.com" 
                            className={cn(
                              "bg-slate-950/80 border-white/10 text-sm md:text-base h-12 md:h-13 focus-visible:ring-blue-500/50 rounded-xl",
                              errors.email ? "border-red-500" : ""
                            )}
                          />
                          {errors.email && <p className="text-xs text-red-400">{errors.email}</p>}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="text-xs md:text-sm font-semibold text-slate-300">Platform / Website Involved</label>
                      <Input 
                        type="text" 
                        value={platform} 
                        onChange={e => setPlatform(e.target.value)} 
                        placeholder="e.g. facebook.com, WhatsApp, Bank Portal" 
                        className={cn(
                          "bg-slate-950/80 border-white/10 text-sm md:text-base h-12 md:h-13 focus-visible:ring-blue-500/50 rounded-xl",
                          errors.platform ? "border-red-500" : ""
                        )}
                      />
                      {errors.platform && <p className="text-xs text-red-400">{errors.platform}</p>}
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs md:text-sm font-semibold text-slate-300">Incident Description</label>
                        <span className={cn("text-xs font-mono", desc.length > 400 ? "text-orange-400" : "text-slate-500")}>
                          {desc.length} / 500
                        </span>
                      </div>
                      <textarea 
                        value={desc} 
                        onChange={e => setDesc(e.target.value)} 
                        maxLength={500} 
                        rows={5} 
                        placeholder="Describe what happened in detail..." 
                        className={cn(
                          "w-full rounded-xl border bg-slate-950/80 px-4 py-3.5 text-sm md:text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none transition-colors",
                          errors.desc ? "border-red-500" : "border-white/10"
                        )}
                      />
                      {errors.desc && <p className="text-xs text-red-400">{errors.desc}</p>}
                      <div className="text-xs md:text-sm text-blue-400 bg-blue-500/10 p-3 rounded-xl border border-blue-500/20 flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>{PREDICTIVE[crimeType]}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs md:text-sm font-semibold text-slate-300">
                        Financial Loss (₹) <span className="text-slate-500 text-xs font-normal">(optional)</span>
                      </label>
                      <Input 
                        type="number" 
                        value={loss} 
                        onChange={e => setLoss(e.target.value)} 
                        placeholder="Amount in ₹" 
                        className="bg-slate-950/80 border-white/10 text-sm md:text-base h-12 md:h-13 focus-visible:ring-blue-500/50 rounded-xl"
                      />
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: EVIDENCE */}
                {step === 3 && (
                  <motion.div 
                    key="step3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <label className="text-xs md:text-sm font-bold text-slate-400 uppercase tracking-wider block">
                      Upload Evidence (Max 5 files)
                    </label>

                    <div
                      className="border-2 border-dashed border-white/20 hover:border-blue-500/50 hover:bg-blue-500/5 transition-colors rounded-2xl p-12 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-900/30 min-h-[260px]"
                      onClick={() => document.getElementById('file-input-hidden')?.click()}
                      onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('border-blue-500', 'bg-blue-500/10'); }}
                      onDragLeave={e => e.currentTarget.classList.remove('border-blue-500', 'bg-blue-500/10')}
                      onDrop={e => { 
                        e.preventDefault(); 
                        e.currentTarget.classList.remove('border-blue-500', 'bg-blue-500/10'); 
                        handleFiles(e.dataTransfer.files); 
                      }}
                    >
                      <CloudUpload className="w-12 h-12 text-blue-400 mb-3" />
                      <p className="text-base text-slate-200 font-bold">Drag & drop screenshots or PDFs</p>
                      <p className="text-xs md:text-sm text-slate-500 mt-1">Supported formats: PNG, JPG, PDF (Max 10MB per file)</p>
                    </div>
                    <input id="file-input-hidden" type="file" multiple accept="image/*,.pdf" className="hidden" onChange={e => handleFiles(e.target.files)} />

                    {files.length > 0 && (
                      <div className="space-y-2.5 mt-4">
                        {files.map((f, i) => (
                          <div key={i} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900 border border-white/10 text-xs md:text-sm">
                            <div className="flex items-center gap-3 overflow-hidden">
                              <FileText className="w-5 h-5 text-blue-400 shrink-0" />
                              <span className="text-slate-200 truncate font-medium">{f.name}</span>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-slate-400 hover:text-red-400" 
                              onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* STEP 4: REVIEW */}
                {step === 4 && (
                  <motion.div 
                    key="step4"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <h3 className="text-sm md:text-base font-bold text-slate-200 uppercase tracking-wider">Review Complaint Summary</h3>

                    <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 md:p-8 space-y-6 text-sm md:text-base">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 border-b border-white/10 pb-6">
                        <div>
                          <span className="text-xs md:text-sm text-slate-400 block mb-1">Crime Category</span>
                          <span className="font-bold text-white text-base md:text-lg">{crimeType}</span>
                        </div>
                        <div>
                          <span className="text-xs md:text-sm text-slate-400 block mb-1">Platform</span>
                          <span className="font-bold text-white text-base md:text-lg">{platform}</span>
                        </div>
                        <div>
                          <span className="text-xs md:text-sm text-slate-400 block mb-1">Reporter</span>
                          <span className="font-bold text-white text-base md:text-lg">{isAnon ? 'Anonymous' : fullName || '—'}</span>
                        </div>
                        <div>
                          <span className="text-xs md:text-sm text-slate-400 block mb-1">Financial Loss</span>
                          <span className="font-bold text-red-400 text-base md:text-lg">{loss ? `₹${loss}` : 'None'}</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-xs md:text-sm text-slate-400 block mb-1.5">Description</span>
                        <p className="text-slate-200 leading-relaxed bg-black/40 p-4 md:p-5 rounded-xl border border-white/5">{desc}</p>
                      </div>
                      <div>
                        <span className="text-xs md:text-sm text-slate-400 block mb-1">Attachments</span>
                        <span className="font-semibold text-blue-400 text-base">{files.length} file(s) attached</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 pt-2">
                      <input 
                        type="checkbox" 
                        id="consent" 
                        checked={consent} 
                        onChange={e => setConsent(e.target.checked)} 
                        className="mt-1 rounded border-white/20 bg-slate-900 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                      />
                      <label htmlFor="consent" className="text-xs md:text-sm text-slate-300 cursor-pointer select-none leading-relaxed">
                        I confirm that all details provided are accurate and consent to automated AI analysis.
                      </label>
                    </div>
                    {errors.consent && <p className="text-xs text-red-400 mt-1">{errors.consent}</p>}
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* ACTION BUTTONS */}
            {analyzeState !== 'result' && (
              <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-center gap-4">
                {step > 1 && (
                  <Button 
                    variant="outline" 
                    onClick={prev} 
                    className="border-white/10 bg-slate-900 hover:bg-white/5 text-slate-300 rounded-xl h-12 md:h-14 px-12 md:px-20 min-w-[160px] md:min-w-[220px] text-sm font-semibold shrink-0"
                  >
                    Back
                  </Button>
                )}
                
                {step < 4 && (
                  <Button 
                    onClick={next} 
                    className="w-full h-12 md:h-14 rounded-xl font-bold text-sm md:text-base bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2"
                  >
                    Next Step <ArrowRight className="w-5 h-5 ml-1" />
                  </Button>
                )}
                
                {step === 4 && (
                  <Button 
                    onClick={submit} 
                    disabled={analyzeState === 'loading'}
                    className="w-full h-12 md:h-14 rounded-xl font-bold text-sm md:text-base bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-600/25 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {analyzeState === 'loading' ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Analyzing Complaint...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <BrainCircuit className="w-5 h-5 text-blue-200" /> Analyze Complaint
                      </span>
                    )}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </PageContainer>
  );
}

function ThreatBar({ score, level }: { score: number, level: string }) {
  const bgColor = LEVEL_COLORS[level]?.split(' ')[1] || 'bg-blue-500';
  const [w, setW] = React.useState(0);
  
  React.useEffect(() => { 
    const timer = setTimeout(() => setW(score), 100); 
    return () => clearTimeout(timer);
  }, [score]);
  
  return (
    <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden mt-2 relative">
      <div 
        className={cn("h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(255,255,255,0.3)]", bgColor)}
        style={{ width: `${w}%` }} 
      />
    </div>
  );
}
