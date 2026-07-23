import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Mail, Loader2, ArrowLeft } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

export default function ForgotPassword() {
  const { forgotPassword } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your Agent ID (Email).'); return;
    }
    setLoading(true); setError('');
    try {
      await forgotPassword(email);
      setSuccess(true);
      showToast('Recovery instructions sent to your terminal.', 'success');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send recovery instructions.');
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
          Recover Security Clearance
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            {error}
          </div>
        )}

        {success ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-500/20">
              <Mail className="w-8 h-8 text-blue-400" />
            </div>
            <p className="text-gray-300">
              We have dispatched recovery instructions to <strong className="text-white">{email}</strong>. Please check your secure inbox.
            </p>
            <Button className="w-full mt-4" onClick={() => navigate('/login')}>
              Return to Authentication
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Agent ID / Email</label>
              <Input 
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                placeholder="agent@cybersense.gov.in" 
                autoFocus
              />
            </div>
            
            <Button type="submit" className="w-full mt-6" disabled={loading} size="lg">
              {loading ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Transmitting...</>
              ) : (
                <><Mail className="mr-2 h-5 w-5" /> Request Clearance Reset</>
              )}
            </Button>
          </form>
        )}
      </CardContent>
      
      {!success && (
        <CardFooter className="flex flex-col space-y-6">
          <div className="text-center text-sm">
            <Link to="/login" className="text-gray-400 hover:text-white flex items-center justify-center gap-2 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Return to Authentication
            </Link>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}
