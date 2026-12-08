import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, FolderKanban, Mail, X } from 'lucide-react';

export interface WelcomeOverlayProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  durationMs?: number;
  onDismiss: () => void;
  onNavigateSection?: (sectionId: string) => void;
  isPreview?: boolean;
}

const EXIT_TRANSITION_MS = 220;

const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  visible,
  title = 'Welcome to the world of Chandru',
  subtitle = '',
  durationMs = 1000,
  onDismiss,
  onNavigateSection,
  isPreview = false,
}) => {
  const [mounted, setMounted] = useState(visible);
  const [phase, setPhase] = useState<'entering' | 'shown' | 'exiting'>('entering');
  const [isPaused, setIsPaused] = useState(false);
  const [progressRatio, setProgressRatio] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  const safeDuration = Math.max(300, Math.min(15000, Number(durationMs) || 1000));
  const remainingRef = useRef<number>(safeDuration);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const dismissedRef = useRef<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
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
      clearTimers();

      if (targetSection && onNavigateSection) {
        onNavigateSection(targetSection);
      }

      if (reducedMotion) {
        setMounted(false);
        onDismiss();
        return;
      }

      setPhase('exiting');
      exitTimerRef.current = window.setTimeout(() => {
        setMounted(false);
        onDismiss();
      }, EXIT_TRANSITION_MS);
    },
    [clearTimers, onDismiss, onNavigateSection, reducedMotion]
  );

  // Sync visibility open / reset
  useEffect(() => {
    if (visible) {
      clearTimers();
      dismissedRef.current = false;
      remainingRef.current = safeDuration;
      setProgressRatio(1);
      setIsPaused(false);
      setMounted(true);

      if (reducedMotion) {
        setPhase('shown');
      } else {
        setPhase('entering');
        const raf = window.requestAnimationFrame(() => {
          setPhase('shown');
        });
        return () => window.cancelAnimationFrame(raf);
      }
    } else if (mounted && !dismissedRef.current) {
      triggerDismiss();
    }
    return undefined;
  }, [visible, safeDuration, reducedMotion, clearTimers]);

  // Countdown timer with clean hover/focus pause & resume
  useEffect(() => {
    if (!mounted || phase === 'exiting' || dismissedRef.current) return undefined;

    if (isPaused) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (startedAtRef.current > 0) {
        const elapsed = performance.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        startedAtRef.current = 0;
        setProgressRatio(Math.max(0, remainingRef.current / safeDuration));
      }
      return undefined;
    }

    const waitMs = Math.max(0, remainingRef.current);
    if (waitMs <= 16) {
      triggerDismiss();
      return undefined;
    }

    startedAtRef.current = performance.now();
    // Kick off single GPU transform scaleX transition to 0 over waitMs
    const raf = window.requestAnimationFrame(() => {
      setProgressRatio(0);
    });

    timerRef.current = window.setTimeout(() => {
      triggerDismiss();
    }, waitMs);

    return () => {
      window.cancelAnimationFrame(raf);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [mounted, phase, isPaused, safeDuration, triggerDismiss]);

  // Escape key immediately dismisses
  useEffect(() => {
    if (!mounted || phase === 'exiting') return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mounted, phase, triggerDismiss]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  if (!mounted) return null;

  const isExiting = phase === 'exiting';
  const isShown = phase === 'shown';
  const transitionClass = reducedMotion
    ? 'transition-none'
    : 'transition-[opacity,transform] duration-[220ms] ease-out';

  const handleFocusOut = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
      setIsPaused(false);
    }
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Welcome'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={handleFocusOut}
      className={`fixed inset-0 z-[120] flex items-center justify-center px-6 py-8 bg-[#040712]/96 ${transitionClass} ${
        isExiting
          ? 'opacity-0 pointer-events-none'
          : isShown
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-auto'
      }`}
    >
      <div
        className={`relative w-full max-w-2xl rounded-2xl bg-[#0a0f1d] border border-white/[0.09] px-7 py-9 sm:px-10 sm:py-11 text-center shadow-[0_24px_70px_rgba(0,0,0,0.72)] ${transitionClass} ${
          isExiting
            ? 'opacity-0 translate-y-2 scale-[0.985]'
            : isShown
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-2 scale-[0.985]'
        }`}
      >
        {/* Top-right immediate close button */}
        <button
          type="button"
          onClick={() => triggerDismiss()}
          aria-label="Close welcome screen"
          className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-400 mb-4">
          <span>Chandru Mohan</span>
          <span aria-hidden="true">·</span>
          <span>{isPreview ? 'Admin Preview' : 'Portfolio'}</span>
          {isPaused && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">Paused</span>
            </>
          )}
        </div>

        {/* Main High-Contrast Headline */}
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white font-luxury text-balance leading-tight">
          {title || 'Welcome to the world of Chandru'}
        </h1>

        {/* Optional Subtitle */}
        {subtitle && subtitle.trim().length > 0 && (
          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            {subtitle}
          </p>
        )}

        {/* GPU-composited hairline progress indicator (scaleX only) */}
        <div className="mt-7 mb-7 mx-auto max-w-xs h-[2px] w-full bg-white/[0.09] rounded-full overflow-hidden">
          <div
            className="h-full w-full bg-emerald-400 origin-left"
            style={{
              transform: `scaleX(${progressRatio})`,
              transitionProperty: 'transform',
              transitionTimingFunction: 'linear',
              transitionDuration:
                reducedMotion || isPaused || progressRatio === 1
                  ? '0ms'
                  : `${Math.max(0, remainingRef.current)}ms`,
            }}
          />
        </div>

        {/* Interactive Actions: Enter Now + Quick Section Jumps */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => triggerDismiss()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0f1d]"
          >
            <span>Enter now</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {onNavigateSection && (
            <>
              <button
                type="button"
                onClick={() => triggerDismiss('projects')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <FolderKanban className="w-4 h-4 text-emerald-400" />
                <span>Projects</span>
              </button>

              <button
                type="button"
                onClick={() => triggerDismiss('contact')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Mail className="w-4 h-4 text-emerald-400" />
                <span>Contact</span>
              </button>
            </>
          )}
        </div>

        <p className="mt-5 text-[11px] text-slate-500">
          Hover or focus to pause · Press Esc to skip
        </p>
      </div>
    </div>
  );
};

export default WelcomeOverlay;
