import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { PageContainer } from '@/components/layout/PageContainer';
import { ToastContext } from '../context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ClipboardCheck, Search, ShieldCheck, AlertCircle, ArrowRight, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export default function TrackerPage() {
  const { cases } = useContext(AppContext);
  const { showToast } = useContext(ToastContext);
  const [trackId, setTrackId] = useState('');
  const [found, setFound] = useState<any>(null);
  const [searched, setSearched] = useState(false);

  const track = () => {
    if (!trackId.trim()) { 
      showToast('Please enter a Case ID', 'error'); 
      return; 
    }
    setSearched(true);
    const c = cases.find((x: any) => x.id.toLowerCase() === trackId.trim().toLowerCase());
    if (!c) { 
      showToast('Case not found. Try a different ID.', 'error'); 
      setFound(null); 
      return; 
    }
    setFound(c);
  };

  return (
    <PageContainer className="p-4 md:p-8 max-w-[1400px] flex flex-col justify-start mx-auto space-y-12">
      
      {/* CENTERED HERO SECTION (80-100px SPACING BELOW NAVBAR) */}
      <div className="flex flex-col items-center justify-center text-center pt-16 md:pt-20 space-y-6 w-full max-w-4xl mx-auto">
        
        {/* SINGLE TRACKING ICON ABOVE TITLE */}
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-[0_0_30px_rgba(59,130,246,0.2)]"
        >
          <ClipboardCheck className="w-8 h-8" />
        </motion.div>

        {/* BOLD TITLE (48-56px) & SUBTITLE */}
        <div className="space-y-3">
          <h1 className="text-4xl md:text-5xl lg:text-[52px] font-black text-white tracking-tight">
            Case Tracker
          </h1>
          <p className="text-base md:text-lg text-slate-300 font-medium max-w-lg mx-auto">
            Track the real-time status of your submitted investigations.
          </p>
        </div>

        {/* CENTERED SEARCH CARD (650-750px WIDTH) */}
        <div className="w-full max-w-[700px] mx-auto pt-4">
          <div className="p-6 md:p-8 rounded-2xl bg-slate-950/80 border border-white/10 shadow-2xl space-y-5 text-left">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Investigation Reference
              </label>
              {/* ROUNDED INPUT FIELD */}
              <div className="relative flex items-center">
                <Search className="w-5 h-5 text-slate-500 absolute left-4 pointer-events-none" />
                <Input
                  type="text"
                  value={trackId}
                  onChange={e => setTrackId(e.target.value)}
                  placeholder="Search by Case ID (e.g. CY-2026-12345)"
                  onKeyDown={e => e.key === 'Enter' && track()}
                  className="w-full h-13 md:h-14 pl-12 pr-4 bg-slate-900/90 border-white/15 focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 text-white placeholder:text-slate-500 text-sm md:text-base rounded-xl transition-all"
                />
              </div>
            </div>

            {/* TRACK CASE BUTTON BELOW INPUT */}
            <Button 
              onClick={track} 
              className="w-full h-13 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm md:text-base transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2"
            >
              Track Case <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* RESULT OR EMPTY STATE CONTAINER */}
        <div className="w-full max-w-[700px] mx-auto pt-2">
          {found ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 md:p-8 rounded-2xl bg-slate-950/80 border border-blue-500/30 text-left space-y-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wider bg-blue-500/10 px-2.5 py-0.5 rounded border border-blue-500/20">
                    Active Investigation
                  </span>
                  <h3 className="text-xl font-bold font-mono text-white mt-1">{found.id}</h3>
                </div>
                <span className={cn(
                  "px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider border",
                  found.status === 'Resolved' ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-400" :
                  found.status === 'Investigating' ? "bg-blue-500/20 border-blue-500/30 text-blue-400" :
                  "bg-orange-500/20 border-orange-500/30 text-orange-400"
                )}>
                  {found.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                  <span className="text-slate-500 font-bold uppercase text-[10px]">Crime Category</span>
                  <p className="text-white font-medium">{found.type}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                  <span className="text-slate-500 font-bold uppercase text-[10px]">Severity Level</span>
                  <p className={cn("font-bold uppercase", found.severity === 'CRITICAL' ? "text-red-400" : "text-orange-400")}>
                    {found.severity}
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="p-8 rounded-2xl border border-dashed border-white/15 bg-slate-900/30 text-center space-y-2">
              <FileText className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs md:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                {searched 
                  ? "No matching investigation found for that Case ID. Please check the reference number and try again."
                  : "No case selected. Search using a valid Case ID to view investigation progress."}
              </p>
            </div>
          )}
        </div>

      </div>

    </PageContainer>
  );
}
