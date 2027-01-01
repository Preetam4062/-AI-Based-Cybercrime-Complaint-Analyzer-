import React, {
  useState,
  useEffect,
  useMemo,
  useContext,
  useCallback,
} from 'react';

import { PageContainer } from '@/components/layout/PageContainer';
import { ToastContext } from '../context/ToastContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import api from '../services/api';

/* =============================================================
   TYPES
============================================================= */

import { Link } from 'react-router-dom';
import { Priority } from '../components/CaseDetails';
import { CaseFacts } from '../components/CaseReceipt';
import { CASE_STATUSES as STATUS_TYPES, caseMessage, trackerLink, type Complaint } from '../services/complaints';

/* =============================================================
   COLORS
============================================================= */

const STATUS_COLOR: Record<string, string> = {
  Pending:
    'text-slate-400 bg-slate-500/10 border-slate-500/20',

  'Under Review':
    'text-orange-400 bg-orange-500/10 border-orange-500/20',

  Investigating:
    'text-blue-400 bg-blue-500/10 border-blue-500/20',

  Resolved:
    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

/* =============================================================
   FILTER OPTIONS
============================================================= */

const INCIDENT_TYPES = [
  'Phishing',
  'Malware',
  'Data Breach',
  'Account Hack',
  'Financial Fraud',
  'Harassment',
  'Identity Theft',
  'Other',
];

/* =============================================================
   CASES PAGE
============================================================= */

export default function CasesPage() {
  const { showToast } = useContext(ToastContext);

  const [cases, setCases] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [sortCol, setSortCol] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);

  const [selectedCase, setSelectedCase] =
    useState<Complaint | null>(null);

  /* =========================================================
     LOAD CASES
  ========================================================= */

  const loadCases = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await api.get('/complaints', { timeout: 12000 });
      const complaints: Complaint[] = response.data?.data;
      if (!Array.isArray(complaints) || complaints.some(item => !item.caseId)) {
        throw new Error('Invalid cases response');
      }
      setCases(complaints);
      setSelectedCase(old => old ? complaints.find(c => c._id === old._id) ?? null : null);
    } catch (error) {
      setCases([]);
      setSelectedCase(null);
      setLoadError(caseMessage(error, 'Could not load cases. Use Refresh to try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCases();
    const onVisible = () => { if (!document.hidden) void loadCases(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadCases]);

  const formatDate = (date: string) => {
    if (!date) {
      return '—';
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return '—';
    }

    return parsedDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  /* =========================================================
     SEARCH + FILTER + SORT
  ========================================================= */

  const filtered = useMemo(() => {
    const result = cases.filter((item) => {
      const query = search.trim().toLowerCase();

      const caseId = item.caseId.toLowerCase();
      const type = String(
        item.incidentType || ''
      ).toLowerCase();

      const description = String(
        item.description || ''
      ).toLowerCase();

      const status = String(
        item.status || ''
      ).toLowerCase();

      const matchesSearch =
        !query ||
        caseId.includes(query) ||
        ('cy-' + item._id.slice(-8).toLowerCase()) === query ||
        type.includes(query) ||
        description.includes(query) ||
        status.includes(query);

      const matchesType =
        !filterType ||
        item.incidentType === filterType;

      const matchesStatus =
        !filterStatus ||
        item.status === filterStatus;

      return (
        matchesSearch &&
        matchesType &&
        matchesStatus
      );
    });

    result.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (sortCol) {
        case 'id':
          valueA = a.caseId.toLowerCase();
          valueB = b.caseId.toLowerCase();
          break;

        case 'type':
          valueA = String(
            a.incidentType || ''
          ).toLowerCase();

          valueB = String(
            b.incidentType || ''
          ).toLowerCase();
          break;

        case 'status':
          valueA = String(
            a.status || ''
          ).toLowerCase();

          valueB = String(
            b.status || ''
          ).toLowerCase();
          break;

        case 'date':
        default:
          valueA =
            new Date(a.createdAt).getTime() || 0;

          valueB =
            new Date(b.createdAt).getTime() || 0;

          break;
      }

      if (valueA === valueB) {
        return 0;
      }

      const comparison =
        valueA < valueB ? -1 : 1;

      return sortAsc
        ? comparison
        : -comparison;
    });

    return result;
  }, [
    cases,
    search,
    filterType,
    filterStatus,
    sortCol,
    sortAsc,
  ]);

  /* =========================================================
     SORT
  ========================================================= */

  const handleSort = (column: string) => {
    if (sortCol === column) {
      setSortAsc((current) => !current);
    } else {
      setSortCol(column);
      setSortAsc(true);
    }
  };

  /* =========================================================
     CSV
  ========================================================= */

  const escapeCSV = (value: unknown) => {
    const text = String(value ?? '');

    if (
      text.includes(',') ||
      text.includes('"') ||
      text.includes('\n')
    ) {
      return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
  };

  const exportCSV = () => {
    if (filtered.length === 0) {
      showToast(
        'No case records available to export',
        'error'
      );
      return;
    }

    const header = [
      'Case ID',
      'Incident Type',
      'Status',
      'Date Filed',
      'Description',
    ];

    const rows = filtered.map((item) => [
      item.caseId,
      item.incidentType,
      item.status,
      formatDate(item.createdAt),
      item.description,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row.map(escapeCSV).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = 'cybersense_cases.csv';

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    showToast(
      `${filtered.length} case records exported successfully`,
      'success'
    );
  };

  /* =========================================================
     CLEAR FILTERS
  ========================================================= */

  const clearFilters = () => {
    setSearch('');
    setFilterType('');
    setFilterStatus('');
  };

  /* =========================================================
     VIEW CASE
  ========================================================= */

  const handleViewCase = (
    complaint: Complaint
  ) => {
    setSelectedCase(complaint);
  };

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(filterType) ||
    Boolean(filterStatus);

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <PageContainer className="p-4 md:p-6">

      <div className="max-w-[1450px] mx-auto space-y-5">

        {/* =====================================================
            HEADER
        ====================================================== */}

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">

          <div>

            <div className="flex items-center gap-3 mb-1.5">

              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                Case Files Database
              </h2>

              <span className="px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-wider">
                {cases.length} Records
              </span>

            </div>

            <p className="text-sm text-slate-400">
              Search, filter, and track your reported security incidents.
            </p>

          </div>

          <div className="flex flex-col sm:flex-row gap-2">

            <Button
              type="button"
              variant="outline"
              onClick={loadCases}
              disabled={loading}
              className="h-10 w-full sm:w-auto px-4 text-slate-300 border-white/10 bg-slate-900/50 hover:bg-white/5 rounded-lg text-sm font-semibold"
            >
              {loading ? 'Loading...' : 'Refresh'}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={exportCSV}
              disabled={filtered.length === 0}
              className="h-10 w-full sm:w-auto px-4 text-blue-400 border-blue-500/25 bg-blue-500/5 hover:bg-blue-500/10 hover:text-blue-700 dark:text-blue-300 rounded-lg text-sm font-semibold disabled:opacity-40"
            >
              <span className="mr-2 text-base leading-none">
                ↓
              </span>

              Export CSV
            </Button>

          </div>

        </div>

        {/* =====================================================
            MAIN CARD
        ====================================================== */}

        <Card className="border-white/10 bg-slate-950/70 backdrop-blur-xl shadow-xl rounded-xl overflow-hidden">

          <CardContent className="p-4 md:p-5">

            {/* =================================================
                SEARCH + FILTERS
            ================================================== */}

            <div className="flex flex-col xl:flex-row gap-3">

              <div className="relative flex-1">

                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">
                  ⌕
                </span>

                <Input
                  type="text"
                  placeholder="Search by Case ID, type, description, or status..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  className="h-10 pl-9 bg-slate-900/70 border-white/10 text-sm text-white placeholder:text-slate-500 rounded-lg focus-visible:ring-blue-500/50"
                />

              </div>

              {/* Incident Type */}

              <select
                value={filterType}
                onChange={(event) =>
                  setFilterType(event.target.value)
                }
                className="h-10 rounded-lg border border-white/10 bg-slate-900/70 px-3 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-colors xl:w-48"
              >

                <option
                  value=""
                  className="bg-slate-900"
                >
                  All Incident Types
                </option>

                {INCIDENT_TYPES.map((type) => (
                  <option
                    key={type}
                    value={type}
                    className="bg-slate-900"
                  >
                    {type}
                  </option>
                ))}

              </select>

              {/* Status */}

              <select
                value={filterStatus}
                onChange={(event) =>
                  setFilterStatus(event.target.value)
                }
                className="h-10 rounded-lg border border-white/10 bg-slate-900/70 px-3 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-colors xl:w-48"
              >

                <option
                  value=""
                  className="bg-slate-900"
                >
                  All Statuses
                </option>

                {STATUS_TYPES.map((status) => (
                  <option
                    key={status}
                    value={status}
                    className="bg-slate-900"
                  >
                    {status}
                  </option>
                ))}

              </select>

              {/* Clear */}

              {hasFilters && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                  className="h-10 px-4 rounded-lg border-white/10 bg-slate-900/50 text-slate-400 hover:text-white hover:bg-white/5 text-sm"
                >
                  Clear
                </Button>
              )}

            </div>

            {/* =================================================
                RESULTS SUMMARY
            ================================================== */}

            <div className="flex items-center justify-between mt-4 mb-3 px-1">

              <p className="text-xs text-slate-500">

                Showing{' '}

                <span className="text-slate-300 font-semibold">
                  {filtered.length}
                </span>{' '}

                of{' '}

                <span className="text-slate-300 font-semibold">
                  {cases.length}
                </span>{' '}

                cases

              </p>

              {hasFilters && (
                <span className="text-xs text-blue-400">
                  Filters active
                </span>
              )}

            </div>

            {/* =================================================
                LOADING
            ================================================== */}

            {loadError ? (
              <p role="alert" className="p-5 text-red-700 dark:text-red-300">{loadError}</p>
            ) : loading ? (

              <div className="py-16 text-center">

                <div className="w-8 h-8 mx-auto border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />

                <p className="text-sm text-slate-400 mt-4">
                  Loading your cases...
                </p>

              </div>

            ) : (

              /* =================================================
                 TABLE
              ================================================== */

              <div className="overflow-x-auto rounded-lg border border-white/10">

                <table className="w-full min-w-[750px] text-left text-sm">

                  <thead className="bg-white/[0.035] border-b border-white/10">

                    <tr>

                      <SortableHeader
                        label="Case ID"
                        col="id"
                        sortCol={sortCol}
                        sortAsc={sortAsc}
                        onSort={handleSort}
                      />

                      <SortableHeader
                        label="Type"
                        col="type"
                        sortCol={sortCol}
                        sortAsc={sortAsc}
                        onSort={handleSort}
                      />

                      <SortableHeader
                        label="Status"
                        col="status"
                        sortCol={sortCol}
                        sortAsc={sortAsc}
                        onSort={handleSort}
                      />

                      <SortableHeader
                        label="Date Filed"
                        col="date"
                        sortCol={sortCol}
                        sortAsc={sortAsc}
                        onSort={handleSort}
                      />

                      <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Action
                      </th>

                    </tr>

                  </thead>

                  <tbody className="divide-y divide-white/[0.07]">

                    {filtered.length === 0 ? (

                      <tr>

                        <td
                          colSpan={5}
                          className="py-14 text-center"
                        >

                          <div className="flex flex-col items-center">

                            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">

                              <span className="text-lg text-slate-500">
                                —
                              </span>

                            </div>

                            <p className="text-sm font-semibold text-slate-300">

                              {cases.length === 0
                                ? 'No cases submitted yet'
                                : 'No cases found'}

                            </p>

                            <p className="text-xs text-slate-500 mt-1">

                              {cases.length === 0
                                ? 'Your submitted security complaints will appear here.'
                                : 'Try changing your search or filters.'}

                            </p>

                            {hasFilters && (
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={clearFilters}
                                className="mt-3 text-xs text-blue-400 hover:text-blue-700 dark:text-blue-300"
                              >
                                Clear filters
                              </Button>
                            )}

                          </div>

                        </td>

                      </tr>

                    ) : (

                      filtered.map((item) => (

                        <tr
                          key={item._id}
                          className="group hover:bg-white/[0.025] transition-colors"
                        >

                          {/* Case ID */}

                          <td className="px-4 py-3.5">

                            <Link to={trackerLink(item.caseId)}
                              className="font-mono text-xs font-semibold text-blue-400 hover:underline"
                              aria-label={'Track ' + item.caseId}>
                              {item.caseId}
                            </Link>
                            <div className="mt-1"><Priority item={item} /></div>
                          </td>

                          {/* Type */}

                          <td className="px-4 py-3.5">

                            <span className="font-medium text-slate-200">
                              {item.incidentType}
                            </span>

                          </td>

                          {/* Status */}

                          <td className="px-4 py-3.5">

                            <span
                              className={cn(
                                'inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider border',
                                STATUS_COLOR[item.status] ||
                                  'text-slate-400 bg-slate-500/10 border-slate-500/20'
                              )}
                            >
                              {item.status || 'Pending'}
                            </span>

                          </td>

                          {/* Date */}

                          <td className="px-4 py-3.5 text-slate-400 text-sm">
                            {formatDate(item.createdAt)}
                          </td>

                          {/* Action */}

                          <td className="px-4 py-3.5 text-center">

                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() =>
                                handleViewCase(item)
                              }
                              className="h-8 px-3 rounded-md text-xs font-medium text-slate-400 hover:text-blue-400 hover:bg-blue-500/10"
                            >

                              <span className="mr-1.5">
                                →
                              </span>

                              View

                            </Button>

                          </td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

            )}

            {/* =================================================
                FOOTER
            ================================================== */}

            {!loading &&
              filtered.length > 0 && (

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-4 px-1">

                  <p className="text-[11px] text-slate-500">
                    Click a column heading to sort the records.
                  </p>

                  <p className="text-[11px] text-slate-500">
                    CyberSense Case Management
                  </p>

                </div>

              )}

          </CardContent>

        </Card>

      </div>

      {/* =====================================================
          CASE DETAILS MODAL
      ====================================================== */}

      {selectedCase && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setSelectedCase(null)}
        >

          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-slate-950 shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* Header */}

            <div className="flex items-center justify-between gap-4 p-5 border-b border-white/10">

              <div>

                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Case Details
                </p>

                <h3 className="text-base font-bold text-white mt-1 break-all">
                  {selectedCase.caseId}
                </h3>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedCase(null)
                }
                className="w-8 h-8 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors"
                aria-label="Close case details"
              >
                ×
              </button>

            </div>

            {/* Content */}

            <div className="p-5 space-y-5">

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                <div>

                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    Incident Type
                  </p>

                  <p className="mt-1.5 text-sm font-medium text-slate-200">
                    {selectedCase.incidentType}
                  </p>

                </div>

                <div>

                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    Status
                  </p>

                  <span
                    className={cn(
                      'inline-flex mt-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider border',
                      STATUS_COLOR[
                        selectedCase.status
                      ] ||
                        'text-slate-400 bg-slate-500/10 border-slate-500/20'
                    )}
                  >
                    {selectedCase.status}
                  </span>

                </div>

                <div>

                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    Date Filed
                  </p>

                  <p className="mt-1.5 text-sm text-slate-300">
                    {formatDate(
                      selectedCase.createdAt
                    )}
                  </p>

                </div>

              </div>

              {/* Description */}

              <div>

                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  Complaint Description
                </p>

                <div className="mt-2 p-4 rounded-lg border border-white/10 bg-slate-900/60">

                  <p className="text-sm text-slate-300 leading-6 whitespace-pre-wrap break-words">
                    {selectedCase.description}
                  </p>

                </div>

              </div>

              <CaseFacts item={selectedCase} />
              {/* Status information */}

              <div className="p-4 rounded-lg border border-blue-500/10 bg-blue-500/5">

                <p className="text-xs font-semibold text-blue-400">
                  Status Information
                </p>

                <p className="text-xs text-slate-500 mt-1.5 leading-5">
                  Case status is managed by CyberSense administrators.
                  You can view the current status here, but you cannot
                  change it.
                </p>

              </div>

            </div>

            {/* Footer */}

            <div className="flex justify-end items-center gap-5 p-5 border-t border-white/10">
              <Link to={trackerLink(selectedCase.caseId)} className="text-sm text-blue-700 dark:text-blue-300 hover:underline">
                Track case
              </Link>

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setSelectedCase(null)
                }
                className="h-9 px-4 text-sm border-white/10 bg-slate-900/50 text-slate-300 hover:bg-white/5"
              >
                Close
              </Button>

            </div>

          </div>

        </div>

      )}

    </PageContainer>
  );
}

/* =============================================================
   SORTABLE TABLE HEADER
============================================================= */

function SortableHeader({
  label,
  col,
  sortCol,
  sortAsc,
  onSort,
}: {
  label: string;
  col: string;
  sortCol: string;
  sortAsc: boolean;
  onSort: (column: string) => void;
}) {
  const active = sortCol === col;

  return (
    <th
      onClick={() => onSort(col)}
      className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer select-none hover:text-slate-200 transition-colors"
    >

      <div className="flex items-center gap-1.5">

        <span>
          {label}
        </span>

        <span
          className={cn(
            'text-[10px] transition-colors',
            active
              ? 'text-blue-400'
              : 'text-slate-600'
          )}
        >
          {active
            ? sortAsc
              ? '↑'
              : '↓'
            : '↕'}
        </span>

      </div>

    </th>
  );
}