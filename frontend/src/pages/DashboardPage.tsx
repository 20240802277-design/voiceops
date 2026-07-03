// pages/DashboardPage.tsx — History / Dashboard view

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  Trash2,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  BarChart3,
  Clock,
  Mic2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { getJobs, getStats, deleteJob, getLocalHistory } from '../lib/api';
import type { HistoryJob, CallStats } from '../lib/types';
import { formatDuration, formatDate, formatWER, getWERStatus, cn } from '../lib/utils';

type SortKey = 'processed_at' | 'duration_seconds' | 'wer_score' | 'audio_file';
type SortDir = 'asc' | 'desc';

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', color)}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div>
        <p className="text-xs text-surface-500 dark:text-surface-400">{label}</p>
        <p className="font-bold text-lg text-surface-900 dark:text-white leading-tight">
          {value}
        </p>
      </div>
    </div>
  );
}

function WERCell({ wer }: { wer: number | null }) {
  const status = getWERStatus(wer);
  if (status === 'none')
    return <span className="text-surface-400 dark:text-surface-500 text-xs">—</span>;
  return (
    <div className="flex items-center gap-1.5">
      {status === 'pass' ? (
        <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" aria-hidden />
      ) : (
        <XCircle className="w-3.5 h-3.5 text-danger flex-shrink-0" aria-hidden />
      )}
      <span
        className={cn(
          'text-xs font-mono font-medium',
          status === 'pass'
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-red-700 dark:text-red-400',
        )}
      >
        {formatWER(wer)}
      </span>
      <span
        className={cn(
          'text-[9px] font-semibold uppercase tracking-wider',
          status === 'pass'
            ? 'text-emerald-500 dark:text-emerald-500'
            : 'text-red-500 dark:text-red-500',
        )}
        aria-label={status === 'pass' ? 'Passes threshold' : 'Fails threshold'}
      >
        {status}
      </span>
    </div>
  );
}

function SortButton({
  label,
  sortKey,
  currentKey,
  dir,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  currentKey: SortKey;
  dir: SortDir;
  onSort: (k: SortKey) => void;
}) {
  const isActive = currentKey === sortKey;
  return (
    <button
      onClick={() => onSort(sortKey)}
      className={cn(
        'flex items-center gap-1 text-xs font-medium transition-colors',
        isActive
          ? 'text-brand-600 dark:text-brand-400'
          : 'text-surface-400 hover:text-surface-700 dark:hover:text-surface-200',
      )}
      aria-label={`Sort by ${label} ${isActive && dir === 'asc' ? 'descending' : 'ascending'}`}
    >
      {label}
      {isActive ? (
        dir === 'asc' ? (
          <ChevronUp className="w-3 h-3" />
        ) : (
          <ChevronDown className="w-3 h-3" />
        )
      ) : (
        <ChevronDown className="w-3 h-3 opacity-40" />
      )}
    </button>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<HistoryJob[]>([]);
  const [stats, setStats] = useState<CallStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('processed_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedJobs, fetchedStats] = await Promise.all([
        getJobs({ q: query || undefined }).catch(() => getLocalHistory()),
        getStats().catch(() => null),
      ]);
      setJobs(fetchedJobs);
      setStats(fetchedStats);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSort = useCallback(
    (key: SortKey) => {
      if (key === sortKey) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortKey(key);
        setSortDir('desc');
      }
    },
    [sortKey],
  );

  const handleDelete = useCallback(
    async (jobId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (!confirm('Delete this call record? This cannot be undone.')) return;
      setDeletingId(jobId);
      try {
        await deleteJob(jobId);
        setJobs((prev) => prev.filter((j) => j.job_id !== jobId));
      } catch {
        // ignore
      } finally {
        setDeletingId(null);
      }
    },
    [],
  );

  // Filter + sort
  const displayJobs = [...jobs]
    .filter(
      (j) =>
        !query ||
        j.audio_file.toLowerCase().includes(query.toLowerCase()) ||
        j.job_id.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'processed_at') {
        cmp = new Date(a.processed_at).getTime() - new Date(b.processed_at).getTime();
      } else if (sortKey === 'duration_seconds') {
        cmp = a.duration_seconds - b.duration_seconds;
      } else if (sortKey === 'wer_score') {
        cmp = (a.wer_score ?? 999) - (b.wer_score ?? 999);
      } else if (sortKey === 'audio_file') {
        cmp = a.audio_file.localeCompare(b.audio_file);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400">
            All processed call recordings
          </p>
        </div>
        <button
          id="refresh-dashboard"
          onClick={load}
          className="btn-secondary"
          disabled={loading}
          aria-label="Refresh"
        >
          <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="Total Calls"
            value={stats.total_calls.toLocaleString()}
            icon={Mic2}
            color="bg-brand-500"
          />
          <StatCard
            label="Avg Duration"
            value={formatDuration(stats.avg_duration)}
            icon={Clock}
            color="bg-cyan-500"
          />
          <StatCard
            label="Avg WER"
            value={formatWER(stats.avg_wer)}
            icon={BarChart3}
            color="bg-purple-500"
          />
          <StatCard
            label="Flagged Calls"
            value={stats.flagged_count.toLocaleString()}
            icon={AlertTriangle}
            color="bg-amber-500"
          />
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center gap-3 p-4 border-b border-surface-200 dark:border-surface-700">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              id="dashboard-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by filename or job ID…"
              className="input pl-8 text-sm"
              aria-label="Search call history"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-surface-400 dark:text-surface-500">
            <Filter className="w-3.5 h-3.5" />
            {displayJobs.length} records
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table" aria-label="Call history">
            <thead>
              <tr className="border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/50">
                <th className="text-left px-4 py-3 font-medium">
                  <SortButton
                    label="File"
                    sortKey="audio_file"
                    currentKey={sortKey}
                    dir={sortDir}
                    onSort={handleSort}
                  />
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <SortButton
                    label="Date"
                    sortKey="processed_at"
                    currentKey={sortKey}
                    dir={sortDir}
                    onSort={handleSort}
                  />
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <SortButton
                    label="Duration"
                    sortKey="duration_seconds"
                    currentKey={sortKey}
                    dir={sortDir}
                    onSort={handleSort}
                  />
                </th>
                <th className="text-left px-4 py-3 font-medium text-xs text-surface-500 dark:text-surface-400">
                  Backend
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <SortButton
                    label="WER"
                    sortKey="wer_score"
                    currentKey={sortKey}
                    dir={sortDir}
                    onSort={handleSort}
                  />
                </th>
                <th className="text-left px-4 py-3 font-medium text-xs text-surface-500 dark:text-surface-400">
                  Sentiment
                </th>
                <th className="text-right px-4 py-3" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {loading && !jobs.length ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-surface-100 dark:border-surface-800">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="skeleton h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : displayJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-surface-400 dark:text-surface-500">
                    <div className="space-y-2">
                      <Mic2 className="w-8 h-8 mx-auto opacity-30" />
                      <p className="text-sm">No call records yet.</p>
                      <p className="text-xs">
                        Upload your first audio file to get started.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                displayJobs.map((job) => (
                  <tr
                    key={job.job_id}
                    onClick={() => navigate(`/result/${job.job_id}`)}
                    className="border-b border-surface-100 dark:border-surface-800 hover:bg-surface-50 dark:hover:bg-surface-800/50 cursor-pointer transition-colors"
                    role="row"
                    aria-label={`View call: ${job.audio_file}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center flex-shrink-0">
                          <Mic2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-surface-900 dark:text-surface-100 truncate max-w-[200px]">
                            {job.audio_file}
                          </p>
                          <p className="text-[11px] font-mono text-surface-400 dark:text-surface-500">
                            {job.job_id.slice(0, 8)}…
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-surface-500 dark:text-surface-400 whitespace-nowrap">
                      {formatDate(job.processed_at)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-surface-600 dark:text-surface-300 whitespace-nowrap">
                      {formatDuration(job.duration_seconds)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge badge-brand text-[10px] font-mono">
                        {job.asr_backend}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <WERCell wer={job.wer_score} />
                    </td>
                    <td className="px-4 py-3">
                      {job.sentiment ? (
                        <span
                          className={cn(
                            'text-xs font-medium',
                            job.sentiment.toLowerCase() === 'positive'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : job.sentiment.toLowerCase() === 'negative'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-surface-500 dark:text-surface-400',
                          )}
                        >
                          {job.sentiment}
                        </span>
                      ) : (
                        <span className="text-surface-300 dark:text-surface-600 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/result/${job.job_id}`);
                          }}
                          className="p-1.5 rounded-lg text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition-colors"
                          aria-label={`Open ${job.audio_file}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(job.job_id, e)}
                          disabled={deletingId === job.job_id}
                          className="p-1.5 rounded-lg text-surface-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-40"
                          aria-label={`Delete ${job.audio_file}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
