// components/Upload/DropZone.tsx — Drag-and-drop file upload zone

import { useState, useRef, useCallback, useId } from 'react';
import { Upload, FileAudio, AlertCircle, X } from 'lucide-react';
import { cn, formatBytes } from '../../lib/utils';

interface DropZoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
  error?: string | null;
}

const ALLOWED_EXTS = ['.mp3', '.wav', '.flac'];
const ALLOWED_ACCEPT = 'audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/flac,audio/x-flac,.mp3,.wav,.flac';

export function DropZone({ onFile, disabled, error }: DropZoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const validateAndSet = useCallback(
    (file: File) => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_EXTS.includes(ext)) {
        setLocalError(`"${file.name}" is not a supported audio file. Upload MP3, WAV, or FLAC.`);
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        setLocalError(`File is ${formatBytes(file.size)} — maximum is 25 MB.`);
        return;
      }
      setLocalError(null);
      setSelectedFile(file);
      onFile(file);
    },
    [onFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files[0];
      if (file) validateAndSet(file);
    },
    [disabled, validateAndSet],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) validateAndSet(file);
    },
    [validateAndSet],
  );

  const clearFile = useCallback(() => {
    setSelectedFile(null);
    setLocalError(null);
    if (inputRef.current) inputRef.current.value = '';
  }, []);

  const displayError = localError ?? error;

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Drop audio file here or click to browse"
        aria-describedby={displayError ? 'dropzone-error' : undefined}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            inputRef.current?.click();
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer',
          'transition-all duration-200 select-none',
          isDragging && !disabled
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/20 scale-[1.01] shadow-glow-sm'
            : displayError
            ? 'border-red-400 bg-red-50/50 dark:bg-red-950/10 dark:border-red-800'
            : selectedFile
            ? 'border-success bg-emerald-50/50 dark:bg-emerald-950/10 dark:border-emerald-700'
            : 'border-surface-300 dark:border-surface-700 hover:border-brand-400 hover:bg-brand-50/30 dark:hover:bg-brand-950/10',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ALLOWED_ACCEPT}
          onChange={handleInputChange}
          disabled={disabled}
          className="sr-only"
          aria-label="Audio file input"
        />

        {selectedFile && !displayError ? (
          <div className="space-y-3 animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-success/10 dark:bg-emerald-900/30 flex items-center justify-center mx-auto">
              <FileAudio className="w-7 h-7 text-success" />
            </div>
            <div>
              <p className="font-semibold text-surface-900 dark:text-surface-100 truncate max-w-xs">
                {selectedFile.name}
              </p>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">
                {formatBytes(selectedFile.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearFile();
              }}
              className="flex items-center gap-1 text-xs text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors mx-auto"
              aria-label="Remove selected file"
            >
              <X className="w-3.5 h-3.5" />
              Remove file
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className={cn(
                'w-14 h-14 rounded-2xl flex items-center justify-center mx-auto transition-colors',
                displayError
                  ? 'bg-red-100 dark:bg-red-900/30'
                  : 'bg-brand-100 dark:bg-brand-900/30',
              )}
            >
              {displayError ? (
                <AlertCircle className="w-7 h-7 text-red-500" />
              ) : (
                <Upload
                  className={cn(
                    'w-7 h-7 transition-transform duration-200',
                    isDragging
                      ? 'text-brand-500 -translate-y-1'
                      : 'text-brand-500 dark:text-brand-400',
                  )}
                />
              )}
            </div>
            <div>
              <p className="font-semibold text-surface-900 dark:text-surface-100">
                {isDragging ? 'Drop to upload' : 'Drop your audio file here'}
              </p>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">
                or{' '}
                <span className="text-brand-600 dark:text-brand-400 font-medium underline decoration-dotted">
                  click to browse
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 justify-center flex-wrap">
              {ALLOWED_EXTS.map((ext) => (
                <span
                  key={ext}
                  className="badge badge-neutral font-mono uppercase text-[10px] tracking-wider"
                >
                  {ext}
                </span>
              ))}
              <span className="text-xs text-surface-400 dark:text-surface-500">· max 25 MB</span>
            </div>
          </div>
        )}
      </div>

      {/* Error message */}
      {displayError && (
        <div
          id="dropzone-error"
          role="alert"
          className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 animate-fade-in"
        >
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 dark:text-red-400">{displayError}</p>
        </div>
      )}
    </div>
  );
}
