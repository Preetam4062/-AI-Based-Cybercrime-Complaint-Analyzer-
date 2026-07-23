import React, { createContext, useState, useEffect } from 'react';
import api from '../services/api';

export const AuthContext = createContext<any>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLoggedIn = async () => {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data.data);
        } catch {
          localStorage.removeItem('token');
          sessionStorage.removeItem('token');
        }
      }
      setLoading(false);
    };
    checkLoggedIn();
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean = true) => {
    const res = await api.post('/auth/login', { email, password });
    if (rememberMe) {
      localStorage.setItem('token', res.data.token);
    } else {
      sessionStorage.setItem('token', res.data.token);
    }
    setUser(res.data.user);
    return res.data;
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { name, email, password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const oauthLogin = async (email: string, name: string, googleId?: string, githubId?: string, profilePicture?: string) => {
    const res = await api.post('/auth/oauth', { email, name, googleId, githubId, profilePicture });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data;
  }

  const updateDetails = async (data: any) => {
    const res = await api.put('/auth/updatedetails', data);
    setUser(res.data.data);
    return res.data;
  }

  const forgotPassword = async (email: string) => {
    const res = await api.post('/auth/forgotpassword', { email });
    return res.data;
  }

  const resetPassword = async (token: string, password: string) => {
    const res = await api.put(`/auth/resetpassword/${token}`, { password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data;
  }

  const logout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, oauthLogin, updateDetails, forgotPassword, resetPassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

