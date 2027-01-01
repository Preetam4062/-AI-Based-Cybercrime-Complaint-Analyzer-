import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Home, Search, Activity, FileText, Settings, BookOpen, ScanSearch, Bot, Target, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: 'Dashboard', path: '/' },
  { icon: Search, label: 'Analyze', path: '/analyze' },
  { icon: ScanSearch, label: 'Scanner', path: '/scanner' },
  { icon: Target, label: 'Threat Intel', path: '/threat-intel' },
  { icon: Bot, label: 'AI Assistant', path: '/assistant' },
  { icon: MessageSquare, label: 'Complaint Centre', path: '/complaint-centre' },
  { icon: Activity, label: 'Tracker', path: '/tracker' },
  { icon: FileText, label: 'Cases', path: '/cases' },
  { icon: BookOpen, label: 'Awareness', path: '/awareness' },
];

export function AnimatedSidebar({ isOpen, setIsOpen }: { isOpen?: boolean; setIsOpen?: (v: boolean) => void }) {
  return (
    <motion.aside
      initial={{ x: -256 }}
      animate={{ x: isOpen ? 0 : -256 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
      className="flex flex-col w-64 h-dvh border-r border-slate-800/50 bg-slate-950/90 backdrop-blur-2xl fixed left-0 top-0 z-50 shadow-2xl"
    >
      <div className="flex items-center gap-3 p-6 pt-8">
        <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-2 rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.3)]">
          <Shield className="w-6 h-6 text-white" />
        </div>
        <span className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          CyberSense
        </span>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-6 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all group relative overflow-hidden",
                isActive 
                  ? "text-white bg-blue-500/10 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-transparent opacity-50"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                {isActive && (
                  <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
                )}
                <item.icon className={cn("w-5 h-5 z-10 transition-colors", isActive ? "text-blue-400 drop-shadow-[0_0_5px_rgba(59,130,246,0.5)]" : "group-hover:text-blue-400")} />
                <span className="z-10">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 mb-4">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <Settings className="w-5 h-5" />
          <span>Settings</span>
        </NavLink>
      </div>
    </motion.aside>
  );
}
