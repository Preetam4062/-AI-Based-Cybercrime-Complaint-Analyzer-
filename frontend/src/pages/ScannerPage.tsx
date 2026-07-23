import React, { useState, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageContainer } from '@/components/layout/PageContainer';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ToastContext } from '../context/ToastContext';
import { 
  CloudUpload, FileText, Image as ImageIcon, File, X, 
  ScanSearch, CheckCircle2, AlertTriangle, ShieldAlert,
  Cpu, Database, Network, Search, Download, ShieldCheck, RefreshCw,
  Terminal, Lock, Layers, Eye, FileCode, Check, ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

const SUPPORTED_FORMATS = ['PDF', 'DOCX', 'TXT', 'PCAP', 'PNG', 'JPG', 'ZIP'];

export default function ScannerPage() {
  const { showToast } = useContext(ToastContext);
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'complete'>('idle');
  
  // Progress states
  const [uploadProgress, setUploadProgress] = useState(0);
  const [malwareProgress, setMalwareProgress] = useState(0);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [threatProgress, setThreatProgress] = useState(0);
  const [activeStep, setActiveStep] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const validateAndSelectFile = (f: File) => {
    if (f.size > 20 * 1024 * 1024) {
      showToast('File exceeds maximum size limit of 20MB', 'error');
      return;
    }
    setFile(f);
    showToast(`File selected: ${f.name}`, 'info');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSelectFile(e.target.files[0]);
    }
  };

  const startScanningProcess = () => {
    if (!file) return;
    setScanState('scanning');
    setUploadProgress(0);
    setMalwareProgress(0);
    setOcrProgress(0);
    setThreatProgress(0);
    setActiveStep(0);

    // Step 1: Upload (0 - 300ms)
    let up = 0;
    const interval1 = setInterval(() => {
      up += 25;
      setUploadProgress(Math.min(100, up));
      if (up >= 100) {
        clearInterval(interval1);
        setActiveStep(1);
        
        // Step 2: Malware Scan
        let mal = 0;
        const interval2 = setInterval(() => {
          mal += 20;
          setMalwareProgress(Math.min(100, mal));
          if (mal >= 100) {
            clearInterval(interval2);
            setActiveStep(2);

            // Step 3: OCR & Text Extraction
            let ocr = 0;
            const interval3 = setInterval(() => {
              ocr += 25;
              setOcrProgress(Math.min(100, ocr));
              if (ocr >= 100) {
                clearInterval(interval3);
                setActiveStep(3);

                // Step 4: Threat Intelligence & MITRE Mapping
                let th = 0;
                const interval4 = setInterval(() => {
                  th += 33;
                  setThreatProgress(Math.min(100, th));
                  if (th >= 100) {
                    clearInterval(interval4);
                    setTimeout(() => {
                      setScanState('complete');
                      showToast('Threat analysis report generated!', 'success');
                    }, 400);
                  }
                }, 200);
              }
            }, 200);
          }
        }, 180);
      }
    }, 150);
  };

  const resetScan = () => {
    setFile(null);
    setScanState('idle');
    setUploadProgress(0);
    setMalwareProgress(0);
    setOcrProgress(0);
    setThreatProgress(0);
    setActiveStep(0);
  };

  const downloadReport = () => {
    showToast('Downloading Threat Analysis Report (PDF)...', 'info');
    setTimeout(() => {
      showToast('Report downloaded successfully!', 'success');
    }, 1200);
  };

  return (
    <PageContainer className="p-4 md:p-6 max-w-[1400px] flex flex-col justify-start mx-auto space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.15)]">
              <ScanSearch className="w-6 h-6" />
            </div>
            Threat Intelligence Scanner
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Upload security artifacts, memory dumps, server logs, or phishing files for automated AI threat extraction.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md">
            SIEM Telemetry: Online
          </span>
        </div>
      </div>

      {/* FULL WIDTH SECURITY ARTIFACT SCANNER CARD (95-100% WIDTH) */}
      <div className="w-full">
        <Card className="border border-white/10 bg-slate-950/80 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-900/40 border-b border-white/10 p-5 md:p-6">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base md:text-lg font-bold text-white flex items-center gap-2.5">
                <CloudUpload className="w-5 h-5 text-blue-400" /> Security Artifact Scanner
              </CardTitle>
              {file && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={resetScan}
                  className="text-xs text-slate-400 hover:text-white hover:bg-white/5 h-8 px-3 rounded-lg border border-white/10"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Scan New File
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-6 md:p-10 flex flex-col items-center justify-center">

            {/* IDLE STATE: EXPANDED FULL-WIDTH UPLOAD CARD */}
            {scanState === 'idle' && (
              <div className="w-full space-y-6 flex flex-col items-center">
                
                {/* FILE SELECTION CONTAINER */}
                <div
                  className={cn(
                    "w-full border-2 border-dashed rounded-3xl p-10 md:p-14 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 relative group bg-slate-900/30 min-h-[420px]",
                    dragActive 
                      ? "border-blue-500 bg-blue-500/10 shadow-[0_0_40px_rgba(59,130,246,0.25)] scale-[1.01]" 
                      : "border-white/15 hover:border-blue-500/50 hover:bg-slate-900/70 shadow-[0_0_20px_rgba(59,130,246,0.05)]"
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {/* ENLARGED UPLOAD ICON (+40%) */}
                  <motion.div 
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-28 h-28 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(59,130,246,0.2)] group-hover:border-blue-500/50 transition-all duration-300"
                  >
                    <CloudUpload className="w-14 h-14 text-blue-400" />
                  </motion.div>

                  {/* TITLE & INSTRUCTIONS */}
                  <h3 className="text-xl md:text-2xl font-bold text-white mb-2 tracking-tight">
                    Drag & Drop security artifact to analyze
                  </h3>
                  <p className="text-sm text-slate-300 max-w-xl mx-auto mb-6 leading-relaxed">
                    Upload suspicious executables, memory dumps, server logs, network packet captures, or phishing screenshots for immediate AI threat analysis.
                  </p>

                  {/* MODERN FILE FORMAT BADGES */}
                  <div className="flex flex-wrap justify-center items-center gap-2 mb-4">
                    {SUPPORTED_FORMATS.map((fmt, idx) => (
                      <React.Fragment key={fmt}>
                        <span className="px-3 py-1 rounded-md bg-slate-900 border border-white/10 text-xs font-mono font-bold text-slate-200">
                          {fmt}
                        </span>
                        {idx < SUPPORTED_FORMATS.length - 1 && (
                          <span className="text-slate-600 font-bold select-none">•</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* MAXIMUM FILE SIZE */}
                  <span className="text-xs font-medium text-slate-400">
                    Maximum File Size: <strong className="text-slate-200 font-semibold">20 MB</strong>
                  </span>

                  <input 
                    ref={fileInputRef} 
                    type="file" 
                    className="hidden" 
                    accept=".pdf,.docx,.txt,.pcap,.png,.jpg,.zip" 
                    onChange={handleChange}
                  />
                </div>

                {/* FILE PREVIEW & BUTTON BAR */}
                {file && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full p-4 rounded-2xl bg-slate-900/80 border border-blue-500/30 flex items-center justify-between gap-4 shadow-lg"
                  >
                    <div className="flex items-center gap-3.5 overflow-hidden">
                      <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                        <FileCode className="w-6 h-6" />
                      </div>
                      <div className="truncate">
                        <h4 className="text-sm font-bold text-white truncate">{file.name}</h4>
                        <p className="text-xs font-mono text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB • Ready for AI Inspection</p>
                      </div>
                    </div>

                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={resetScan}
                      className="text-slate-400 hover:text-red-400 hover:bg-white/5 h-8 w-8 rounded-lg shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </motion.div>
                )}

                {/* PRIMARY & SECONDARY BUTTON BAR */}
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-1/2 h-13 md:h-14 rounded-xl font-bold text-sm bg-slate-900 border border-white/15 hover:bg-slate-800 text-slate-200 transition-all shadow-md"
                  >
                    <FolderOpenIcon className="w-4 h-4 mr-2 text-slate-400" /> Choose File
                  </Button>

                  <Button
                    onClick={startScanningProcess}
                    disabled={!file}
                    className="w-full sm:w-1/2 h-13 md:h-14 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-600/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <BrainCircuitIcon className="w-5 h-5 text-blue-200" /> Start AI Scan
                  </Button>
                </div>

              </div>
            )}

            {/* SCANNING STATE: FULL-WIDTH PROCESSING ANIMATION */}
            {scanState === 'scanning' && file && (
              <div className="w-full space-y-8 py-6">
                <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-900/60 border border-white/10">
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                    <FileCode className="w-7 h-7" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-base font-bold text-white truncate">{file.name}</h4>
                    <p className="text-xs font-mono text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB • Active AI Threat Telemetry</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-200">
                    <span className="flex items-center gap-2.5">
                      <Cpu className="w-5 h-5 text-blue-400 animate-spin" /> AI Multi-Vector Threat Analysis in Progress
                    </span>
                    <span className="font-mono text-base text-blue-400 font-bold">
                      {Math.round((uploadProgress + malwareProgress + ocrProgress + threatProgress) / 4)}%
                    </span>
                  </div>

                  {/* SUB-PROGRESS BARS */}
                  <div className="space-y-4">
                    {[
                      { name: 'Artifact Upload & Cryptographic Hash Computation', p: uploadProgress, idx: 0 },
                      { name: 'Heuristic Engine & Malware Signature Inspection', p: malwareProgress, idx: 1 },
                      { name: 'OCR & Optical Document Extraction Engine', p: ocrProgress, idx: 2 },
                      { name: 'Threat Intelligence Lookup & MITRE ATT&CK Mapping', p: threatProgress, idx: 3 },
                    ].map(step => (
                      <div key={step.name} className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className={cn(
                            "font-medium transition-colors",
                            step.p === 100 ? "text-emerald-400 flex items-center gap-1.5 font-bold" : activeStep === step.idx ? "text-blue-400 font-bold" : "text-slate-500"
                          )}>
                            {step.p === 100 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            {step.name}
                          </span>
                          <span className="font-mono text-slate-300 font-semibold">{step.p}%</span>
                        </div>
                        <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/10">
                          <motion.div 
                            className={cn(
                              "h-full rounded-full transition-all duration-200",
                              step.p === 100 ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.6)]" : "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)]"
                            )}
                            style={{ width: `${step.p}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* REPORT STATE: FULL-WIDTH AI SCAN REPORT */}
            {scanState === 'complete' && file && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full space-y-6"
              >
                {/* REPORT TOP SUMMARY BAR */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-red-950/20 border border-red-500/30 gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 shrink-0">
                      <ShieldAlert className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h4 className="text-base font-bold text-white truncate max-w-[260px] sm:max-w-md">{file.name}</h4>
                        <span className="px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider rounded bg-red-500/20 text-red-400 border border-red-500/30 uppercase">
                          MALICIOUS THREAT DETECTED
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-400 mt-1">
                        SHA256: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                      </p>
                    </div>
                  </div>
                  <Button 
                    onClick={downloadReport}
                    className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold h-10 px-5 rounded-xl shadow-md shadow-blue-600/20 shrink-0"
                  >
                    <Download className="w-4 h-4 mr-2" /> Download Report
                  </Button>
                </div>

                {/* 4 METRICS GRID */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Threat Score</span>
                    <div className="text-2xl font-black text-red-400 font-mono">88 <span className="text-xs text-slate-500 font-normal">/ 100</span></div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mt-1.5">
                      <div className="h-full bg-red-500 w-[88%]" />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Severity Level</span>
                    <div className="text-base font-black text-orange-400 uppercase tracking-wider">HIGH RISK</div>
                    <span className="text-[10px] text-slate-400 block mt-1">Immediate Remediation Required</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">AI Confidence</span>
                    <div className="text-2xl font-black text-blue-400 font-mono">96.4%</div>
                    <span className="text-[10px] text-slate-400 block mt-1">Multi-Model Verified</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Threat Category</span>
                    <div className="text-sm font-bold text-purple-300 truncate">Trojan.Win32.Heur</div>
                    <span className="text-[10px] text-slate-400 block mt-1">Ransomware Payload</span>
                  </div>
                </div>

                {/* INDICATORS OF COMPROMISE (IOC) */}
                <div className="space-y-2.5">
                  <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Database className="w-4 h-4 text-blue-400" /> Indicators of Compromise (IOC)
                  </h5>
                  <div className="grid grid-cols-1 gap-2 font-mono text-xs">
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 flex justify-between items-center">
                      <span className="text-slate-400">Malicious C2 IP:</span>
                      <span className="text-red-400 font-bold">185.220.101.5 (Port 8443)</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 flex justify-between items-center">
                      <span className="text-slate-400">Suspect Domain:</span>
                      <span className="text-orange-400 font-bold">auth-update-cdn.net</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 flex justify-between items-center">
                      <span className="text-slate-400">Registry Persistence:</span>
                      <span className="text-purple-300 text-[11px] truncate max-w-[340px]">HKCU\Software\Microsoft\Windows\Run\SysUpdate</span>
                    </div>
                  </div>
                </div>

                {/* MITRE ATT&CK MAPPING */}
                <div className="space-y-2.5">
                  <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-400" /> MITRE ATT&CK Techniques Mapped
                  </h5>
                  <div className="space-y-2">
                    {[
                      { id: 'T1566.001', name: 'Spearphishing Attachment', tactic: 'Initial Access' },
                      { id: 'T1059.001', name: 'Command & Scripting (PowerShell)', tactic: 'Execution' },
                      { id: 'T1547.001', name: 'Registry Run Keys / Startup Folder', tactic: 'Persistence' },
                    ].map((t) => (
                      <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/50 border border-white/5 text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-blue-400 font-bold bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded text-[11px]">{t.id}</span>
                          <span className="text-slate-200 font-medium">{t.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 bg-slate-950 px-2.5 py-0.5 rounded border border-white/5">{t.tactic}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* RECOMMENDED ACTIONS */}
                <div className="space-y-2.5 pt-2 border-t border-white/5">
                  <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> Recommended Containment Actions
                  </h5>
                  <ul className="space-y-2">
                    {[
                      'Isolate host workstation from local intranet immediately.',
                      'Block outbound communication to C2 IP 185.220.101.5 on gateway firewall.',
                      'Remove registry persistence key HKCU\\Software\\Microsoft\\Windows\\Run\\SysUpdate.',
                      'Initiate credential revocation for affected user accounts.',
                    ].map((act, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300">
                        <div className="w-4.5 h-4.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                          {i + 1}
                        </div>
                        <span className="leading-relaxed">{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}

          </CardContent>
        </Card>
      </div>

    </PageContainer>
  );
}

function FolderOpenIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>
    </svg>
  );
}

function BrainCircuitIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/>
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>
      <path d="M15 13a3 3 0 1 0-6 0"/>
    </svg>
  );
}
