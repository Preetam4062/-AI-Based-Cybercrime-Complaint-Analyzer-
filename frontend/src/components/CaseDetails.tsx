import { useState } from 'react';
import { Download, Paperclip } from 'lucide-react';
import { downloadEvidence, type CaseInfo, type EvidenceCheck } from '../services/complaints';
import { fileSize } from '../services/evidence';

const notices = {
  matched: 'Text appears related',
  uncertain: 'Connection unclear. Needs human review.',
  unreadable: 'No reliable text. Needs visual review.',
  limited: 'Text could not be used for scoring.',
  unchecked: 'Comparison unavailable. Needs human review.',
};

export function EvidenceStatus({ file }: { file: EvidenceCheck }) {
  if (!file.assessment) return <span>{file.readable ? 'Text extracted' : 'Needs visual review'}</span>;
  const skipped = file.skippedPages?.length;
  const method = file.method && { ocr: 'OCR', mixed: 'PDF + OCR', pdf: 'PDF text', text: 'Text' }[file.method];
  return <span className={file.assessment === 'matched' && !skipped
    ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}>
    {method && method + ' · '}{notices[file.assessment]}
    {!!skipped && <span className="block">Check PDF pages {file.skippedPages?.join(', ')} manually.</span>}
  </span>;
}

export function Priority({ item }: { item: CaseInfo }) {
  const result = item.analysis;
  if (!result?.state) return null;
  if (result.state === 'review' || result.score == null) {
    return <span className="inline-flex text-xs font-medium text-slate-400">Needs human review</span>;
  }
  const color = result.score >= 80 ? 'text-red-700 dark:text-red-300 bg-red-500/10'
    : result.score >= 60 ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10'
      : 'text-blue-700 dark:text-blue-300 bg-blue-500/10';
  return <span className={'inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold ' + color}>
    {result.score}% · {result.risk} priority
    {result.basis === 'description' ? ' · Description only' : result.basis === 'partial' ? ' · Partial evidence' : ''}
  </span>;
}

export default function CaseDetails({ item }: { item: CaseInfo }) {
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const { evidence, analysis, _id } = item;

  const download = async (file: NonNullable<CaseInfo['evidence']>[number]) => {
    if (!_id || downloading) return;
    setError('');
    setDownloading(file._id);
    try {
      const data = await downloadEvidence(_id, file._id);
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'evidence-' + file._id + '.' + file.name.split('.').pop()?.toLowerCase();
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setError('Could not download this file. Check your session or ask an administrator to review it.');
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="space-y-4 text-sm">
      {analysis?.state ? (
        <section className="rounded-xl border border-blue-500/20 p-4 space-y-2" aria-label="Case priority">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <h3 className="font-semibold">{analysis.state === 'scored' ? 'AI-assisted criticality' : 'Priority pending'}</h3>
            <Priority item={item} />
          </div>
          {analysis.score != null && <div className="h-1.5 w-full rounded-full bg-slate-500/20 overflow-hidden">
            <div className={analysis.score >= 80 ? 'bg-red-500 h-full' : 'bg-blue-500 h-full'} style={{ width: analysis.score + '%' }} />
          </div>}
          <p className="leading-relaxed">{analysis.explanation}</p>
          <p className="text-xs leading-5 text-slate-400">{analysis.state === 'scored'
            ? 'Experimental priority score based on local MiniLM text matching and preset points. It cannot verify proof or predict the probability of a crime.'
            : analysis.action}</p>
        </section>
      ) : analysis?.category && (
        <p>Previous keyword assessment · {analysis.category} · {analysis.risk}</p>
      )}
      {!!evidence?.length && (
        <section aria-label="Saved evidence" className="space-y-2">
          <h3 className="font-semibold">Saved evidence ({evidence.length})</h3>
          {evidence.map(file => (
            <div key={file._id} className="flex items-center gap-3 border rounded-lg border-slate-700 p-3">
              <Paperclip className="w-4 h-4 shrink-0 text-slate-400" />
              <div className="flex-1 min-w-0">
                <p className="break-all">{file.name}</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">{fileSize(file.size)} · <EvidenceStatus file={file} /></p>
              </div>
              <button className="p-2 text-blue-700 dark:text-blue-300 hover:underline flex items-center gap-2"
                type="button" aria-label={'Download ' + file.name} disabled={!!downloading} onClick={() => download(file)}>
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{downloading === file._id ? 'Saving…' : 'Download'}</span>
              </button>
            </div>
          ))}
          <p className="text-xs text-slate-400">These are original uploads. Scan downloaded files before opening them.</p>
          {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
        </section>
      )}
    </div>
  );
}
