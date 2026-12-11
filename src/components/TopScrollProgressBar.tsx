import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundFx } from '../utils/soundEffects';

/**
 * Slim, emerald-colored progress bar fixed at the very top of the screen
 * that tracks page scroll position with pure GPU transform (scaleX) and zero forced reflow on initial mount.
 */
export const TopScrollProgressBar = React.memo(function TopScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let ticking = false;
    const updateScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const docEl = document.documentElement;
        const totalScrollable = docEl.scrollHeight - window.innerHeight;
        const ratio =
          totalScrollable > 0
            ? Math.min(1, Math.max(0, window.scrollY / totalScrollable))
            : 0;
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${ratio})`;
        }
        if (containerRef.current) {
          containerRef.current.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
        }
        ticking = false;
      });
    };

    // Only measure layout on mount if the page starts already scrolled (avoids initial forced reflow)
    if (window.scrollY > 0) {
      updateScroll();
    }
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed top-0 left-0 right-0 z-[150] h-[3px] bg-slate-950/50 pointer-events-none overflow-hidden"
      role="progressbar"
      aria-valuenow={0}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Page scroll reading progress"
    >
      <div
        ref={barRef}
        style={{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
        className="w-full h-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.95),0_0_4px_rgba(52,211,153,0.9)] transition-transform duration-100 ease-out will-change-transform"
      />
    </div>
  );
});

/**
 * Navigation bar Mute/Unmute button for the subtle, low-volume 'ambient space' audio loop.
 */
export function AmbientSpaceAudioToggle({ className = '' }: { className?: string }) {
  const [isPlaying, setIsPlaying] = useState<boolean>(() => soundFx.isAmbientPlaying());

  useEffect(() => {
    const handleSync = () => {
      setIsPlaying(soundFx.isAmbientPlaying());
    };
    window.addEventListener('ambient-audio-state-changed', handleSync);
    return () => window.removeEventListener('ambient-audio-state-changed', handleSync);
  }, []);

  const handleToggle = () => {
    const active = soundFx.toggleAmbientSpace();
    setIsPlaying(active);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isPlaying}
      aria-label={isPlaying ? 'Mute Ambient Space Audio' : 'Unmute Ambient Space Audio'}
      title={isPlaying ? 'Ambient Space Audio Active (Click to Mute)' : 'Play Subtle Ambient Space Audio Loop'}
      className={`group relative inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0 ${
        isPlaying
          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.28)] hover:bg-emerald-500/25'
          : 'border-white/[0.08] bg-slate-900/70 text-slate-400 hover:text-emerald-300 hover:border-emerald-500/35 hover:bg-slate-900'
      } ${className}`}
    >
      {isPlaying ? (
        <>
          <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          {/* GPU-Composited 3-bar Equalizer Indicator (transform: scaleY only) */}
          <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
            <span className="w-[2px] h-full bg-emerald-400 rounded-full origin-bottom animate-eq-bar-1" />
            <span className="w-[2px] h-full bg-teal-300 rounded-full origin-bottom animate-eq-bar-2" />
            <span className="w-[2px] h-full bg-emerald-400 rounded-full origin-bottom animate-eq-bar-3" />
          </span>
          <span className="hidden sm:inline text-[11px] tracking-wide text-emerald-300">Ambient</span>
        </>
      ) : (
        <>
          <VolumeX className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-400 shrink-0 transition-colors" />
          <span className="hidden sm:inline text-[11px] tracking-wide">Ambient</span>
        </>
      )}
    </button>
  );
}

export default TopScrollProgressBar;
