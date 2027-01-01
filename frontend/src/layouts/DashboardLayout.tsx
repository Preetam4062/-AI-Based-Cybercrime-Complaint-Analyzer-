import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AnimatedSidebar } from '@/components/layout/AnimatedSidebar';
import { PremiumNavbar } from '@/components/layout/PremiumNavbar';
import { ModernFooter } from '@/components/layout/ModernFooter';
import { FloatingChat } from '@/components/layout/FloatingChat';
import { cn } from '@/lib/utils';

export function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);
  const location = useLocation();
  const caseScreen = ['/analyze', '/complaint-centre', '/cases', '/tracker'].includes(location.pathname);

  // Close sidebar on mobile when navigating
  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, [location.pathname]);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    if (window.innerWidth < 768 && isSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSidebarOpen]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-main)] font-sans overflow-x-hidden transition-colors duration-300">
      {/* Background Cyber Effects */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-indigo-600/10 rounded-full blur-[150px]" />
        <div className="absolute top-[30%] left-[50%] w-[40%] h-[40%] bg-cyan-600/5 rounded-full blur-[120px]" />
      </div>

      <AnimatedSidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      <div className={cn("flex flex-col relative z-10 min-h-screen transition-all duration-300 ease-in-out", isSidebarOpen ? "dashboard-sidebar-padding" : "pl-0")}>
        <PremiumNavbar onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />
        
        <div className="flex-1 w-full relative">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full"
          >
            <Outlet />
          </motion.div>
        </div>
        
        <ModernFooter />
      </div>
      
      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Keep mobile submission controls and status history clear of the floating button. */}
      <div className={caseScreen ? 'hidden md:contents' : 'contents'}>
        <FloatingChat />
      </div>
    </div>
  );
}
