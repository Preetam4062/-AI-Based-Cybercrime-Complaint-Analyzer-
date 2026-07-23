import React, { useContext } from 'react';
import { Settings, Shield, Bell, Moon, LogOut, Trash2, Smartphone, Mail, Globe, Server } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { AuthContext } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export default function SettingsPage() {
  const { logout } = useContext(AuthContext);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <PageContainer>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-16">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight flex items-center gap-4">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.3)] border border-indigo-400/30">
              <Settings className="w-8 h-8 text-white" />
            </div>
            System Preferences
          </h1>
          <p className="text-slate-400 mt-3 text-lg">Configure terminal preferences, integrations, and global security policies.</p>
        </div>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* NOTIFICATIONS */}
        <motion.div variants={itemVariants}>
          <Card className="h-full border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <Bell className="w-5 h-5 text-indigo-400" /> Notifications & Alerts
              </CardTitle>
              <CardDescription className="text-slate-400">Manage incoming intelligence alerts from the CyberSense engine.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-lg"><Mail className="w-4 h-4 text-indigo-400" /></div>
                  <div>
                    <p className="text-sm font-bold text-white">Email Reporting</p>
                    <p className="text-xs text-slate-500">Receive critical threat reports via email.</p>
                  </div>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input type="checkbox" name="toggle" id="toggle1" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-indigo-500" defaultChecked/>
                  <label htmlFor="toggle1" className="toggle-label block overflow-hidden h-6 rounded-full bg-indigo-500 cursor-pointer"></label>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg"><Smartphone className="w-4 h-4 text-purple-400" /></div>
                  <div>
                    <p className="text-sm font-bold text-white">Push Notifications</p>
                    <p className="text-xs text-slate-500">Terminal notifications for live tracking.</p>
                  </div>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input type="checkbox" name="toggle" id="toggle2" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-purple-500" defaultChecked/>
                  <label htmlFor="toggle2" className="toggle-label block overflow-hidden h-6 rounded-full bg-purple-500 cursor-pointer"></label>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* APPEARANCE */}
        <motion.div variants={itemVariants}>
          <Card className="h-full border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-2xl relative overflow-hidden">
             <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <Moon className="w-5 h-5 text-cyan-400" /> Appearance & UX
              </CardTitle>
              <CardDescription className="text-slate-400">Customize the interface and visual feedback.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-800 rounded-lg shadow-inner"><Moon className="w-4 h-4 text-cyan-400 fill-cyan-400/20" /></div>
                  <div>
                    <p className="text-sm font-bold text-white">Dark Mode Forced</p>
                    <p className="text-xs text-slate-400">CyberSense requires dark mode for optimal data visualization.</p>
                  </div>
                </div>
                <div className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-400 text-[10px] font-black uppercase tracking-widest border border-cyan-500/30">
                  Locked
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        
        {/* INTEGRATIONS */}
        <motion.div variants={itemVariants} className="md:col-span-2">
           <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <Globe className="w-5 h-5 text-green-400" /> API & Integrations
              </CardTitle>
              <CardDescription className="text-slate-400">Manage third-party data feeds and external connections.</CardDescription>
            </CardHeader>
            <CardContent>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {['VirusTotal', 'Shodan', 'CrowdStrike Falcon', 'Splunk SIEM', 'Slack Alerts'].map((integration, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-black/40 border border-white/5 rounded-xl hover:border-white/20 transition-colors">
                       <span className="font-bold text-slate-200 text-sm">{integration}</span>
                       <Button size="sm" variant={i < 2 ? "default" : "outline"} className={i < 2 ? "bg-green-600 hover:bg-green-500 text-white" : "border-white/10 text-slate-400"}>
                         {i < 2 ? 'Connected' : 'Connect'}
                       </Button>
                    </div>
                  ))}
               </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* DANGER ZONE */}
        <motion.div variants={itemVariants} className="md:col-span-2">
          <Card className="border-red-500/30 bg-red-950/20 backdrop-blur-xl shadow-[0_0_50px_rgba(239,68,68,0.05)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-500"><Shield className="w-5 h-5" /> Threat Protocol (Danger Zone)</CardTitle>
              <CardDescription className="text-red-400/70">Irreversible account actions and emergency access protocols.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={logout}
                className="bg-slate-800 hover:bg-slate-700 text-white border border-white/10 shadow-lg px-6 h-12 font-bold"
              >
                <LogOut className="w-4 h-4 mr-2" /> Sign Out All Sessions
              </Button>
              <Button 
                variant="destructive" 
                className="bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 px-6 h-12 font-bold"
              >
                <Trash2 className="w-4 h-4 mr-2" /> Purge Account Data
              </Button>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>
      </div>
    </PageContainer>
  );
}
