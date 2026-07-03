// pages/UploadPage.tsx — Main upload view

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Globe, FileText, Info, Zap } from 'lucide-react';
import { DropZone } from '../components/Upload/DropZone';
import { UploadProgress } from '../components/Upload/UploadProgress';
import { useUpload } from '../hooks/useUpload';
import { LANGUAGE_OPTIONS } from '../lib/types';
import type { TranscriptionResult } from '../lib/types';
import { cn } from '../lib/utils';

export function UploadPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [langSearch, setLangSearch] = useState('');

  const { state, upload, cancel, reset } = useUpload({
    onSuccess: (result: TranscriptionResult) => {
      setTimeout(() => navigate(`/result/${result.job_id}`), 600);
    },
  });

  const isUploading = state.status === 'uploading' || state.status === 'processing';

  const handleFile = useCallback((f: File) => {
    setFile(f);
    if (state.status === 'error') reset();
  }, [state.status, reset]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!file || isUploading) return;
      upload(file, language, referenceText);
    },
    [file, language, referenceText, isUploading, upload],
  );

  const filteredLanguages = LANGUAGE_OPTIONS.filter(
    (l) =>
      l.label.toLowerCase().includes(langSearch.toLowerCase()) ||
      l.code.toLowerCase().includes(langSearch.toLowerCase()),
  );

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      {/* Page header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
          Transcribe Audio
        </h1>
        <p className="text-sm text-surface-500 dark:text-surface-400">
          Upload a customer support call recording for AI transcription, sentiment analysis, and actionable insights.
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800">
        <Zap className="w-4 h-4 text-brand-600 dark:text-brand-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-brand-700 dark:text-brand-300 space-y-0.5">
          <p className="font-semibold">Powered by OpenAI Whisper + GPT Intelligence</p>
          <p className="opacity-80">
            Transcription pipeline: Preprocess → Whisper ASR (Deepgram fallback) → GPT-3.5 summarization → PII redaction
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Drop zone */}
        <div className="card p-5">
          <DropZone
            onFile={handleFile}
            disabled={isUploading}
            error={state.status === 'error' ? state.error : null}
          />
        </div>

        {/* Options */}
        <div className="card p-5 space-y-4">
          {/* Language */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-surface-700 dark:text-surface-300">
              <Globe className="w-3.5 h-3.5 text-surface-400" />
              Language Hint
              <span className="badge badge-neutral text-[10px] ml-1">Optional</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={langSearch || LANGUAGE_OPTIONS.find((l) => l.code === language)?.label || ''}
                onChange={(e) => {
                  setLangSearch(e.target.value);
                  setLanguage('');
                }}
                onFocus={() => setLangSearch('')}
                placeholder="Auto-detect (default)"
                className="input pr-8"
                id="language-search"
                autoComplete="off"
                disabled={isUploading}
              />
              {langSearch && (
                <div className="absolute top-full left-0 right-0 z-10 mt-1 max-h-52 overflow-y-auto rounded-lg bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 shadow-card-hover">
                  {filteredLanguages.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => {
                        setLanguage(l.code);
                        setLangSearch('');
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50 dark:hover:bg-brand-950/30 text-surface-700 dark:text-surface-300 flex items-center justify-between"
                    >
                      <span>{l.label}</span>
                      {l.code && (
                        <span className="font-mono text-xs text-surface-400">{l.code}</span>
                      )}
                    </button>
                  ))}
                  {filteredLanguages.length === 0 && (
                    <div className="px-3 py-2 text-sm text-surface-400">No languages match.</div>
                  )}
                </div>
              )}
            </div>
            <p className="text-xs text-surface-400 dark:text-surface-500">
              Providing a language code improves accuracy for non-English calls.
            </p>
          </div>

          {/* Advanced: Reference text */}
          <div className="border-t border-surface-100 dark:border-surface-700 pt-4">
            <button
              type="button"
              id="toggle-advanced"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-sm font-medium text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-200 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              Reference Text for WER Scoring
              <span className="badge badge-neutral text-[10px]">Optional</span>
              {showAdvanced ? (
                <ChevronUp className="w-3.5 h-3.5 ml-auto" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 ml-auto" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-2 animate-fade-in">
                <textarea
                  id="reference-text"
                  value={referenceText}
                  onChange={(e) => setReferenceText(e.target.value)}
                  placeholder="Paste the ground-truth transcript here to compute Word Error Rate..."
                  className="input min-h-24 resize-y font-mono text-xs"
                  disabled={isUploading}
                  rows={4}
                />
                <div className="flex items-start gap-2 text-xs text-surface-400 dark:text-surface-500">
                  <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  WER is computed server-side and scored against a 30% threshold. Pass if WER ≤ 30%.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Upload progress */}
        <UploadProgress
          status={state.status}
          progress={state.progress}
          fileName={file?.name}
          onCancel={cancel}
        />

        {/* Submit */}
        <button
          id="upload-submit"
          type="submit"
          disabled={!file || isUploading || state.status === 'success'}
          className={cn(
            'btn-primary w-full justify-center py-3 text-base',
            (!file || isUploading) && 'opacity-50 cursor-not-allowed',
          )}
        >
          {isUploading
            ? state.status === 'processing'
              ? 'Analyzing...'
              : 'Uploading...'
            : state.status === 'success'
            ? 'Redirecting...'
            : 'Transcribe Audio'}
        </button>

        {state.status === 'error' && (
          <button
            type="button"
            id="retry-upload"
            onClick={reset}
            className="btn-secondary w-full justify-center"
          >
            Try Again
          </button>
        )}
      </form>
    </div>
  );
}
