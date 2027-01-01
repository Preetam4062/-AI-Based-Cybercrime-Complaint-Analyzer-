import { useEffect, useRef, useState } from 'react';
import { Check, ArrowRight, Shield, ShieldAlert, UserX, CreditCard, Bug, Fingerprint,
  MessageSquareWarning, Database, Ellipsis, FileUp, Paperclip, X, ChevronLeft, Loader2 } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import CaseReceipt from '../components/CaseReceipt';
import { EvidenceStatus } from '../components/CaseDetails';
import { useComplaintSubmission } from '../hooks/useComplaintSubmission';
import { checkEvidence, fileSize } from '../services/evidence';
import { previewEvidence, caseMessage, type EvidencePreview } from '../services/complaints';

const categories = [
  ['Phishing', 'Suspicious links or messages', ShieldAlert],
  ['Account Hack', 'Unauthorised account access', UserX],
  ['Financial Fraud', 'Payment or banking scams', CreditCard],
  ['Malware', 'Harmful software', Bug],
  ['Harassment', 'Threats or cyberbullying', MessageSquareWarning],
  ['Identity Theft', 'Misuse of personal details', Fingerprint],
  ['Data Breach', 'Private data exposed', Database],
  ['Other', 'Another security incident', Ellipsis],
] as const;
const steps = ['Category', 'Details', 'Evidence', 'Review'];
const field = 'rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:ring-2 focus:ring-blue-500';
const hint = 'text-sm text-slate-400';
const label = 'block text-sm font-semibold mb-2';
const warning = 'text-sm text-red-700 dark:text-red-300';

function hasDetails(value: string) {
  const letters = value.match(/\p{L}/gu) || [];
  const words = value.toLowerCase().match(/\p{L}[\p{L}\p{M}]*/gu) || [];
  // Do not require spaces in scripts such as Chinese or Japanese.
  return letters.length >= 8 && (new Set(words).size >= 3 ||
    (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(value) &&
      new Set(letters).size >= 5));
}

export default function ComplaintCentrePage({ initial, clear }: { initial: {text: string; file?: File} | null; clear: () => void }) {
  const title = 'AI Complaint Centre';
  const [imported, setImported] = useState(!!initial);
  useEffect(() => { if (initial) clear(); }, [initial, clear]);
  const { saved, loading, error, submit, reset } = useComplaintSubmission();
  const [step, setStep] = useState(0);
  const [incidentType, setType] = useState('');
  const [platform, setPlatform] = useState('');
  const [description, setDescription] = useState(initial?.text || '');
  const [loss, setLoss] = useState('');
  const [files, setFiles] = useState<File[]>(initial?.file ? [initial.file] : []);
  const [checking, setChecking] = useState(false);
  const [fileError, setFileError] = useState('');
  const [consent, setConsent] = useState(false);
  const [preview, setPreview] = useState<EvidencePreview | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step === 3) {
      reviewTitle.current?.focus({ preventScroll: true });
      reviewTitle.current?.scrollIntoView({ block: 'start' });
    }
  }, [step]);

  const count = description.trim().length;
  const lossOk = /^\d{1,12}(?:\.\d{1,2})?$/.test(loss);
  const valid = [
    categories.some(([name]) => name === incidentType),
    /[\p{L}\p{N}]/u.test(platform) && platform.trim().length <= 200 &&
      hasDetails(description) && count >= 50 && count <= 5000 && lossOk,
    files.length >= 1 && files.length <= 5 && !checking && !fileError,
    !!preview && consent,
  ];
  const canContinue = !loading && !checking && !inspecting && valid.slice(0, step + 1).every(Boolean);
  const total = files.reduce((n, f) => n + f.size, 0);

  function goBack(index: number) {
    if (index < 0 || index >= step || loading || checking || inspecting) return;
    setConsent(false);
    setPreview(null);
    setPreviewError('');
    setStep(index);
  }

  async function addFiles(selected: File[]) {
    if (!selected.length || checking || inspecting) return;
    setFileError('');
    setPreviewError('');
    setChecking(true);
    try {
      const candidate = [...files, ...selected];
      const problem = await checkEvidence(candidate);
      if (problem) setFileError(problem);
      else setFiles(candidate);
    } catch {
      setFileError('Could not read that file. Choose another image, document or text file.');
    } finally {
      setChecking(false);
    }
  }

  function startAgain() {
    reset();
    setImported(false);
    setStep(0);
    setType('');
    setPlatform('');
    setDescription('');
    setLoss('');
    setFiles([]);
    setFileError('');
    setConsent(false);
    setPreview(null);
    setPreviewError('');
  }

  async function advance() {
    if (!canContinue) return;
    if (step === 2) {
      setInspecting(true);
      setPreviewError('');
      try {
        const result = await previewEvidence(description.trim(), files);
        setPreview(result);
        setStep(3);
      } catch (err) {
        setPreviewError(caseMessage(err, 'Could not check files. Please check the server and try again.'));
      } finally {
        setInspecting(false);
      }
      return;
    }
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    if (valid.every(Boolean)) {
      void submit({ incidentType, platform: platform.trim(), description: description.trim(), loss, files, consent });
    }
  }

  return (
    <PageContainer className="max-w-5xl py-7 md:py-10">
      <div className="mb-6 flex items-center gap-4">
        <div className="shrink-0 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-3 text-blue-400">
          <Shield className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h1>
          <p className={hint}>Your report is linked to your account. CyberSense administrators can review it.</p>
        </div>
      </div>
      {imported && !saved && <p role="status" className="mb-4 text-sm text-blue-700 dark:text-blue-300">
        Draft from Analyze. Check the imported content and add your own incident details before submitting.
      </p>}
      {saved ? <CaseReceipt item={saved} onReset={startAgain} /> : (
        <section className="rounded-2xl border border-slate-800 bg-slate-950/80 shadow-xl" aria-label="Register a complaint">
          <nav aria-label="Complaint progress" className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/50 rounded-t-2xl p-3 sm:p-5 gap-1">
            {steps.map((name, i) => (
              <button key={name} type="button" onClick={() => goBack(i)}
                disabled={i >= step || loading || checking || inspecting} aria-current={i === step ? 'step' : undefined}
                className={cn('flex flex-col sm:flex-row items-center justify-center gap-2 rounded-xl py-2 text-xs sm:text-sm font-medium',
                  i === step ? 'text-blue-700 dark:text-blue-300 bg-blue-500/10' : 'text-slate-400',
                  i < step && 'hover:bg-blue-500/10 cursor-pointer')}>
                <span className={cn('rounded-full flex items-center justify-center w-7 h-7 border',
                  i <= step ? 'bg-blue-600 border-blue-500 text-white' : 'border-slate-700')}>
                  {i < step ? <Check className="w-4 h-4" /> : i + 1}
                </span>
                {name}
              </button>
            ))}
          </nav>
          <div className="p-5 sm:p-7">
            {step === 0 && (
              <div>
                <h2 className="text-lg font-semibold text-white">What happened?</h2>
                <p className={hint}>Choose one category to continue. All fields are required.</p>
                <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                  {categories.map(([name, detail, Icon]) => (
                    <button type="button" key={name} aria-pressed={incidentType === name} onClick={() => setType(name)}
                      className={cn('p-4 sm:p-5 text-left rounded-xl border transition-colors relative',
                        incidentType === name ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-900/50 hover:border-blue-400')}>
                      <Icon className="w-6 h-6 text-blue-400 mb-3" />
                      {incidentType === name && <Check className="absolute top-4 right-4 w-5 h-5 text-blue-400" />}
                      <span className="block font-semibold text-white">{name}</span>
                      <span className="block mt-1 text-xs text-slate-400">{detail}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-white">Incident details</h2>
                  <p className={hint}>Leave out passwords, verification codes and full bank details.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="platform" className={label}>Platform or website</label>
                    <Input id="platform" required maxLength={200} value={platform} className={cn(field, 'h-11')}
                      onChange={e => setPlatform(e.target.value)} placeholder="Where did it happen?" />
                    {platform && !/[\p{L}\p{N}]/u.test(platform) && <p className={warning}>Enter a platform name.</p>}
                  </div>
                  <div>
                    <label htmlFor="loss" className={label}>Financial loss (₹)</label>
                    <Input id="loss" required inputMode="decimal" value={loss} className={cn(field, 'h-11')}
                      onChange={e => setLoss(e.target.value)} placeholder="Enter 0 if you lost no money" />
                    <p className={cn('mt-1', loss && !lossOk ? warning : hint)}>
                      {loss && !lossOk ? 'Enter a non-negative amount with up to two decimal places.' : 'Enter 0 if there was no financial loss.'}
                    </p>
                  </div>
                </div>
                <div>
                  <label htmlFor="description" className={label}>Incident description</label>
                  <textarea id="description" required minLength={50} maxLength={5000} rows={6}
                    placeholder="Describe what happened, when it happened and how it affected you."
                    value={description} onChange={e => setDescription(e.target.value)}
                    className={cn(field, 'w-full px-4 py-3 text-sm resize-y')} />
                  <p className={cn('mt-1', hint)} aria-live="polite">
                    {count >= 50 && !hasDetails(description) ? 'Describe what happened in a few different words. Avoid repeated letters or numbers.' :
                      count < 50 ? 'Enter at least 50 characters. ' + (50 - count) + ' remaining.' : count + ' / 5,000 characters'}
                  </p>
                </div>
              </div>
            )}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">Attach proof</h2>
                  <p className={hint}>Attach a screenshot, photo, PDF or message. Hide passwords, codes and sensitive details in the copy you share.</p>
                </div>
                <label className="block relative cursor-pointer text-center border border-dashed border-blue-500/60 hover:bg-blue-500/10 rounded-2xl p-6 sm:p-9 focus-within:ring-2 focus-within:ring-blue-500">
                  <input type="file" id="evidence" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    multiple disabled={checking || inspecting || files.length >= 5} required={!files.length}
                    aria-label="Attach evidence" accept=".png,.jpg,.jpeg,.txt,.pdf"
                    onChange={e => {
                      const selected = Array.from(e.currentTarget.files || []);
                      e.currentTarget.value = '';
                      void addFiles(selected);
                    }} />
                  <FileUp className="mx-auto mb-3 h-7 w-7 text-blue-400" />
                  <span className="block font-semibold text-white">{checking ? 'Checking files…' : files.length >= 5 ? 'Five files selected' : 'Choose files or drop them here'}</span>
                  <span className="block mt-2 text-sm text-slate-400">PNG, JPG, PDF or TXT · 5 files · 3 MB total</span>
                  <span className="block mt-1 text-xs text-slate-400">Images up to 12 MP · Unlocked PDFs up to 5 pages · UTF-8 text up to 64 KB</span>
                </label>
                {fileError && <div role="alert" className={warning}>{fileError}{' '}
                  {files.length > 0 && <button className="underline" onClick={() => setFileError('')}>Keep previous files</button>}</div>}
                {files.length > 0 && <div className="space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-slate-800 text-sm">
                      <Paperclip className="w-4 h-4 text-blue-400 shrink-0" />
                      <span className="flex-1 truncate">{f.name}</span>
                      <span className="text-slate-400">{fileSize(f.size)}</span>
                      <button type="button" aria-label={'Remove ' + f.name} disabled={checking || inspecting}
                        onClick={() => { setFiles(files.filter((_, j) => j !== i)); setFileError(''); setPreviewError(''); }}
                        className="p-1 text-slate-400 hover:text-red-400"><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                  <p className={hint}>{files.length} of 5 files · {fileSize(total)} of 3 MB</p>
                </div>}
                <div className="space-y-1 text-sm leading-relaxed text-slate-400">
                  <p><strong className="text-slate-200">Check files</strong> sends your description and files to the CyberSense server for a temporary check. The server saves the case and files only when you submit.</p>
                  <p>Text recognition supports English and Hindi, including scanned PDFs. Hindi scoring uses a limited glossary.</p>
                </div>
                {inspecting && <p role="status" className={hint}>Reading files and checking whether their text matches your description…</p>}
                {previewError && <p role="alert" className={warning}>{previewError}</p>}
              </div>
            )}
            {step === 3 && (
              <div className="space-y-5">
                <h2 ref={reviewTitle} tabIndex={-1} className="scroll-mt-24 text-lg font-semibold text-white outline-none">Review your complaint</h2>
                {preview && <section aria-label="Evidence check" className={cn('rounded-xl border p-4 text-sm space-y-3',
                  preview.basis === 'combined' ? 'border-emerald-600/40' : 'border-amber-500/50')}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">Evidence check</h3>
                    <button type="button" disabled={loading} className="text-blue-700 dark:text-blue-300 hover:underline" onClick={() => goBack(2)}>Change files</button>
                  </div>
                  {files.map((f, i) => <div key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="break-all">{f.name} <span className="text-slate-400">· {fileSize(f.size)}</span></p>
                    <EvidenceStatus file={preview.evidence[i]} />
                  </div>)}
                  {preview.basis === 'combined' ? (
                    <p className={hint}>The text appears related to your report. This check cannot confirm authenticity.</p>
                  ) : (
                    <div role="alert" className="space-y-1 border-t border-amber-500/25 pt-3 leading-relaxed">
                      <p className="font-medium text-amber-800 dark:text-amber-300">
                        {preview.warning || (preview.basis === 'description'
                          ? 'Only your description can be scored. The attachments need human review.'
                          : 'Only the readable evidence can contribute to the score.')}
                      </p>
                      <p className={hint}>You can replace a file, edit your details or submit for administrator review.</p>
                    </div>
                  )}
                </section>}
                <dl className="grid gap-4 sm:grid-cols-3 rounded-xl border border-slate-800 p-4 text-sm bg-slate-900/50">
                  <div><dt className={hint}>Category</dt><dd className="font-medium">{incidentType}</dd></div>
                  <div><dt className={hint}>Platform</dt><dd className="break-all font-medium">{platform.trim()}</dd></div>
                  <div><dt className={hint}>Reported loss</dt><dd className="font-medium">₹{Number(loss).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</dd></div>
                  <div className="sm:col-span-3"><dt className={hint}>Description</dt>
                    <dd className="whitespace-pre-wrap break-words mt-1">{description.trim()}</dd></div>
                </dl>
                <label className="flex gap-3 items-start text-sm cursor-pointer">
                  <input type="checkbox" id="consent" required checked={consent} disabled={loading}
                    onChange={e => setConsent(e.target.checked)} className="mt-1 w-4 h-4 shrink-0 accent-blue-600" />
                  I confirm these details and agree to store the complaint and files in CyberSense for local AI analysis and administrator review.
                </label>
                <p className={hint}>This registers a CyberSense case. It does not file a police report.</p>
                {error && <p role="alert" className={warning}>{error}</p>}
              </div>
            )}
            <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between gap-2">
              {step > 0 ? <Button type="button" variant="outline" disabled={loading || checking || inspecting} onClick={() => goBack(step - 1)}>
                <ChevronLeft className="w-4 h-4" /> Back</Button> : <span className={hint}>Step 1 of 4</span>}
              <Button type="button" disabled={!canContinue} onClick={advance} className="h-11 rounded-lg sm:px-6">
                {loading || inspecting ? <><Loader2 className="animate-spin h-4 w-4" /> {inspecting ? 'Checking…' : 'Analysing…'}</>
                  : <>{step === 3 ? 'Submit complaint' : step === 2 ? 'Check files' : 'Next step'} <ArrowRight className="h-4 w-4" /></>}
              </Button>
            </div>
          </div>
        </section>
      )}
    </PageContainer>
  );
}
