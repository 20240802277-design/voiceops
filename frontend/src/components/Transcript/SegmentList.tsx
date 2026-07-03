// components/Transcript/SegmentList.tsx — Time-synced transcript segments

import { useRef, useEffect } from 'react';
import type { TranscriptSegment } from '../../lib/types';
import { formatDuration, getConfidenceClasses, getConfidenceTier } from '../../lib/utils';
import { cn } from '../../lib/utils';
import { User, Headphones } from 'lucide-react';

interface SegmentListProps {
  segments: TranscriptSegment[];
  currentTime: number;
  onSeek: (time: number) => void;
  showConfidence?: boolean;
}

function ConfidenceBadge({ confidence }: { confidence: number | null }) {
  const tier = getConfidenceTier(confidence);
  const classes = getConfidenceClasses(confidence);

  const icon = {
    high:   '●',
    medium: '◐',
    low:    '○',
  }[tier];

  const label = confidence !== null ? `${Math.round(confidence * 100)}%` : '—';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border',
        classes.bg,
        classes.text,
      )}
      title={`Confidence: ${label} (${tier})`}
      aria-label={`Confidence score: ${label}, ${tier}`}
    >
      <span aria-hidden>{icon}</span>
      {label}
    </span>
  );
}

function SpeakerIcon({ speaker }: { speaker?: string | null }) {
  if (!speaker) return null;
  const isAgent = speaker.toLowerCase().includes('agent') || speaker.toLowerCase().includes('support');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border',
        isAgent
          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
          : 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800',
      )}
      aria-label={`Speaker: ${speaker}`}
    >
      {isAgent ? <Headphones className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
      {speaker}
    </span>
  );
}

export function SegmentList({
  segments,
  currentTime,
  onSeek,
  showConfidence = true,
}: SegmentListProps) {
  const activeRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Find the currently active segment
  const activeId = segments.findIndex(
    (s) => currentTime >= s.start && currentTime < s.end,
  );

  // Auto-scroll to active segment
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      const container = containerRef.current;
      const el = activeRef.current;
      const top = el.offsetTop - container.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
      container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }, [activeId]);

  if (!segments.length) {
    return (
      <div className="text-center py-12 text-surface-400 dark:text-surface-500">
        <p className="text-sm">No transcript segments available.</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="space-y-1 max-h-96 overflow-y-auto pr-1"
      role="list"
      aria-label="Transcript segments"
    >
      {segments.map((seg, idx) => {
        const isActive = idx === activeId;
        const classes = getConfidenceClasses(seg.confidence);

        return (
          <div
            key={seg.id}
            ref={isActive ? activeRef : null}
            role="listitem"
            onClick={() => onSeek(seg.start)}
            className={cn(
              'group flex gap-3 p-2.5 rounded-lg cursor-pointer transition-all duration-150',
              isActive
                ? 'bg-brand-50 dark:bg-brand-950/30 ring-1 ring-brand-200 dark:ring-brand-800'
                : 'hover:bg-surface-50 dark:hover:bg-surface-800/50',
            )}
            aria-label={`Segment ${seg.id + 1}, ${formatDuration(seg.start)} — ${seg.text}`}
          >
            {/* Timestamp */}
            <button
              className={cn(
                'font-mono text-[11px] tabular-nums mt-0.5 flex-shrink-0 transition-colors',
                isActive
                  ? 'text-brand-600 dark:text-brand-400 font-semibold'
                  : 'text-surface-400 dark:text-surface-500 group-hover:text-brand-500',
              )}
              onClick={(e) => {
                e.stopPropagation();
                onSeek(seg.start);
              }}
              aria-label={`Seek to ${formatDuration(seg.start)}`}
            >
              {formatDuration(seg.start)}
            </button>

            {/* Active indicator */}
            <div className="flex-shrink-0 mt-1.5">
              <div
                className={cn(
                  'w-1.5 h-1.5 rounded-full transition-colors',
                  isActive
                    ? `${classes.dot} animate-pulse`
                    : 'bg-surface-200 dark:bg-surface-700',
                )}
                aria-hidden
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-1">
              {seg.speaker && <SpeakerIcon speaker={seg.speaker} />}
              <p
                className={cn(
                  'text-sm leading-relaxed transition-colors',
                  isActive
                    ? 'text-surface-900 dark:text-surface-100 font-medium'
                    : 'text-surface-700 dark:text-surface-300',
                )}
              >
                {seg.text.trim()}
              </p>
              {showConfidence && seg.confidence !== null && (
                <ConfidenceBadge confidence={seg.confidence} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
