import React, { useContext } from 'react';
import {
  Shield,
  LayoutDashboard,
  ClipboardList,
  Users,
  BarChart3,
  ScanSearch,
  Settings,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';

import { AuthContext } from '../context/AuthContext';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const handleLogout = () => {
    if (typeof auth.logout === 'function') {
      auth.logout();
    }

    navigate('/login', { replace: true });
  };

  const navigation = [
    {
      label: 'Admin Dashboard',
      path: '/admin',
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: 'Case Tracker',
      path: '/admin/cases',
      icon: ClipboardList,
    },
    {
      label: 'User Management',
      path: '/admin/users',
      icon: Users,
    },
    {
      label: 'Reports',
      path: '/admin/reports',
      icon: BarChart3,
    },
    {
      label: 'Admin Security Tools',
      path: '/admin/security',
      icon: ScanSearch,
    },
    {
      label: 'Admin Settings',
      path: '/admin/settings',
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">

      {/* =====================================================
          ADMIN APPLICATION SHELL

          Desktop:
          324px sidebar + remaining available width

          Mobile:
          Single-column layout
      ====================================================== */}
      <div className="min-h-screen w-full lg:grid lg:grid-cols-[324px_minmax(0,1fr)]">

        {/* =====================================================
            ADMIN SIDEBAR
        ====================================================== */}
        <aside
          className="
            hidden
            min-h-screen
            w-full
            overflow-hidden
            border-r border-slate-200
            bg-white
            dark:border-slate-800
            dark:bg-slate-900
            lg:flex
            lg:flex-col
          "
        >
          {/* BRAND */}
          <div className="flex h-20 shrink-0 items-center border-b border-slate-200 px-5 dark:border-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>

            <div className="ml-3 min-w-0">
              <p className="truncate text-base font-bold text-slate-900 dark:text-white">
                CyberSense
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Administrator
              </p>
            </div>
          </div>

          {/* NAVIGATION */}
          <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-5">
            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Administration
            </p>

            <div className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    className={({ isActive }) =>
                      [
                        'group flex w-full min-w-0 items-center rounded-xl px-3 py-3 text-sm font-medium transition',
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
                      ].join(' ')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={[
                            'h-5 w-5 shrink-0 transition',
                            isActive
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200',
                          ].join(' ')}
                        />

                        <span className="ml-3 min-w-0 flex-1 truncate">
                          {item.label}
                        </span>

                        {isActive && (
                          <ChevronRight className="ml-2 h-4 w-4 shrink-0" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </nav>

          {/* ADMIN INFO + LOGOUT */}
          <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">

            <div className="mb-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <Shield className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    Administrator
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Secure access
                  </p>
                </div>

              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="
                flex w-full items-center rounded-xl
                px-3 py-3
                text-sm font-medium
                text-slate-600
                transition
                hover:bg-red-50 hover:text-red-600
                dark:text-slate-400
                dark:hover:bg-red-500/10
                dark:hover:text-red-400
              "
            >
              <LogOut className="h-5 w-5 shrink-0" />

              <span className="ml-3">
                Logout
              </span>
            </button>

          </div>
        </aside>

        {/* =====================================================
            ADMIN MAIN CONTENT

            IMPORTANT:
            No fixed positioning.
            No margin-left.
            No width calculation.

            CSS Grid automatically gives this area the
            remaining width after the 324px sidebar.
        ====================================================== */}
        <main className="min-w-0 w-full">

          {/* MOBILE ADMIN HEADER */}
          <div
            className="
              sticky top-0 z-30
              flex h-16 items-center
              border-b border-slate-200
              bg-white/95 px-4
              backdrop-blur
              dark:border-slate-800
              dark:bg-slate-900/95
              lg:hidden
            "
          >
            <div className="flex items-center gap-3">

              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Shield className="h-4 w-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  CyberSense
                </p>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Administrator
                </p>
              </div>

            </div>
          </div>

          {/* PAGE CONTENT */}
          <div className="min-h-screen min-w-0 w-full overflow-x-hidden">
            {children}
          </div>

        </main>

      </div>
    </div>
  );
};

export default AdminLayout;