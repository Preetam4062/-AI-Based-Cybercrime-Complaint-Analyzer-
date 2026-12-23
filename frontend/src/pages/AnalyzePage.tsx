import React, { useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext, AI_MAPPING } from '../context/AppContext';
import { ToastContext } from '../context/ToastContext';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ShieldAlert,
  UserX,
  CreditCard,
  Bug,
  MessageSquareWarning,
  Fingerprint,
  CloudUpload,
  FileText,
  X,
  ArrowRight,
  BrainCircuit,
  MessageSquare,
  Shield,
  Check,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CRIME_TYPES = [
  {
    type: 'Phishing',
    icon: ShieldAlert,
    desc: 'Email, SMS, or link scams',
  },
  {
    type: 'Account Hack',
    icon: UserX,
    desc: 'Unauthorized account access',
  },
  {
    type: 'Financial Fraud',
    icon: CreditCard,
    desc: 'Banking or payment theft',
  },
  {
    type: 'Malware',
    icon: Bug,
    desc: 'Ransomware or virus infection',
  },
  {
    type: 'Harassment',
    icon: MessageSquareWarning,
    desc: 'Cyberstalking or bullying',
  },
  {
    type: 'Identity Theft',
    icon: Fingerprint,
    desc: 'Stolen identity or PII',
  },
];

const PREDICTIVE: Record<string, string> = {
  Phishing:
    'Tip: Mention the exact email or SMS sender details and the fake link.',
  'Account Hack':
    'Tip: Mention when you lost access and if 2FA was enabled.',
  'Financial Fraud':
    'Tip: Include the exact transaction amount, date, and destination account.',
  Malware:
    'Tip: Note any ransom demands or strange file extensions.',
  Harassment:
    'Tip: Mention the platform and frequency of messages.',
  'Identity Theft':
    'Tip: List what documents were compromised.',
};

const LEVEL_COLORS: Record<string, string> = {
  CRITICAL: 'text-red-500 bg-red-500',
  'HIGH RISK': 'text-orange-500 bg-orange-500',
  MEDIUM: 'text-blue-500 bg-blue-500',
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
  const [analyzeState, setAnalyze] = useState<
    'idle' | 'loading' | 'result'
  >('idle');
  const [result, setResult] = useState<any>(null);

  const validate = (s: number) => {
    const e: Record<string, string> = {};

    if (s === 2) {
      if (!isAnon && !fullName) {
        e.fullName = 'Please enter your full name.';
      }

      if (
        !isAnon &&
        (!email || !/\S+@\S+\.\S+/.test(email))
      ) {
        e.email = 'Please enter a valid email.';
      }

      if (!platform) {
        e.platform = 'Please specify the platform.';
      }

      if (desc.length < 50) {
        e.desc = 'Minimum 50 characters required.';
      }
    }

    if (s === 4 && !consent) {
      e.consent = 'You must consent to submit.';
    }

    setErrors(e);

    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validate(step)) {
      setStep((s) => Math.min(s + 1, 4));
    }
  };

  const prev = () => {
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleFiles = (fl: FileList | null) => {
    if (!fl) return;

    Array.from(fl).forEach((f) => {
      if (files.length >= 5) {
        showToast('Max 5 files allowed', 'error');
        return;
      }

      if (f.size > 10 * 1024 * 1024) {
        showToast('File too large (max 10MB)', 'error');
        return;
      }

      setFiles((prev) => [...prev, f]);
    });
  };

  const submit = () => {
    if (!validate(4)) return;

    setAnalyze('loading');

    setTimeout(() => {
      const data =
        AI_MAPPING[crimeType as keyof typeof AI_MAPPING];

      const caseId =
        'CY-2026-' +
        Math.floor(10000 + Math.random() * 90000);

      addCase({
        id: caseId,
        type: crimeType,
        severity: data.level,
        status: 'Under Review',
        date: new Date().toISOString().split('T')[0],
        loss: loss || 0,
      });

      setResult({
        ...data,
        caseId,
        filesCount: files.length,
      });

      setAnalyze('result');

      showToast(
        'Complaint analyzed successfully!',
        'success'
      );
    }, 500);
  };

  const resetForm = () => {
    setStep(1);
    setAnalyze('idle');
    setResult(null);
  };

  return (
    <PageContainer className="p-4 md:p-6 max-w-[1500px] mx-auto">
      <div className="w-full max-w-[1350px] mx-auto">

        <Card className="flex flex-col border border-white/10 bg-slate-950/80 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden w-full">

          {/* HEADER */}
          <CardHeader className="bg-slate-900/40 border-b border-white/10 p-5 md:p-6">

            <div className="flex items-center justify-between gap-4">

              <div className="flex items-center gap-3">

                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Shield className="w-6 h-6" />
                </div>

                <div>
                  <h2 className="text-lg md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                    AI Complaint Center

                    <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30">
                      PRO
                    </span>
                  </h2>

                  <p className="text-xs text-slate-400 mt-1">
                    Submit security incidents for immediate AI-powered threat classification
                  </p>
                </div>

              </div>

              {/* Anonymous Toggle */}
              <div className="flex items-center gap-2.5 bg-slate-900 border border-white/10 px-3 py-2 rounded-xl shrink-0">

                <span
                  className="text-xs font-medium text-slate-300 cursor-pointer select-none"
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
                    'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200',
                    isAnon
                      ? 'bg-blue-600'
                      : 'bg-slate-800 border border-white/10'
                  )}
                >
                  <span
                    className={cn(
                      'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 mt-0.5',
                      isAnon
                        ? 'translate-x-4'
                        : 'translate-x-0.5'
                    )}
                  />
                </button>

              </div>

            </div>

            {/* STEP PROGRESS */}
            {analyzeState !== 'result' && (
              <div className="mt-6 relative">

                <div className="absolute top-3.5 left-4 right-4 h-px bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-blue-500"
                    initial={{ width: '0%' }}
                    animate={{
                      width: `${((step - 1) / 3) * 100}%`,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 120,
                      damping: 22,
                    }}
                  />
                </div>

                <div className="relative flex justify-between items-center">

                  {STEPS.map((s) => {
                    const isCompleted = step > s.num;
                    const isActive = step === s.num;

                    return (
                      <div
                        key={s.num}
                        className="flex items-center gap-2 cursor-pointer"
                        onClick={() =>
                          s.num < step && setStep(s.num)
                        }
                      >

                        <div
                          className={cn(
                            'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 z-10 border',
                            isCompleted
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : isActive
                              ? 'bg-slate-950 border-blue-500 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]'
                              : 'bg-slate-900 border-white/10 text-slate-500'
                          )}
                        >
                          {isCompleted ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            s.num
                          )}
                        </div>

                        <span
                          className={cn(
                            'text-xs font-medium hidden sm:inline',
                            isActive
                              ? 'text-blue-400'
                              : isCompleted
                              ? 'text-slate-300'
                              : 'text-slate-500'
                          )}
                        >
                          {s.label}
                        </span>

                      </div>
                    );
                  })}

                </div>

              </div>
            )}

          </CardHeader>

          {/* BODY */}
          <CardContent className="p-5 md:p-7">

            {analyzeState === 'result' && result ? (

              /* RESULT */
              <motion.div
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-5 w-full"
              >

                <div className="p-5 md:p-6 rounded-xl bg-slate-900/80 border border-white/10 space-y-5">

                  {/* Threat Level + Case ID */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-5">

                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                        Threat Level
                      </span>

                      <div
                        className={cn(
                          'text-2xl md:text-3xl font-black uppercase tracking-tight mt-1',
                          LEVEL_COLORS[result.level]?.split(' ')[0]
                        )}
                      >
                        {result.level}
                      </div>
                    </div>

                    <div className="text-left md:text-right">
                      <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                        Generated Case ID
                      </span>

                      <div className="text-lg md:text-2xl font-mono font-bold text-blue-400 mt-1">
                        {result.caseId}
                      </div>
                    </div>

                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div className="p-4 rounded-xl bg-slate-950/60 border border-white/10 space-y-2">

                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        AI Threat Score
                      </span>

                      <div className="text-2xl md:text-3xl font-mono font-bold text-white">
                        {result.score}
                        <span className="text-slate-500 text-base">
                          /100
                        </span>
                      </div>

                      <ThreatBar
                        score={result.score}
                        level={result.level}
                      />

                    </div>

                    <div className="p-4 rounded-xl bg-slate-950/60 border border-white/10 space-y-2">

                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        Confidence Metrics
                      </span>

                      <div className="flex justify-between items-center text-sm mt-2">
                        <span className="text-slate-400">
                          Pattern Match Confidence
                        </span>

                        <span className="text-blue-400 font-bold">
                          92%
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-400">
                          Evidence Quality Score
                        </span>

                        <span className="text-blue-400 font-bold">
                          {result.filesCount > 0
                            ? '85%'
                            : '30%'}
                        </span>
                      </div>

                    </div>

                  </div>

                  {/* Response Actions */}
                  <div className="space-y-3">

                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Recommended Incident Response Actions
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                      {result.steps.map(
                        (s: string, i: number) => (
                          <div
                            key={i}
                            className="p-4 rounded-xl bg-slate-950/60 border border-white/10 flex gap-3 items-start text-sm"
                          >

                            <div className="shrink-0 w-6 h-6 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center text-xs font-bold">
                              {i + 1}
                            </div>

                            <span className="text-slate-200 font-medium leading-relaxed">
                              {s}
                            </span>

                          </div>
                        )
                      )}

                    </div>

                  </div>

                </div>

                {/* Result Buttons */}
                <div className="flex flex-col sm:flex-row gap-3">

                  <Button
                    variant="outline"
                    className="flex-1 h-11 text-slate-300 border-white/10 hover:bg-white/5 rounded-xl text-sm font-semibold"
                    onClick={resetForm}
                  >
                    Submit Another Complaint
                  </Button>

                  <Button
                    className="flex-1 h-11 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold"
                    onClick={() => setChatOpen(true)}
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Ask Follow-up AI Assistant
                  </Button>

                </div>

              </motion.div>

            ) : (

              <AnimatePresence mode="wait">

                {/* STEP 1 */}
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">

                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Select Incident Category
                      </label>

                      <span className="text-xs text-slate-500">
                        Choose the option that best matches your incident
                      </span>

                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">

                      {CRIME_TYPES.map((c) => {
                        const Icon = c.icon;
                        const isSelected = crimeType === c.type;

                        return (
                          <motion.button
                            key={c.type}
                            type="button"
                            whileHover={{
                              y: -2,
                              scale: 1.01,
                            }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setCrimeType(c.type)}
                            className={cn(
                              'relative flex flex-col items-center justify-center p-4 rounded-xl border text-center transition-all duration-200 group h-40 md:h-44',
                              isSelected
                                ? 'border-blue-500/80 bg-blue-500/10 text-white shadow-[0_0_20px_rgba(59,130,246,0.2)]'
                                : 'border-white/10 bg-slate-900/50 text-slate-400 hover:border-white/20 hover:bg-slate-900/90'
                            )}
                          >

                            {isSelected && (
                              <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                                <Check className="w-3 h-3 text-white" />
                              </div>
                            )}

                            <div
                              className={cn(
                                'p-3 rounded-xl mb-3',
                                isSelected
                                  ? 'bg-blue-500/20 text-blue-400'
                                  : 'bg-white/5 text-slate-400 group-hover:bg-blue-500/10 group-hover:text-blue-400'
                              )}
                            >
                              <Icon className="w-7 h-7" />
                            </div>

                            <span className="text-sm md:text-base font-semibold text-slate-100">
                              {c.type}
                            </span>

                            <span className="text-xs text-slate-500 mt-1 line-clamp-1">
                              {c.desc}
                            </span>

                          </motion.button>
                        );
                      })}

                    </div>

                  </motion.div>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >

                    {!isAnon && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">
                            Full Name
                          </label>

                          <Input
                            type="text"
                            value={fullName}
                            onChange={(e) =>
                              setFullName(e.target.value)
                            }
                            placeholder="John Doe"
                            className={cn(
                              'bg-slate-950/80 border-white/10 text-sm h-11 rounded-xl',
                              errors.fullName
                                ? 'border-red-500'
                                : ''
                            )}
                          />

                          {errors.fullName && (
                            <p className="text-xs text-red-400">
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">
                            Email Address
                          </label>

                          <Input
                            type="email"
                            value={email}
                            onChange={(e) =>
                              setEmail(e.target.value)
                            }
                            placeholder="john@example.com"
                            className={cn(
                              'bg-slate-950/80 border-white/10 text-sm h-11 rounded-xl',
                              errors.email
                                ? 'border-red-500'
                                : ''
                            )}
                          />

                          {errors.email && (
                            <p className="text-xs text-red-400">
                              {errors.email}
                            </p>
                          )}
                        </div>

                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300">
                        Platform / Website Involved
                      </label>

                      <Input
                        type="text"
                        value={platform}
                        onChange={(e) =>
                          setPlatform(e.target.value)
                        }
                        placeholder="e.g. facebook.com, WhatsApp, Bank Portal"
                        className={cn(
                          'bg-slate-950/80 border-white/10 text-sm h-11 rounded-xl',
                          errors.platform
                            ? 'border-red-500'
                            : ''
                        )}
                      />

                      {errors.platform && (
                        <p className="text-xs text-red-400">
                          {errors.platform}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">

                      <div className="flex justify-between items-center">
                        <label className="text-xs font-semibold text-slate-300">
                          Incident Description
                        </label>

                        <span
                          className={cn(
                            'text-xs font-mono',
                            desc.length > 400
                              ? 'text-orange-400'
                              : 'text-slate-500'
                          )}
                        >
                          {desc.length} / 500
                        </span>
                      </div>

                      <textarea
                        value={desc}
                        onChange={(e) =>
                          setDesc(e.target.value)
                        }
                        maxLength={500}
                        rows={4}
                        placeholder="Describe what happened in detail..."
                        className={cn(
                          'w-full rounded-xl border bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none',
                          errors.desc
                            ? 'border-red-500'
                            : 'border-white/10'
                        )}
                      />

                      {errors.desc && (
                        <p className="text-xs text-red-400">
                          {errors.desc}
                        </p>
                      )}

                      <div className="text-xs text-blue-400 bg-blue-500/10 p-2.5 rounded-xl border border-blue-500/20 flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {PREDICTIVE[crimeType]}
                        </span>
                      </div>

                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300">
                        Financial Loss (₹)
                        <span className="text-slate-500 text-xs font-normal ml-1">
                          (optional)
                        </span>
                      </label>

                      <Input
                        type="number"
                        value={loss}
                        onChange={(e) =>
                          setLoss(e.target.value)
                        }
                        placeholder="Amount in ₹"
                        className="bg-slate-950/80 border-white/10 text-sm h-11 rounded-xl"
                      />
                    </div>

                  </motion.div>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >

                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Upload Evidence (Max 5 files)
                    </label>

                    <div
                      className="border-2 border-dashed border-white/20 hover:border-blue-500/50 hover:bg-blue-500/5 transition-colors rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-900/30 min-h-[200px]"
                      onClick={() =>
                        document
                          .getElementById(
                            'file-input-hidden'
                          )
                          ?.click()
                      }
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.add(
                          'border-blue-500',
                          'bg-blue-500/10'
                        );
                      }}
                      onDragLeave={(e) =>
                        e.currentTarget.classList.remove(
                          'border-blue-500',
                          'bg-blue-500/10'
                        )
                      }
                      onDrop={(e) => {
                        e.preventDefault();

                        e.currentTarget.classList.remove(
                          'border-blue-500',
                          'bg-blue-500/10'
                        );

                        handleFiles(e.dataTransfer.files);
                      }}
                    >

                      <CloudUpload className="w-9 h-9 text-blue-400 mb-3" />

                      <p className="text-sm text-slate-200 font-semibold">
                        Drag & drop screenshots or PDFs
                      </p>

                      <p className="text-xs text-slate-500 mt-1">
                        Supported formats: PNG, JPG, PDF (Max 10MB per file)
                      </p>

                    </div>

                    <input
                      id="file-input-hidden"
                      type="file"
                      multiple
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        handleFiles(e.target.files)
                      }
                    />

                    {files.length > 0 && (
                      <div className="space-y-2">
                        {files.map((f, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-white/10 text-xs"
                          >

                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="w-4 h-4 text-blue-400 shrink-0" />

                              <span className="text-slate-200 truncate font-medium">
                                {f.name}
                              </span>
                            </div>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-400 hover:text-red-400"
                              onClick={() =>
                                setFiles((prev) =>
                                  prev.filter(
                                    (_, idx) => idx !== i
                                  )
                                )
                              }
                            >
                              <X className="w-4 h-4" />
                            </Button>

                          </div>
                        ))}
                      </div>
                    )}

                  </motion.div>
                )}

                {/* STEP 4 */}
                {step === 4 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >

                    <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                      Review Complaint Summary
                    </h3>

                    <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5 space-y-5 text-sm">

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-white/10 pb-5">

                        <div>
                          <span className="text-xs text-slate-400 block mb-1">
                            Crime Category
                          </span>

                          <span className="font-semibold text-white">
                            {crimeType}
                          </span>
                        </div>

                        <div>
                          <span className="text-xs text-slate-400 block mb-1">
                            Platform
                          </span>

                          <span className="font-semibold text-white">
                            {platform}
                          </span>
                        </div>

                        <div>
                          <span className="text-xs text-slate-400 block mb-1">
                            Reporter
                          </span>

                          <span className="font-semibold text-white">
                            {isAnon
                              ? 'Anonymous'
                              : fullName || '—'}
                          </span>
                        </div>

                        <div>
                          <span className="text-xs text-slate-400 block mb-1">
                            Financial Loss
                          </span>

                          <span className="font-semibold text-red-400">
                            {loss ? `₹${loss}` : 'None'}
                          </span>
                        </div>

                      </div>

                      <div>
                        <span className="text-xs text-slate-400 block mb-1">
                          Description
                        </span>

                        <p className="text-slate-200 leading-relaxed bg-black/40 p-4 rounded-xl border border-white/5">
                          {desc}
                        </p>
                      </div>

                      <div>
                        <span className="text-xs text-slate-400 block mb-1">
                          Attachments
                        </span>

                        <span className="font-semibold text-blue-400">
                          {files.length} file(s) attached
                        </span>
                      </div>

                    </div>

                    <div className="flex items-start gap-3 pt-1">

                      <input
                        type="checkbox"
                        id="consent"
                        checked={consent}
                        onChange={(e) =>
                          setConsent(e.target.checked)
                        }
                        className="mt-1 rounded border-white/20 bg-slate-900 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                      />

                      <label
                        htmlFor="consent"
                        className="text-xs text-slate-300 cursor-pointer select-none leading-relaxed"
                      >
                        I confirm that all details provided are
                        accurate and consent to automated AI
                        analysis.
                      </label>

                    </div>

                    {errors.consent && (
                      <p className="text-xs text-red-400">
                        {errors.consent}
                      </p>
                    )}

                  </motion.div>
                )}

              </AnimatePresence>
            )}

            {/* ACTION BUTTONS */}
            {analyzeState !== 'result' && (
              <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-center gap-3">

                {step > 1 && (
                  <Button
                    variant="outline"
                    onClick={prev}
                    className="border-white/10 bg-slate-900 hover:bg-white/5 text-slate-300 rounded-xl h-11 px-8 min-w-[120px] text-sm font-semibold"
                  >
                    Back
                  </Button>
                )}

                {step < 4 && (
                  <Button
                    onClick={next}
                    className="flex-1 h-11 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                  >
                    Next Step
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}

                {step === 4 && (
                  <Button
                    onClick={submit}
                    disabled={analyzeState === 'loading'}
                    className="flex-1 h-11 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                  >
                    {analyzeState === 'loading' ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Analyzing Complaint...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <BrainCircuit className="w-4 h-4" />
                        Analyze Complaint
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

function ThreatBar({
  score,
  level,
}: {
  score: number;
  level: string;
}) {
  const bgColor =
    LEVEL_COLORS[level]?.split(' ')[1] ||
    'bg-blue-500';

  const [w, setW] = React.useState(0);

  React.useEffect(() => {
    const timer = setTimeout(() => setW(score), 100);

    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden mt-2">
      <div
        className={cn(
          'h-full rounded-full transition-all duration-1000 ease-out',
          bgColor
        )}
        style={{ width: `${w}%` }}
      />
    </div>
  );
}