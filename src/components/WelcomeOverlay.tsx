import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Pause, Play } from 'lucide-react';

export interface WelcomeOverlayProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  durationMs?: number;
  onDismiss: () => void;
  onNavigateSection?: (sectionId: string) => void;
  isPreview?: boolean;
}

const EXIT_TRANSITION_MS = 520;
const MIN_CINEMATIC_DURATION_MS = 3600;
const EASE_CINEMA: [number, number, number, number] = [0.16, 1, 0.3, 1];

const CRAFT_PILLARS = [
  { num: '01', label: 'Distributed Systems' },
  { num: '02', label: 'Product Interfaces' },
  { num: '03', label: 'End-to-End Ownership' },
];

const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  visible,
  title = 'Welcome to the world of Chandru',
  subtitle = 'Principal Systems Architect · Full-Stack Java & Cloud Engineering',
  durationMs = 3600,
  onDismiss,
  onNavigateSection,
  isPreview = false,
}) => {
  const [mounted, setMounted] = useState(visible);
  const [exiting, setExiting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [reducedMotion, setReducedMotion] = useState(false);

  // Respect user-configured longer duration, while guaranteeing enough time for the 3-act cinema sequence
  const totalDuration = Math.max(
    MIN_CINEMATIC_DURATION_MS,
    Math.min(15000, Number(durationMs) || MIN_CINEMATIC_DURATION_MS)
  );

  const elapsedRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const dismissedRef = useRef<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const triggerDismiss = useCallback(
    (targetSection?: string) => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      stopLoop();

      if (targetSection && onNavigateSection) {
        onNavigateSection(targetSection);
      }

      if (reducedMotion) {
        setMounted(false);
        setExiting(false);
        onDismiss();
        return;
      }

      setExiting(true);
      exitTimerRef.current = window.setTimeout(() => {
        setMounted(false);
        setExiting(false);
        onDismiss();
      }, EXIT_TRANSITION_MS);
    },
    [stopLoop, onDismiss, onNavigateSection, reducedMotion]
  );

  // Sync mount & reset on visible change
  useEffect(() => {
    if (visible) {
      stopLoop();
      dismissedRef.current = false;
      elapsedRef.current = 0;
      lastFrameRef.current = 0;
      setProgress(reducedMotion ? 1 : 0);
      setIsPaused(false);
      setExiting(false);
      setMounted(true);
    } else if (mounted && !dismissedRef.current) {
      triggerDismiss();
    }
    return undefined;
  }, [visible, reducedMotion, stopLoop]);

  // Smooth 60fps director timeline driver
  useEffect(() => {
    if (!mounted || exiting || dismissedRef.current) return undefined;

    if (reducedMotion) {
      const t = window.setTimeout(() => triggerDismiss(), 1400);
      return () => window.clearTimeout(t);
    }

    if (isPaused) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = 0;
      return undefined;
    }

    const tick = (now: number) => {
      if (!lastFrameRef.current) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(80, now - lastFrameRef.current);
      lastFrameRef.current = now;
      elapsedRef.current = Math.min(totalDuration, elapsedRef.current + dt);

      const nextRatio = elapsedRef.current / totalDuration;
      setProgress(nextRatio);

      if (elapsedRef.current >= totalDuration) {
        triggerDismiss();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [mounted, exiting, isPaused, reducedMotion, totalDuration, triggerDismiss]);

  // Keyboard shortcuts: Escape to skip, Space to pause/resume
  useEffect(() => {
    if (!mounted || exiting) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerDismiss();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mounted, exiting, triggerDismiss]);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const jumpToAct = (actIndex: 0 | 1 | 2) => {
    const targets = [0.02, 0.36, 0.7];
    elapsedRef.current = totalDuration * targets[actIndex];
    lastFrameRef.current = 0;
    setProgress(targets[actIndex]);
  };

  if (!mounted) return null;

  // Determine current director's cut act (0 = Identity, 1 = Craft Pillars, 2 = Curtain Reveal)
  const activeAct: 0 | 1 | 2 =
    reducedMotion || progress >= 0.66 ? 2 : progress >= 0.33 ? 1 : 0;

  const counterDisplay = String(Math.min(100, Math.round(progress * 100))).padStart(3, '0');
  const displaySubtitle =
    subtitle && subtitle.trim().length > 0
      ? subtitle.trim()
      : 'Principal Systems Architect · Full-Stack Java & Cloud Engineering';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Portfolio Introduction'}
      className="fixed inset-0 z-[130] overflow-hidden select-none"
    >
      {/* Top & Bottom Cinema Split-Curtain Shutters */}
      <motion.div
        initial={{ y: '0%' }}
        animate={{ y: exiting ? '-100%' : '0%' }}
        transition={{ duration: 0.52, ease: EASE_CINEMA }}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#04060c] pointer-events-none"
      />
      <motion.div
        initial={{ y: '0%' }}
        animate={{ y: exiting ? '100%' : '0%' }}
        transition={{ duration: 0.52, ease: EASE_CINEMA }}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#04060c] pointer-events-none"
      />

      {/* Subtle Architectural Vignette & Hairline Frame */}
      <motion.div
        animate={{ opacity: exiting ? 0 : 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="relative z-10 h-full w-full flex flex-col justify-between bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.06)_0%,rgba(4,6,12,0)_62%)]"
      >
        {/* Top Letterbox Bar */}
        <header className="px-6 sm:px-10 md:px-14 h-16 sm:h-20 border-b border-white/[0.07] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs sm:text-sm font-semibold tracking-tight text-white whitespace-nowrap">
              Chandru Mohan
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-400 truncate">
              {isPreview ? 'Intro Sequence Preview' : 'Bengaluru · Portfolio Edition'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume intro' : 'Pause intro'}
              data-compact-btn="true"
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-white/[0.09] hover:border-white/[0.2] text-slate-300 hover:text-white text-xs font-mono inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => triggerDismiss()}
              data-compact-btn="true"
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#f4f2ec] hover:bg-white text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Skip</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Center Widescreen Editorial Stage */}
        <main className="flex-1 flex items-center justify-center px-6 sm:px-12 md:px-16">
          <div className="w-full max-w-5xl mx-auto">
            <AnimatePresence mode="wait">
              {activeAct === 0 && (
                <motion.div
                  key="act-identity"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.42, ease: EASE_CINEMA }}
                  className="text-center space-y-5"
                >
                  <div className="overflow-hidden">
                    <motion.p
                      initial={{ y: '100%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{ duration: 0.55, ease: EASE_CINEMA }}
                      className="text-xs sm:text-sm font-mono text-emerald-400 tracking-[0.2em] uppercase"
                    >
                      01 · Monograph
                    </motion.p>
                  </div>

                  <div className="overflow-hidden py-1">
                    <motion.h1
                      initial={{ y: '105%' }}
                      animate={{ y: '0%' }}
                      transition={{ duration: 0.72, delay: 0.08, ease: EASE_CINEMA }}
                      className="hero-editorial-serif text-4xl sm:text-6xl md:text-7xl lg:text-[84px] font-bold tracking-tight text-white leading-[1.02] text-balance"
                    >
                      Chandru Mohan
                    </motion.h1>
                  </div>

                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.7, delay: 0.25, ease: EASE_CINEMA }}
                    className="mx-auto h-px w-36 sm:w-52 bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent origin-center"
                  />

                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.32, ease: EASE_CINEMA }}
                    className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto"
                  >
                    {displaySubtitle}
                  </motion.p>
                </motion.div>
              )}

              {activeAct === 1 && (
                <motion.div
                  key="act-craft"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.42, ease: EASE_CINEMA }}
                  className="space-y-8 text-center"
                >
                  <p className="text-xs sm:text-sm font-mono text-slate-400 tracking-[0.18em] uppercase">
                    02 · Engineering Discipline
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.1] border-y border-white/[0.1]">
                    {CRAFT_PILLARS.map((pillar, idx) => (
                      <motion.div
                        key={pillar.num}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.5,
                          delay: idx * 0.12,
                          ease: EASE_CINEMA,
                        }}
                        className="py-6 sm:py-9 px-4 sm:px-6 space-y-2"
                      >
                        <span className="block text-xs font-mono text-emerald-400 tabular-nums">
                          {pillar.num}
                        </span>
                        <h2 className="hero-editorial-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">
                          {pillar.label}
                        </h2>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeAct === 2 && (
                <motion.div
                  key="act-enter"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.45, ease: EASE_CINEMA }}
                  className="text-center space-y-6"
                >
                  <p className="text-xs sm:text-sm font-mono text-emerald-400 tracking-[0.18em] uppercase">
                    03 · Selected Works
                  </p>

                  <div className="overflow-hidden py-1">
                    <motion.h1
                      initial={{ y: '60%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{ duration: 0.55, ease: EASE_CINEMA }}
                      className="hero-editorial-serif text-3xl sm:text-5xl md:text-6xl font-bold text-white tracking-tight leading-[1.08] max-w-3xl mx-auto text-balance"
                    >
                      {title || 'Welcome to the world of Chandru'}
                    </motion.h1>
                  </div>

                  <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
                    {displaySubtitle}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => triggerDismiss()}
                      className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#f4f2ec] hover:bg-white text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Enter Portfolio</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {onNavigateSection && (
                      <>
                        <button
                          type="button"
                          onClick={() => triggerDismiss('projects')}
                          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.12] text-slate-200 hover:text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Selected Projects
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerDismiss('contact')}
                          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.12] text-slate-200 hover:text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Contact
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Bottom Letterbox Bar: Scene Scrubbers + Precision Counter + Hairline Progress */}
        <footer className="relative border-t border-white/[0.07]">
          <div className="px-6 sm:px-10 md:px-14 h-16 sm:h-20 flex items-center justify-between gap-4">
            {/* Interactive Act Scrubbers */}
            <div className="flex items-center gap-4 sm:gap-6 text-xs font-mono">
              {(['01 Identity', '02 Craft', '03 Portfolio'] as const).map((label, idx) => {
                const isActive = activeAct === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => jumpToAct(idx as 0 | 1 | 2)}
                    data-compact-btn="true"
                    className={`transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'text-white font-semibold'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Precision Tabular Progress Counter */}
            <div className="flex items-center gap-3 shrink-0 font-mono">
              <span className="hidden md:inline text-[11px] text-slate-500">
                Space to pause · Esc to enter
              </span>
              <span className="text-sm sm:text-base font-semibold text-white tabular-nums">
                {counterDisplay}
                <span className="text-emerald-400 text-xs ml-0.5">%</span>
              </span>
            </div>
          </div>

          {/* Ultra-thin GPU-composited progress hairline */}
          <div className="absolute inset-x-0 top-0 h-[2px] bg-white/[0.06] overflow-hidden">
            <div
              className="h-full w-full bg-emerald-400 origin-left will-change-transform"
              style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }}
            />
          </div>
        </footer>
      </motion.div>
    </div>
  );
};

export default WelcomeOverlay;
