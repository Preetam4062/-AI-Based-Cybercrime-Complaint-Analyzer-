import React, { useContext, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext, AuthProvider } from './context/AuthContext';
import { AppContext, AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';

import { DashboardLayout } from './layouts/DashboardLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { AdminRoute } from './layouts/AdminRoute';

import LoginPage from './pages/LoginPage';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import AnalyzePage from './pages/AnalyzePage';
import TrackerPage from './pages/TrackerPage';
import CasesPage from './pages/CasesPage';
import InsightsPage from './pages/InsightsPage';
import AwarenessPage from './pages/AwarenessPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import AdminDashboard from './pages/AdminDashboard';
import ScannerPage from './pages/ScannerPage';
import AnalysisResultPage from './pages/AnalysisResultPage';
import AssistantPage from './pages/AssistantPage';
import ThreatIntelPage from './pages/ThreatIntelPage';
import ToolkitPage from './pages/ToolkitPage';
import CompliancePage from './pages/CompliancePage';
import ReportsHistoryPage from './pages/ReportsHistoryPage';
import CompareReportsPage from './pages/CompareReportsPage';
import NotFoundPage from './pages/NotFoundPage';

function AppInner() {
  const { user, loading } = useContext(AuthContext);
  const { theme } = useContext(AppContext);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#050508] flex flex-col items-center justify-center z-[9999]">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <p className="font-mono text-blue-400 mt-4 text-sm animate-pulse">Initializing CyberSense Core...</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" replace />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
        </Route>

        {/* Protected Dashboard Routes */}
        <Route element={user ? <DashboardLayout /> : <Navigate to="/login" replace />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/analyze" element={<AnalyzePage />} />
          <Route path="/scanner" element={<ScannerPage />} />
          <Route path="/analysis/:id" element={<AnalysisResultPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/threat-intel" element={<ThreatIntelPage />} />
          {/* <Route path="/toolkit" element={<ToolkitPage />} /> */}
          {/* <Route path="/compliance" element={<CompliancePage />} /> */}
          {/* <Route path="/reports" element={<ReportsHistoryPage />} /> */}
          <Route path="/compare/:id1/:id2" element={<CompareReportsPage />} />
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/awareness" element={<AwarenessPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          
          {/* Admin Only Routes */}
          {/* <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route> */}
        </Route>

        {/* Catch all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppProvider>
          <AppInner />
        </AppProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
