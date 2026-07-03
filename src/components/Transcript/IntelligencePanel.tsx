// components/Transcript/IntelligencePanel.tsx — AI summary cards

import {
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Cpu,
  Clock,
  Smile,
  Frown,
  Meh,
} from 'lucide-react';
import type { TranscriptionResult } from '../../lib/types';
import { cn } from '../../lib/utils';

interface IntelligencePanelProps {
  result: TranscriptionResult;
}

function SentimentBadge({ sentiment, score }: { sentiment?: string; score?: number }) {
  if (!sentiment) return null;
  const s = sentiment.toLowerCase();
  const isPositive = s === 'positive';
  const isNegative = s === 'negative';

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
        isPositive
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800'
          : isNegative
          ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
          : 'bg-surface-100 text-surface-600 border-surface-200 dark:bg-surface-800 dark:text-surface-300 dark:border-surface-700',
      )}
      aria-label={`Call sentiment: ${sentiment}${score !== undefined ? `, confidence ${Math.round(score)}%` : ''}`}
    >
      {isPositive ? (
        <Smile className="w-3 h-3" />
      ) : isNegative ? (
        <Frown className="w-3 h-3" />
      ) : (
        <Meh className="w-3 h-3" />
      )}
      {sentiment}
      {score !== undefined && (
        <span className="opacity-60 ml-0.5">{Math.round(score)}%</span>
      )}
    </div>
  );
}

interface SummaryCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  iconBg: string;
}

function SummaryCard({ icon, label, value, color, iconBg }: SummaryCardProps) {
  if (!value || value === 'None') return null;

  return (
    <div className={cn('rounded-xl p-4 border', color)}>
      <div className="flex items-start gap-3">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', iconBg)}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-60 mb-1">{label}</p>
          <p className="text-sm leading-relaxed">{value}</p>
        </div>
      </div>
    </div>
  );
}

function LatencyBar({ latency }: { latency: NonNullable<TranscriptionResult['latency_report']> }) {
  const preprocess = latency.preprocess_ms ?? 0;
  const transcribe = latency.transcribe_ms ?? 0;
  const intel = latency.intel_ms ?? latency.intelligence_ms ?? 0;
  const total = preprocess + transcribe + intel || 1;

  const stages = [
    { label: 'Preprocess', ms: preprocess, color: 'bg-cyan-500' },
    { label: 'Transcribe', ms: transcribe, color: 'bg-brand-500' },
    { label: 'Analyze', ms: intel, color: 'bg-purple-500' },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wider">
          Pipeline Latency
        </p>
        <div className="flex items-center gap-1.5">
          {latency.intel_ok === false && (
            <span className="badge badge-warning text-[10px]">
              <AlertTriangle className="w-2.5 h-2.5" />
              Intel Fallback
            </span>
          )}
          {latency.intel_ok !== false && (
            <span className="badge badge-success text-[10px]">
              <CheckCircle2 className="w-2.5 h-2.5" />
              All Systems OK
            </span>
          )}
          <span className="font-mono text-xs text-surface-500 dark:text-surface-400">
            {total.toLocaleString()}ms total
          </span>
        </div>
      </div>

      {/* Stacked bar */}
      <div className="flex h-2 rounded-full overflow-hidden gap-0.5" aria-label="Pipeline latency breakdown">
        {stages.map((stage) => {
          const pct = (stage.ms / total) * 100;
          if (pct < 1) return null;
          return (
            <div
              key={stage.label}
              className={cn('h-full rounded-full transition-all', stage.color)}
              style={{ width: `${pct}%` }}
              title={`${stage.label}: ${stage.ms.toLocaleString()}ms`}
              role="img"
              aria-label={`${stage.label}: ${stage.ms.toLocaleString()}ms`}
            />
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 flex-wrap">
        {stages.map((stage) => (
          <div key={stage.label} className="flex items-center gap-1.5">
            <div className={cn('w-2 h-2 rounded-full', stage.color)} aria-hidden />
            <span className="text-[11px] text-surface-500 dark:text-surface-400">
              {stage.label}{' '}
              <span className="font-mono">{stage.ms.toLocaleString()}ms</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IntelligencePanel({ result }: IntelligencePanelProps) {
  const hasSummary = result.summary_issue || result.summary_resolution || result.summary_follow_up;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-purple-500" />
          <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            Call Intelligence
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {result.sentiment && (
            <SentimentBadge sentiment={result.sentiment} score={result.sentiment_score} />
          )}
          {result.summary_engine && (
            <span className="badge badge-brand text-[10px]">
              {result.summary_engine === 'gpt' ? 'GPT-3.5' : 'Extractive'}
            </span>
          )}
        </div>
      </div>

      {/* Summary cards */}
      {hasSummary ? (
        <div className="space-y-2.5">
          <SummaryCard
            icon={<AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
            label="Issue Detected"
            value={result.summary_issue}
            color="bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800/50 dark:text-amber-200"
            iconBg="bg-amber-100 dark:bg-amber-900/50"
          />
          <SummaryCard
            icon={<CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            label="Resolution"
            value={result.summary_resolution}
            color="bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-900/20 dark:border-emerald-800/50 dark:text-emerald-200"
            iconBg="bg-emerald-100 dark:bg-emerald-900/50"
          />
          <SummaryCard
            icon={<ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
            label="Follow-up Action"
            value={result.summary_follow_up}
            color="bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-900/20 dark:border-blue-800/50 dark:text-blue-200"
            iconBg="bg-blue-100 dark:bg-blue-900/50"
          />
        </div>
      ) : (
        <div className="text-center py-6 text-surface-400 dark:text-surface-500 text-sm">
          No intelligence data available for this transcription.
        </div>
      )}

      {/* Action items */}
      {result.action_items && result.action_items.length > 0 && (
        <div className="space-y-2">
          <p className="section-label">Action Items</p>
          <ul className="space-y-1">
            {result.action_items.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-surface-700 dark:text-surface-300">
                <ArrowRight className="w-3.5 h-3.5 text-brand-500 flex-shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Latency report */}
      {result.latency_report && (
        <div className="pt-2 border-t border-surface-200 dark:border-surface-700">
          <LatencyBar latency={result.latency_report} />
        </div>
      )}

      {/* Metadata row */}
      <div className="flex items-center gap-3 flex-wrap text-xs text-surface-400 dark:text-surface-500 pt-1 border-t border-surface-200 dark:border-surface-700">
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {new Date(result.processed_at).toLocaleString()}
        </div>
        <span className="badge badge-neutral font-mono">{result.asr_backend}</span>
        <span className="badge badge-neutral">{result.language?.toUpperCase()}</span>
        {result.flag_reasons && result.flag_reasons.length > 0 && (
          <span className="badge badge-danger">
            <AlertTriangle className="w-2.5 h-2.5" />
            Flagged
          </span>
        )}
      </div>
    </div>
  );
}
