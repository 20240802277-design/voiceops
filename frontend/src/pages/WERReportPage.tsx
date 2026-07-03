// pages/WERReportPage.tsx — WER evaluation report view

import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
  Legend,
} from 'recharts';
import { CheckCircle2, XCircle, BarChart3, Info, RefreshCw } from 'lucide-react';
import { getMockWERScenarios } from '../lib/utils';
import { cn } from '../lib/utils';

const WER_THRESHOLD = 0.3; // 30%

function PassFailBadge({ passed }: { passed: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
        passed
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800'
          : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
      )}
      aria-label={passed ? 'Passed WER threshold' : 'Failed WER threshold'}
    >
      {passed ? (
        <CheckCircle2 className="w-3 h-3" aria-hidden />
      ) : (
        <XCircle className="w-3 h-3" aria-hidden />
      )}
      {passed ? 'PASS' : 'FAIL'}
    </span>
  );
}

interface TooltipPayload {
  name: string;
  value: number;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const wer = payload[0].value;
  const passed = wer <= WER_THRESHOLD;
  return (
    <div className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-3 shadow-card-hover text-sm">
      <p className="font-semibold text-surface-900 dark:text-surface-100 mb-1">{label}</p>
      <p className="text-surface-600 dark:text-surface-300">
        WER:{' '}
        <span className={cn('font-mono font-bold', passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
          {(wer * 100).toFixed(1)}%
        </span>
      </p>
      <p className="text-xs text-surface-400 dark:text-surface-500 mt-0.5">
        Threshold: {(WER_THRESHOLD * 100).toFixed(0)}% — {passed ? '✓ Passes' : '✗ Fails'}
      </p>
    </div>
  );
}

export function WERReportPage() {
  const scenarios = getMockWERScenarios();
  const [showDetail, setShowDetail] = useState<string | null>(null);

  const avgWER = scenarios.reduce((s, x) => s + x.wer, 0) / scenarios.length;
  const passing = scenarios.filter((s) => s.passed);
  const overallPassed = passing.length === scenarios.length;

  const chartData = scenarios.map((s) => ({
    name: s.scenario.replace(' ', '\n'),
    shortName: s.scenario.split(' ').slice(0, 2).join(' '),
    wer: s.wer,
    passed: s.passed,
  }));

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-brand-500" />
            WER Evaluation Report
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400">
            Word Error Rate benchmarks across noise scenarios — threshold: 30%
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border',
              overallPassed
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
            )}
            aria-label={`Overall: ${overallPassed ? 'All scenarios passed' : 'Some scenarios failed'}`}
          >
            {overallPassed ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden />
            ) : (
              <XCircle className="w-4 h-4" aria-hidden />
            )}
            {overallPassed ? 'All Passing' : `${passing.length}/${scenarios.length} Passing`}
          </span>
          <button
            id="wer-refresh"
            className="btn-secondary"
            onClick={() => {}} // In production, re-run the evaluator
            aria-label="Re-run WER evaluation"
          >
            <RefreshCw className="w-4 h-4" />
            Re-run
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Average WER',
            value: `${(avgWER * 100).toFixed(1)}%`,
            sub: avgWER <= WER_THRESHOLD ? 'Below threshold ✓' : 'Above threshold ✗',
            ok: avgWER <= WER_THRESHOLD,
          },
          {
            label: 'Scenarios',
            value: `${scenarios.length}`,
            sub: 'Test scenarios',
            ok: true,
          },
          {
            label: 'Passing',
            value: `${passing.length}`,
            sub: `of ${scenarios.length} scenarios`,
            ok: passing.length === scenarios.length,
          },
          {
            label: 'Threshold',
            value: '30%',
            sub: 'WER acceptance limit',
            ok: true,
          },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs text-surface-500 dark:text-surface-400">{card.label}</p>
            <p className="font-bold text-2xl text-surface-900 dark:text-white mt-1">
              {card.value}
            </p>
            <p
              className={cn(
                'text-xs mt-1',
                card.ok
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400',
              )}
            >
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            WER by Noise Scenario
          </h2>
          <div className="flex items-center gap-3 text-xs text-surface-400 dark:text-surface-500">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-emerald-500" aria-hidden />
              <span>Pass (≤30%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-red-500" aria-hidden />
              <span>Fail (&gt;30%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-0.5 border-t-2 border-dashed border-amber-500" aria-hidden />
              <span>Threshold</span>
            </div>
          </div>
        </div>
        <div aria-label="Bar chart showing WER per scenario" role="img">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 40 }}
              barSize={48}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--tw-border-surface, #e2e8f0)" opacity={0.4} />
              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={60}
              />
              <YAxis
                tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                domain={[0, Math.max(0.7, Math.max(...scenarios.map((s) => s.wer)) + 0.1)]}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={WER_THRESHOLD}
                stroke="#f59e0b"
                strokeDasharray="6 3"
                strokeWidth={2}
                label={{
                  value: '30% threshold',
                  position: 'insideTopRight',
                  fontSize: 10,
                  fill: '#f59e0b',
                }}
              />
              <Bar dataKey="wer" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={entry.passed ? '#10b981' : '#ef4444'}
                    opacity={showDetail === entry.name ? 1 : 0.85}
                    onClick={() =>
                      setShowDetail(showDetail === entry.name ? null : entry.name)
                    }
                    style={{ cursor: 'pointer' }}
                    aria-label={`${entry.name}: WER ${(entry.wer * 100).toFixed(1)}%, ${entry.passed ? 'pass' : 'fail'}`}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Scenario table */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-surface-200 dark:border-surface-700">
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            Scenario Details
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table" aria-label="WER scenario details">
            <thead>
              <tr className="border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 dark:text-surface-400">
                  Scenario
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 dark:text-surface-400">
                  WER
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 dark:text-surface-400">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 dark:text-surface-400">
                  Reference
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-surface-500 dark:text-surface-400">
                  Hypothesis
                </th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s, i) => (
                <tr
                  key={i}
                  className="border-b border-surface-100 dark:border-surface-800 hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-surface-900 dark:text-surface-100">
                    {s.scenario}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'font-mono font-bold text-sm',
                        s.passed
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400',
                      )}
                    >
                      {(s.wer * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <PassFailBadge passed={s.passed} />
                  </td>
                  <td className="px-4 py-3 text-xs text-surface-600 dark:text-surface-400 max-w-[200px] truncate font-mono">
                    {s.reference}
                  </td>
                  <td className="px-4 py-3 text-xs text-surface-500 dark:text-surface-500 max-w-[200px] truncate font-mono">
                    {s.hypothesis}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info note */}
      <div className="flex items-start gap-2 p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
        <Info className="w-4 h-4 text-surface-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-surface-500 dark:text-surface-400">
          WER scenarios are generated by the <code className="font-mono">wer_evaluator.py</code> test
          suite. These benchmarks represent typical call center audio quality conditions. Connect a live
          backend to populate this report with real evaluation data.
        </p>
      </div>
    </div>
  );
}
