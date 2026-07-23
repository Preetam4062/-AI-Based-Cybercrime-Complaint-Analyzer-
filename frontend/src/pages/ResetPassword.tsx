import React, { useState, useContext } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Shield, Key, Loader2 } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

export default function ResetPassword() {
  const { resetPassword } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();
  const { token } = useParams<{ token: string }>();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || !confirmPassword) {
      setError('Please fill in all fields.'); return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.'); return;
    }
    
    setLoading(true); setError('');
    try {
      await resetPassword(token!, password);
      showToast('Clearance updated successfully. Welcome back, Agent.', 'success');
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update clearance. Token may be invalid or expired.');
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="space-y-3 pb-6">
        <div className="flex items-center gap-2 justify-center mb-2">
          <Shield className="w-8 h-8 text-blue-500" />
          <CardTitle className="text-2xl font-bold">Cyber<span className="text-blue-500">Sense</span></CardTitle>
        </div>
        <CardDescription className="text-center">
          Establish New Security Clearance
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">New Clearance (Password)</label>
            <Input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="••••••••" 
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Confirm Clearance</label>
            <Input 
              type="password" 
              value={confirmPassword} 
              onChange={e => setConfirmPassword(e.target.value)} 
              placeholder="••••••••" 
            />
          </div>
          
          <Button type="submit" className="w-full mt-6" disabled={loading} size="lg">
            {loading ? (
              <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Updating...</>
            ) : (
              <><Key className="mr-2 h-5 w-5" /> Update Clearance</>
            )}
          </Button>
        </form>
      </CardContent>
      
      <CardFooter className="flex flex-col space-y-6">
        <div className="flex flex-wrap justify-center gap-4 text-xs font-medium text-gray-500 pt-4 border-t border-white/5 w-full">
          <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> 256-bit Encrypted</span>
        </div>
      </CardFooter>
    </Card>
  );
}
