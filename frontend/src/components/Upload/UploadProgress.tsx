// components/Upload/UploadProgress.tsx — Upload & processing progress display

import { Loader2, CheckCircle2, XCircle, Zap, Cpu } from 'lucide-react';
import type { UploadStatus } from '../../lib/types';
import { cn } from '../../lib/utils';

interface UploadProgressProps {
  status: UploadStatus;
  progress: number;
  fileName?: string;
  onCancel?: () => void;
}

const statusConfig: Record<
  Exclude<UploadStatus, 'idle' | 'validating'>,
  { label: string; description: string; color: string }
> = {
  uploading: {
    label: 'Uploading audio',
    description: 'Sending file to VoiceOps Sentinel...',
    color: 'bg-brand-500',
  },
  processing: {
    label: 'Processing',
    description: 'Preprocessing audio, running ASR, generating intelligence...',
    color: 'bg-purple-500',
  },
  success: {
    label: 'Complete',
    description: 'Transcription and analysis ready.',
    color: 'bg-success',
  },
  error: {
    label: 'Failed',
    description: 'An error occurred during processing.',
    color: 'bg-danger',
  },
};

export function UploadProgress({ status, progress, fileName, onCancel }: UploadProgressProps) {
  if (status === 'idle' || status === 'validating') return null;

  const config = statusConfig[status as keyof typeof statusConfig];

  return (
    <div className="card p-5 space-y-4 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
            status === 'uploading' && 'bg-brand-100 dark:bg-brand-900/40',
            status === 'processing' && 'bg-purple-100 dark:bg-purple-900/40',
            status === 'success' && 'bg-emerald-100 dark:bg-emerald-900/40',
            status === 'error' && 'bg-red-100 dark:bg-red-900/40',
          )}
        >
          {status === 'uploading' && (
            <Zap className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          )}
          {status === 'processing' && (
            <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400 animate-pulse" />
          )}
          {status === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-success" />
          )}
          {status === 'error' && (
            <XCircle className="w-4 h-4 text-danger" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              {config.label}
            </p>
            {(status === 'uploading' || status === 'processing') && (
              <Loader2 className="w-3.5 h-3.5 text-surface-400 animate-spin" />
            )}
          </div>
          {fileName && (
            <p className="text-xs text-surface-500 dark:text-surface-400 truncate mt-0.5">
              {fileName}
            </p>
          )}
        </div>

        {(status === 'uploading' || status === 'processing') && onCancel && (
          <button
            onClick={onCancel}
            className="text-xs text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors flex-shrink-0"
            aria-label="Cancel upload"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Progress bar */}
      {(status === 'uploading' || status === 'processing') && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-surface-500 dark:text-surface-400">{config.description}</span>
            {status === 'uploading' && (
              <span className="font-mono text-surface-600 dark:text-surface-300 font-medium">
                {progress}%
              </span>
            )}
          </div>
          <div className="h-1.5 bg-surface-100 dark:bg-surface-700 rounded-full overflow-hidden">
            {status === 'processing' ? (
              // Indeterminate progress bar during server-side processing
              <div className="h-full w-1/3 bg-purple-500 rounded-full animate-pulse"
                style={{
                  animation: 'progressPulse 1.5s ease-in-out infinite, shimmer 2s linear infinite',
                  backgroundImage: 'linear-gradient(90deg, #a855f7 0%, #7c3aed 50%, #a855f7 100%)',
                  backgroundSize: '200% 100%',
                }}
              />
            ) : (
              <div
                className={cn('h-full rounded-full transition-all duration-300 ease-out', config.color)}
                style={{ width: `${progress}%` }}
              />
            )}
          </div>
        </div>
      )}

      {/* Pipeline stage indicator (processing state) */}
      {status === 'processing' && (
        <div className="flex items-center gap-2 pt-1">
          {['Preprocess', 'Transcribe', 'Analyze'].map((stage, i) => (
            <div key={stage} className="flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse-slow"
                  style={{ animationDelay: `${i * 0.3}s` }}
                />
                <span className="text-xs text-surface-500 dark:text-surface-400">{stage}</span>
              </div>
              {i < 2 && <div className="w-4 h-px bg-surface-300 dark:bg-surface-600" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
