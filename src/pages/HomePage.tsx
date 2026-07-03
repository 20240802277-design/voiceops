// pages/HomePage.tsx — Animated landing / home page

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic2, Zap, Shield, BarChart3, Brain, Clock,
  ChevronRight, ArrowRight, Headphones, CheckCircle,
  Globe, Activity,
} from 'lucide-react';

// ── Animated counter ──────────────────────────────────────────────────────────
function AnimatedCounter({ to, suffix = '', duration = 1800 }: { to: number; suffix?: string; duration?: number }) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setValue(Math.round(eased * to));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [to, duration]);

  return <span ref={ref}>{value.toLocaleString()}{suffix}</span>;
}

// ── Floating orb particle ────────────────────────────────────────────────────
function FloatingOrbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {/* Large blurred orbs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-500/20 dark:bg-brand-500/10 rounded-full blur-3xl animate-float-slow" />
      <div className="absolute top-1/3 -right-24 w-80 h-80 bg-cyan-500/15 dark:bg-cyan-500/10 rounded-full blur-3xl animate-float-medium" />
      <div className="absolute bottom-0 left-1/3 w-72 h-72 bg-purple-500/15 dark:bg-purple-500/8 rounded-full blur-3xl animate-float-fast" />
      {/* Small dots */}
      {Array.from({ length: 24 }).map((_, i) => (
        <div
          key={i}
          className="absolute w-1 h-1 rounded-full bg-brand-400/40 dark:bg-brand-400/20"
          style={{
            left: `${(i * 37 + 5) % 95}%`,
            top: `${(i * 53 + 10) % 90}%`,
            animationDelay: `${(i * 0.3) % 3}s`,
            animationDuration: `${3 + (i % 4)}s`,
          }}
        />
      ))}
    </div>
  );
}

// ── Animated waveform bars (hero decoration) ──────────────────────────────────
function HeroWaveform() {
  const bars = [8, 20, 12, 28, 16, 32, 10, 24, 36, 14, 26, 30, 18, 22, 34, 8, 28, 16, 24, 32];
  return (
    <div className="flex items-end gap-1 h-16" aria-hidden>
      {bars.map((h, i) => (
        <div
          key={i}
          className="w-2 rounded-full bg-gradient-to-t from-brand-600 to-cyan-400 opacity-80"
          style={{
            height: `${h}px`,
            animation: `waveformBounce ${0.6 + (i % 5) * 0.15}s ease-in-out infinite alternate`,
            animationDelay: `${(i * 0.08).toFixed(2)}s`,
            '--height': `${h}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ── Feature card ─────────────────────────────────────────────────────────────
function FeatureCard({
  icon: Icon,
  title,
  desc,
  color,
  delay = 0,
}: {
  icon: React.ElementType;
  title: string;
  desc: string;
  color: string;
  delay?: number;
}) {
  return (
    <div
      className="group card card-hover p-6 space-y-4 animate-fade-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <h3 className="font-semibold text-surface-900 dark:text-white mb-1.5">{title}</h3>
        <p className="text-sm text-surface-500 dark:text-surface-400 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

// ── Pipeline step ────────────────────────────────────────────────────────────
function PipelineStep({ step, label, sub, isLast }: { step: number; label: string; sub: string; isLast?: boolean }) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md shadow-brand-500/30">
          {step}
        </div>
        {!isLast && <div className="w-0.5 h-12 bg-gradient-to-b from-brand-500/50 to-transparent mt-1" />}
      </div>
      <div className="pt-2">
        <p className="font-semibold text-surface-900 dark:text-white text-sm">{label}</p>
        <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

// ── Main HomePage ────────────────────────────────────────────────────────────
export function HomePage() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const parallax = scrollY * 0.3;

  return (
    <div className="space-y-0 -mx-6 -mt-6 lg:-mx-8 lg:-mt-8">

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-6 py-24 overflow-hidden">
        <FloatingOrbs />

        {/* Gradient mesh background */}
        <div
          className="absolute inset-0 opacity-30 dark:opacity-20 pointer-events-none"
          aria-hidden
          style={{
            background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.4) 0%, transparent 70%)',
            transform: `translateY(${parallax}px)`,
          }}
        />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.06]"
          aria-hidden
          style={{
            backgroundImage: 'linear-gradient(#6366f1 1px, transparent 1px), linear-gradient(to right, #6366f1 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 max-w-4xl mx-auto space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold uppercase tracking-wider animate-fade-in">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            Powered by OpenAI Whisper + GPT-3.5
          </div>

          {/* Headline */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-tight tracking-tight animate-fade-in-up" style={{ animationDelay: '100ms', animationFillMode: 'both' }}>
            <span className="text-surface-900 dark:text-white">AI Transcription</span>
            <br />
            <span className="text-gradient">For Call Centers</span>
          </h1>

          {/* Waveform animation */}
          <div className="flex justify-center animate-fade-in" style={{ animationDelay: '200ms', animationFillMode: 'both' }}>
            <HeroWaveform />
          </div>

          {/* Subheadline */}
          <p className="text-lg sm:text-xl text-surface-600 dark:text-surface-300 max-w-2xl mx-auto leading-relaxed animate-fade-in-up" style={{ animationDelay: '250ms', animationFillMode: 'both' }}>
            Upload customer support calls and get instant transcriptions with
            <strong className="text-surface-900 dark:text-white"> sentiment analysis</strong>,
            <strong className="text-surface-900 dark:text-white"> PII redaction</strong>, and
            <strong className="text-surface-900 dark:text-white"> GPT-powered summaries</strong>.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '350ms', animationFillMode: 'both' }}>
            <Link
              to="/upload"
              id="hero-cta-upload"
              className="group btn-primary px-8 py-3.5 text-base shadow-lg shadow-brand-500/30 hover:shadow-brand-500/50 transition-all duration-300 hover:-translate-y-0.5"
            >
              <Mic2 className="w-5 h-5" />
              Transcribe a Call
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/dashboard"
              id="hero-cta-dashboard"
              className="btn-secondary px-8 py-3.5 text-base hover:-translate-y-0.5 transition-all duration-300"
            >
              <BarChart3 className="w-5 h-5" />
              View Dashboard
            </Link>
          </div>

          {/* Trust line */}
          <div className="flex items-center justify-center gap-6 text-xs text-surface-400 dark:text-surface-500 animate-fade-in" style={{ animationDelay: '500ms', animationFillMode: 'both' }}>
            {['MP3, WAV, FLAC', 'Max 25 MB', '3 Retry Backoff', '16kHz Preprocessed'].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce opacity-40" aria-hidden>
          <ChevronRight className="w-5 h-5 rotate-90 text-surface-400" />
        </div>
      </section>

      {/* ── STATS ─────────────────────────────────────────────────────── */}
      <section className="relative py-16 bg-gradient-to-r from-brand-600 to-indigo-700 dark:from-brand-800 dark:to-indigo-900 overflow-hidden">
        <div className="absolute inset-0 opacity-10" aria-hidden style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 50%, white 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
        <div className="relative max-w-5xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-8 text-white text-center">
          {[
            { label: 'Avg Accuracy', to: 97, suffix: '%' },
            { label: 'Languages Supported', to: 99, suffix: '+' },
            { label: 'Pipeline Stages', to: 4, suffix: '' },
            { label: 'WER Threshold', to: 30, suffix: '%' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-4xl font-extrabold tabular-nums">
                <AnimatedCounter to={stat.to} suffix={stat.suffix} />
              </div>
              <div className="text-sm text-brand-200 mt-1 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────────────────── */}
      <section className="py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-14 space-y-3">
          <p className="section-label">What you get</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-surface-900 dark:text-white">
            Everything a call center needs
          </h2>
          <p className="text-surface-500 dark:text-surface-400 max-w-xl mx-auto">
            From raw audio to actionable intelligence in seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <FeatureCard delay={0} icon={Zap} color="bg-brand-500" title="Instant Transcription" desc="Whisper-powered ASR with Deepgram Nova-2 fallback and 3-retry exponential backoff for 99.9% reliability." />
          <FeatureCard delay={100} icon={Brain} color="bg-purple-500" title="GPT Intelligence" desc="Automatic issue detection, resolution summary, and follow-up actions extracted from every call." />
          <FeatureCard delay={200} icon={Shield} color="bg-emerald-500" title="PII Redaction" desc="Names, phone numbers, card details, and addresses are automatically masked before storage." />
          <FeatureCard delay={300} icon={Activity} color="bg-cyan-500" title="Sentiment Analysis" desc="Real-time positive/negative/neutral scoring per call with confidence percentages." />
          <FeatureCard delay={400} icon={Globe} color="bg-amber-500" title="99+ Languages" desc="Auto-detect or specify a BCP-47 code. The model handles accents, technical jargon, and background noise." />
          <FeatureCard delay={500} icon={BarChart3} color="bg-rose-500" title="WER Analytics" desc="Compare ASR output against ground-truth references with a 30% threshold pass/fail report." />
        </div>
      </section>

      {/* ── PIPELINE ──────────────────────────────────────────────────── */}
      <section className="py-20 px-6 bg-surface-50 dark:bg-surface-900/50">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left — steps */}
          <div className="space-y-2">
            <p className="section-label mb-6">Under the hood</p>
            <h2 className="text-3xl font-bold text-surface-900 dark:text-white mb-10">
              A 4-stage intelligent pipeline
            </h2>
            <div className="space-y-0">
              <PipelineStep step={1} label="Preprocess" sub="pydub + ffmpeg: 16kHz mono WAV, loudness normalize, silence strip" />
              <PipelineStep step={2} label="Transcribe" sub="OpenAI Whisper (primary) → Deepgram Nova-2 (fallback) with retries" />
              <PipelineStep step={3} label="Analyze" sub="GPT-3.5 summarization: issue, resolution, follow-up, sentiment, PII mask" />
              <PipelineStep step={4} label="Deliver" sub="Structured JSON with WER scoring, latency report, and audio archive" isLast />
            </div>
          </div>

          {/* Right — visual card */}
          <div className="card p-6 space-y-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" aria-hidden />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center">
                <Headphones className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-semibold text-surface-900 dark:text-white text-sm">support_call_042.mp3</p>
                <p className="text-xs text-surface-400">24:51 · whisper · en</p>
              </div>
            </div>
            {/* Mock transcript lines */}
            <div className="space-y-2">
              {[
                { speaker: 'Agent', text: 'Thank you for calling support. How can I help you?', conf: 99 },
                { speaker: 'Customer', text: "I'm calling about an unexpected charge on my bill.", conf: 96 },
                { speaker: 'Agent', text: "I apologize for the confusion. Let me check your account.", conf: 98 },
              ].map((line, i) => (
                <div key={i} className="flex gap-2 text-xs">
                  <span className={`font-semibold flex-shrink-0 ${line.speaker === 'Agent' ? 'text-brand-600 dark:text-brand-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {line.speaker}
                  </span>
                  <span className="text-surface-600 dark:text-surface-300">{line.text}</span>
                  <span className="ml-auto text-emerald-500 font-mono flex-shrink-0">{line.conf}%</span>
                </div>
              ))}
            </div>
            {/* Mock intelligence */}
            <div className="pt-3 border-t border-surface-100 dark:border-surface-700 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-surface-400">GPT Intelligence</p>
              <div className="flex gap-2 flex-wrap">
                <span className="badge badge-warning text-[10px]">Issue: Billing charge</span>
                <span className="badge badge-success text-[10px]">Sentiment: Positive 90%</span>
                <span className="badge badge-brand text-[10px]">Follow-up required</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ────────────────────────────────────────────────── */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-cyan-500 flex items-center justify-center mx-auto shadow-xl shadow-brand-500/30">
            <Mic2 className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-surface-900 dark:text-white">
            Ready to transcribe?
          </h2>
          <p className="text-surface-500 dark:text-surface-400">
            Drop an MP3, WAV, or FLAC file and get a full intelligence report in under 30 seconds.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/upload"
              id="bottom-cta-upload"
              className="group btn-primary px-8 py-3.5 text-base shadow-lg shadow-brand-500/30 hover:shadow-brand-500/50 hover:-translate-y-0.5 transition-all duration-300"
            >
              <Mic2 className="w-5 h-5" />
              Get Started — It's Free
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/wer" className="btn-secondary px-6 py-3.5 text-base hover:-translate-y-0.5 transition-all duration-300">
              <Clock className="w-5 h-5" />
              View WER Report
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
