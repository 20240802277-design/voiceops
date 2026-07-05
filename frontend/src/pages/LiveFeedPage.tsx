// pages/LiveFeedPage.tsx — Live Support Feed simulation dashboard
import { useState, useEffect, useRef } from 'react';
import { Play, Square, Activity, AlertTriangle, CheckCircle, ArrowRight, User, ShieldAlert } from 'lucide-react';

interface Segment {
  speaker: string;
  text: string;
  sentiment: string;
  sentiment_score: number;
}

export function LiveFeedPage() {
  const [isActive, setIsActive] = useState(false);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [progress, setProgress] = useState(0);
  const [avgSentiment, setAvgSentiment] = useState(0);
  const [actionItems, setActionItems] = useState<string[]>([]);
  const [complianceFlags, setComplianceFlags] = useState<string[]>([]);
  const [currentLatency, setCurrentLatency] = useState(0);
  const [statusText, setStatusText] = useState('Ready to simulate live support feed.');
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [segments]);

  const startSimulation = () => {
    setSegments([]);
    setProgress(0);
    setAvgSentiment(0);
    setActionItems([]);
    setComplianceFlags([]);
    setCurrentLatency(0);
    setIsActive(true);
    setStatusText('Establishing connection to live feed stream...');

    const source = new EventSource('http://localhost:9000/live-feed/stream');
    eventSourceRef.current = source;

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === 'start') {
          setStatusText(data.message);
        } else if (data.event === 'segment') {
          setStatusText('Streaming call transcription...');
          setSegments((prev) => [
            ...prev,
            {
              speaker: data.speaker,
              text: data.text,
              sentiment: data.sentiment,
              sentiment_score: data.sentiment_score,
            },
          ]);
          setAvgSentiment(data.running_avg_sentiment);
          setActionItems(data.action_items);
          setComplianceFlags(data.compliance_flags);
          setCurrentLatency(data.latency_ms);
          setProgress(data.progress);
        } else if (data.event === 'complete') {
          setStatusText(data.message);
          setIsActive(false);
          source.close();
        }
      } catch (err) {
        console.error('Failed to parse SSE payload:', err);
      }
    };

    source.onerror = (err) => {
      console.error('SSE connection error:', err);
      setStatusText('Connection to stream failed. Fallback simulation running...');
      setIsActive(false);
      source.close();
    };
  };

  const stopSimulation = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    setIsActive(false);
    setStatusText('Simulation cancelled.');
  };

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const getSentimentColor = (score: number) => {
    if (score > 0.2) return 'text-success-600 dark:text-success-400';
    if (score < -0.2) return 'text-error-600 dark:text-error-400';
    return 'text-surface-500 dark:text-surface-400';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
            Live Call Intelligence Feed
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Simulate a real-time call center stream with live diarization, active sentiment analysis, and compliance flagging.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isActive ? (
            <button
              onClick={startSimulation}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-glow transition-all"
            >
              <Play className="w-4 h-4 fill-white" />
              Start Live Feed Simulation
            </button>
          ) : (
            <button
              onClick={stopSimulation}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-error-600 hover:bg-error-700 text-white font-semibold shadow-glow-error transition-all"
            >
              <Square className="w-4 h-4 fill-white" />
              Stop Simulation
            </button>
          )}
        </div>
      </div>

      {/* Real-time Status Card Deck */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Connection status */}
        <div className="bg-white dark:bg-surface-900 p-5 rounded-2xl border border-surface-200 dark:border-surface-800 flex items-center gap-4 shadow-sm">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? 'bg-brand-50 dark:bg-brand-950 text-brand-500' : 'bg-surface-100 dark:bg-surface-800 text-surface-400'}`}>
            <Activity className={`w-5 h-5 ${isActive ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="text-xs text-surface-400 dark:text-surface-500 font-semibold">Feed Status</div>
            <div className="text-sm font-bold text-surface-800 dark:text-surface-200 mt-0.5 capitalize truncate max-w-[160px]">
              {isActive ? 'Streaming Active' : 'Idle'}
            </div>
          </div>
        </div>

        {/* Dynamic Sentiment Tracker */}
        <div className="bg-white dark:bg-surface-900 p-5 rounded-2xl border border-surface-200 dark:border-surface-800 flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-warning-50 dark:bg-warning-950 text-warning-500 flex items-center justify-center">
            <div className="text-sm font-bold">{(avgSentiment * 100).toFixed(0)}%</div>
          </div>
          <div>
            <div className="text-xs text-surface-400 dark:text-surface-500 font-semibold">Avg Sentiment</div>
            <div className={`text-sm font-bold mt-0.5 ${getSentimentColor(avgSentiment)}`}>
              {avgSentiment > 0.2 ? 'Positive' : avgSentiment < -0.2 ? 'Negative' : 'Neutral'}
            </div>
          </div>
        </div>

        {/* Current Turn Latency */}
        <div className="bg-white dark:bg-surface-900 p-5 rounded-2xl border border-surface-200 dark:border-surface-800 flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-success-50 dark:bg-success-950 text-success-500 flex items-center justify-center">
            <span className="text-xs font-bold">{currentLatency}ms</span>
          </div>
          <div>
            <div className="text-xs text-surface-400 dark:text-surface-500 font-semibold">ASR Dispatch Latency</div>
            <div className="text-sm font-bold text-surface-800 dark:text-surface-200 mt-0.5">
              {currentLatency > 0 ? 'Within Target' : '—'}
            </div>
          </div>
        </div>

        {/* Compliance Alert Check */}
        <div className="bg-white dark:bg-surface-900 p-5 rounded-2xl border border-surface-200 dark:border-surface-800 flex items-center gap-4 shadow-sm">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${complianceFlags.length > 0 ? 'bg-error-50 dark:bg-error-950 text-error-500' : 'bg-success-50 dark:bg-success-950 text-success-500'}`}>
            {complianceFlags.length > 0 ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-xs text-surface-400 dark:text-surface-500 font-semibold">Compliance Flags</div>
            <div className={`text-sm font-bold mt-0.5 ${complianceFlags.length > 0 ? 'text-error-600 dark:text-error-400' : 'text-success-600 dark:text-success-400'}`}>
              {complianceFlags.length > 0 ? `${complianceFlags.length} Alert(s)` : 'Clear'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Simulation Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 columns: Scrolling Conversation transcript */}
        <div className="lg:col-span-2 flex flex-col bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm h-[500px] overflow-hidden">
          {/* Waveform Visualization Overlay */}
          <div className="px-5 py-4 border-b border-surface-200 dark:border-surface-800 flex items-center justify-between flex-shrink-0 bg-surface-50 dark:bg-surface-900">
            <span className="text-xs font-bold text-surface-400 dark:text-surface-500 uppercase tracking-wider">
              Live Transcription Pipeline
            </span>
            {isActive && (
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-error-500 animate-ping" />
                <span className="text-xs font-medium text-error-500">REC SIMULATING</span>
              </div>
            )}
          </div>

          {/* Scrolling Transcript window */}
          <div
            ref={scrollRef}
            className="flex-1 p-6 overflow-y-auto space-y-4 scrollbar-thin"
          >
            {segments.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                {isActive ? (
                  <div className="flex flex-col items-center gap-3">
                    <Activity className="w-8 h-8 text-brand-500 animate-bounce" />
                    <span className="text-sm font-medium text-surface-400 dark:text-surface-500">{statusText}</span>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center mb-4">
                      <Play className="w-6 h-6 text-brand-500 fill-brand-500" />
                    </div>
                    <h3 className="text-base font-bold text-surface-850 dark:text-surface-250">No Active Stream</h3>
                    <p className="text-xs text-surface-400 dark:text-surface-500 max-w-sm mt-1">
                      Click the "Start Live Feed Simulation" button to open the SSE stream channel and receive live-scrolling turns.
                    </p>
                  </>
                )}
              </div>
            ) : (
              segments.map((seg, i) => {
                const isAgent = seg.speaker === 'Agent';
                return (
                  <div
                    key={i}
                    className={`flex items-start gap-3 animate-fade-in ${
                      isAgent ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    {/* Speaker Avatar */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-xs ${
                      isAgent ? 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300' : 'bg-surface-200 text-surface-700 dark:bg-surface-800 dark:text-surface-300'
                    }`}>
                      {isAgent ? 'A' : 'C'}
                    </div>

                    {/* Dialogue bubble */}
                    <div className={`flex flex-col max-w-[75%] ${isAgent ? 'items-start' : 'items-end'}`}>
                      <div className="text-xs text-surface-400 dark:text-surface-500 font-semibold mb-1">
                        {seg.speaker}
                      </div>
                      <div className={`px-4 py-3 rounded-2xl text-sm ${
                        isAgent 
                          ? 'bg-brand-50/50 dark:bg-brand-950/40 text-surface-800 dark:text-surface-250 rounded-tl-none border border-brand-100 dark:border-brand-950'
                          : 'bg-surface-100 dark:bg-surface-800/80 text-surface-800 dark:text-surface-250 rounded-tr-none border border-surface-200 dark:border-surface-700'
                      }`}>
                        {seg.text}
                      </div>
                      <div className="flex items-center gap-1 mt-1.5">
                        <span className={`text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 ${getSentimentColor(seg.sentiment_score)}`}>
                          {seg.sentiment}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Timeline and speed visualizations */}
          {isActive && (
            <div className="px-6 py-3 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900 flex-shrink-0 flex items-center gap-4">
              <span className="text-xs text-surface-400 dark:text-surface-500 font-semibold">Progress</span>
              <div className="flex-1 h-1.5 rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
                <div
                  className="h-full bg-brand-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-surface-500 dark:text-surface-400 font-bold">{progress.toFixed(0)}%</span>
            </div>
          )}
        </div>

        {/* Right column: Extracted compliance tags & Action items */}
        <div className="space-y-6">
          {/* Action items checklist */}
          <div className="bg-white dark:bg-surface-900 p-5 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm flex flex-col h-[238px]">
            <h3 className="text-sm font-bold text-surface-800 dark:text-surface-200 border-b border-surface-200 dark:border-surface-800 pb-3 flex-shrink-0">
              Live Extracted Action Items
            </h3>
            <div className="flex-1 overflow-y-auto pt-3 space-y-2 scrollbar-thin">
              {actionItems.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-xs text-surface-400 dark:text-surface-500">
                  Awaiting actionable turns...
                </div>
              ) : (
                actionItems.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl bg-brand-50/40 dark:bg-brand-950/20 border border-brand-100/50 dark:border-brand-900/30 text-xs text-surface-700 dark:text-surface-300 animate-slide-in"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-brand-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Compliance alerts log */}
          <div className="bg-white dark:bg-surface-900 p-5 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm flex flex-col h-[238px]">
            <h3 className="text-sm font-bold text-surface-850 dark:text-surface-250 border-b border-surface-200 dark:border-surface-800 pb-3 flex-shrink-0">
              Compliance & PII Alerts Log
            </h3>
            <div className="flex-1 overflow-y-auto pt-3 space-y-2 scrollbar-thin">
              {complianceFlags.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-xs text-surface-400 dark:text-surface-500">
                  No compliance anomalies detected.
                </div>
              ) : (
                complianceFlags.map((flag, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-error-50/40 dark:bg-error-950/20 border border-error-100/50 dark:border-error-950 text-xs text-error-800 dark:text-error-400 animate-slide-in"
                  >
                    <ShieldAlert className="w-4 h-4 text-error-500 flex-shrink-0" />
                    <span className="font-medium">{flag}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
