import React, { useState, useContext, useEffect } from 'react';
import { User, Mail, Camera, Loader2, Save, Shield, ShieldCheck, Activity, Award } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function ProfilePage() {
  const { user, updateDetails } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setProfilePicture(user.profilePicture || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix');
    }
  }, [user]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast('Image must be less than 2MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateDetails({ name, email, profilePicture });
      showToast('Identity records updated successfully', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to update profile', 'error');
    } finally {
      setLoading(false);
    }
  };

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
              <User className="w-8 h-8 text-white" />
            </div>
            Operator Identity
          </h1>
          <p className="text-slate-400 mt-3 text-lg">Manage your CyberSense agent profile, credentials, and clearance level.</p>
        </div>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* CLEARANCE ID CARD (LEFT COL) */}
        <motion.div variants={itemVariants} className="lg:col-span-1 space-y-6">
          <Card className="border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
            <div className="absolute -top-20 -right-20 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/20 transition-colors duration-700" />
            
            <CardContent className="pt-8 pb-6 flex flex-col items-center relative z-10">
              <div className="relative mb-6">
                <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-indigo-500/30 bg-black/50 relative shadow-[0_0_30px_rgba(99,102,241,0.2)]">
                  <img src={profilePicture} alt="Profile" className="w-full h-full object-cover" />
                  <label className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-opacity cursor-pointer flex flex-col items-center justify-center backdrop-blur-sm">
                    <Camera className="w-8 h-8 text-white mb-2" />
                    <span className="text-xs text-white font-bold tracking-widest uppercase">Update Photo</span>
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                  </label>
                </div>
                <div className="absolute -bottom-3 -right-3 bg-indigo-600 p-2 rounded-lg border-2 border-slate-900 shadow-lg">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
              </div>
              
              <h2 className="text-2xl font-black text-white mb-1">{user?.name || 'Agent Name'}</h2>
              <p className="text-sm font-mono text-indigo-400 font-bold mb-4">{user?.email || 'agent@cybersense.io'}</p>
              
              <div className="w-full bg-black/40 border border-white/5 rounded-xl p-4 mt-2 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Clearance</span>
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border",
                    user?.role === 'Admin' ? "bg-red-500/20 text-red-400 border-red-500/30" : 
                    "bg-blue-500/20 text-blue-400 border-blue-500/30"
                  )}>
                    Level: {user?.role || 'Analyst'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status</span>
                  <span className="flex items-center gap-1.5 text-xs font-bold text-green-400">
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /> Active
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-xl">
             <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20"><Award className="w-5 h-5 text-purple-400" /></div>
                  <div>
                    <div className="text-sm font-bold text-slate-200">Pro License</div>
                    <div className="text-xs text-slate-500">Valid until Dec 2026</div>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="border-white/10 hover:bg-white/10 text-xs h-8">Upgrade</Button>
             </CardContent>
          </Card>
        </motion.div>

        {/* PROFILE FORM (RIGHT COL) */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="h-full border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl">
            <CardHeader className="border-b border-white/5 bg-white/5 pb-6">
              <CardTitle className="text-xl font-bold text-slate-200">Identity Records</CardTitle>
              <CardDescription className="text-slate-400">Update your official registry details and contact vectors.</CardDescription>
            </CardHeader>
            <CardContent className="pt-8">
              <form onSubmit={handleSubmit} className="space-y-8">
                
                <div className="grid gap-6">
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <User className="w-4 h-4 text-indigo-400" /> Full Name
                    </label>
                    <div className="relative">
                      <Input 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        className="bg-black/40 border-white/10 h-12 text-lg text-white font-medium pl-4 focus-visible:ring-indigo-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Mail className="w-4 h-4 text-indigo-400" /> Contact Email (Agent ID)
                    </label>
                    <div className="relative">
                      <Input 
                        value={email} 
                        onChange={e => setEmail(e.target.value)} 
                        type="email"
                        className="bg-black/40 border-white/10 h-12 text-lg text-white font-medium pl-4 focus-visible:ring-indigo-500 transition-all"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-5 flex items-start gap-4">
                  <Activity className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-200 mb-1">Audit Trail Active</h4>
                    <p className="text-sm text-slate-400 leading-relaxed">Changes to your identity records will be logged in the global security audit trail for compliance purposes.</p>
                  </div>
                </div>

                <div className="flex justify-end pt-6 border-t border-white/10">
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold h-12 px-8 shadow-lg shadow-indigo-500/25"
                  >
                    {loading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
                    Update Identity Records
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>
      </div>
    </PageContainer>
  );
}
