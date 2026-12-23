import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

type CaseStatus =
  | 'Pending'
  | 'Under Review'
  | 'Investigating'
  | 'Resolved';

interface CaseItem {
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  user?: {
    name?: string;
    email?: string;
  };
  email?: string;
  name?: string;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? '/api'
    : 'http://localhost:5000/api');

const STATUS_OPTIONS: CaseStatus[] = [
  'Pending',
  'Under Review',
  'Investigating',
  'Resolved',
];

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

const getCaseDate = (item: CaseItem) => {
  const date = item.createdAt || item.updatedAt;

  if (!date) return '—';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '—';

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusClasses = (status: CaseStatus) => {
  switch (status) {
    case 'Resolved':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20';

    case 'Investigating':
      return 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/20';

    case 'Under Review':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20';

    default:
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700';
  }
};

const getStatusIcon = (status: CaseStatus) => {
  switch (status) {
    case 'Resolved':
      return <CheckCircle2 className="h-4 w-4" />;

    case 'Investigating':
      return <AlertTriangle className="h-4 w-4" />;

    case 'Under Review':
      return <Clock3 className="h-4 w-4" />;

    default:
      return <FileText className="h-4 w-4" />;
  }
};

export const AdminCasesPage: React.FC = () => {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | CaseStatus
  >('All');

  const [selectedCase, setSelectedCase] =
    useState<CaseItem | null>(null);

  const [updatingId, setUpdatingId] =
    useState<string | null>(null);

  const fetchCases = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const response = await fetch(
        `${API_BASE_URL}/admin/cases`
      );

      if (!response.ok) {
        throw new Error(
          `Request failed with status ${response.status}`
        );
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
      console.error('Failed to load admin cases:', err);

      setError(
        'Unable to load cases. Please make sure the backend is running.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases.filter((item) => {
      const status = normalizeStatus(item.status);

      const matchesStatus =
        statusFilter === 'All' || status === statusFilter;

      const searchableText = [
        getCaseId(item),
        item.title,
        item.description,
        item.name,
        item.email,
        item.user?.name,
        item.user?.email,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [cases, search, statusFilter]);

  const updateStatus = async (
    item: CaseItem,
    newStatus: CaseStatus
  ) => {
    const id = item._id || item.id;

    if (!id) return;

    try {
      setUpdatingId(id);

      const response = await fetch(
        `${API_BASE_URL}/admin/cases/${id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Request failed with status ${response.status}`
        );
      }

      setCases((current) =>
        current.map((caseItem) =>
          (caseItem._id || caseItem.id) === id
            ? {
                ...caseItem,
                status: newStatus,
              }
            : caseItem
        )
      );

      setSelectedCase((current) =>
        current &&
        (current._id || current.id) === id
          ? {
              ...current,
              status: newStatus,
            }
          : current
      );
    } catch (err) {
      console.error(
        'Failed to update case status:',
        err
      );

      alert('Unable to update case status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = useMemo(() => {
    return {
      total: cases.length,

      pending: cases.filter(
        (item) =>
          normalizeStatus(item.status) === 'Pending'
      ).length,

      review: cases.filter(
        (item) =>
          normalizeStatus(item.status) === 'Under Review'
      ).length,

      investigating: cases.filter(
        (item) =>
          normalizeStatus(item.status) === 'Investigating'
      ).length,

      resolved: cases.filter(
        (item) =>
          normalizeStatus(item.status) === 'Resolved'
      ).length,
    };
  }, [cases]);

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
              Case Tracker
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Review, monitor and manage cybersecurity cases
              submitted through CyberSense.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchCases(true)}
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

        {/* Stats */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            label="Total Cases"
            value={stats.total}
            icon={<FileText className="h-5 w-5" />}
          />

          <StatCard
            label="Pending"
            value={stats.pending}
            icon={<Clock3 className="h-5 w-5" />}
          />

          <StatCard
            label="Under Review"
            value={stats.review}
            icon={<FileText className="h-5 w-5" />}
          />

          <StatCard
            label="Investigating"
            value={stats.investigating}
            icon={<AlertTriangle className="h-5 w-5" />}
          />

          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
        </div>

        {/* Main panel */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

          {/* Filters */}
          <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

              {/* Search */}
              <div className="flex h-11 w-full items-center rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-950 lg:max-w-md">
                <Search className="mr-3 h-4 w-4 shrink-0 text-slate-400" />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search cases, users or case ID..."
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-0 focus:outline-none focus:ring-0 dark:text-white"
                />
              </div>

              {/* Status Filters */}
              <div className="flex flex-wrap gap-2">
                {(['All', ...STATUS_OPTIONS] as const).map(
                  (status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() =>
                        setStatusFilter(status)
                      }
                      className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                        statusFilter === status
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {status}
                    </button>
                  )
                )}
              </div>

            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Loading / Empty / Table */}
          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-4 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                <FileText className="h-7 w-7 text-slate-400" />
              </div>

              <h2 className="text-lg font-semibold">
                No cases found
              </h2>

              <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                No cases match the current search or status
                filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px]">
                <thead>
                  <tr className="border-b border-slate-200 text-left dark:border-slate-800">
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Case
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      User
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date
                    </th>

                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCases.map((item) => {
                    const status = normalizeStatus(
                      item.status
                    );

                    const id =
                      item._id || item.id || '';

                    return (
                      <tr
                        key={id || getCaseId(item)}
                        className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"
                      >
                        <td className="px-5 py-4">
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {getCaseId(item)}
                            </p>

                            <p className="mt-1 max-w-xs truncate text-sm text-slate-500 dark:text-slate-400">
                              {item.title ||
                                item.description ||
                                'Cybersecurity case'}
                            </p>
                          </div>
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
                          {getCaseDate(item)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusClasses(
                              status
                            )}`}
                          >
                            {getStatusIcon(status)}
                            {status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCase(item)
                            }
                            className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Case Details Modal */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">

            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                  Case Details
                </p>

                <h2 className="mt-1 text-lg font-bold">
                  {getCaseId(selectedCase)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-5">

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Title
                </p>

                <p className="mt-2 text-sm font-medium">
                  {selectedCase.title ||
                    'Cybersecurity Case'}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Description
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {selectedCase.description ||
                    'No description available.'}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    User
                  </p>

                  <p className="mt-2 text-sm font-semibold">
                    {selectedCase.user?.name ||
                      selectedCase.name ||
                      'Unknown User'}
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {selectedCase.user?.email ||
                      selectedCase.email ||
                      'No email available'}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Submitted
                  </p>

                  <p className="mt-2 text-sm font-semibold">
                    {getCaseDate(selectedCase)}
                  </p>
                </div>

              </div>

              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Update Status
                </p>

                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((status) => {
                    const id =
                      selectedCase._id ||
                      selectedCase.id ||
                      '';

                    const isUpdating =
                      updatingId === id;

                    return (
                      <button
                        key={status}
                        type="button"
                        disabled={isUpdating}
                        onClick={() =>
                          updateStatus(
                            selectedCase,
                            status
                          )
                        }
                        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                          normalizeStatus(
                            selectedCase.status
                          ) === status
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {isUpdating && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}

                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          {icon}
        </div>
      </div>

      <p className="text-2xl font-bold tracking-tight">
        {value}
      </p>

      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {label}
      </p>
    </div>
  );
};

export default AdminCasesPage;