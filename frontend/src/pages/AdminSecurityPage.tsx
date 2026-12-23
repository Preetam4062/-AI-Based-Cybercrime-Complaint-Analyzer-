import React from 'react';
import {
  ShieldCheck,
  Activity,
  FileSearch,
  Globe,
  Lock,
} from 'lucide-react';

interface SecurityTool {
  title: string;
  description: string;
  icon: React.ReactNode;
  status: string;
}

const securityTools: SecurityTool[] = [
  {
    title: 'System Security Monitor',
    description: 'Monitor CyberSense services and security activity.',
    icon: <Activity className="h-5 w-5" />,
    status: 'Operational',
  },
  {
    title: 'Threat Intelligence',
    description: 'Investigate CVEs, IPs, domains, URLs and file hashes.',
    icon: <Globe className="h-5 w-5" />,
    status: 'Available',
  },
  {
    title: 'Security Artifact Scanner',
    description: 'Inspect security artifacts for suspicious content.',
    icon: <FileSearch className="h-5 w-5" />,
    status: 'Available',
  },
  {
    title: 'Access Control',
    description: 'Manage access to protected CyberSense resources.',
    icon: <Lock className="h-5 w-5" />,
    status: 'Protected',
  },
];

const AdminSecurityPage: React.FC = () => {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <div className="mx-auto w-full max-w-[1400px] px-5 py-7 sm:px-7 lg:px-8">

        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Administration
          </div>

          <h1 className="mt-2 text-[26px] font-semibold tracking-tight">
            Security Tools
          </h1>

          <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
            Monitor and manage CyberSense security services.
          </p>
        </header>

        {/* Security Status */}
        <div className="mb-8 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </div>

            <div>
              <p className="text-[13px] font-semibold">
                Security Status
              </p>

              <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                All core security services are operational.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Protected
          </div>
        </div>

        {/* Security Capabilities */}
        <section>
          <div className="mb-4">
            <h2 className="text-[17px] font-semibold">
              Security Capabilities
            </h2>

            <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
              Available tools for CyberSense administrators.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {securityTools.map((tool) => (
              <div
                key={tool.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-4">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tool.icon}
                  </div>

                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {tool.status}
                  </span>
                </div>

                <h3 className="mt-4 text-[14px] font-semibold">
                  {tool.title}
                </h3>

                <p className="mt-1.5 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                  {tool.description}
                </p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};

export default AdminSecurityPage;