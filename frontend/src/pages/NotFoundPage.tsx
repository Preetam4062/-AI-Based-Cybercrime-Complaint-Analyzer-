import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Home, ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#030712] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Cyber Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[20%] left-[20%] w-[40%] h-[40%] bg-red-600/5 rounded-full blur-[150px]" />
        <div className="absolute bottom-[20%] right-[20%] w-[40%] h-[40%] bg-orange-600/5 rounded-full blur-[150px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[1px] bg-red-500/10 shadow-[0_0_50px_rgba(239,68,68,0.5)]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
        className="relative z-10 text-center max-w-lg mx-auto w-full"
      >
        <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-10 rounded-3xl shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-orange-500" />
           
           <div className="inline-flex items-center justify-center w-28 h-28 mb-8 rounded-full bg-red-500/10 border border-red-500/20 shadow-[0_0_50px_rgba(239,68,68,0.2)] relative">
             <div className="absolute inset-0 border-2 border-red-500/30 rounded-full animate-ping opacity-20" />
             <ShieldAlert className="w-14 h-14 text-red-500" />
           </div>
           
           <h1 className="text-7xl font-black text-white mb-2 tracking-tighter drop-shadow-lg">404</h1>
           <div className="h-px w-16 bg-red-500/50 mx-auto mb-6" />
           
           <h2 className="text-2xl font-bold text-slate-200 mb-4 tracking-tight">Signal Intercepted</h2>
           <p className="text-slate-400 mb-10 leading-relaxed text-sm">
             The network sector you are attempting to access does not exist in the current directory or requires elevated clearance level. Connection terminated.
           </p>
           
           <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
             <Button 
               onClick={() => navigate(-1)} 
               variant="outline" 
               className="w-full sm:w-auto border-white/10 text-slate-300 hover:text-white hover:bg-white/10 h-12 px-6 font-bold"
             >
               <ArrowLeft className="w-4 h-4 mr-2" /> Abort Routing
             </Button>
             <Button 
               onClick={() => navigate('/')} 
               className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 h-12 px-6 font-bold"
             >
               <Home className="w-4 h-4 mr-2" /> Return to Core
             </Button>
           </div>
        </div>
      </motion.div>
    </div>
  );
}
