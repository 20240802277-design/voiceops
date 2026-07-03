// pages/ResultPage.tsx — Transcript + intelligence result view

import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  FileAudio,
  Clock,
  Hash,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SegmentList } from '../components/Transcript/SegmentList';
import { IntelligencePanel } from '../components/Transcript/IntelligencePanel';
import { ExportButtons } from '../components/Transcript/ExportButtons';
import { getLocalJob, getJobById, getAudioUrl } from '../lib/api';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import type { TranscriptionResult } from '../lib/types';
import { formatDuration, formatDate, formatWER, getWERStatus, cn } from '../lib/utils';

// Fake waveform bar heights (visual only)
const WAVEFORM_HEIGHTS = [
  12, 20, 16, 28, 24, 18, 32, 22, 14, 26, 30, 16, 20, 28, 18, 24,
  36, 20, 14, 28, 24, 32, 18, 26, 20, 16, 30, 22, 28, 18,
];

function WERBadge({ wer }: { wer: number | null }) {
  const status = getWERStatus(wer);
  if (status === 'none') {
    return <span className="badge badge-neutral">WER: N/A</span>;
  }
  return (
    <span
      className={cn('badge', status === 'pass' ? 'badge-success' : 'badge-danger')}
      aria-label={`Word Error Rate: ${formatWER(wer)}, ${status === 'pass' ? 'passes' : 'fails'} 30% threshold`}
    >
      {status === 'pass' ? (
        <CheckCircle2 className="w-3 h-3" aria-hidden />
      ) : (
        <XCircle className="w-3 h-3" aria-hidden />
      )}
      WER: {formatWER(wer)}
      <span className="opacity-60 text-[10px] ml-0.5">{status === 'pass' ? 'PASS' : 'FAIL'}</span>
    </span>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="skeleton h-8 w-1/3" />
      <div className="skeleton h-32 w-full" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="skeleton h-64" />
        <div className="skeleton h-64" />
      </div>
    </div>
  );
}

// Embedded audio player component using useAudioPlayer hook directly
function EmbeddedPlayer({
  src,
  onTimeUpdate,
  seekTimeRef,
}: {
  src: string | null;
  onTimeUpdate: (t: number) => void;
  seekTimeRef: React.MutableRefObject<number | null>;
}) {
  const { isPlaying, currentTime, duration, volume, toggle, seek, setVolume } = useAudioPlayer(src);

  // Consume external seek requests
  useEffect(() => {
    if (seekTimeRef.current !== null) {
      seek(seekTimeRef.current);
      seekTimeRef.current = null;
    }
  });

  useEffect(() => {
    onTimeUpdate(currentTime);
  }, [currentTime, onTimeUpdate]);

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="card p-4 space-y-3">
      {/* Waveform */}
      <div
        className="flex items-center gap-0.5 h-10 overflow-hidden cursor-pointer"
        onClick={(e) => {
          if (!duration) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / rect.width;
          seek(ratio * duration);
        }}
        role="slider"
        aria-label="Audio waveform — click to seek"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={currentTime}
      >
        {WAVEFORM_HEIGHTS.map((h, i) => {
          const barPct = ((i + 0.5) / WAVEFORM_HEIGHTS.length) * 100;
          return (
            <div
              key={i}
              className={cn(
                'flex-1 rounded-full transition-colors duration-100',
                barPct <= pct
                  ? 'bg-brand-500 dark:bg-brand-400'
                  : 'bg-surface-200 dark:bg-surface-700',
              )}
              style={{ height: `${h}px` }}
            />
          );
        })}
      </div>

      {/* Scrubber */}
      <input
        type="range"
        className="audio-scrubber w-full"
        min={0}
        max={duration || 100}
        value={currentTime}
        step={0.1}
        onChange={(e) => seek(parseFloat(e.target.value))}
        aria-label="Audio playback position"
        style={{
          background: `linear-gradient(to right, #6366f1 ${pct}%, #e2e8f0 ${pct}%)`,
        }}
      />

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          id="audio-play-pause"
          onClick={toggle}
          disabled={!src}
          className="w-9 h-9 rounded-full bg-brand-600 hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-600 text-white flex items-center justify-center transition-all shadow-sm disabled:opacity-40"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <div className="font-mono text-xs text-surface-600 dark:text-surface-400 tabular-nums flex-1">
          <span className="text-surface-900 dark:text-surface-100 font-medium">
            {formatDuration(currentTime)}
          </span>
          <span className="mx-1 text-surface-300 dark:text-surface-600">/</span>
          <span>{formatDuration(duration)}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setVolume(volume > 0 ? 0 : 1)}
            className="p-1 rounded text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 transition-colors"
            aria-label={volume === 0 ? 'Unmute' : 'Mute'}
          >
            {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="audio-scrubber w-16"
            aria-label="Volume"
            style={{
              background: `linear-gradient(to right, #6366f1 ${volume * 100}%, #e2e8f0 ${volume * 100}%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function ResultPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRedacted, setShowRedacted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // Ref-based seek: parent writes a value, child reads and consumes it on each render
  const seekTimeRef = useRef<number | null>(null);

  const audioSrc = jobId ? getAudioUrl(jobId) : null;

  useEffect(() => {
    if (!jobId) {
      setError('No job ID provided.');
      setLoading(false);
      return;
    }

    const local = getLocalJob(jobId);
    if (local) {
      setResult(local);
      setLoading(false);
    }

    getJobById(jobId).then((fresh) => {
      if (fresh) {
        setResult(fresh);
        setError(null);
      } else if (!local) {
        setError(`Job "${jobId}" not found. It may have expired or been deleted.`);
      }
      setLoading(false);
    });
  }, [jobId]);

  const handleSeek = useCallback((time: number) => {
    seekTimeRef.current = time;
    setCurrentTime(time); // Optimistic update for segment highlight
  }, []);

  const handleTimeUpdate = useCallback((t: number) => {
    setCurrentTime(t);
  }, []);

  if (loading) return <LoadingSkeleton />;

  if (error || !result) {
    return (
      <div className="max-w-lg mx-auto text-center space-y-4 py-20 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto">
          <XCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-surface-900 dark:text-white">Job Not Found</h2>
        <p className="text-sm text-surface-500 dark:text-surface-400">{error}</p>
        <Link to="/" className="btn-primary inline-flex">
          <ArrowLeft className="w-4 h-4" />
          Back to Upload
        </Link>
      </div>
    );
  }

  const transcriptToShow = showRedacted
    ? result.redacted_transcript || result.full_transcript
    : result.full_transcript;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-ghost p-2 -ml-2 mt-0.5"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <FileAudio className="w-5 h-5 text-brand-500" />
              {result.audio_file}
            </h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <div className="flex items-center gap-1 text-xs text-surface-400 dark:text-surface-500">
                <Hash className="w-3 h-3" />
                <span className="font-mono">{String(result.job_id).slice(0, 8)}…</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-surface-400 dark:text-surface-500">
                <Clock className="w-3 h-3" />
                {formatDuration(result.duration_seconds)}
              </div>
              <WERBadge wer={result.wer_score} />
              <span className="badge badge-brand text-[10px]">{result.asr_backend}</span>
            </div>
          </div>
        </div>
        <ExportButtons result={result} />
      </div>

      {/* Audio player — directly uses hook in embedded component */}
      <EmbeddedPlayer
        src={audioSrc}
        onTimeUpdate={handleTimeUpdate}
        seekTimeRef={seekTimeRef}
      />

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        {/* Transcript panel */}
        <div className="xl:col-span-3 card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              Transcript
            </h2>
            <button
              id="toggle-redacted"
              onClick={() => setShowRedacted(!showRedacted)}
              className={cn(
                'flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all',
                showRedacted
                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800'
                  : 'bg-surface-100 text-surface-600 border-surface-200 dark:bg-surface-800 dark:text-surface-300 dark:border-surface-700',
              )}
              aria-pressed={showRedacted}
            >
              {showRedacted ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  Redacted View
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Full Transcript
                </>
              )}
            </button>
          </div>

          {/* Full text */}
          <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-900/50 border border-surface-100 dark:border-surface-700 max-h-36 overflow-y-auto">
            <p className="text-xs text-surface-700 dark:text-surface-300 leading-relaxed whitespace-pre-wrap font-mono">
              {transcriptToShow || 'No transcript text available.'}
            </p>
          </div>

          {/* Segments */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="section-label">
                {result.segments.length} Segments · Click to seek
              </p>
              {result.segments.some((s) => s.confidence !== null) && (
                <div className="flex items-center gap-2 text-[10px] text-surface-400 dark:text-surface-500">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden />
                    High ≥85%
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden />
                    Med 60-85%
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" aria-hidden />
                    Low &lt;60%
                  </span>
                </div>
              )}
            </div>
            <SegmentList
              segments={result.segments}
              currentTime={currentTime}
              onSeek={handleSeek}
              showConfidence
            />
          </div>

          <div className="pt-3 border-t border-surface-100 dark:border-surface-700 text-xs text-surface-400 dark:text-surface-500">
            Processed {formatDate(result.processed_at)}
          </div>
        </div>

        {/* Intelligence panel */}
        <div className="xl:col-span-2 card p-5">
          <IntelligencePanel result={result} />
        </div>
      </div>
    </div>
  );
}
