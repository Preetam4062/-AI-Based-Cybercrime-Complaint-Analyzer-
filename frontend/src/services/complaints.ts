import { isAxiosError } from 'axios';
import api from './api';

export const CASE_STATUSES = ['Pending', 'Under Review', 'Investigating', 'Resolved'] as const;
export type CaseStatus = typeof CASE_STATUSES[number];

export type ScoreBasis = 'description' | 'combined' | 'partial';
export interface EvidenceCheck {
  readable: boolean;
  method?: 'text' | 'pdf' | 'ocr' | 'mixed';
  assessment?: 'matched' | 'uncertain' | 'unreadable' | 'limited' | 'unchecked';
  skippedPages?: number[];
}
export interface EvidencePreview {
  evidence: EvidenceCheck[];
  basis?: ScoreBasis;
  warning?: string;
}

export interface CaseInfo {
  _id?: string;
  evidenceCount?: number;
  evidence?: (EvidenceCheck & { _id: string; name: string; type: string; size: number; sha256: string })[];
  analysis?: {
    state?: 'scored' | 'review'; model?: string; score?: number; risk?: string;
    basis?: ScoreBasis;
    category?: string; explanation: string; action: string;
  };
}

export interface ComplaintDraft extends CaseInfo {
  description: string;
  incidentType?: string;
  platform?: string;
  loss?: number;
}

export interface Complaint extends ComplaintDraft {
  _id: string;
  caseId: string;
  incidentType: string;
  status: CaseStatus;
  createdAt: string;
  statusHistory?: { status: CaseStatus; changedAt: string }[];
}

export function caseMessage(error: unknown, fallback: string) {
  if (!isAxiosError(error)) return fallback;
  switch (error.response?.status) {
    case 401: return 'Your session has expired. Please sign in again.';
    case 403: return 'Your account does not have access to this action.';
    case 429: return 'Too many requests. Please wait before trying again.';
    case 400:
    case 404:
    case 413:
    case 503:
    case 409: return error.response.data?.error || fallback;
    default: return fallback;
  }
}

function checked(response: { success: boolean; data: Complaint }) {
  const value = response?.data;
  if (!response?.success || !value?.caseId || !value._id || !CASE_STATUSES.includes(value.status)) {
    throw new Error('Incomplete case response');
  }
  return value;
}

export type Filing = {
  description: string; incidentType: string; platform: string; loss: string;
  files: File[]; consent: boolean;
};

export async function previewEvidence(description: string, files: File[]): Promise<EvidencePreview> {
  const body = new FormData();
  body.set('description', description);
  body.set('checkConsent', 'true');
  for (const file of files) body.append('evidence', file);
  const response = await api.post('/complaints/evidence/check', body, {
    timeout: 70000, headers: { 'Content-Type': undefined },
  });
  const result = response.data?.data;
  if (!response.data?.success || !Array.isArray(result?.evidence) ||
      result.evidence.length !== files.length || !result.evidence.every((f: EvidenceCheck) => f?.assessment)) {
    throw new Error('Incomplete file check');
  }
  return result;
}

export async function submitComplaint(draft: Filing, submissionId: string) {
  const body = new FormData();
  body.set('submissionId', submissionId);
  body.set('description', draft.description);
  body.set('incidentType', draft.incidentType);
  body.set('platform', draft.platform);
  body.set('loss', draft.loss);
  body.set('consent', String(draft.consent));
  for (const file of draft.files) body.append('evidence', file);
  const response = await api.post('/complaints', body, {
    timeout: 70000, headers: { 'Content-Type': undefined },
  });
  return checked(response.data);
}

export async function downloadEvidence(caseId: string, fileId: string) {
  const response = await api.get('/complaints/' + caseId + '/evidence/' + fileId, {
    responseType: 'blob', timeout: 20000
  });
  if (response.data?.type !== 'application/octet-stream') throw new Error('Attachment unavailable');
  return response.data as Blob;
}

export async function trackComplaint(reference: string, signal: AbortSignal) {
  const response = await api.get('/complaints/track/' + encodeURIComponent(reference), {
    signal, timeout: 12000,
  });
  return checked(response.data);
}

export function trackerLink(caseId: string) {
  return '/tracker?case=' + encodeURIComponent(caseId);
}
