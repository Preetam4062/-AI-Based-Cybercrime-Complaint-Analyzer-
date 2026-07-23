import React from 'react';
import { Outlet } from 'react-router-dom';
import { AnimatedBackground } from '@/components/effects/AnimatedBackground';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center relative overflow-hidden text-gray-100">
      <AnimatedBackground />
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-12">
        <div className="flex-1 text-center md:text-left space-y-6">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
            CyberSense AI
          </h1>
          <p className="text-xl text-gray-400 max-w-xl leading-relaxed">
            Enterprise-grade cybercrime intelligence and complaint analysis platform powered by artificial intelligence.
          </p>
          <div className="flex items-center gap-4 justify-center md:justify-start pt-4">
            <div className="flex -space-x-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-[#050508] bg-gray-800 flex items-center justify-center shadow-sm">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500 font-medium">Trusted by 10,000+ security teams</p>
          </div>
        </div>
        
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
