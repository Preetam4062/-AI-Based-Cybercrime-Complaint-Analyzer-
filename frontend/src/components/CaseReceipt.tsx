import { useEffect, useId, useRef, useState } from 'react';
import CaseDetails from './CaseDetails';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, Copy, FileClock } from 'lucide-react';
import { trackerLink, type Complaint, type ComplaintDraft } from '../services/complaints';

export function CaseFacts({ item }: { item: Partial<ComplaintDraft> }) {
  if (!item.platform && item.loss == null && !item.evidenceCount && !item.analysis) return null;
  return (
    <div className="space-y-4">
      <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
        {item.platform && <div className="min-w-0"><dt className="text-xs text-slate-400">Platform</dt>
          <dd className="break-words">{item.platform}</dd></div>}
        {item.loss != null && <div><dt className="text-xs text-slate-400">Reported loss</dt>
          <dd>₹{item.loss.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</dd></div>}
        {!item.evidence?.length && !!item.evidenceCount && <div><dt className="text-xs text-slate-400">Evidence kept by reporter</dt>
          <dd>{item.evidenceCount} {item.evidenceCount === 1 ? 'file' : 'files'}</dd></div>}
      </dl>
      <CaseDetails item={item} />
    </div>
  );
}

function ReceiptPriority({ analysis, id }: { analysis: Complaint['analysis']; id: string }) {
  const score = analysis?.score;
  if (analysis?.state !== 'scored' || typeof score !== 'number' || !Number.isFinite(score)
    || score < 0 || score > 100 || !analysis.risk) {
    const review = analysis?.state === 'review';
    return (
      <section aria-label="Case priority" className="rounded-xl border border-amber-500/35 p-4 sm:p-5">
        <div id={id} className="flex items-start gap-3">
          <FileClock aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-amber-700 dark:text-amber-300" />
          <div>
            <h3 className="text-lg font-semibold">Priority pending</h3>
            <p className="mt-1 text-sm leading-relaxed">
              {review && analysis.explanation ? analysis.explanation : 'An AI priority score is unavailable for this report.'}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {review && analysis.action ? analysis.action : 'Use Track case to check the status of this report.'}
            </p>
          </div>
        </div>
      </section>
    );
  }

  // The API supplies both the score and the priority level. Only the colour is a UI choice.
  const accent = analysis.risk === 'Critical' ? 'text-rose-700 dark:text-rose-400'
    : analysis.risk === 'High' ? 'text-orange-700 dark:text-orange-400'
      : analysis.risk === 'Moderate' ? 'text-amber-700 dark:text-amber-300'
        : 'text-blue-700 dark:text-blue-400';
  return (
    <section aria-label="Case priority" className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 sm:p-5">
      <div id={id} className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 sm:gap-x-6">
        <span className="relative grid h-20 w-20 shrink-0 place-items-center sm:row-span-2 sm:h-28 sm:w-28">
          <svg viewBox="0 0 100 100" fill="none" strokeWidth="7" aria-hidden="true"
            className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="50" cy="50" r="45" stroke="currentColor" className="text-slate-500/25" />
            <circle cx="50" cy="50" r="45" stroke="currentColor" className={accent} pathLength="100"
              strokeDasharray={score + ' 100'} strokeLinecap={score === 0 ? 'butt' : 'round'} />
          </svg>
          <span className="text-xl font-semibold tabular-nums tracking-tight sm:text-3xl">
            <span className="sr-only">AI review priority score </span>{score}%
          </span>
        </span>
        <div className="sm:self-end">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {analysis.basis === 'description' ? 'Description only' :
              analysis.basis === 'partial' ? 'Partial evidence' :
                analysis.basis === 'combined' ? 'Description + evidence' : 'AI assessment'}
          </p>
          <h3 className={'mt-1 text-lg font-semibold leading-tight sm:text-2xl ' + accent}>{analysis.risk} priority</h3>
        </div>
        <p className="col-span-2 text-sm leading-relaxed text-slate-300 sm:col-span-1 sm:self-start">
          {analysis.basis === 'description' && <span className="block mb-1 font-medium text-amber-800 dark:text-amber-300">
            No attachment contributed to this score. The files need human review.
          </span>}
          {analysis.basis === 'partial' && <span className="block mb-1 font-medium text-amber-800 dark:text-amber-300">
            Only the readable evidence contributed. A person should check the remaining files or pages.
          </span>}
          This experimental AI score estimates review urgency. It cannot verify evidence or predict the likelihood of fraud.
        </p>
      </div>
      {analysis.category && analysis.state === 'scored' && <div className="mt-4 space-y-2 text-sm leading-relaxed">
        <p className="font-medium">Possible incidents · {analysis.category}</p>
        <p>{analysis.action}</p>
      </div>}
      {analysis.explanation && (
        <details className="group mt-4 border-t border-slate-700 pt-3 text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium text-blue-700 dark:text-blue-300">
            How this was scored
            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-180" />
          </summary>
          <p className="mt-2 leading-relaxed text-slate-300">{analysis.explanation}</p>
        </details>
      )}
    </section>
  );
}

export default function CaseReceipt({ item, onReset }: { item: Complaint; onReset: () => void }) {
  const [copyState, setCopyState] = useState('Copy ID');
  const heading = useRef<HTMLHeadingElement>(null);
  const priorityId = useId();
  // Render the analysis once, above the case reference and attachments.
  const { analysis, ...facts } = item;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [item.caseId]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(item.caseId);
      setCopyState('Copied');
    } catch {
      setCopyState('Select the ID to copy it');
    }
  };
  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 ref={heading} tabIndex={-1} aria-describedby={priorityId}
          className="flex items-center gap-2 text-xl font-semibold outline-none">
          <CheckCircle2 aria-hidden="true" className="h-6 w-6 text-emerald-600 dark:text-emerald-400" /> Complaint saved
        </h2>
        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-300">{item.status}</span>
      </div>
      <ReceiptPriority analysis={analysis} id={priorityId} />
      <div className="rounded-xl bg-blue-500/10 border border-blue-500/20 p-4">
        <p className="text-xs text-blue-700 dark:text-blue-300 font-medium">Case ID</p>
        <div className="flex flex-wrap gap-3 justify-between items-center mt-1">
          <code className="break-all text-xs font-semibold select-all sm:text-base" data-testid="case-reference">{item.caseId}</code>
          <button type="button" onClick={copy} className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300 hover:underline">
            <Copy className="h-4 w-4" />{copyState}
          </button>
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">{item.incidentType}</h3>
        <CaseFacts item={facts} />
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-medium">
        <Link className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white hover:bg-blue-500" to={trackerLink(item.caseId)}>
          Track case <ArrowRight className="w-4 h-4" />
        </Link>
        <Link className="text-blue-700 dark:text-blue-300 hover:underline" to="/cases">View my cases</Link>
        <button type="button" onClick={onReset} className="text-slate-300 hover:underline sm:ml-auto">New complaint</button>
      </div>
    </section>
  );
}
