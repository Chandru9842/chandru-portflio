import React, { useState, useMemo } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  BarChart2,
  Braces,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  Flame,
  Github,
  Layers,
  Link,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { CodingProfileItem } from '../data/cmsMockData';

interface CodingProfileSpotlightCardProps {
  profile: CodingProfileItem;
  index: number;
  prefersReduced: boolean;
  isExpanded: boolean;
  isSyncing?: boolean;
  onToggleExpand: (id: number) => void;
  soundFx: {
    playClick: (freq?: number) => void;
    playHover: () => void;
    playSuccess: () => void;
    playTab: (freq?: number) => void;
  };
}

export function getCodingPlatformIcon(platform: string) {
  const key = (platform || '').toLowerCase();
  if (key.includes('github')) return Github;
  if (key.includes('leetcode')) return Code2;
  if (key.includes('geeksforgeeks') || key.includes('gfg')) return Cpu;
  if (key.includes('codeforces')) return Activity;
  if (key.includes('codechef')) return Braces;
  if (key.includes('coding ninjas') || key.includes('naukri') || key.includes('code360')) return Terminal;
  if (key.includes('hackerrank')) return Terminal;
  if (key.includes('hackerearth')) return Layers;
  if (key.includes('atcoder')) return BarChart2;
  if (key.includes('topcoder')) return Award;
  return Link;
}

interface PlatformVisualTheme {
  primaryHex: string;
  secondaryHex: string;
  borderClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  fallbackLabels: [string, string, string];
}

function getPlatformVisualTheme(platform: string): PlatformVisualTheme {
  const key = (platform || '').toLowerCase();
  if (key.includes('github')) {
    return {
      primaryHex: '#a855f7',
      secondaryHex: '#38bdf8',
      borderClass: 'hover:border-purple-400/70',
      badgeBgClass: 'bg-purple-500/15 border-purple-400/35',
      badgeTextClass: 'text-purple-300',
      fallbackLabels: ['PUBLIC REPOS', 'STARS EARNED', 'FOLLOWERS'],
    };
  }
  if (key.includes('leetcode')) {
    return {
      primaryHex: '#f59e0b',
      secondaryHex: '#10b981',
      borderClass: 'hover:border-amber-400/70',
      badgeBgClass: 'bg-amber-500/15 border-amber-400/35',
      badgeTextClass: 'text-amber-300',
      fallbackLabels: ['PROBLEMS SOLVED', 'CONTEST RATING', 'GLOBAL RANKING'],
    };
  }
  if (key.includes('geeksforgeeks') || key.includes('gfg')) {
    return {
      primaryHex: '#10b981',
      secondaryHex: '#06b6d4',
      borderClass: 'hover:border-emerald-400/70',
      badgeBgClass: 'bg-emerald-500/15 border-emerald-400/35',
      badgeTextClass: 'text-emerald-300',
      fallbackLabels: ['PROBLEMS SOLVED', 'CODING SCORE', 'INSTITUTE RANK'],
    };
  }
  if (key.includes('codeforces')) {
    return {
      primaryHex: '#f43f5e',
      secondaryHex: '#38bdf8',
      borderClass: 'hover:border-rose-400/70',
      badgeBgClass: 'bg-rose-500/15 border-rose-400/35',
      badgeTextClass: 'text-rose-300',
      fallbackLabels: ['RATING', 'RANK TITLE', 'MAX RATING'],
    };
  }
  if (key.includes('codechef')) {
    return {
      primaryHex: '#d97706',
      secondaryHex: '#fbbf24',
      borderClass: 'hover:border-amber-500/70',
      badgeBgClass: 'bg-amber-500/15 border-amber-500/35',
      badgeTextClass: 'text-amber-300',
      fallbackLabels: ['RATING', 'STARS / DIV', 'GLOBAL RANK'],
    };
  }
  if (key.includes('coding ninjas') || key.includes('naukri') || key.includes('code360')) {
    return {
      primaryHex: '#f97316',
      secondaryHex: '#fbbf24',
      borderClass: 'hover:border-orange-400/70',
      badgeBgClass: 'bg-orange-500/15 border-orange-400/35',
      badgeTextClass: 'text-orange-300',
      fallbackLabels: ['PROBLEMS SOLVED', 'CODE360 RATING', 'TIER / STREAK'],
    };
  }
  if (key.includes('hackerrank')) {
    return {
      primaryHex: '#06b6d4',
      secondaryHex: '#10b981',
      borderClass: 'hover:border-cyan-400/70',
      badgeBgClass: 'bg-cyan-500/15 border-cyan-400/35',
      badgeTextClass: 'text-cyan-300',
      fallbackLabels: ['SKILL BADGES', '5★ GOLD', 'SOLVED'],
    };
  }
  if (key.includes('atcoder')) {
    return {
      primaryHex: '#6366f1',
      secondaryHex: '#38bdf8',
      borderClass: 'hover:border-indigo-400/70',
      badgeBgClass: 'bg-indigo-500/15 border-indigo-400/35',
      badgeTextClass: 'text-indigo-300',
      fallbackLabels: ['ACCEPTED', 'AC RANK', 'PLATFORM'],
    };
  }
  return {
    primaryHex: '#10b981',
    secondaryHex: '#38bdf8',
    borderClass: 'hover:border-emerald-400/70',
    badgeBgClass: 'bg-emerald-500/15 border-emerald-400/35',
    badgeTextClass: 'text-emerald-300',
    fallbackLabels: ['SOLVED', 'RATING / SCORE', 'STANDING'],
  };
}

function formatRelativeDate(raw?: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const diffHours = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const LANG_BAR_COLORS = [
  'bg-emerald-400',
  'bg-sky-400',
  'bg-amber-400',
  'bg-purple-400',
  'bg-rose-400',
];

export default function CodingProfileSpotlightCard({
  profile: p,
  index,
  isExpanded,
  isSyncing = false,
  onToggleExpand,
  soundFx,
}: CodingProfileSpotlightCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const platformKey = p.platformType || p.displayName;
  const IconComponent = getCodingPlatformIcon(platformKey);
  const theme = getPlatformVisualTheme(platformKey);
  const platformKeyLower = (platformKey || '').toLowerCase();
  const platformTone = platformKeyLower.includes('github')
    ? 'github'
    : platformKeyLower.includes('leetcode')
    ? 'leetcode'
    : platformKeyLower.includes('geeksforgeeks') || platformKeyLower.includes('gfg')
    ? 'gfg'
    : platformKeyLower.includes('codeforces')
    ? 'codeforces'
    : platformKeyLower.includes('codechef')
    ? 'codechef'
    : platformKeyLower.includes('coding ninjas') ||
      platformKeyLower.includes('naukri') ||
      platformKeyLower.includes('code360')
    ? 'codingninjas'
    : platformKeyLower.includes('hackerrank')
    ? 'hackerrank'
    : platformKeyLower.includes('atcoder')
    ? 'atcoder'
    : 'default';

  const live = p.liveStats;
  const isLiveSynced = live?.syncStatus === 'live';

  const badgeText = live?.badgeLabel?.trim() || p.badgeLabel?.trim() || (isSyncing ? 'Syncing…' : 'Profile');
  const langText = live?.primaryLanguage?.trim() || p.primaryLanguage?.trim() || '';

  // Strictly real or verified platform-unique primary metrics (never revert to 0)
  const primaryMetrics = useMemo(() => {
    if (Array.isArray(live?.primaryMetrics) && live.primaryMetrics.length >= 3) {
      return live.primaryMetrics.slice(0, 3);
    }
    const solvedFallback =
      live?.problemsSolvedLabel?.trim() ||
      p.problemsSolved?.trim() ||
      (typeof p.verifiedSolved === 'number' && p.verifiedSolved > 0 ? p.verifiedSolved.toLocaleString('en-US') : '') ||
      '—';
    const rankFallback =
      live?.rankLabel?.trim() ||
      p.verifiedRating?.trim() ||
      p.ratingOrRank?.trim() ||
      '—';
    return [
      {
        label: theme.fallbackLabels[0],
        value: solvedFallback,
        tone: 'default' as const,
      },
      {
        label: theme.fallbackLabels[1],
        value: rankFallback,
        tone: 'accent' as const,
      },
      {
        label: theme.fallbackLabels[2],
        value: live?.streakOrPercentile?.trim() || p.streakOrPercentile?.trim() || '—',
        tone: 'secondary' as const,
      },
    ];
  }, [live, p.problemsSolved, p.verifiedSolved, p.verifiedRating, p.ratingOrRank, p.streakOrPercentile, theme.fallbackLabels]);

  // Real difficulty breakdown (LeetCode, GFG, Coding Ninjas)
  const diff = live?.difficultyBreakdown;
  const diffSchool = diff?.school ?? 0;
  const diffBasic = diff?.basic ?? 0;
  const diffEasy = diff?.easy ?? 0;
  const diffMedium = diff?.medium ?? 0;
  const diffHard = diff?.hard ?? 0;
  const diffFoundation = diffSchool + diffBasic;
  const diffTotal = diffFoundation + diffEasy + diffMedium + diffHard;

  // Real language breakdown (GitHub repos by language, LeetCode/GFG/Codeforces problems by language)
  const languageBreakdown = Array.isArray(live?.languageBreakdown)
    ? live.languageBreakdown.filter((l) => l && l.count > 0).slice(0, 5)
    : [];
  const totalLangCount = languageBreakdown.reduce((sum, l) => sum + l.count, 0);

  // Real recent activity (commits / accepted submissions)
  const recentActivity = Array.isArray(live?.recentActivity)
    ? live.recentActivity.slice(0, 4)
    : [];

  // Real platform-specific extra metrics
  const extraMetrics = Array.isArray(live?.extraMetrics)
    ? live.extraMetrics.filter((m) => m && m.label && m.value)
    : [];

  // Admin-authored highlights ONLY (never fabricated boilerplate)
  const customHighlights = Array.isArray(p.highlights)
    ? p.highlights.map((h) => String(h || '').trim()).filter(Boolean)
    : [];

  // Real 28-day activity heatmap ONLY when returned by platform API
  const realHeatmap = Array.isArray(live?.activityHeatmap) && live.activityHeatmap.length > 0
    ? live.activityHeatmap
    : null;
  const heatmapMax = realHeatmap
    ? Math.max(1, ...realHeatmap.map((d) => d.count))
    : 1;
  const heatmapTotalEvents = realHeatmap
    ? realHeatmap.reduce((sum, d) => sum + d.count, 0)
    : 0;
  const heatmapActiveDays = realHeatmap
    ? realHeatmap.filter((d) => d.count > 0).length
    : 0;

  // Real D3 contest rating progression ONLY when real rating history points exist (>= 2 points with real values)
  const realChart = useMemo(() => {
    const rawPts: Array<{ label: string; value: number; date?: string }> | null =
      Array.isArray(live?.ratingHistory) && live.ratingHistory.length >= 2
        ? live.ratingHistory
        : Array.isArray(p.activitySeries) && p.activitySeries.length >= 2
        ? p.activitySeries.map((v, i) => ({ label: `Round ${i + 1}`, value: Number(v) || 0, date: undefined }))
        : null;

    if (!rawPts || rawPts.length < 2) return null;

    // Skip flat unrated curves (e.g., all 1500 before official rating calculation) unless values actually vary
    const values = rawPts.map((pt) => pt.value);
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    if (minV === maxV) return null;

    const width = 280;
    const height = 64;
    const xScale = d3
      .scaleLinear()
      .domain([0, rawPts.length - 1])
      .range([8, width - 8]);
    const pad = (maxV - minV) * 0.18 || 20;
    const yScale = d3
      .scaleLinear()
      .domain([minV - pad, maxV + pad])
      .range([height - 8, 8]);

    const pts = rawPts.map((pt, idx) => ({
      idx,
      val: pt.value,
      label: pt.label,
      date: pt.date,
      cx: xScale(idx),
      cy: yScale(pt.value),
    }));

    const lineGen = d3
      .line<(typeof pts)[0]>()
      .x((d) => d.cx)
      .y((d) => d.cy)
      .curve(d3.curveMonotoneX);

    const areaGen = d3
      .area<(typeof pts)[0]>()
      .x((d) => d.cx)
      .y0(height - 4)
      .y1((d) => d.cy)
      .curve(d3.curveMonotoneX);

    return {
      points: pts,
      linePath: lineGen(pts) || '',
      areaPath: areaGen(pts) || '',
    };
  }, [live?.ratingHistory, p.activitySeries]);

  const activePoint =
    realChart && hoveredPointIdx !== null && realChart.points[hoveredPointIdx]
      ? realChart.points[hoveredPointIdx]
      : realChart
      ? realChart.points[realChart.points.length - 1]
      : null;

  const gradId = `cp-real-grad-${p.id || index}`;

  const handleMouseLeave = () => {
    setIsHovered(false);
    setHoveredPointIdx(null);
  };

  const isGitHub = platformKey.toLowerCase().includes('github');

  return (
    <div className="h-full">
      <div
        data-coding-card="true"
        data-platform-tone={platformTone}
        onMouseEnter={() => {
          setIsHovered(true);
          soundFx.playHover();
        }}
        onMouseLeave={handleMouseLeave}
        className={`glass-card relative rounded-2xl overflow-hidden flex flex-col justify-between h-full group border transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 ${
          isExpanded
            ? 'spotlight-card-active-pulse border-emerald-400/90 bg-gradient-to-b from-[#071324] via-slate-950 to-[#020617] z-30'
            : `border-white/[0.08] ${theme.borderClass} bg-gradient-to-b from-slate-900/95 via-slate-950/98 to-[#020617] shadow-xl shadow-black/60`
        }`}
      >
        {/* Top Platform Signature Accent Bar */}
        <div
          className="h-1 w-full transition-opacity duration-200 opacity-85 group-hover:opacity-100"
          style={{
            background: `linear-gradient(90deg, ${theme.primaryHex}, ${theme.secondaryHex})`,
            boxShadow: isHovered ? `0 0 14px ${theme.primaryHex}` : undefined,
          }}
        />

        {/* Card Top Chrome Bar */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-slate-950/90 border-b border-white/[0.06] text-[10px] font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0 ${
                isLiveSynced ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {isLiveSynced && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
              )}
              <span>{isLiveSynced ? 'Live Synced' : 'Verified Profile'}</span>
            </span>
            {langText && (
              <>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="text-slate-300 truncate hidden sm:inline">{langText}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {p.featured && (
              <span className="px-2 py-0.5 bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[9px] font-mono font-bold uppercase rounded flex items-center gap-1 whitespace-nowrap">
                <Flame className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                <span>Featured</span>
              </span>
            )}
            <button
              type="button"
              data-compact-btn="true"
              onClick={() => {
                soundFx.playClick(isExpanded ? 740 : 920);
                onToggleExpand(p.id);
              }}
              className={`px-2.5 py-1 sm:px-2 sm:py-0.5 rounded-md border text-[10px] font-mono font-semibold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap touch-manipulation ${
                isExpanded
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                  : 'bg-slate-900/90 border-white/[0.1] text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300'
              }`}
            >
              <span>{isExpanded ? 'Collapse' : 'Details'}</span>
              {isExpanded ? (
                <ChevronUp className="w-3 h-3 shrink-0" />
              ) : (
                <ChevronDown className="w-3 h-3 shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Main Card Body */}
        <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-3.5 sm:gap-5 relative z-20">
          <div className="space-y-3.5 sm:space-y-4">
            {/* Platform Identity Header + Badge */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                <div
                  data-coding-icon-box="true"
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-slate-950 border flex items-center justify-center p-2 sm:p-2.5 shrink-0 transition-transform duration-300 group-hover:scale-105 shadow-lg"
                  style={{
                    borderColor: `${theme.primaryHex}55`,
                    boxShadow: `0 0 18px ${theme.primaryHex}24`,
                  }}
                >
                  {p.logoUrl ? (
                    <img
                      src={p.logoUrl}
                      alt={p.displayName}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  ) : (
                    <IconComponent
                      data-coding-accent="true"
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      style={{ color: theme.primaryHex }}
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-base sm:text-lg font-extrabold text-white font-luxury tracking-wide truncate group-hover:text-emerald-300 transition-colors">
                    {p.displayName}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 min-w-0">
                    <span
                      data-coding-accent="true"
                      style={{ color: theme.primaryHex }}
                      className="font-bold truncate"
                    >
                      @{p.username}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-xl border text-[10px] font-mono font-bold whitespace-nowrap ${theme.badgeBgClass} ${theme.badgeTextClass}`}
                >
                  {badgeText}
                </span>
                {langText && (
                  <span className="text-[10px] font-mono text-slate-400 truncate sm:hidden">
                    {langText}
                  </span>
                )}
              </div>
            </div>

            {/* Platform-Unique 3-Column Live KPI Strip */}
            <div data-preserve-grid="true" className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {primaryMetrics.map((metric, mIdx) => {
                const valueColorClass =
                  metric.tone === 'secondary'
                    ? 'text-cyan-300'
                    : metric.tone === 'accent'
                    ? ''
                    : 'text-white';
                return (
                  <div
                    key={`${metric.label}-${mIdx}`}
                    className="p-2 sm:p-2.5 rounded-xl bg-[#040a18]/90 border border-white/[0.06] space-y-0.5 sm:space-y-1 min-w-0"
                  >
                    <span
                      className="text-[8.5px] sm:text-[9px] font-mono text-slate-400 uppercase block truncate"
                      title={metric.label}
                    >
                      {metric.label}
                    </span>
                    {isSyncing && metric.value === '—' ? (
                      <div className="h-4 w-12 rounded bg-white/[0.06] skeleton-shimmer" />
                    ) : (
                      <span
                        data-coding-accent={metric.tone === 'accent' ? 'true' : undefined}
                        className={`text-[11px] sm:text-xs font-mono font-extrabold tabular-nums block truncate ${valueColorClass}`}
                        style={metric.tone === 'accent' ? { color: theme.primaryHex } : undefined}
                        title={metric.value}
                      >
                        {metric.value}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Real Platform Telemetry Box — Strictly Real Data Only */}
            <div className="rounded-2xl bg-[#040917]/95 border border-white/[0.07] p-3 sm:p-3.5 space-y-3 shadow-inner">
              {/* 1. Real Difficulty Split (LeetCode / GFG / Coding Ninjas) */}
              {diffTotal > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-slate-300 font-bold uppercase tracking-wider truncate">
                      Solved Breakdown
                    </span>
                    <span
                      data-coding-accent="true"
                      className="font-bold tabular-nums shrink-0"
                      style={{ color: theme.primaryHex }}
                    >
                      {diffTotal.toLocaleString()} total
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden flex">
                    {diffFoundation > 0 && (
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${(diffFoundation / diffTotal) * 100}%` }}
                        title={`Basic/School: ${diffFoundation}`}
                      />
                    )}
                    {diffEasy > 0 && (
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${(diffEasy / diffTotal) * 100}%` }}
                        title={`Easy: ${diffEasy}`}
                      />
                    )}
                    {diffMedium > 0 && (
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${(diffMedium / diffTotal) * 100}%` }}
                        title={`Medium: ${diffMedium}`}
                      />
                    )}
                    {diffHard > 0 && (
                      <div
                        className="h-full bg-rose-400"
                        style={{ width: `${(diffHard / diffTotal) * 100}%` }}
                        title={`Hard: ${diffHard}`}
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px] font-mono tabular-nums text-slate-400">
                    {diffFoundation > 0 && (
                      <span>
                        Basic <strong className="text-sky-300">{diffFoundation}</strong>
                      </span>
                    )}
                    <span>
                      Easy <strong className="text-emerald-300">{diffEasy}</strong>
                    </span>
                    <span>
                      Med <strong className="text-amber-300">{diffMedium}</strong>
                    </span>
                    <span>
                      Hard <strong className="text-rose-300">{diffHard}</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* 2. Real Language / Stack Breakdown (when no difficulty split, e.g., GitHub / Codeforces) */}
              {diffTotal === 0 && languageBreakdown.length > 0 && totalLangCount > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-slate-300 font-bold uppercase tracking-wider truncate">
                      {isGitHub ? 'Repository Languages' : 'Primary Languages'}
                    </span>
                    <span className="text-slate-400 tabular-nums shrink-0">
                      {languageBreakdown.length} languages
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden flex">
                    {languageBreakdown.map((lang, lIdx) => (
                      <div
                        key={lang.name}
                        className={`h-full ${LANG_BAR_COLORS[lIdx % LANG_BAR_COLORS.length]}`}
                        style={{ width: `${(lang.count / totalLangCount) * 100}%` }}
                        title={`${lang.name}: ${lang.count}`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono tabular-nums text-slate-400">
                    {languageBreakdown.slice(0, 4).map((lang, lIdx) => (
                      <span key={lang.name} className="inline-flex items-center gap-1">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${LANG_BAR_COLORS[lIdx % LANG_BAR_COLORS.length]}`}
                        />
                        <span className="text-slate-300">{lang.name}</span>
                        <strong className="text-slate-400">{lang.count}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Real Contest Rating Progression Chart (ONLY if real contest ratings exist & vary) */}
              {realChart && (
                <div className={`space-y-2 ${diffTotal > 0 || languageBreakdown.length > 0 ? 'pt-2.5 border-t border-white/[0.06]' : ''}`}>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <div className="flex items-center gap-1.5 text-slate-300 font-bold min-w-0">
                      <TrendingUp
                        data-coding-accent="true"
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: theme.primaryHex }}
                      />
                      <span className="truncate">CONTEST RATING HISTORY</span>
                    </div>
                    <span
                      data-coding-accent="true"
                      className="font-bold tabular-nums whitespace-nowrap shrink-0"
                      style={{ color: theme.primaryHex }}
                    >
                      {activePoint ? `${activePoint.val.toLocaleString()}` : ''}
                    </span>
                  </div>

                  <div className="relative h-14 w-full select-none">
                    <svg
                      viewBox="0 0 280 64"
                      className="w-full h-full overflow-visible cursor-crosshair"
                      onMouseLeave={() => setHoveredPointIdx(null)}
                    >
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={theme.primaryHex} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={theme.secondaryHex} stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      {realChart.areaPath && (
                        <path d={realChart.areaPath} fill={`url(#${gradId})`} />
                      )}
                      {realChart.linePath && (
                        <path
                          d={realChart.linePath}
                          fill="none"
                          stroke={theme.primaryHex}
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                      )}
                      {realChart.points.map((pt, idx) => (
                        <circle
                          key={idx}
                          cx={pt.cx}
                          cy={pt.cy}
                          r={hoveredPointIdx === idx ? 4 : 2.5}
                          fill={hoveredPointIdx === idx ? '#ffffff' : theme.primaryHex}
                          className="transition-all cursor-pointer"
                          onMouseEnter={() => setHoveredPointIdx(idx)}
                        >
                          <title>
                            {pt.label}: {pt.val}
                            {pt.date ? ` (${pt.date})` : ''}
                          </title>
                        </circle>
                      ))}
                    </svg>
                  </div>
                </div>
              )}

              {/* 4. Real 28-Day Activity Matrix (ONLY when real calendar/event dates come from platform API) */}
              {realHeatmap && (
                <div
                  className={`space-y-1.5 ${
                    diffTotal > 0 || languageBreakdown.length > 0 || realChart
                      ? 'pt-2.5 border-t border-white/[0.06]'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono text-slate-400">
                    <span className="truncate uppercase">Last 28 Days Activity</span>
                    <span className="text-emerald-400 font-semibold whitespace-nowrap shrink-0 tabular-nums">
                      {heatmapTotalEvents > 0
                        ? `${heatmapTotalEvents} ${isGitHub ? 'events' : 'subs'} · ${heatmapActiveDays}d`
                        : '0 in last 28d'}
                    </span>
                  </div>
                  <div
                    data-preserve-grid="true"
                    className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1"
                  >
                    {realHeatmap.map((day) => {
                      const ratio = day.count > 0 ? day.count / heatmapMax : 0;
                      const level =
                        day.count === 0
                          ? '0'
                          : ratio < 0.35
                          ? '1'
                          : ratio < 0.7
                          ? '2'
                          : '3';
                      const opacity =
                        day.count === 0
                          ? 0.1
                          : ratio < 0.35
                          ? 0.38
                          : ratio < 0.7
                          ? 0.68
                          : 0.96;
                      return (
                        <div
                          key={day.date}
                          data-heatmap-level={level}
                          className="h-2.5 sm:h-3 rounded-[3px] transition-transform duration-200 hover:scale-125"
                          style={{
                            backgroundColor: theme.primaryHex,
                            opacity,
                          }}
                          title={`${day.date}: ${day.count} ${isGitHub ? 'events' : 'submissions'}`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5. Real Meta Summary / Institute / Recent Item Fallback when no heatmap or chart */}
              {!realHeatmap && !realChart && diffTotal === 0 && languageBreakdown.length === 0 && (
                <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {live?.metaSummary ||
                      (isSyncing ? 'Syncing platform metrics…' : 'Open Details for full platform metrics')}
                  </span>
                  <span className={`font-semibold shrink-0 ${isLiveSynced ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {isLiveSynced ? 'LIVE' : 'VERIFIED'}
                  </span>
                </div>
              )}

              {/* Subtle Meta Line (e.g. GFG Institute Name or LeetCode Active Days) */}
              {live?.metaSummary && (realHeatmap || diffTotal > 0 || languageBreakdown.length > 0) && (
                <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                  <span className="truncate" title={live.metaSummary}>
                    {live.metaSummary}
                  </span>
                  <span className={`shrink-0 ${isLiveSynced ? 'text-emerald-400/90' : 'text-slate-400'}`}>
                    {isLiveSynced ? 'LIVE SYNCED' : 'VERIFIED PROFILE'}
                  </span>
                </div>
              )}
            </div>

            {/* Description / Summary */}
            {p.description && (
              <p className="text-[11px] sm:text-xs font-mono text-slate-300 leading-relaxed bg-slate-950/75 border border-white/[0.05] rounded-xl px-3 sm:px-3.5 py-2 sm:py-2.5">
                {p.description}
              </p>
            )}

            {/* Expanded Details / Dossier Drawer — 100% Real Platform Metrics */}
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-[#030712]/95 border border-emerald-500/30 space-y-3.5"
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center justify-between gap-2">
                  <span>{p.platformType || p.displayName} Live Metrics</span>
                  {live?.syncedAt && (
                    <span className="text-slate-400 font-normal normal-case shrink-0">
                      Synced {formatRelativeDate(live.syncedAt)}
                    </span>
                  )}
                </div>

                {/* Real Platform-Specific Metrics Grid */}
                {extraMetrics.length > 0 && (
                  <div data-preserve-grid="true" className="grid grid-cols-2 gap-2">
                    {extraMetrics.map((m, idx) => (
                      <div
                        key={`${m.label}-${idx}`}
                        className="px-2.5 py-2 rounded-xl bg-slate-950/90 border border-white/[0.06] min-w-0"
                      >
                        <div className="text-[9.5px] font-mono text-slate-400 truncate">
                          {m.label}
                        </div>
                        <div
                          className="text-xs font-mono font-bold text-white tabular-nums truncate mt-0.5"
                          title={m.value}
                        >
                          {m.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Language Breakdown inside Details when difficulty was shown on main card */}
                {diffTotal > 0 && languageBreakdown.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Languages Used
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {languageBreakdown.map((lang) => (
                        <span
                          key={lang.name}
                          className="px-2 py-0.5 rounded-md bg-slate-900 border border-white/[0.08] text-[10px] font-mono text-slate-200 tabular-nums"
                        >
                          {lang.name}: <strong className="text-emerald-300">{lang.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Real Recent Activity */}
                {recentActivity.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {isGitHub ? 'Recent Public Activity' : 'Recent Solved Problems'}
                    </div>
                    {recentActivity.map((act, aIdx) => (
                      <div
                        key={aIdx}
                        className="text-[11px] text-slate-300 flex items-center justify-between gap-2"
                      >
                        <span className="truncate" title={act.title}>
                          ▹ {act.title}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 shrink-0 tabular-nums">
                          {formatRelativeDate(act.timestamp) || act.status || ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Admin-authored Highlights ONLY */}
                {customHighlights.length > 0 && (
                  <ul className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                    {customHighlights.map((hl, hIdx) => (
                      <li
                        key={hIdx}
                        className="text-[11px] text-slate-300 flex items-start gap-2"
                      >
                        <span className="text-emerald-400 font-mono font-bold">▹</span>
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {extraMetrics.length === 0 && recentActivity.length === 0 && customHighlights.length === 0 && (
                  <p className="text-[11px] font-mono text-slate-400">
                    {live?.errorNote || 'Click Refresh Live to fetch the latest metrics from this platform.'}
                  </p>
                )}
              </motion.div>
            )}
          </div>

          {/* Handle Copy & Direct Launch Footer */}
          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(p.username);
                setIsCopied(true);
                soundFx.playSuccess();
                setTimeout(() => setIsCopied(false), 2200);
              }}
              className={`min-w-0 max-w-[46%] px-2.5 sm:px-3 py-2 rounded-xl border text-[11px] font-mono transition-all cursor-pointer flex items-center gap-1.5 ${
                isCopied
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                  : 'bg-slate-950/90 hover:bg-slate-900 text-slate-300 hover:text-white border-white/[0.08]'
              }`}
              title={`Copy handle @${p.username}`}
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">@{p.username}</span>
                </>
              )}
            </button>

            <a
              href={p.profileUrl}
              target={p.openInNewTab !== false ? '_blank' : '_self'}
              rel="noopener noreferrer"
              onClick={() => soundFx.playClick()}
              className="flex-1 min-w-0 py-2 px-3 sm:px-3.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-center font-mono text-[11px] font-extrabold uppercase tracking-wider rounded-xl transition-all duration-300 inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/20 whitespace-nowrap"
            >
              <span>Launch Profile</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
