import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardCheck, RefreshCw, Search } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { CaseFacts } from '../components/CaseReceipt';
import { caseMessage, trackComplaint, type Complaint } from '../services/complaints';

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function CaseStatusPanel({ reference, refresh }: { reference: string; refresh: number }) {
  const [item, setItem] = useState<Complaint | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let active = false;
    let timer: number | undefined;
    async function check() {
      if (active || signal.aborted) return;
      active = true;
      window.clearTimeout(timer);
      setChecking(true);
      setError('');
      try {
        const data = await trackComplaint(reference, signal);
        if (!signal.aborted) {
          setItem(data);
          timer = window.setTimeout(refreshVisible, 30000);
        }
      } catch (err) {
        if (!signal.aborted) {
          setItem(null);
          setError(caseMessage(err, 'Could not confirm the current status. Try again.'));
        }
      } finally {
        active = false;
        if (!signal.aborted) setChecking(false);
      }
    }
    function refreshVisible() {
      if (!document.hidden) void check();
    }
    void check();
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [reference, refresh]);

  if (error) return <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-red-700 dark:text-red-300">{error}</p>;
  if (!item) return <p role="status" className="text-slate-400">Checking your case…</p>;
  return (
    <section aria-label="Tracked case" className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 sm:p-6 space-y-5 text-slate-100">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{item.incidentType}</h2>
          <code className="text-sm text-blue-700 dark:text-blue-300 break-all select-all">{item.caseId}</code>
        </div>
        <span role="status" className="rounded-full px-3 py-1 bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold text-sm">
          {item.status}
        </span>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm text-slate-300">{item.description}</p>
      <CaseFacts item={item} />
      <div className="pt-4 border-t border-white/10">
        <h3 className="font-semibold">Status history</h3>
        <p className="text-sm text-slate-400 mt-1">Filed {formatDate(item.createdAt)}</p>
        {item.statusHistory?.length ? (
          <ol className="mt-4 ml-1 border-l border-slate-700 space-y-4">
            {[...item.statusHistory].reverse().map((event, index) => (
              <li key={event.changedAt + index} className="pl-5 relative flex flex-wrap gap-2 justify-between items-center text-sm">
                <span className={'absolute -left-1.5 h-3 w-3 rounded-full ' + (index === 0 ? 'bg-blue-400' : 'bg-slate-600')} />
                <span>{event.status}</span>
                <time dateTime={event.changedAt} className="text-slate-400">{formatDate(event.changedAt)}</time>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-slate-400 mt-3">No earlier status changes were recorded.</p>}
      </div>
      <p className="flex items-center gap-2 text-xs text-slate-400">
        <RefreshCw className={'w-4 h-4 ' + (checking ? 'animate-spin' : '')} />
        {checking ? 'Checking status…' : 'Checks every 30 seconds while this tab is visible.'}
      </p>
    </section>
  );
}

export default function TrackerPage() {
  const [params, setParams] = useSearchParams();
  const reference = params.get('case')?.trim().toUpperCase() || '';
  const [value, setValue] = useState(reference);
  const [refresh, setRefresh] = useState(0);
  const valid = /^(CY-)?([A-F0-9]{8}|[A-F0-9]{24})$/.test(reference);
  useEffect(() => { setValue(reference); }, [reference]);

  return (
    <PageContainer className="max-w-3xl py-8 md:py-12 space-y-6">
      <div className="text-center space-y-3">
        <ClipboardCheck className="mx-auto h-11 w-11 text-blue-400" />
        <h1 className="text-3xl font-bold text-white">Case Tracker</h1>
        <p className="text-sm text-slate-400">Use the case ID from your receipt or
          {' '}<Link to="/cases" className="text-blue-700 dark:text-blue-300 underline">My cases</Link>.</p>
      </div>
      <form className="p-5 rounded-2xl border border-white/10 bg-slate-950/80" onSubmit={event => {
        event.preventDefault();
        const key = value.trim().toUpperCase();
        if (!key) return;
        if (reference === key) setRefresh(n => n + 1);
        else setParams({ case: key });
      }}>
        <label htmlFor="case-id" className="block text-sm text-slate-300 mb-2">Case ID</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="case-id" required maxLength={40} autoComplete="off" value={value}
            onChange={event => setValue(event.target.value)}
            className="w-full min-w-0 flex-1 border border-slate-700 bg-slate-900 rounded-lg px-3 h-11 py-2 font-mono text-sm text-white focus:ring-2 focus:ring-blue-500"
            placeholder="Paste your CY- reference" />
          <Button type="submit" disabled={!value.trim()} className="h-11">
            <Search className="h-4 w-4" />{reference && value.trim().toUpperCase() === reference ? 'Refresh status' : 'Track case'}
          </Button>
        </div>
      </form>
      {reference && (valid
        ? <CaseStatusPanel key={reference} reference={reference} refresh={refresh} />
        : <p role="alert" className="text-red-700 dark:text-red-300">Copy a valid case ID from Cases.</p>)}
    </PageContainer>
  );
}
