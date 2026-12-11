import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Pure GPU-composited shimmer block (uses transform: translate3d via .skeleton-shimmer in index.css)
 */
export const SkeletonBlock: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className = '', style }) => (
  <div
    aria-hidden="true"
    style={style}
    className={`relative overflow-hidden bg-[#0d1424] border border-white/[0.045] skeleton-shimmer ${className}`}
  />
);

export interface SkeletonImageProps {
  src?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  fallback?: React.ReactNode;
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement>) => void;
  onError?: () => void;
}

/**
 * Zero-black-flash image frame:
 * - Instant display if already in browser memory cache (0ms fade).
 * - Smooth dark shimmer skeleton while downloading on slow networks.
 * - Priority mode uses fetchPriority="high" + loading="eager" for above-the-fold hero imagery.
 */
export const SkeletonImage: React.FC<SkeletonImageProps> = ({
  src,
  alt,
  className = '',
  containerClassName = 'w-full h-full',
  priority = false,
  referrerPolicy = 'no-referrer',
  fallback,
  onLoad,
  onError,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  useLayoutEffect(() => {
    setFailed(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && !loaded) {
      setLoaded(true);
    }
  }, [src, loaded]);

  if (!src || failed) {
    return fallback ? <>{fallback}</> : null;
  }

  return (
    <div data-skeleton-image="true" className={`relative overflow-hidden bg-[#0b101d] ${containerClassName}`}>
      {/* GPU Shimmer Skeleton while image bytes download */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-[#0d1424] skeleton-shimmer"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/[0.04] via-transparent to-cyan-500/[0.04]" />
        </div>
      )}

      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy={referrerPolicy}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={() => {
          setFailed(true);
          setLoaded(true);
          onError?.();
        }}
        className={`${className} transition-opacity duration-200 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};

export type SectionSkeletonVariant =
  | 'cards'
  | 'coding'
  | 'skills'
  | 'tools'
  | 'timeline'
  | 'credentials';

/**
 * Structural Skeleton Loader for Lazy Section Boundaries (zero spinners, zero black holes)
 */
export const SectionSkeleton: React.FC<{
  variant?: SectionSkeletonVariant;
  minHeight?: string;
  fallbackAnchors?: string[];
}> = ({ variant = 'cards', minHeight = '360px', fallbackAnchors = [] }) => {
  return (
    <div
      role="status"
      style={{ minHeight }}
      aria-busy="true"
      aria-label="Loading section content"
      className="w-full relative space-y-6 py-2"
    >
      {fallbackAnchors.map((anchorId) => (
        <div key={anchorId} id={anchorId} className="absolute -top-24" />
      ))}

      {/* Section Header Skeleton */}
      <div data-skeleton-divider="true" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.06] pb-6">
        <div className="space-y-3 max-w-xl w-full">
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-3 w-36 rounded-md bg-emerald-500/[0.12] border-emerald-500/20" />
            <SkeletonBlock className="h-3 w-16 rounded-md opacity-60" />
          </div>
          <SkeletonBlock className="h-9 w-3/4 max-w-md rounded-lg" />
          <SkeletonBlock className="h-4 w-full max-w-lg rounded-md opacity-70" />
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <SkeletonBlock className="h-10 w-44 rounded-xl hidden sm:block" />
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      {/* Variant Body Skeleton */}
      {variant === 'skills' || variant === 'tools' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              data-skeleton-surface="true"
              className="rounded-2xl bg-[#0a0f1d] border border-white/[0.06] p-4 space-y-3.5"
            >
              <div className="flex items-center gap-3">
                <SkeletonBlock className="w-10 h-10 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <SkeletonBlock className="h-3.5 w-2/3 rounded" />
                  <SkeletonBlock className="h-2.5 w-1/2 rounded opacity-70" />
                </div>
              </div>
              <SkeletonBlock className="h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : variant === 'coding' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              data-skeleton-surface="true"
              className="rounded-2xl bg-[#0a0f1d] border border-white/[0.06] overflow-hidden p-5 space-y-5"
            >
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-3.5 w-32 rounded" />
                <SkeletonBlock className="h-5 w-16 rounded-md" />
              </div>
              <div className="flex items-center gap-3">
                <SkeletonBlock className="w-11 h-11 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <SkeletonBlock className="h-4 w-3/4 rounded" />
                  <SkeletonBlock className="h-3 w-1/2 rounded opacity-75" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <SkeletonBlock className="h-14 rounded-xl" />
                <SkeletonBlock className="h-14 rounded-xl" />
                <SkeletonBlock className="h-14 rounded-xl" />
              </div>
              <SkeletonBlock className="h-28 w-full rounded-xl" />
              <div className="flex items-center gap-2 pt-1">
                <SkeletonBlock className="h-9 w-28 rounded-xl" />
                <SkeletonBlock className="h-9 flex-1 rounded-xl bg-emerald-500/[0.12] border-emerald-500/20" />
              </div>
            </div>
          ))}
        </div>
      ) : variant === 'timeline' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                data-skeleton-surface="true"
                className="rounded-2xl bg-[#0a0f1d] border border-white/[0.06] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <SkeletonBlock className="h-5 w-48 rounded-md" />
                  <SkeletonBlock className="h-4 w-24 rounded-md" />
                </div>
                <SkeletonBlock className="h-3.5 w-36 rounded" />
                <SkeletonBlock className="h-3.5 w-full rounded opacity-75" />
                <SkeletonBlock className="h-3.5 w-5/6 rounded opacity-60" />
              </div>
            ))}
          </div>
          <div className="lg:col-span-5 space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                data-skeleton-surface="true"
                className="rounded-2xl bg-[#0a0f1d] border border-white/[0.06] p-5 space-y-3"
              >
                <SkeletonBlock className="h-5 w-44 rounded-md" />
                <SkeletonBlock className="h-3.5 w-32 rounded" />
                <SkeletonBlock className="h-16 w-full rounded-xl opacity-75" />
              </div>
            ))}
          </div>
        </div>
      ) : variant === 'credentials' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              data-skeleton-surface="true"
              className="rounded-2xl bg-[#0a0f1d] border border-white/[0.06] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <SkeletonBlock className="w-10 h-10 rounded-xl" />
                <SkeletonBlock className="h-5 w-20 rounded-md" />
              </div>
              <div className="space-y-2">
                <SkeletonBlock className="h-5 w-4/5 rounded-md" />
                <SkeletonBlock className="h-3.5 w-1/2 rounded opacity-75" />
              </div>
              <SkeletonBlock className="h-8 w-full rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        /* Editorial Split Lead Feature Card + 3-Card Row */
        <div className="space-y-6">
          <div data-skeleton-surface="true" className="rounded-2xl bg-[#0a0f1d] border border-white/[0.07] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <SkeletonBlock className="lg:col-span-6 h-64 sm:h-80 rounded-none border-0" />
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <SkeletonBlock className="h-3.5 w-24 rounded bg-emerald-500/[0.14] border-emerald-500/20" />
                <SkeletonBlock className="h-8 w-4/5 rounded-lg" />
                <div className="space-y-2">
                  <SkeletonBlock className="h-3.5 w-full rounded opacity-80" />
                  <SkeletonBlock className="h-3.5 w-5/6 rounded opacity-70" />
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <SkeletonBlock className="h-7 w-16 rounded-lg" />
                  <SkeletonBlock className="h-7 w-24 rounded-lg" />
                  <SkeletonBlock className="h-7 w-16 rounded-lg" />
                  <SkeletonBlock className="h-7 w-20 rounded-lg" />
                </div>
              </div>
              <div data-skeleton-divider="true" className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
                <SkeletonBlock className="h-9 w-36 rounded-xl" />
                <SkeletonBlock className="h-9 w-24 rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Full-Viewport Professional Portfolio Skeleton Mode
 * Pixel-matched to the live website (Top Progress Bar + Sticky Navbar + 12-Col Hero + Hairline Details + Featured Showcase).
 */
export const FullPagePortfolioSkeleton: React.FC<{
  statusMessage?: string;
}> = ({ statusMessage }) => {
  return (
    <div
      data-skeleton-root="true"
      role="status"
      aria-busy="true"
      aria-label="Loading portfolio"
      className="min-h-screen bg-[#030712] text-slate-100 font-sans relative overflow-x-hidden"
    >
      {/* Top Indeterminate Emerald Progress Hairline */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[100] skeleton-progress-bar" />

      {/* Sticky Navbar Skeleton */}
      <header data-skeleton-nav="true" className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-white/[0.06] bg-[#030712]/96 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <SkeletonBlock className="w-9 h-9 rounded-xl bg-emerald-500/[0.1] border-emerald-500/20" />
            <div className="space-y-1.5">
              <SkeletonBlock className="h-3.5 w-28 rounded" />
              <SkeletonBlock className="h-2.5 w-36 rounded opacity-65" />
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-4">
            <SkeletonBlock className="h-7 w-14 rounded-lg bg-emerald-500/[0.12] border-emerald-500/20" />
            {Array.from({ length: 8 }).map((_, idx) => (
              <SkeletonBlock key={idx} className="h-3.5 w-14 rounded opacity-75" />
            ))}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <SkeletonBlock className="h-9 w-24 rounded-xl hidden sm:block" />
            <SkeletonBlock className="h-9 w-20 rounded-xl bg-emerald-500/[0.1] border-emerald-500/20" />
          </div>
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 space-y-16">
        {/* Hero Split Skeleton (Matches AboutHeroSection Flagship Layout) */}
        <section className="space-y-10">
          {/* Top Coordinate Hairline Row */}
          <div data-skeleton-divider="true" className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.06]">
            <div className="flex items-center gap-3">
              <SkeletonBlock className="h-3.5 w-28 rounded" />
              <SkeletonBlock className="h-3.5 w-20 rounded opacity-75" />
              <SkeletonBlock className="h-3.5 w-24 rounded bg-emerald-500/[0.14] border-emerald-500/20" />
            </div>
            <SkeletonBlock className="h-8 w-64 rounded-xl hidden sm:block" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8 py-1">
              <div className="space-y-5">
                <SkeletonBlock className="h-4 w-72 max-w-[80%] rounded bg-emerald-500/[0.12] border-emerald-500/20" />
                <SkeletonBlock className="h-16 sm:h-20 w-4/5 max-w-lg rounded-xl" />
                <SkeletonBlock className="h-7 w-3/4 max-w-md rounded-lg opacity-85" />
                <div className="space-y-2.5 pt-2">
                  <SkeletonBlock className="h-4 w-full rounded" />
                  <SkeletonBlock className="h-4 w-11/12 rounded" />
                  <SkeletonBlock className="h-4 w-3/4 rounded opacity-75" />
                </div>
              </div>

              {/* Action Buttons & Social Row */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <SkeletonBlock className="h-11 w-44 rounded-xl bg-emerald-500/[0.16] border-emerald-500/30" />
                  <SkeletonBlock className="h-11 w-32 rounded-xl" />
                  <SkeletonBlock className="h-11 w-28 rounded-xl opacity-75" />
                  <SkeletonBlock className="h-11 w-28 rounded-xl opacity-75" />
                </div>
                <div data-skeleton-divider="true" className="flex items-center gap-2.5 pt-2 border-t border-white/[0.06]">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <SkeletonBlock key={i} className="w-10 h-10 rounded-xl" />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Editorial Portrait Photo Frame Skeleton */}
            <div className="lg:col-span-5">
              <div className="relative w-full min-h-[380px] sm:min-h-[450px] lg:min-h-[500px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0b101d] skeleton-shimmer">
                <div data-skeleton-overlay="true" className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4 bg-gradient-to-t from-[#030712]/95 via-[#030712]/60 to-transparent">
                  <div className="space-y-2">
                    <SkeletonBlock className="h-4 w-28 rounded bg-[#162036]" />
                    <SkeletonBlock className="h-3 w-48 rounded bg-[#131c30] opacity-80" />
                  </div>
                  <SkeletonBlock className="h-5 w-14 rounded bg-emerald-500/[0.18] border-emerald-500/25" />
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Quantitative Proof Strip Skeleton */}
          <div data-skeleton-surface="true" className="rounded-2xl border border-white/[0.07] bg-[#070d1b] grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="p-6 space-y-3">
                <SkeletonBlock className="h-8 w-20 rounded-lg" />
                <SkeletonBlock className="h-3.5 w-32 rounded opacity-75" />
              </div>
            ))}
          </div>

          {/* 12-Col Editorial Bento Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div data-skeleton-surface="true" className="lg:col-span-7 rounded-2xl border border-white/[0.07] bg-[#070d1b] p-7 space-y-4">
              <div data-skeleton-divider="true" className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                <SkeletonBlock className="h-5 w-48 rounded-md" />
                <SkeletonBlock className="h-8 w-40 rounded-xl" />
              </div>
              <SkeletonBlock className="h-4 w-full rounded" />
              <SkeletonBlock className="h-4 w-11/12 rounded opacity-85" />
              <SkeletonBlock className="h-4 w-4/5 rounded opacity-70" />
            </div>
            <div data-skeleton-surface="true" className="lg:col-span-5 rounded-2xl border border-white/[0.07] bg-[#070d1b] p-7 space-y-4">
              <SkeletonBlock className="h-5 w-40 rounded-md" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between py-1">
                  <SkeletonBlock className="h-3 w-20 rounded opacity-70" />
                  <SkeletonBlock className="h-3.5 w-32 rounded" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Projects Showcase Skeleton */}
        <SectionSkeleton variant="cards" minHeight="360px" />

        {statusMessage && (
          <div data-skeleton-toast="true" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900/95 border border-emerald-500/25 text-[11px] font-mono text-slate-300 shadow-2xl">
            {statusMessage}
          </div>
        )}
      </main>
    </div>
  );
};

/**
 * Professional Admin Workspace Skeleton (replaces blank screen / spinner on /admin/dashboard)
 */
export const AdminDashboardSkeleton: React.FC = () => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading admin workspace"
      className="min-h-screen bg-[#030712] text-slate-100 font-sans relative overflow-x-hidden"
    >
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[100] skeleton-progress-bar" />

      {/* Top Admin Header Skeleton */}
      <header className="border-b border-white/[0.08] bg-[#040917] sticky top-0 z-40">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="w-9 h-9 rounded-xl bg-emerald-500/[0.12] border-emerald-500/20" />
            <div className="space-y-1.5">
              <SkeletonBlock className="h-4 w-48 rounded" />
              <SkeletonBlock className="h-3 w-72 rounded opacity-65 hidden sm:block" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-9 w-36 rounded-xl bg-emerald-500/[0.16] border-emerald-500/25" />
            <SkeletonBlock className="h-9 w-20 rounded-xl" />
          </div>
        </div>
      </header>

      {/* Main Sidebar + Workspace Skeleton */}
      <div className="max-w-[1680px] mx-auto px-3 sm:px-5 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sidebar Rail */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 rounded-2xl bg-[#070d1b] border border-white/[0.06] p-3.5 space-y-2.5 h-[78vh]">
          <SkeletonBlock className="h-3 w-24 rounded mb-3 opacity-60" />
          {Array.from({ length: 11 }).map((_, idx) => (
            <SkeletonBlock
              key={idx}
              className={`h-9 w-full rounded-xl ${
                idx === 0 ? 'bg-emerald-500/[0.12] border-emerald-500/20' : ''
              }`}
            />
          ))}
        </aside>

        {/* Main Content Canvas */}
        <main className="lg:col-span-9 xl:col-span-10 space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#070d1b] border border-white/[0.06] p-4 space-y-3"
              >
                <SkeletonBlock className="h-3 w-24 rounded opacity-70" />
                <SkeletonBlock className="h-8 w-20 rounded-lg" />
                <SkeletonBlock className="h-2.5 w-32 rounded opacity-60" />
              </div>
            ))}
          </div>

          {/* Primary Editor Panel */}
          <div className="rounded-2xl bg-[#070d1b] border border-white/[0.06] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
              <div className="space-y-2">
                <SkeletonBlock className="h-5 w-48 rounded-md" />
                <SkeletonBlock className="h-3 w-72 rounded opacity-65" />
              </div>
              <SkeletonBlock className="h-9 w-32 rounded-xl bg-emerald-500/[0.14] border-emerald-500/25" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-2">
                  <SkeletonBlock className="h-3 w-28 rounded opacity-70" />
                  <SkeletonBlock className="h-11 w-full rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

/**
 * Professional Admin Login Skeleton (replaces blank screen while AdminLogin chunk loads)
 */
export const AdminLoginSkeleton: React.FC = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Loading admin portal"
    className="min-h-screen bg-[#020617] flex items-center justify-center p-4 relative"
  >
    <div className="fixed top-0 left-0 right-0 h-[2px] z-[100] skeleton-progress-bar" />
    <div className="w-full max-w-md rounded-2xl bg-[#070d1b] border border-white/[0.08] p-7 space-y-6">
      <div className="flex flex-col items-center space-y-3">
        <SkeletonBlock className="w-12 h-12 rounded-2xl bg-emerald-500/[0.12] border-emerald-500/25" />
        <SkeletonBlock className="h-6 w-48 rounded-lg" />
        <SkeletonBlock className="h-3.5 w-60 rounded opacity-70" />
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-24 rounded" />
          <SkeletonBlock className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-24 rounded" />
          <SkeletonBlock className="h-11 w-full rounded-xl" />
        </div>
        <SkeletonBlock className="h-11 w-full rounded-xl bg-emerald-500/[0.16] border-emerald-500/30" />
      </div>
    </div>
  </div>
);
