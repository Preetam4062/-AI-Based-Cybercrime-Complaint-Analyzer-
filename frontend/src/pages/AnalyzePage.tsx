import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileUp, Link2, Mail, ScanSearch, Loader2, ShieldCheck } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import api from '../services/api';
import { checkEvidence, fileSize } from '../services/evidence';
import { caseMessage } from '../services/complaints';

const modes = [
  ['Message', Mail], ['URL', Link2], ['File', FileUp]
] as const;
type Mode = typeof modes[number][0];
type Result = {
  state: 'scored' | 'review' | 'url';
  score?: number; risk?: string; category?: string;
  explanation: string; action: string; note?: string;
};

// Parse the address locally. Do not fetch, resolve, render as a link or follow redirects.
function inspectUrl(value: string): Result | null {
  if (!/^https?:\/\//i.test(value) || /[\s\\]/.test(value)) return null;
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  const flags: string[] = [];
  if (url.protocol === 'http:') flags.push('The address uses plain HTTP.');
  if (url.username || url.password) flags.push('The address contains embedded credentials.');
  if (/^(?:\d+\.){3}\d+$|^\[/.test(url.hostname)) flags.push('The address uses an IP instead of a domain name.');
  if (/(^|\.)xn--/.test(url.hostname)) flags.push('Check the spelling of this internationalised domain.');
  if (url.port) flags.push('The address uses a nonstandard port.');
  if (/^(?:www\.)?(?:bit\.ly|tinyurl\.com|t\.co|is\.gd|shorturl\.at)$/.test(url.hostname)) flags.push('This short link hides the final destination.');
  return {
    state: 'url', category: flags.length ? 'Check this address carefully' : 'No obvious URL warning signs',
    explanation: 'Host name is ' + url.hostname + '. ' + flags.join(' '),
    action: 'Check the host name against the official website. This check cannot establish whether the site is safe.'
  };
}

export default function AnalyzePage({ onDraft }: { onDraft: (draft: { text: string; file?: File }) => void }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('Message');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File>();
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const value = text.trim();
  const ready = mode === 'File' ? !!file : mode === 'URL' ? !!value : value.length >= 12;
  function clear() {
    setText(''); setFile(undefined); setError(''); setResult(undefined);
  }
  async function check() {
    if (!ready || busy) return;
    setError(''); setResult(undefined);
    if (mode === 'URL') {
      const info = inspectUrl(value);
      if (info) setResult(info);
      else setError('Enter a complete HTTP or HTTPS address.');
      return;
    }
    setBusy(true);
    try {
      const data = new FormData();
      if (file) {
        const issue = await checkEvidence([file]);
        if (issue) { setError(issue); return; }
        data.append('evidence', file);
      }
      const response = await api.post('/complaints/quick-check', file ? data : { text: value }, {
        timeout: 70000, headers: file ? { 'Content-Type': undefined } : {}
      });
      const output = response.data?.data;
      if (!output?.analysis?.state) throw new Error('Missing result');
      setResult({ ...output.analysis, note: output.skippedPages?.length
        ? 'PDF pages needing visual review: ' + output.skippedPages.join(', ') : undefined });
    } catch (err) {
      setError(caseMessage(err, 'Unable to complete the check. Verify your connection and try again.'));
    } finally { setBusy(false); }
  }
  function transfer() {
    // Never copy URL credentials, query strings or fragments into a report.
    let draft = value;
    if (mode === 'URL') {
      const address = new URL(value);
      draft = 'Suspicious website reported on host ' + address.hostname + '. ';
    }
    onDraft({ text: draft, file });
    navigate('/complaint-centre');
  }
  return <PageContainer className="max-w-4xl py-7 md:py-10">
    <div className="flex items-start gap-4 mb-6">
      <ScanSearch className="shrink-0 w-12 h-12 p-3 rounded-2xl bg-blue-500/10 text-blue-400" />
      <div><h1 className="text-2xl font-semibold">Analyze a threat</h1>
        <p className="mt-1 text-sm text-slate-400">Check suspicious content without registering a complaint.</p>
      </div>
    </div>
    <section className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 sm:p-7 space-y-5">
      <div className="grid grid-cols-3 rounded-xl bg-slate-900 p-1 gap-1 border border-slate-800">
        {modes.map(([name, Icon]) => <button key={name} type="button" disabled={busy} aria-pressed={mode === name}
          onClick={() => { if (mode !== name) { clear(); setMode(name); } }}
          className={cn('flex flex-col sm:flex-row items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium',
            mode === name ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-blue-400')}>
          <Icon className="h-4 w-4" />{name}
        </button>)}
      </div>
      {mode === 'File' ? <label className="block relative p-6 text-center rounded-xl border border-dashed border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500">
        <FileUp className="mx-auto mb-3 text-blue-400" />
        <span className="font-medium break-all">{file ? file.name + ' · ' + fileSize(file.size) : 'Choose a screenshot or document'}</span>
        <span className="block mt-2 text-sm text-slate-400">One JPG, PNG, PDF or TXT · Up to 3 MB · Up to 5 PDF pages</span>
        <input type="file" disabled={busy} aria-label="Choose file" accept=".jpg,.jpeg,.png,.pdf,.txt"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={e => {
            setFile(e.currentTarget.files?.[0]); setResult(undefined); setError(''); e.currentTarget.value = '';
          }} />
      </label> : <label className="block font-medium text-sm">
        {mode === 'URL' ? 'Website address' : 'Suspicious message or email'}
        <textarea className="mt-2 p-4 rounded-xl block w-full resize-y border border-slate-700 bg-slate-900 text-base font-normal focus:ring-2 focus:ring-blue-500"
          value={text} disabled={busy} rows={mode === 'URL' ? 2 : 6} maxLength={mode === 'URL' ? 2048 : 5000}
          spellCheck={false} autoComplete="off"
          placeholder={mode === 'URL' ? 'https://example.com' : 'Paste at least 12 characters. Remove passwords, codes and bank details.'}
          onChange={e => { setText(e.target.value); setError(''); setResult(undefined); }} />
      </label>}
      <p className="text-sm leading-relaxed text-slate-400">{mode === 'URL'
        ? 'Checks the address format in this browser. The site stays unopened. No reputation lookup or AI score.'
        : 'Analyze sends the content to CyberSense for a temporary text check. Remove sensitive information first. Files are checked for text only, including English and Hindi OCR.'}</p>
      {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex justify-between items-center">
        <button className="text-sm text-slate-400 hover:underline" disabled={busy} onClick={clear}>Clear</button>
        <Button className="h-11 px-6" disabled={busy || !ready} onClick={check}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
          {busy ? 'Analyzing…' : mode === 'URL' ? 'Check URL' : 'Analyze now'}
        </Button>
      </div>
    </section>
    {result && <section role="status" className="mt-5 rounded-2xl border border-slate-700 bg-slate-950 p-5 sm:p-7 space-y-3 break-words">
      <p className="text-sm text-blue-700 dark:text-blue-300">{result.state === 'url' ? 'URL structure check' : 'AI text assessment'} · No complaint filed</p>
      <h2 className="text-xl font-semibold">{result.state === 'scored'
        ? result.score + '% · ' + result.risk + ' priority' : result.category || 'Unable to score this content'}</h2>
      {result.state === 'scored' && <p className="font-medium text-sm">Possible incidents · {result.category}</p>}
      <p className="text-sm leading-relaxed">{result.explanation}</p>
      {result.note && <p className="text-sm text-amber-700 dark:text-amber-300">{result.note}</p>}
      {result.state === 'scored' && <p className="text-sm text-slate-400">This experimental score estimates review urgency. It cannot verify fraud or determine whether a file is safe.</p>}
      <div className="flex items-start gap-3 rounded-xl p-4 bg-blue-500/10 text-sm leading-relaxed">
        <ShieldCheck className="w-5 h-5 shrink-0 text-blue-400" />{result.action}
      </div>
      <p className="text-sm text-slate-400">Start a draft with {mode === 'URL' ? 'the host name only' : file ? 'the selected file' : 'this text'}. You can edit it before submitting.</p>
      <Button onClick={transfer}>Start complaint <ArrowRight className="w-4 h-4" /></Button>
    </section>}
  </PageContainer>;
}
