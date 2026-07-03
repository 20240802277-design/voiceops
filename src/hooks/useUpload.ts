// hooks/useUpload.ts — Upload state machine hook

import { useState, useRef, useCallback } from 'react';
import { transcribeAudio, saveLocalHistory, ApiError } from '../lib/api';
import type { UploadState, TranscriptionResult } from '../lib/types';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
const ALLOWED_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/flac', 'audio/x-flac'];
const ALLOWED_EXTS = ['.mp3', '.wav', '.flac'];

export interface UseUploadOptions {
  onSuccess?: (result: TranscriptionResult) => void;
}

export function useUpload(opts?: UseUploadOptions) {
  const [state, setState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    error: null,
    result: null,
  });

  const abortRef = useRef<AbortController | null>(null);

  const validateFile = useCallback((file: File): string | null => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      return `Unsupported file type "${ext}". Please upload an MP3, WAV, or FLAC file.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum size is 25 MB.`;
    }
    // Content-type check (best-effort; some OS send generic types)
    if (file.type && !ALLOWED_TYPES.includes(file.type) && file.type !== 'application/octet-stream') {
      console.warn(`Unexpected MIME type: ${file.type} — proceeding anyway`);
    }
    return null;
  }, []);

  const upload = useCallback(
    async (file: File, language?: string, referenceText?: string) => {
      // Client-side validation first
      const validationError = validateFile(file);
      if (validationError) {
        setState({ status: 'error', progress: 0, error: validationError, result: null });
        return;
      }

      // Cancel any in-flight request
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({ status: 'uploading', progress: 0, error: null, result: null });

      try {
        const result = await transcribeAudio({
          file,
          language: language || undefined,
          referenceText: referenceText || undefined,
          signal: controller.signal,
          onProgress: (pct) => {
            setState((prev) => ({ ...prev, progress: pct }));
            // Once upload is done, switch to "processing" state
            if (pct === 100) {
              setState((prev) => ({ ...prev, status: 'processing', progress: 100 }));
            }
          },
        });

        saveLocalHistory(result);
        setState({ status: 'success', progress: 100, error: null, result });
        opts?.onSuccess?.(result);
      } catch (err) {
        if (err instanceof ApiError && err.status === 0 && err.message.includes('cancelled')) {
          setState({ status: 'idle', progress: 0, error: null, result: null });
          return;
        }
        const message =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
            ? err.message
            : 'An unexpected error occurred.';
        setState({ status: 'error', progress: 0, error: message, result: null });
      }
    },
    [validateFile, opts],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setState({ status: 'idle', progress: 0, error: null, result: null });
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState({ status: 'idle', progress: 0, error: null, result: null });
  }, []);

  return { state, upload, cancel, reset, validateFile };
}
