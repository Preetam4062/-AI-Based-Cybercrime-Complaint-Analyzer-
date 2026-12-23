import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  Search,
} from 'lucide-react';

interface CaseItem {
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  user?: {
    name?: string;
    email?: string;
  };
  name?: string;
  email?: string;
}

type CaseStatus =
  | 'Pending'
  | 'Under Review'
  | 'Investigating'
  | 'Resolved';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? '/api'
    : 'http://localhost:5000/api');

const normalizeStatus = (status?: string): CaseStatus => {
  const value = String(status || '').toLowerCase();

  if (value.includes('resolved') || value.includes('complete')) {
    return 'Resolved';
  }

  if (value.includes('investigat')) {
    return 'Investigating';
  }

  if (value.includes('review')) {
    return 'Under Review';
  }

  return 'Pending';
};

const getCaseId = (item: CaseItem) => {
  const id = item._id || item.id || '';

  return id
    ? `CY-${id.slice(-8).toUpperCase()}`
    : 'CY-UNKNOWN';
};

const formatDate = (date?: string) => {
  if (!date) return '—';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '—';

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const statusClasses = (status: CaseStatus) => {
  switch (status) {
    case 'Resolved':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400';

    case 'Investigating':
      return 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400';

    case 'Under Review':
      return 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400';

    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
};

export const AdminReportsPage: React.FC = () => {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const fetchReports = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const response = await fetch(`${API_BASE_URL}/admin/cases`);

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data = await response.json();

      const receivedCases = Array.isArray(data)
        ? data
        : Array.isArray(data?.cases)
          ? data.cases
          : Array.isArray(data?.data)
            ? data.data
            : [];

      setCases(receivedCases);
    } catch (err) {
      console.error('Failed to load reports:', err);

      setError(
        'Unable to load reports. Please make sure the backend is running.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const statistics = useMemo(() => {
    return {
      total: cases.length,
      pending: cases.filter(
        (item) => normalizeStatus(item.status) === 'Pending'
      ).length,
      review: cases.filter(
        (item) => normalizeStatus(item.status) === 'Under Review'
      ).length,
      investigating: cases.filter(
        (item) => normalizeStatus(item.status) === 'Investigating'
      ).length,
      resolved: cases.filter(
        (item) => normalizeStatus(item.status) === 'Resolved'
      ).length,
    };
  }, [cases]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases.filter((item) => {
      if (!query) return true;

      const searchableText = [
        getCaseId(item),
        item.title,
        item.description,
        item.user?.name,
        item.user?.email,
        item.name,
        item.email,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [cases, search]);

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-600 dark:text-blue-400">
              Administration
            </p>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Reports
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Monitor cybersecurity reports and review the overall case
              activity recorded by CyberSense.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchReports(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ReportStat
            title="Total Reports"
            value={statistics.total}
            icon={<FileText className="h-5 w-5" />}
          />

          <ReportStat
            title="Open Reports"
            value={
              statistics.pending +
              statistics.review +
              statistics.investigating
            }
            icon={<Clock3 className="h-5 w-5" />}
          />

          <ReportStat
            title="Investigating"
            value={statistics.investigating}
            icon={<AlertTriangle className="h-5 w-5" />}
          />

          <ReportStat
            title="Resolved"
            value={statistics.resolved}
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
        </div>

        {/* Status overview */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5">
            <h2 className="text-lg font-bold">
              Report Status Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Current distribution of cybersecurity reports.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <StatusSummary
              label="Pending"
              value={statistics.pending}
            />

            <StatusSummary
              label="Under Review"
              value={statistics.review}
            />

            <StatusSummary
              label="Investigating"
              value={statistics.investigating}
            />

            <StatusSummary
              label="Resolved"
              value={statistics.resolved}
            />
          </div>
        </div>

        {/* Recent reports */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
            <div className="relative w-full lg:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reports..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-4 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                <FileText className="h-7 w-7 text-slate-400" />
              </div>

              <h2 className="text-lg font-semibold">
                No reports found
              </h2>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                No reports match your search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-slate-200 text-left dark:border-slate-800">
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Report
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Submitted By
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredReports.map((item) => {
                    const status = normalizeStatus(item.status);

                    return (
                      <tr
                        key={item._id || item.id || getCaseId(item)}
                        className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">
                            {getCaseId(item)}
                          </p>

                          <p className="mt-1 max-w-md truncate text-sm text-slate-500 dark:text-slate-400">
                            {item.title ||
                              item.description ||
                              'Cybersecurity report'}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">
                            {item.user?.name ||
                              item.name ||
                              'Unknown User'}
                          </p>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {item.user?.email ||
                              item.email ||
                              'No email available'}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(item.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusClasses(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Showing {filteredReports.length} of {cases.length} reports
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ReportStatProps {
  title: string;
  value: number;
  icon: React.ReactNode;
}

const ReportStat: React.FC<ReportStatProps> = ({
  title,
  value,
  icon,
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="mb-4 flex items-center justify-between">
      <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
        {icon}
      </div>
    </div>

    <p className="text-2xl font-bold">{value}</p>

    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
      {title}
    </p>
  </div>
);

interface StatusSummaryProps {
  label: string;
  value: number;
}

const StatusSummary: React.FC<StatusSummaryProps> = ({
  label,
  value,
}) => (
  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
    <p className="text-sm text-slate-500 dark:text-slate-400">
      {label}
    </p>

    <p className="mt-2 text-2xl font-bold">{value}</p>
  </div>
);

export default AdminReportsPage;