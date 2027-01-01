import AdminSettingsPage from './pages/AdminSettingsPage';
import AdminSecurityPage from './pages/AdminSecurityPage';
import AdminCasesPage from './pages/AdminCasesPage';
import AdminReportsPage from './pages/AdminReportsPage';
import React, { useContext, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { AuthContext, AuthProvider } from './context/AuthContext';
import { AppContext, AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';

import { DashboardLayout } from './layouts/DashboardLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { AdminRoute } from './layouts/AdminRoute';
import AdminLayout from './layouts/AdminLayout';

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
import ComplaintCentrePage from './pages/ComplaintCentrePage';
import ThreatIntelPage from './pages/ThreatIntelPage';
import CompareReportsPage from './pages/CompareReportsPage';

import NotFoundPage from './pages/NotFoundPage';

function AppInner() {
  const [draft, setDraft] = React.useState<{text: string; file?: File} | null>(null);
  const clearDraft = React.useCallback(() => setDraft(null), []);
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

  useEffect(() => { if (!user) clearDraft(); }, [user, clearDraft]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050508]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />

        <p className="mt-4 animate-pulse font-mono text-sm text-blue-400">
          Initializing CyberSense Core...
        </p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>

        {/* =====================================================
            AUTH ROUTES
        ====================================================== */}

        <Route element={<AuthLayout />}>

          <Route
            path="/login"
            element={
              !user ? (
                <LoginPage />
              ) : (
                <Navigate
                  to={user.role === 'admin' ? '/admin' : '/'}
                  replace
                />
              )
            }
          />

          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          <Route
            path="/reset-password/:token"
            element={<ResetPassword />}
          />

        </Route>


        {/* =====================================================
            NORMAL USER ROUTES

            These routes use DashboardLayout.
            Therefore they display the normal user sidebar.
        ====================================================== */}

        <Route
          element={
            user ? (
              <DashboardLayout />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >

          {/* USER DASHBOARD */}
          <Route
            path="/"
            element={<Dashboard />}
          />

          {/* ANALYZE */}
          <Route
            path="/analyze"
            element={<AnalyzePage onDraft={setDraft} />}
          />

          {/* SECURITY ARTIFACT SCANNER */}
          <Route
            path="/scanner"
            element={<ScannerPage />}
          />

          {/* ANALYSIS RESULT */}
          <Route
            path="/analysis/:id"
            element={<AnalysisResultPage />}
          />

          {/* AI ASSISTANT */}
          <Route
            path="/assistant"
            element={<AssistantPage />}
          />

          {/* AI COMPLAINT CENTRE */}
          <Route
            path="/complaint-centre"
            element={<ComplaintCentrePage initial={draft} clear={clearDraft} />}
          />

          {/* THREAT INTELLIGENCE */}
          <Route
            path="/threat-intel"
            element={<ThreatIntelPage />}
          />

          {/* COMPARE REPORTS */}
          <Route
            path="/compare/:id1/:id2"
            element={<CompareReportsPage />}
          />

          {/* TRACKER */}
          <Route
            path="/tracker"
            element={<TrackerPage />}
          />

          {/* CASES */}
          <Route
            path="/cases"
            element={<CasesPage />}
          />

          {/* INSIGHTS */}
          <Route
            path="/insights"
            element={<InsightsPage />}
          />

          {/* AWARENESS */}
          <Route
            path="/awareness"
            element={<AwarenessPage />}
          />

          {/* PROFILE */}
          <Route
            path="/profile"
            element={<ProfilePage />}
          />

          {/* SETTINGS */}
          <Route
            path="/settings"
            element={<SettingsPage />}
          />

        </Route>


        {/* =====================================================
            ADMIN ROUTES

            IMPORTANT:
            These routes are completely outside DashboardLayout.

            Therefore the normal user sidebar will NOT appear
            inside the admin section.
        ====================================================== */}

        <Route element={<AdminRoute />}>
  <Route
    path="/admin"
    element={
      <AdminLayout>
        <AdminDashboard />
      </AdminLayout>
    }
  />

  <Route
    path="/admin/cases"
    element={
      <AdminLayout>
        <AdminCasesPage />
      </AdminLayout>
    }
  />
</Route>

<Route
  path="/admin/security"
  element={
    <AdminLayout>
      <AdminSecurityPage />
    </AdminLayout>
  }
/>
<Route
  path="/admin/settings"
  element={
    <AdminLayout>
      <AdminSettingsPage />
    </AdminLayout>
  }
/>


        {/* =====================================================
            CATCH-ALL
        ====================================================== */}

        <Route
          path="*"
          element={<NotFoundPage />}
        />

      </Routes>
    </BrowserRouter>
  );
}


function App() {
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

export { App };