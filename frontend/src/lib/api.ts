// lib/api.ts — Fetch layer for VoiceOps Sentinel API
// All backend URLs are read from VITE_API_BASE_URL env variable.
// Stub: replace `stubGetJobs()` with a real `GET /jobs` call when backend adds the endpoint.

import type {
  TranscriptionResult,
  HealthStatus,
  HistoryJob,
  CallStats,
} from './types';
import { API_ERROR_MESSAGES } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) ?? 'http://localhost:9000';

// ── Error handling ────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly raw?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    return res.json() as Promise<T>;
  }

  let detail: string | undefined;
  try {
    const body = await res.json();
    detail = body?.detail ?? body?.message;
  } catch {
    // non-JSON error body
  }

  const userMessage =
    detail ??
    API_ERROR_MESSAGES[res.status] ??
    `Unexpected server error (HTTP ${res.status})`;

  throw new ApiError(res.status, userMessage);
}

// ── POST /transcribe ──────────────────────────────────────────────────────────

export interface TranscribeOptions {
  file: File;
  language?: string;
  referenceText?: string;
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
}

/**
 * Upload an audio file and receive a TranscriptionResult.
 * Uses XMLHttpRequest to support upload progress reporting.
 */
export function transcribeAudio(opts: TranscribeOptions): Promise<TranscriptionResult> {
  return new Promise((resolve, reject) => {
    const { file, language, referenceText, onProgress, signal } = opts;

    const form = new FormData();
    form.append('file', file);
    if (language) form.append('language', language);
    if (referenceText) form.append('reference_text', referenceText);

    const xhr = new XMLHttpRequest();

    // Abort support
    if (signal) {
      signal.addEventListener('abort', () => xhr.abort());
    }

    // Upload progress
    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as TranscriptionResult);
        } catch {
          reject(new ApiError(200, 'Failed to parse server response.'));
        }
      } else {
        let detail: string | undefined;
        try {
          const body = JSON.parse(xhr.responseText);
          detail = body?.detail ?? body?.message;
        } catch {
          // ignore
        }
        const msg =
          detail ??
          API_ERROR_MESSAGES[xhr.status] ??
          `Upload failed (HTTP ${xhr.status})`;
        reject(new ApiError(xhr.status, msg));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new ApiError(0, 'Network error — unable to reach the server. Is the backend running?'));
    });

    xhr.addEventListener('abort', () => {
      reject(new ApiError(0, 'Upload cancelled.'));
    });

    xhr.open('POST', `${BASE_URL}/transcribe`);
    xhr.send(form);
  });
}

// ── GET /health ───────────────────────────────────────────────────────────────

export async function getHealth(): Promise<HealthStatus> {
  const res = await fetch(`${BASE_URL}/health`);
  return handleResponse<HealthStatus>(res);
}

// ── GET /calls — Job history ──────────────────────────────────────────────────
// Stub: when the backend exposes GET /calls, replace the body with:
//   const res = await fetch(`${BASE_URL}/calls`);
//   return handleResponse<HistoryJob[]>(res);

export async function getJobs(params?: {
  q?: string;
  sentiment?: string;
  flagged?: boolean;
}): Promise<HistoryJob[]> {
  const url = new URL(`${BASE_URL}/calls`, window.location.href);
  if (params?.q) url.searchParams.set('q', params.q);
  if (params?.sentiment) url.searchParams.set('sentiment', params.sentiment);
  if (params?.flagged !== undefined) url.searchParams.set('flagged', String(params.flagged));

  const res = await fetch(url.toString());
  if (!res.ok) {
    // Gracefully fall back to local storage if backend returns error
    return getLocalHistory();
  }
  const data = await res.json() as TranscriptionResult[];
  // Map full call records to HistoryJob shape
  return data.map(toHistoryJob);
}

export async function getJobById(jobId: string): Promise<TranscriptionResult | null> {
  try {
    const res = await fetch(`${BASE_URL}/calls/${jobId}`);
    if (!res.ok) return null;
    return res.json() as Promise<TranscriptionResult>;
  } catch {
    return null;
  }
}

export async function deleteJob(jobId: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/calls/${jobId}`, { method: 'DELETE' });
  if (!res.ok) {
    throw new ApiError(res.status, `Failed to delete job ${jobId}`);
  }
  removeLocalHistory(jobId);
}

export async function getStats(): Promise<CallStats> {
  const res = await fetch(`${BASE_URL}/stats`);
  return handleResponse<CallStats>(res);
}

export function getAudioUrl(jobId: string): string {
  return `${BASE_URL}/calls/${jobId}/audio`;
}

// ── Local storage history (client-side persistence) ───────────────────────────

const HISTORY_KEY = 'voiceops-history';

function toHistoryJob(r: TranscriptionResult): HistoryJob {
  return {
    job_id: r.job_id,
    audio_file: r.audio_file,
    duration_seconds: r.duration_seconds,
    language: r.language,
    asr_backend: r.asr_backend,
    wer_score: r.wer_score,
    processed_at: r.processed_at,
    sentiment: r.sentiment,
    flagged: r.flagged ?? r.is_flagged,
  };
}

export function saveLocalHistory(result: TranscriptionResult): void {
  try {
    const existing = getLocalHistory();
    const job = toHistoryJob(result);
    // Deduplicate by job_id
    const updated = [job, ...existing.filter((j) => j.job_id !== job.job_id)].slice(0, 200);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));

    // Also persist full result for quick re-open
    localStorage.setItem(`voiceops-job-${result.job_id}`, JSON.stringify(result));
  } catch {
    // localStorage quota exceeded — ignore
  }
}

export function getLocalHistory(): HistoryJob[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryJob[]) : [];
  } catch {
    return [];
  }
}

export function getLocalJob(jobId: string): TranscriptionResult | null {
  try {
    const raw = localStorage.getItem(`voiceops-job-${jobId}`);
    return raw ? (JSON.parse(raw) as TranscriptionResult) : null;
  } catch {
    return null;
  }
}

export function removeLocalHistory(jobId: string): void {
  try {
    const existing = getLocalHistory();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(existing.filter((j) => j.job_id !== jobId)),
    );
    localStorage.removeItem(`voiceops-job-${jobId}`);
  } catch {
    // ignore
  }
}
