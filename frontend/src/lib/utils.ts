// lib/utils.ts — Shared utility functions

import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Format seconds as MM:SS or HH:MM:SS */
export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Format bytes to human-readable string */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Format ISO timestamp to locale string */
export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/** Format WER score as percentage string */
export function formatWER(wer: number | null): string {
  if (wer === null) return '—';
  return `${(wer * 100).toFixed(1)}%`;
}

/** Get confidence tier (high/medium/low) */
export function getConfidenceTier(confidence: number | null): 'high' | 'medium' | 'low' {
  if (confidence === null) return 'medium';
  if (confidence >= 0.85) return 'high';
  if (confidence >= 0.6) return 'medium';
  return 'low';
}

/** Get Tailwind classes for confidence */
export function getConfidenceClasses(confidence: number | null): {
  text: string;
  bg: string;
  dot: string;
} {
  const tier = getConfidenceTier(confidence);
  switch (tier) {
    case 'high':
      return {
        text: 'text-emerald-700 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800',
        dot: 'bg-emerald-500',
      };
    case 'medium':
      return {
        text: 'text-amber-700 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800',
        dot: 'bg-amber-500',
      };
    case 'low':
      return {
        text: 'text-red-700 dark:text-red-400',
        bg: 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800',
        dot: 'bg-red-500',
      };
  }
}

/** Get WER pass/fail classification */
export function getWERStatus(wer: number | null): 'pass' | 'fail' | 'none' {
  if (wer === null) return 'none';
  return wer <= 0.3 ? 'pass' : 'fail';
}

/** Clamp a value between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Generate mock WER scenarios for the WER Report view */
export function getMockWERScenarios() {
  return [
    {
      scenario: 'Clean Studio Recording',
      hypothesis: 'thank you for calling support how can I help you today',
      reference: 'thank you for calling support how can I help you today',
      wer: 0.0,
      passed: true,
    },
    {
      scenario: 'Background Office Noise',
      hypothesis: 'thank you calling support can help today',
      reference: 'thank you for calling support how can I help you today',
      wer: 0.22,
      passed: true,
    },
    {
      scenario: 'Accented Speech',
      hypothesis: 'thank you for calling support how can I help you the day',
      reference: 'thank you for calling support how can I help you today',
      wer: 0.27,
      passed: true,
    },
    {
      scenario: 'Phone Call Quality',
      hypothesis: 'thank you for calling how can help',
      reference: 'thank you for calling support how can I help you today',
      wer: 0.42,
      passed: false,
    },
    {
      scenario: 'Heavy Background Music',
      hypothesis: 'thank you calling help today',
      reference: 'thank you for calling support how can I help you today',
      wer: 0.56,
      passed: false,
    },
  ];
}

/** Debounce a function */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  ms: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
