// pages/PrivacyAuditPage.tsx — Privacy Compliance Audit Dashboard
import { useState } from 'react';
import { ShieldCheck, ShieldAlert, CheckCircle2, ChevronRight, Play, Eye, EyeOff } from 'lucide-react';

interface AuditResult {
  category: string;
  raw: string;
  redacted: string;
  passed: boolean;
  leaked_words: string[];
}

interface AuditReport {
  audit_passed: boolean;
  accuracy_percentage: number;
  total_categories_tested: number;
  passed_categories_count: number;
  detailed_results: AuditResult[];
}

export function PrivacyAuditPage() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const runAudit = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:9000/privacy-audit/run');
      const data = await response.json();
      setReport(data);
      // Expand the first case by default
      if (data.detailed_results?.length > 0) {
        setExpandedIndex(0);
      }
    } catch (err) {
      console.error('Privacy compliance audit check failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm animate-fade-in">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0 shadow-glow-sm">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-surface-900 dark:text-white">
              Privacy Compliance Audit
            </h1>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-1 max-w-xl">
              Conduct automated audits against Presidio and SpaCy components. Verifies that support center customer phone numbers, emails, names, and credit cards are fully scrubbed.
            </p>
          </div>
        </div>
        <button
          onClick={runAudit}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold shadow-glow transition-all whitespace-nowrap self-start md:self-center"
        >
          {loading ? (
            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-white" />
          )}
          Run Automated Audit
        </button>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm space-y-4">
          <div className="w-10 h-10 rounded-full border-3 border-brand-500 border-t-transparent animate-spin" />
          <div className="text-sm font-semibold text-surface-500 dark:text-surface-400 animate-pulse">
            Analyzing redaction pipeline security & running leaks inspection...
          </div>
        </div>
      )}

      {/* Audit report display */}
      {report && !loading && (
        <div className="space-y-6 animate-fade-in">
          {/* Summary Audit status */}
          <div className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
            report.audit_passed 
              ? 'bg-success-50/40 dark:bg-success-950/20 border-success-200/50 dark:border-success-900/30' 
              : 'bg-error-50/40 dark:bg-error-950/20 border-error-200/50 dark:border-error-900/30'
          }`}>
            <div className="flex items-center gap-3">
              {report.audit_passed ? (
                <CheckCircle2 className="w-10 h-10 text-success-500 flex-shrink-0" />
              ) : (
                <ShieldAlert className="w-10 h-10 text-error-500 flex-shrink-0" />
              )}
              <div>
                <h2 className="text-base font-bold text-surface-900 dark:text-white">
                  {report.audit_passed ? '100% Redaction Accuracy Audit Passed' : 'Privacy Audit Anomalies Found'}
                </h2>
                <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                  Checked {report.passed_categories_count} of {report.total_categories_tested} categories successfully without PII leaks.
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-2xl font-black ${
                report.audit_passed ? 'text-success-600 dark:text-success-400' : 'text-error-600 dark:text-error-400'
              }`}>
                {report.accuracy_percentage.toFixed(0)}% Accuracy
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-surface-400 dark:text-surface-500">
                Presidio / spaCy engine target
              </span>
            </div>
          </div>

          {/* Test cases list */}
          <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900/50">
              <h3 className="text-xs font-bold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
                Audited PII Category Test Cases
              </h3>
            </div>

            <div className="divide-y divide-surface-200 dark:divide-surface-850">
              {report.detailed_results.map((result, index) => {
                const isExpanded = expandedIndex === index;
                return (
                  <div key={index} className="transition-colors hover:bg-surface-50/30 dark:hover:bg-surface-850/10">
                    {/* Collapsible header row */}
                    <button
                      onClick={() => setExpandedIndex(isExpanded ? null : index)}
                      className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left font-medium"
                    >
                      <div className="flex items-center gap-3">
                        <ChevronRight className={`w-4 h-4 text-surface-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                        <span className="text-sm font-bold text-surface-800 dark:text-white">
                          {result.category} Redaction
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          result.passed
                            ? 'bg-success-100/60 text-success-800 dark:bg-success-950/40 dark:text-success-400'
                            : 'bg-error-100/60 text-error-800 dark:bg-error-950/40 dark:text-error-400'
                        }`}>
                          {result.passed ? 'Compliant' : 'Leak Found'}
                        </span>
                      </div>
                    </button>

                    {/* Collapsible content area */}
                    {isExpanded && (
                      <div className="px-6 pb-5 pt-1 space-y-4 border-t border-surface-100 dark:border-surface-850 bg-surface-50/20 dark:bg-surface-900/30">
                        {/* Comparison box */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Raw block */}
                          <div className="space-y-1.5">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-surface-400 dark:text-surface-500 flex items-center gap-1.5">
                              <EyeOff className="w-3.5 h-3.5" /> Raw Sensitive Input
                            </span>
                            <div className="p-3.5 rounded-xl border border-surface-200 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-950/40 text-xs text-surface-700 dark:text-surface-300 leading-relaxed font-mono">
                              {result.raw}
                            </div>
                          </div>

                          {/* Redacted block */}
                          <div className="space-y-1.5">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-success-500 dark:text-success-400 flex items-center gap-1.5">
                              <Eye className="w-3.5 h-3.5" /> Redacted Output
                            </span>
                            <div className="p-3.5 rounded-xl border border-success-100 dark:border-success-950 bg-success-50/10 dark:bg-success-950/20 text-xs text-surface-800 dark:text-surface-300 leading-relaxed font-mono">
                              {result.redacted.split(/(\[REDACTED \w+\])/g).map((chunk, chunkIdx) => {
                                if (chunk.startsWith('[REDACTED ')) {
                                  return (
                                    <span key={chunkIdx} className="px-1.5 py-0.5 mx-0.5 rounded font-bold bg-warning-100 text-warning-800 dark:bg-warning-950 dark:text-warning-400 border border-warning-200 dark:border-warning-900 animate-pulse-slow">
                                      {chunk}
                                    </span>
                                  );
                                }
                                return chunk;
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Error info if leaked */}
                        {!result.passed && result.leaked_words.length > 0 && (
                          <div className="p-3 rounded-xl bg-error-50 dark:bg-error-950/40 border border-error-200 dark:border-error-900 text-xs text-error-800 dark:text-error-400 font-medium">
                            PII leakage detected: The words {result.leaked_words.map(w => `"${w}"`).join(', ')} were not properly redacted.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
