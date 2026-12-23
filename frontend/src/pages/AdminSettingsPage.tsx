import React, { useState } from 'react';
import {
  User,
  Settings,
  ShieldCheck,
  Bell,
  UserPlus,
  Wrench,
  CheckCircle2,
} from 'lucide-react';

interface ToggleRowProps {
  title: string;
  description: string;
  enabled: boolean;
  onChange: () => void;
  icon: React.ReactNode;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  title,
  description,
  enabled,
  onChange,
  icon,
}) => {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
          {title}
        </p>

        <p className="mt-0.5 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={onChange}
        aria-label={`Toggle ${title}`}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          enabled
            ? 'bg-blue-600'
            : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
            enabled ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
};

const AdminSettingsPage: React.FC = () => {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-7 sm:px-7 lg:px-8">

        {/* Header */}
        <header className="mb-7">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
            Administration
          </p>

          <h1 className="text-[26px] font-semibold leading-tight tracking-tight">
            Settings
          </h1>

          <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
            Manage your CyberSense administrator and application settings.
          </p>
        </header>

        <div className="space-y-5">

          {/* Administrator */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <User className="h-[18px] w-[18px]" />
              </div>

              <div>
                <h2 className="text-[14px] font-semibold">
                  Administrator
                </h2>

                <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                  Current administrator account.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y divide-slate-100 dark:divide-slate-800 sm:grid-cols-3 sm:divide-x sm:divide-y-0">

              <div className="px-5 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Name
                </p>

                <p className="mt-1 text-[13px] font-medium">
                  Administrator
                </p>
              </div>

              <div className="px-5 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Role
                </p>

                <p className="mt-1 text-[13px] font-medium">
                  Administrator
                </p>
              </div>

              <div className="px-5 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Access
                </p>

                <div className="mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />

                  <span className="text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
                    Full Access
                  </span>
                </div>
              </div>

            </div>
          </section>

          {/* Application */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Settings className="h-[18px] w-[18px]" />
              </div>

              <div>
                <h2 className="text-[14px] font-semibold">
                  Application
                </h2>

                <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                  Control core CyberSense features.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">

              <ToggleRow
                title="Maintenance Mode"
                description="Temporarily restrict user access during maintenance."
                enabled={maintenanceMode}
                onChange={() =>
                  setMaintenanceMode(!maintenanceMode)
                }
                icon={<Wrench className="h-[17px] w-[17px]" />}
              />

              <ToggleRow
                title="User Registration"
                description="Allow new users to create CyberSense accounts."
                enabled={registrationEnabled}
                onChange={() =>
                  setRegistrationEnabled(!registrationEnabled)
                }
                icon={<UserPlus className="h-[17px] w-[17px]" />}
              />

              <ToggleRow
                title="System Notifications"
                description="Enable important administrative notifications."
                enabled={notificationsEnabled}
                onChange={() =>
                  setNotificationsEnabled(!notificationsEnabled)
                }
                icon={<Bell className="h-[17px] w-[17px]" />}
              />

            </div>
          </section>

          {/* Security */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <ShieldCheck className="h-[18px] w-[18px]" />
              </div>

              <div>
                <h2 className="text-[14px] font-semibold">
                  Security
                </h2>

                <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                  Protection applied to administrator access.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">

              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-[13px] font-semibold">
                    Administrator Protection
                  </p>

                  <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                    Protected routes require administrator authorization.
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  Enabled
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-[13px] font-semibold">
                    Admin Access
                  </p>

                  <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                    Access is restricted to authorized administrators.
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  Protected
                </span>
              </div>

            </div>
          </section>

        </div>
      </div>
    </div>
  );
};

export default AdminSettingsPage;