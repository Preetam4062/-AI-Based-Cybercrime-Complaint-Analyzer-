import { useRef, useState } from 'react';
import { caseMessage, submitComplaint, type Complaint, type Filing } from '../services/complaints';

export function useComplaintSubmission() {
  const [saved, setSaved] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);
  const attempt = useRef<{ payload: string; files: File[]; id: string } | null>(null);

  async function submit(draft: Filing) {
    if (active.current || saved) return;
    active.current = true;
    setLoading(true);
    setError('');
    try {
      // If the response was lost, retry the same draft with the same key.
      const payload = JSON.stringify({ ...draft, files: undefined });
      if (attempt.current?.payload !== payload || attempt.current.files !== draft.files) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        const id = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
        attempt.current = { payload, files: draft.files, id };
      }
      setSaved(await submitComplaint(draft, attempt.current.id));
      attempt.current = null;
    } catch (err) {
      setError(caseMessage(err, 'Unable to confirm submission. Retry this form or check Cases.'));
    } finally {
      active.current = false;
      setLoading(false);
    }
  }

  function reset() {
    if (active.current) return;
    attempt.current = null;
    setSaved(null);
    setError('');
  }

  return { saved, loading, error, submit, reset };
}
