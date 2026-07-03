// components/Transcript/AudioPlayer.tsx — Time-synced audio player

import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { formatDuration, cn } from '../../lib/utils';
import { useEffect } from 'react';

interface AudioPlayerProps {
  src: string | null;
  duration?: number;
  onTimeUpdate?: (time: number) => void;
  className?: string;
}

// Fake waveform visualization bars (purely decorative)
const WAVEFORM_HEIGHTS = [
  12, 20, 16, 28, 24, 18, 32, 22, 14, 26, 30, 16, 20, 28, 18, 24,
  36, 20, 14, 28, 24, 32, 18, 26, 20, 16, 30, 22, 28, 18,
];

export function AudioPlayer({ src, onTimeUpdate, className }: AudioPlayerProps) {
  const { isPlaying, currentTime, duration, volume, toggle, seek, setVolume } =
    useAudioPlayer(src);

  useEffect(() => {
    onTimeUpdate?.(currentTime);
  }, [currentTime, onTimeUpdate]);

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const buffPct = duration > 0 ? Math.min((currentTime + 5) / duration, 1) * 100 : 0;

  return (
    <div className={cn('card p-4 space-y-3', className)}>
      {/* Waveform visualization */}
      <div
        className="flex items-center gap-0.5 h-10 overflow-hidden cursor-pointer relative"
        onClick={(e) => {
          if (!duration) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const ratio = x / rect.width;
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
          const isPast = barPct <= pct;
          return (
            <div
              key={i}
              className={cn(
                'flex-1 rounded-full transition-colors duration-150',
                isPast
                  ? 'bg-brand-500 dark:bg-brand-400'
                  : 'bg-surface-200 dark:bg-surface-700',
              )}
              style={{ height: `${h}px` }}
            />
          );
        })}

        {/* Playhead indicator */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-brand-600 dark:bg-brand-400 rounded-full shadow-glow-sm pointer-events-none transition-all"
          style={{ left: `${pct}%` }}
        />
      </div>

      {/* Scrubber */}
      <div className="relative">
        {/* Buffer track */}
        <div
          className="absolute inset-y-0 left-0 h-1 bg-surface-200 dark:bg-surface-600 rounded-full my-auto top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ width: `${buffPct}%` }}
        />
        <input
          type="range"
          className="audio-scrubber w-full bg-surface-200 dark:bg-surface-700"
          min={0}
          max={duration || 100}
          value={currentTime}
          step={0.1}
          onChange={(e) => seek(parseFloat(e.target.value))}
          aria-label="Audio playback position"
          style={{
            background: `linear-gradient(to right, #6366f1 ${pct}%, transparent ${pct}%)`,
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        {/* Play/Pause */}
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

        {/* Time display */}
        <div className="font-mono text-xs text-surface-600 dark:text-surface-400 tabular-nums flex-1">
          <span className="text-surface-900 dark:text-surface-100 font-medium">
            {formatDuration(currentTime)}
          </span>
          <span className="mx-1 text-surface-300 dark:text-surface-600">/</span>
          <span>{formatDuration(duration)}</span>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setVolume(volume > 0 ? 0 : 1)}
            className="p-1 rounded text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 transition-colors"
            aria-label={volume === 0 ? 'Unmute' : 'Mute'}
          >
            {volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="audio-scrubber w-16 bg-surface-200 dark:bg-surface-700"
            aria-label="Volume"
            style={{
              background: `linear-gradient(to right, #6366f1 ${volume * 100}%, transparent ${volume * 100}%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
