import React from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, ShieldCheck, Activity, FileSearch } from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'ML Flow Detection',
    description: 'Real-time Random Forest attack classification',
  },
  {
    icon: Activity,
    title: 'Case & Evidence Hub',
    description: 'Complaint tracking, analysis & PDF reports',
  },
  {
    icon: FileSearch,
    title: 'Role-Based Security',
    description: 'Encrypted JWT sessions & admin console',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export function AuthLayout() {
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-[#F8FAFC] flex flex-col lg:flex-row">
      {/* LEFT PANEL — Brand Hero & Trust Context (Desktop >= lg) */}
      <aside className="relative hidden lg:flex lg:w-[55%] flex-col justify-between overflow-hidden bg-slate-100/80 dark:bg-[#070B14] px-12 py-10 xl:px-16 xl:py-12">
        {/* Subtle top-left radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 dark:opacity-100 opacity-50"
          style={{
            background:
              'radial-gradient(640px circle at 12% 10%, rgba(14, 165, 233, 0.08), transparent 60%)',
          }}
        />
        {/* Faint architectural dot grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-100"
          style={{
            backgroundImage:
              'radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage:
              'radial-gradient(ellipse 80% 75% at 30% 35%, #000 35%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 75% at 30% 35%, #000 35%, transparent 100%)',
          }}
        />

        {/* Top-left brand badge */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0}
          className="relative z-10 flex items-center"
        >
          <div className="inline-flex items-center gap-3 rounded-full border border-slate-300/80 bg-white/80 py-1.5 pl-1.5 pr-4 shadow-sm backdrop-blur-sm dark:border-slate-400/15 dark:bg-[#0B1220]/90">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-[#0EA5E9]">
              <Shield className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
              CyberSense <span className="text-sky-600 dark:text-[#0EA5E9]">AI</span>
            </span>
          </div>
        </motion.div>

        {/* Center hero headline */}
        <div className="relative z-10 my-auto max-w-xl py-12">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.07}
            className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            <span>AI Threat Intelligence &bull; Platform Online</span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.14}
            className="text-4xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC] lg:text-5xl xl:text-[3.5rem] xl:leading-[1.08]"
          >
            CyberSense{' '}
            <span className="bg-gradient-to-r from-[#0EA5E9] to-[#22D3EE] bg-clip-text text-transparent">
              AI
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.21}
            className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 dark:text-[#94A3B8] lg:text-[17px]"
          >
            Unified platform for cybercrime complaint analysis, machine-learning
            network flow detection, and actionable threat intelligence built for
            security teams.
          </motion.p>
        </div>

        {/* Bottom 3-item feature highlight stack */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0.28}
          className="relative z-10 grid max-w-xl grid-cols-1 gap-3"
        >
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex items-center gap-4 rounded-xl border border-slate-200/90 bg-white/70 p-4 backdrop-blur-sm transition-colors dark:border-slate-400/12 dark:bg-[#0B1220]/70"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-[#0EA5E9]">
                <Icon className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  {title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </motion.div>
      </aside>

      {/* RIGHT PANEL — Auth Form Surface */}
      <main className="relative flex min-h-screen w-full flex-1 flex-col items-center justify-center bg-slate-50 px-6 py-10 sm:px-10 lg:w-[45%] lg:border-l lg:border-slate-200 dark:bg-[#0B1120] dark:lg:border-[rgba(148,163,184,0.12)]">
        {/* Compact brand header on mobile / tablet (< lg) */}
        <div className="mb-8 flex flex-col items-center text-center lg:hidden">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/10 text-sky-600 shadow-sm dark:text-[#0EA5E9]">
            <Shield className="h-6 w-6" strokeWidth={2.1} />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
            CyberSense{' '}
            <span className="text-sky-600 dark:text-[#0EA5E9]">AI</span>
          </span>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            </span>
            <span>AI Threat Intelligence &bull; Platform Online</span>
          </div>
        </div>

        <div className="w-full max-w-[440px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
