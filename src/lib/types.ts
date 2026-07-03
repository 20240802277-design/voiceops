// lib/types.ts — Shared TypeScript types mirroring the backend schemas

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  text: string;
  confidence: number | null;
  speaker?: string | null;
}

export interface LatencyReport {
  preprocess_ms: number;
  transcribe_ms: number;
  intel_ms?: number;
  intelligence_ms?: number;
  total_ms?: number;
  intel_ok?: boolean;
}

export interface TranscriptionResult {
  job_id: string;
  audio_file: string;
  duration_seconds: number;
  language: string;
  segments: TranscriptSegment[];
  full_transcript: string;
  redacted_transcript: string;
  sentiment?: string;
  sentiment_score?: number;
  wer_score: number | null;
  action_items?: string[];
  speakers?: Record<string, TranscriptSegment[]>;
  flagged?: boolean;
  is_flagged?: boolean;
  flag_reasons?: string[];
  summary?: string;
  summary_issue: string;
  summary_resolution: string;
  summary_follow_up: string;
  summary_engine?: string;
  latency_report: LatencyReport | null;
  processed_at: string;
  asr_backend: string;
}

export interface WERScenarioResult {
  scenario: string;
  hypothesis: string;
  reference: string;
  wer: number;
  passed: boolean;
}

export interface WERReport {
  scenarios: WERScenarioResult[];
  average_wer: number;
  overall_passed: boolean;
}

export interface HealthStatus {
  status: string;
  service: string;
  timestamp: string;
  asr_backend: string;
}

export interface CallStats {
  total_calls: number;
  avg_duration: number;
  avg_wer: number | null;
  flagged_count: number;
  backend_breakdown: Record<string, number>;
}

export type UploadStatus =
  | 'idle'
  | 'validating'
  | 'uploading'
  | 'processing'
  | 'success'
  | 'error';

export interface UploadState {
  status: UploadStatus;
  progress: number;       // 0–100
  error: string | null;
  result: TranscriptionResult | null;
}

export interface HistoryJob {
  job_id: string;
  audio_file: string;
  duration_seconds: number;
  language: string;
  asr_backend: string;
  wer_score: number | null;
  processed_at: string;
  sentiment?: string;
  flagged?: boolean;
}

export type ThemeMode = 'light' | 'dark' | 'system';

// BCP-47 language options for the dropdown
export interface LanguageOption {
  code: string;
  label: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: '', label: 'Auto-detect' },
  { code: 'en', label: 'English (en)' },
  { code: 'en-US', label: 'English – US (en-US)' },
  { code: 'en-GB', label: 'English – UK (en-GB)' },
  { code: 'es', label: 'Spanish (es)' },
  { code: 'es-MX', label: 'Spanish – Mexico (es-MX)' },
  { code: 'fr', label: 'French (fr)' },
  { code: 'de', label: 'German (de)' },
  { code: 'it', label: 'Italian (it)' },
  { code: 'pt', label: 'Portuguese (pt)' },
  { code: 'pt-BR', label: 'Portuguese – Brazil (pt-BR)' },
  { code: 'nl', label: 'Dutch (nl)' },
  { code: 'pl', label: 'Polish (pl)' },
  { code: 'ru', label: 'Russian (ru)' },
  { code: 'zh', label: 'Chinese (zh)' },
  { code: 'ja', label: 'Japanese (ja)' },
  { code: 'ko', label: 'Korean (ko)' },
  { code: 'hi', label: 'Hindi (hi)' },
  { code: 'ar', label: 'Arabic (ar)' },
  { code: 'tr', label: 'Turkish (tr)' },
  { code: 'uk', label: 'Ukrainian (uk)' },
  { code: 'sv', label: 'Swedish (sv)' },
  { code: 'da', label: 'Danish (da)' },
  { code: 'fi', label: 'Finnish (fi)' },
  { code: 'nb', label: 'Norwegian (nb)' },
];

// Error code → human-readable message map
export const API_ERROR_MESSAGES: Record<number, string> = {
  400: 'Invalid file — please check the file is a valid audio file and not corrupted.',
  413: 'File too large — maximum upload size is 25 MB.',
  415: 'Unsupported file type — only MP3, WAV, and FLAC files are accepted.',
  500: 'Processing failed — the server encountered an error transcribing this file.',
  503: 'ASR backend unavailable — the transcription service is temporarily down. Please try again shortly.',
};
