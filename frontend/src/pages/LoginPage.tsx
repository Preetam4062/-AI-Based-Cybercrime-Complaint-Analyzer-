import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Fingerprint, Loader2, Key, Mail } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

export default function LoginPage() {
  const { login, register, oauthLogin } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();
  
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || (mode === 'register' && !name)) {
      setError('Please fill in all required fields.'); return;
    }
    setLoading(true); setError('');
    try {
      if (mode === 'login') await login(email, password, rememberMe);
      else await register(name, email, password);
      
      showToast('Authentication successful. Welcome, Agent.', 'success');
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Authentication failed. Please try again.');
    } finally { 
      setLoading(false); 
    }
  };

  const handleMockOAuth = async (provider: 'google' | 'github') => {
    setLoading(true); setError('');
    try {
      // Mock OAuth Flow for demonstration without requiring real API keys
      const mockEmail = provider === 'google' ? 'agent.google@cybersense.gov.in' : 'agent.github@cybersense.gov.in';
      const mockName = provider === 'google' ? 'Google Agent' : 'GitHub Agent';
      const mockId = `mock-${provider}-12345`;
      
      if (provider === 'google') {
        await oauthLogin(mockEmail, mockName, mockId, undefined, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Google');
      } else {
        await oauthLogin(mockEmail, mockName, undefined, mockId, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Github');
      }
      
      showToast(`${provider === 'google' ? 'Google' : 'GitHub'} Auth successful. Welcome, Agent.`, 'success');
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || `${provider} authentication failed.`);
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
          {mode === 'login' ? 'Secure Intelligence Platform' : 'Create your Agent Account'}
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
          {mode === 'register' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Full Name</label>
              <Input 
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)} 
                placeholder="Agent Smith" 
                autoFocus 
              />
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Agent ID / Email</label>
            <Input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              placeholder="agent@cybersense.gov.in" 
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-300">Security Clearance (Password)</label>
              {mode === 'login' && (
                <Link to="/forgot-password" className="text-xs text-blue-400 hover:text-blue-300 hover:underline">
                  Forgot Clearance?
                </Link>
              )}
            </div>
            <Input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="••••••••" 
            />
          </div>

          {mode === 'login' && (
            <div className="flex items-center gap-2 pt-2">
              <input 
                type="checkbox" 
                id="rememberMe" 
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-black/50 text-blue-500 focus:ring-blue-500/50"
              />
              <label htmlFor="rememberMe" className="text-sm text-gray-400 cursor-pointer">
                Remember my terminal session
              </label>
            </div>
          )}

          <Button type="submit" className="w-full mt-6" disabled={loading} size="lg">
            {loading ? (
              <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Authenticating...</>
            ) : (
              <><Fingerprint className="mr-2 h-5 w-5" /> {mode === 'login' ? 'Authenticate' : 'Register'}</>
            )}
          </Button>
        </form>

        <div className="mt-6 flex items-center gap-4">
          <div className="h-px bg-white/10 flex-1" />
          <span className="text-xs font-mono text-gray-500 uppercase">Or Continue With</span>
          <div className="h-px bg-white/10 flex-1" />
        </div>

        <div className="mt-6">
          <Button 
            variant="outline" 
            className="w-full bg-black/40 border-white/10 hover:bg-white/5 text-gray-300"
            onClick={() => handleMockOAuth('google')}
            disabled={loading}
          >
            <Mail className="w-4 h-4 mr-2" /> Google
          </Button>
        </div>
      </CardContent>
      
      <CardFooter className="flex flex-col space-y-6">
        <div className="text-center text-sm text-gray-400">
          {mode === 'login' ? "Don't have an agent account? " : 'Already registered? '}
          <button
            type="button"
            className="text-blue-400 hover:text-blue-300 font-medium hover:underline transition-all"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
          >
            {mode === 'login' ? 'Sign up' : 'Login'}
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-4 text-xs font-medium text-gray-500 pt-4 border-t border-white/5 w-full">
          <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> 256-bit Encrypted</span>
          <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> CERT-In Certified</span>
          <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> SOC 2 Compliant</span>
        </div>
      </CardFooter>
    </Card>
  );
}
