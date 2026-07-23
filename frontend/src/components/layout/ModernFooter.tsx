import React from 'react';
import { Shield } from 'lucide-react';

export function ModernFooter() {
  return (
    <footer className="border-t border-white/10 bg-black/40 backdrop-blur-md mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-500" />
          <span className="text-gray-300 font-medium">CyberSense AI</span>
        </div>
        <p className="text-sm text-gray-500">
          &copy; {new Date().getFullYear()} CyberSense. Secure Enterprise SaaS.
        </p>
        <div className="flex gap-4 text-sm text-gray-500">
          <a href="#" className="hover:text-blue-400 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-blue-400 transition-colors">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
}
