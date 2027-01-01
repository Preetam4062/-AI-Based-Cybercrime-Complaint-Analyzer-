import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Users,
  FileText,
  Clock,
  Search,
  RefreshCw,
  X,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Eye,
  UserRound,
  CalendarDays,
  Activity,
} from 'lucide-react';

import api from '../services/api';
import { Priority } from '../components/CaseDetails';
import { CaseFacts } from '../components/CaseReceipt';
import { CASE_STATUSES, type ComplaintDraft } from '../services/complaints';

interface CaseUser {
  _id: string;
  name?: string;
  email?: string;
  profilePicture?: string;
}

interface CaseItem extends Partial<ComplaintDraft> {
  caseId: string;
  _id: string;
  title?: string;
  description?: string;
  status?: string;
  category?: string;
  priority?: string;
  createdAt?: string;
  updatedAt?: string;
  user?: CaseUser;
  [key: string]: any;
}

interface Stats {
  totalUsers: number;
  totalCases: number;
  resolvedCases: number;
  underReviewCases: number;
  investigatingCases: number;
  pendingCases: number;
}

interface AdminUser {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  createdAt?: string;
  profilePicture?: string;
}

const defaultStats: Stats = {
  totalUsers: 0,
  totalCases: 0,
  resolvedCases: 0,
  underReviewCases: 0,
  investigatingCases: 0,
  pendingCases: 0,
};

const statusClasses: Record<string, string> = {
  pending:
    'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  'under review':
    'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  investigating:
    'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400',
  resolved:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
};

const normalizeStatus = (status?: string) =>
  String(status || 'Pending').trim().toLowerCase();

const formatStatus = (status?: string) => {
  const normalized = normalizeStatus(status);

  return normalized
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const formatDate = (date?: string) => {
  if (!date) return '—';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getErrorMessage = (error: any) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'Unable to load data.'
  );
};

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats>(defaultStats);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeSection, setActiveSection] = useState<
    'overview' | 'cases' | 'users'
  >('overview');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [updatingCase, setUpdatingCase] = useState(false);

  const [errors, setErrors] = useState<string[]>([]);

  const loadDashboard = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setErrors([]);

      const newErrors: string[] = [];

      try {
        const response = await api.get('/admin/stats');

        const data = response.data?.data;
        if (!data) throw new Error('Unable to confirm dashboard totals.');

        setStats({
          totalUsers: Number(data.totalUsers ?? data.users ?? 0),
          totalCases: Number(data.totalCases ?? data.cases ?? 0),
          resolvedCases: Number(data.resolvedCases ?? data.resolved ?? 0),
          underReviewCases: Number(
            data.underReviewCases ?? data.underReview ?? 0
          ),
          investigatingCases: Number(
            data.investigatingCases ?? data.investigating ?? 0
          ),
          pendingCases: Number(data.pendingCases ?? data.pending ?? 0),
        });
      } catch (error) {
        newErrors.push(`Stats: ${getErrorMessage(error)}`);
      }

      try {
        const response = await api.get('/admin/cases');

        const data = response?.data;

        const caseList = Array.isArray(data)
          ? data
          : Array.isArray(data?.cases)
            ? data.cases
            : Array.isArray(data?.data)
              ? data.data
              : [];

        setCases(caseList);
      } catch (error) {
        newErrors.push(`Cases: ${getErrorMessage(error)}`);
      }

      try {
        const response = await api.get('/admin/users');

        const data = response?.data;

        const userList = Array.isArray(data)
          ? data
          : Array.isArray(data?.users)
            ? data.users
            : Array.isArray(data?.data)
              ? data.data
              : [];

        setUsers(userList);
      } catch (error) {
        newErrors.push(`Users: ${getErrorMessage(error)}`);
      }

      setErrors(newErrors);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases.filter((item) => {
      const itemStatus = formatStatus(item.status);

      const matchesStatus =
        statusFilter === 'All' || itemStatus === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      if (!query) {
        return true;
      }

      const searchableText = [
        item.incidentType,
        item.title,
        item.description,
        item.category,
        item.priority,
        item.user?.name,
        item.user?.email,
        item.caseId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [cases, search, statusFilter]);

  const handleStatusUpdate = async (newStatus: string) => {
    if (!selectedCase?._id) return;

    try {
      setUpdatingCase(true);

      const response = await api.patch(`/admin/cases/${selectedCase._id}/status`, {
        status: newStatus,
      });

      const updated: CaseItem = response.data?.data;
      if (updated?._id !== selectedCase._id || updated?.status !== newStatus) {
        throw new Error('Update not confirmed');
      }
      setCases(items => items.map(row => row._id === updated._id ? updated : row));
      setSelectedCase(current => current?._id === updated._id ? updated : current);

      setStats((previous) => {
        const updated = { ...previous };

        const oldStatus = normalizeStatus(selectedCase.status);
        const newNormalizedStatus = normalizeStatus(newStatus);

        if (oldStatus === 'pending' && updated.pendingCases > 0) {
          updated.pendingCases -= 1;
        }

        if (
          oldStatus === 'under review' &&
          updated.underReviewCases > 0
        ) {
          updated.underReviewCases -= 1;
        }

        if (
          oldStatus === 'investigating' &&
          updated.investigatingCases > 0
        ) {
          updated.investigatingCases -= 1;
        }

        if (oldStatus === 'resolved' && updated.resolvedCases > 0) {
          updated.resolvedCases -= 1;
        }

        if (newNormalizedStatus === 'pending') {
          updated.pendingCases += 1;
        }

        if (newNormalizedStatus === 'under review') {
          updated.underReviewCases += 1;
        }

        if (newNormalizedStatus === 'investigating') {
          updated.investigatingCases += 1;
        }

        if (newNormalizedStatus === 'resolved') {
          updated.resolvedCases += 1;
        }

        return updated;
      });
    } catch (error) {
      setErrors([getErrorMessage(error)]);
    } finally {
      setUpdatingCase(false);
    }
  };

  const statCards = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
    },
    {
      label: 'Total Cases',
      value: stats.totalCases,
      icon: FileText,
    },
    {
      label: 'Pending',
      value: stats.pendingCases,
      icon: Clock,
    },
    {
      label: 'Under Review',
      value: stats.underReviewCases,
      icon: Activity,
    },
    {
      label: 'Investigating',
      value: stats.investigatingCases,
      icon: AlertTriangle,
    },
    {
      label: 'Resolved',
      value: stats.resolvedCases,
      icon: CheckCircle,
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen w-full min-w-0 overflow-x-hidden bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8 dark:bg-slate-950 dark:text-white">
        <div className="mx-auto w-full max-w-[1600px]">
          <div className="mb-8">
            <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-2xl bg-white shadow-sm dark:bg-slate-900"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      {/* IMPORTANT:
          This container is width-contained inside AdminLayout.
          No fixed/absolute positioning and no ml-64/w-screen.
      */}
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        {/* Header */}
        <header className="mb-8 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                <Shield className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                  Admin Dashboard
                </h1>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Monitor CyberSense activity, cases and users.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </header>

        {/* API warnings */}
        {errors.length > 0 && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/10">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />

              <div className="min-w-0">
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  Some dashboard data could not be loaded
                </p>

                <div className="mt-1 space-y-1 text-sm text-amber-700 dark:text-amber-400">
                  {errors.map((error, index) => (
                    <p key={index}>{error}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section navigation */}
        <div className="mb-6 flex w-full min-w-0 gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'cases', label: 'Cases' },
            { id: 'users', label: 'Users' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setActiveSection(
                  item.id as 'overview' | 'cases' | 'users'
                )
              }
              className={`shrink-0 rounded-xl px-6 py-3 text-sm font-medium transition ${
                activeSection === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {activeSection === 'overview' && (
          <section className="min-w-0">
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.label}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-500 dark:text-slate-400">
                          {card.label}
                        </p>

                        <p className="mt-2 text-3xl font-bold tracking-tight">
                          {card.value}
                        </p>
                      </div>

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-semibold">Recent Cases</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Latest reported cybersecurity cases.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveSection('cases')}
                    className="shrink-0 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    View all
                  </button>
                </div>

                <div className="space-y-3">
                  {cases.slice(0, 5).map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => setSelectedCase(item)}
                      className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        <FileText className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {item.incidentType || item.title || 'Case'}
                        </p>

                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.caseId} • {formatDate(item.createdAt)}
                        </p>
                        <Priority item={item} />
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                          statusClasses[normalizeStatus(item.status)] ||
                          'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {formatStatus(item.status)}
                      </span>
                    </button>
                  ))}

                  {cases.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      No cases available.
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5">
                  <h2 className="font-semibold">Case Status</h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Current case distribution.
                  </p>
                </div>

                <div className="space-y-5">
                  {[
                    {
                      label: 'Pending',
                      value: stats.pendingCases,
                    },
                    {
                      label: 'Under Review',
                      value: stats.underReviewCases,
                    },
                    {
                      label: 'Investigating',
                      value: stats.investigatingCases,
                    },
                    {
                      label: 'Resolved',
                      value: stats.resolvedCases,
                    },
                  ].map((item) => {
                    const percentage =
                      stats.totalCases > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (item.value / stats.totalCases) * 100
                            )
                          )
                        : 0;

                    return (
                      <div key={item.label}>
                        <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                          <span className="font-medium">{item.label}</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {item.value}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Cases */}
        {activeSection === 'cases' && (
          <section className="min-w-0">
            <div className="mb-5 flex min-w-0 flex-col gap-3 lg:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search cases..."
                  className="h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-11 shrink-0 rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500 dark:border-slate-800 dark:bg-slate-900"
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                    <tr>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Case
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        User
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Status
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Date
                      </th>
                      <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredCases.map((item) => (
                      <tr
                        key={item._id}
                        className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-5 py-4">
                          <div className="min-w-0">
                            <p className="max-w-[300px] truncate text-sm font-medium">
                              {item.incidentType || item.title || 'Case'}
                            </p>

                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {item.caseId}
                            </p>
                            <Priority item={item} />
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              {item.user?.profilePicture ? (
                                <img
                                  src={item.user.profilePicture}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <UserRound className="h-4 w-4 text-slate-400" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-[180px] truncate text-sm">
                                {item.user?.name || 'Unknown User'}
                              </p>

                              <p className="max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400">
                                {item.user?.email || '—'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                              statusClasses[normalizeStatus(item.status)] ||
                              'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {formatStatus(item.status)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                          {formatDate(item.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCase(item)}
                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredCases.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          No cases found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Users */}
        {activeSection === 'users' && (
          <section className="min-w-0">
            <div className="mb-5">
              <h2 className="text-xl font-semibold">User Management</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Registered CyberSense users.
              </p>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                    <tr>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        User
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Role
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Joined
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {users.map((user) => (
                      <tr key={user._id}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                              {user.profilePicture ? (
                                <img
                                  src={user.profilePicture}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <UserRound className="h-4 w-4" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-[250px] truncate text-sm font-medium">
                                {user.name || 'Unnamed User'}
                              </p>

                              <p className="max-w-[300px] truncate text-xs text-slate-500 dark:text-slate-400">
                                {user.email || '—'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {user.role || 'user'}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-2">
                            <CalendarDays className="h-4 w-4" />
                            {formatDate(user.createdAt)}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {users.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Case modal */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0">
                <p className="break-all text-xs font-medium uppercase tracking-wide text-blue-600 dark:text-blue-400">
                  {selectedCase.caseId}
                </p>

                <h2 className="mt-1 truncate text-xl font-semibold">
                  {selectedCase.incidentType || selectedCase.title || 'Case'}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                className="ml-4 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Status
                  </p>

                  <p className="mt-2 text-sm font-semibold">
                    {formatStatus(selectedCase.status)}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Created
                  </p>

                  <p className="mt-2 text-sm font-semibold">
                    {formatDate(selectedCase.createdAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Reported By</p>

                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="font-medium">
                    {selectedCase.user?.name || 'Unknown User'}
                  </p>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {selectedCase.user?.email || 'No email available'}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Description</p>

                <div className="rounded-xl border border-slate-200 p-4 break-words whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  {selectedCase.description || 'No description available.'}
                </div>
              </div>

              <CaseFacts item={selectedCase} />
              <div>
                <p className="mb-3 text-sm font-semibold">Update Status</p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CASE_STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={updatingCase || formatStatus(selectedCase.status) === status}
                      onClick={() => handleStatusUpdate(status)}
                      className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                        formatStatus(selectedCase.status) === status
                          ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800'
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <span className="flex items-center justify-between gap-3">
                        {status}

                        {formatStatus(selectedCase.status) === status && (
                          <CheckCircle className="h-4 w-4" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>

                {updatingCase && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating case...
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;