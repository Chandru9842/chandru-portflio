import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart2,
  Braces,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Github,
  Layers,
  Link as LinkIcon,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { CodingProfileItem, LiveCodingStatsSnapshot } from '../data/cmsMockData';
import CodingProfileSpotlightCard from './CodingProfileSpotlightCard';
import {
  CODING_PROFILES_LAYOUTS,
  CodingProfilesLayoutStyle,
} from '../utils/sectionLayoutsConfig';
import {
  fetchLiveCodingStatsClientFallback,
  hasValidLiveMetrics,
  mergeCodingProfileWithLiveStats,
} from '../utils/clientCodingStatsFallback';

interface LiveCodingProfilesSectionProps {
  profiles: CodingProfileItem[];
  prefersReduced?: boolean;
  defaultLayout?: CodingProfilesLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  soundFx?: {
    playClick: (freq?: number) => void;
    playHover: () => void;
    playSuccess: () => void;
    playTab: (freq?: number) => void;
  };
}

interface LiveApiResponse {
  syncedAt?: string;
  profiles?: Array<CodingProfileItem & { liveStats?: LiveCodingStatsSnapshot }>;
}

const MIN_AUTO_REFRESH_INTERVAL_MS = 30_000;
const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getPlatformIcon(platform: string) {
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
  return LinkIcon;
}

function getPlatformAccent(platform: string): string {
  const key = (platform || '').toLowerCase();
  if (key.includes('github')) return 'text-slate-200';
  if (key.includes('leetcode')) return 'text-amber-300';
  if (key.includes('geeksforgeeks') || key.includes('gfg')) return 'text-emerald-300';
  if (key.includes('codeforces')) return 'text-sky-300';
  if (key.includes('codechef')) return 'text-orange-300';
  if (key.includes('coding ninjas') || key.includes('naukri') || key.includes('code360')) return 'text-amber-400';
  if (key.includes('hackerrank')) return 'text-emerald-400';
  if (key.includes('atcoder')) return 'text-indigo-300';
  return 'text-emerald-300';
}

function extractLeadingInteger(label?: string): number {
  if (!label) return 0;
  const match = label.replace(/,/g, '').match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

function formatSyncTime(iso?: string): string {
  if (!iso) return 'Not synced yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatActivityDate(raw?: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const diffHours = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const NOOP_SOUND_FX = {
  playClick: () => {},
  playHover: () => {},
  playSuccess: () => {},
  playTab: () => {},
};

const LiveCodingProfilesSection: React.FC<LiveCodingProfilesSectionProps> = ({
  profiles,
  prefersReduced = false,
  defaultLayout = 'arena-cards',
  allowVisitorLayoutSwitch = true,
  soundFx = NOOP_SOUND_FX,
}) => {
  const [liveStatsById, setLiveStatsById] = useState<Record<number, LiveCodingStatsSnapshot>>({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<CodingProfilesLayoutStyle>(defaultLayout);
  const [spotlightId, setSpotlightId] = useState<number | null>(null);
  const lastFetchRef = useRef<number>(0);
  const isMountedRef = useRef(true);
  const profilesRef = useRef<CodingProfileItem[]>(profiles);

  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  useEffect(() => {
    setSelectedLayout(defaultLayout);
  }, [defaultLayout]);

  const activeLayout: CodingProfilesLayoutStyle = allowVisitorLayoutSwitch
    ? selectedLayout
    : defaultLayout;

  const syncLiveProfiles = useCallback(async (forceRefresh = false) => {
    const now = Date.now();
    if (!forceRefresh && now - lastFetchRef.current < MIN_AUTO_REFRESH_INTERVAL_MS) {
      return;
    }
    lastFetchRef.current = now;
    setIsSyncing(true);

    const currentProfiles = profilesRef.current || [];
    const nextStatsById: Record<number, LiveCodingStatsSnapshot> = {};

    try {
      // 1. Try server-side live aggregator first (strict 5s timeout)
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const endpoint = forceRefresh
          ? '/api/coding-profiles/live?refresh=1'
          : '/api/coding-profiles/live';
        const res = await fetch(endpoint, { cache: 'no-store', signal: controller.signal });
        if (res.ok) {
          const data: LiveApiResponse = await res.json();
          if (Array.isArray(data.profiles)) {
            for (const item of data.profiles) {
              const live = item?.liveStats;
              if (!live || !hasValidLiveMetrics(live)) continue;
              const match = currentProfiles.find(
                (p) =>
                  p.id === item.id ||
                  p.profileUrl?.trim().toLowerCase() === item.profileUrl?.trim().toLowerCase() ||
                  (p.platformType?.toLowerCase() === item.platformType?.toLowerCase() &&
                    p.username?.toLowerCase() === item.username?.toLowerCase())
              );
              if (match) {
                nextStatsById[match.id] = live;
              }
            }
          }
        }
      } catch {
        // Backend unavailable or timed out; fall through to per-profile client fetcher
      } finally {
        clearTimeout(timer);
      }

      // 2. For any profile not yet live-synced (e.g. Firestore-only profiles or timed-out server),
      //    fetch via client-side CORS-safe live APIs (each enforces its own strict 5s timeout)
      const missingProfiles = currentProfiles.filter((p) => {
        const existing = nextStatsById[p.id];
        return !(existing && existing.syncStatus === 'live' && hasValidLiveMetrics(existing));
      });

      if (missingProfiles.length > 0) {
        await Promise.allSettled(
          missingProfiles.map(async (prof) => {
            // Try backend resolve-url (for CORS-restricted platforms like GFG/CodeChef) + client fallback
            let resolvedLive: LiveCodingStatsSnapshot | null = null;

            const clientResult = await fetchLiveCodingStatsClientFallback(
              prof.profileUrl,
              prof.platformType || prof.displayName,
              prof.username
            ).catch(() => ({ parsed: null, liveStats: null }));

            if (clientResult.liveStats && hasValidLiveMetrics(clientResult.liveStats)) {
              resolvedLive = clientResult.liveStats;
            } else {
              const resolveCtrl = new AbortController();
              const resolveTimer = setTimeout(() => resolveCtrl.abort(), 5000);
              try {
                const r = await fetch('/api/coding-profiles/resolve-url', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    profileUrl: prof.profileUrl,
                    hintPlatform: prof.platformType || prof.displayName,
                    hintUsername: prof.username,
                  }),
                  signal: resolveCtrl.signal,
                });
                if (r.ok) {
                  const payload = await r.json().catch(() => null);
                  if (payload?.liveStats && hasValidLiveMetrics(payload.liveStats)) {
                    resolvedLive = payload.liveStats;
                  }
                }
              } catch {
                // Keep saved Firestore/manual stats safely
              } finally {
                clearTimeout(resolveTimer);
              }
            }

            if (resolvedLive && hasValidLiveMetrics(resolvedLive)) {
              nextStatsById[prof.id] = resolvedLive;
            }
          })
        );
      }

      if (!isMountedRef.current) return;
      if (Object.keys(nextStatsById).length > 0) {
        setLiveStatsById((prev) => ({ ...prev, ...nextStatsById }));
      }
      setLastSyncedAt(new Date().toISOString());
    } catch {
      // Keep existing saved Firestore/manual stats seamlessly on network hiccups
    } finally {
      if (isMountedRef.current) {
        setIsSyncing(false);
      }
    }
  }, []);

  const profileSignature = useMemo(
    () => profiles.map((p) => `${p.id}:${p.platformType}:${p.username}:${p.profileUrl}`).join('|'),
    [profiles]
  );

  useEffect(() => {
    isMountedRef.current = true;
    lastFetchRef.current = 0;
    syncLiveProfiles(false);
    return () => {
      isMountedRef.current = false;
    };
  }, [syncLiveProfiles, profileSignature]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const elapsed = Date.now() - lastFetchRef.current;
        if (elapsed >= MIN_AUTO_REFRESH_INTERVAL_MS) {
          syncLiveProfiles(true);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [syncLiveProfiles]);

  const mergedProfiles = useMemo(() => {
    return profiles.map((p) => {
      const incoming = liveStatsById[p.id] || null;
      return mergeCodingProfileWithLiveStats(p, incoming);
    });
  }, [profiles, liveStatsById]);

  useEffect(() => {
    if (mergedProfiles.length === 0) {
      setSpotlightId(null);
      return;
    }
    if (!mergedProfiles.some((p) => p.id === spotlightId)) {
      setSpotlightId(mergedProfiles[0].id);
    }
  }, [mergedProfiles, spotlightId]);

  const activeSpotlight = useMemo(() => {
    return mergedProfiles.find((p) => p.id === spotlightId) || mergedProfiles[0] || null;
  }, [mergedProfiles, spotlightId]);

  const summary = useMemo(() => {
    let totalProblemsSolved = 0;
    let githubRepos = 0;
    let liveCount = 0;

    for (const p of mergedProfiles) {
      const platformLower = (p.platformType || p.displayName || '').toLowerCase();
      const live = p.liveStats;
      if (live && live.syncStatus === 'live') {
        liveCount += 1;
      }

      if (platformLower.includes('github')) {
        const repoMetric = live?.extraMetrics?.find((m) =>
          m.label.toLowerCase().includes('repo')
        );
        const count = repoMetric
          ? extractLeadingInteger(repoMetric.value)
          : (typeof live?.solvedCount === 'number' && live.solvedCount > 0 ? live.solvedCount : 0) ||
            (typeof p.verifiedSolved === 'number' && p.verifiedSolved > 0 ? p.verifiedSolved : 0) ||
            extractLeadingInteger(p.problemsSolved) ||
            extractLeadingInteger(p.ratingOrRank);
        githubRepos += count;
      } else {
        const solved =
          (typeof live?.solvedCount === 'number' && live.solvedCount > 0 ? live.solvedCount : 0) ||
          (typeof p.verifiedSolved === 'number' && p.verifiedSolved > 0 ? p.verifiedSolved : 0) ||
          extractLeadingInteger(p.problemsSolved);
        totalProblemsSolved += solved;
      }
    }

    return {
      totalProblemsSolved,
      githubRepos,
      liveCount,
      totalCount: mergedProfiles.length,
    };
  }, [mergedProfiles]);

  const extractProfileView = (profile: CodingProfileItem) => {
    const platformName = profile.displayName || profile.platformType || 'Coding Profile';
    const platformKey = (profile.platformType || platformName).toLowerCase();
    const IconComponent = getPlatformIcon(platformKey);
    const accentClass = getPlatformAccent(platformKey);
    const live = profile.liveStats;
    const isLive = live?.syncStatus === 'live';
    const safeUrl = isSafeExternalUrl(profile.profileUrl) ? profile.profileUrl : '';

    const pm = Array.isArray(live?.primaryMetrics) && live.primaryMetrics.length >= 3
      ? live.primaryMetrics
      : null;

    const metric1Label = pm
      ? pm[0].label
      : platformKey.includes('github')
      ? 'Public Repos'
      : platformKey.includes('codeforces') || platformKey.includes('codechef')
      ? 'Rating'
      : 'Problems Solved';
    const metric2Label = pm
      ? pm[1].label
      : platformKey.includes('github')
      ? 'Stars Earned'
      : platformKey.includes('geeksforgeeks') || platformKey.includes('gfg')
      ? 'Coding Score'
      : platformKey.includes('leetcode')
      ? 'Contest Rating'
      : 'Rating / Rank';
    const metric3Label = pm
      ? pm[2].label
      : platformKey.includes('github')
      ? 'Followers'
      : platformKey.includes('leetcode')
      ? 'Global Ranking'
      : platformKey.includes('geeksforgeeks') || platformKey.includes('gfg')
      ? 'Institute Rank'
      : 'Standing';

    const primarySolved = pm ? pm[0].value : (live?.problemsSolvedLabel || profile.problemsSolved || '—');
    const primaryRank = pm ? pm[1].value : (live?.rankLabel || profile.ratingOrRank || '—');
    const secondaryStat = pm ? pm[2].value : (live?.streakOrPercentile || profile.streakOrPercentile || '—');

    const languages = live?.primaryLanguage || profile.primaryLanguage || '';
    const badge = live?.badgeLabel || profile.badgeLabel || '';
    const diff = live?.difficultyBreakdown;
    const diffBasic = (diff?.school ?? 0) + (diff?.basic ?? 0);
    const diffEasy = diff?.easy ?? 0;
    const diffMedium = diff?.medium ?? 0;
    const diffHard = diff?.hard ?? 0;
    const diffTotal = diffBasic + diffEasy + diffMedium + diffHard;
    const recentItems = Array.isArray(live?.recentActivity)
      ? live.recentActivity.slice(0, 4)
      : [];
    const extraMetrics = Array.isArray(live?.extraMetrics)
      ? live.extraMetrics.slice(0, 6)
      : [];
    const highlights = Array.isArray(profile.highlights)
      ? profile.highlights.filter(Boolean)
      : [];

    return {
      platformName,
      IconComponent,
      accentClass,
      live,
      isLive,
      safeUrl,
      metric1Label,
      metric2Label,
      metric3Label,
      primarySolved,
      primaryRank,
      secondaryStat,
      languages,
      badge,
      diffBasic,
      diffEasy,
      diffMedium,
      diffHard,
      diffTotal,
      recentItems,
      extraMetrics,
      highlights,
    };
  };

  return (
    <div className="space-y-8">
      {/* Hairline Aggregate Live Summary Bar + Layout Switcher */}
      <div className="relative border-y border-white/[0.08] py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {isSyncing && (
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[2px] skeleton-progress-bar"
          />
        )}
        <div data-preserve-grid="true" className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-10">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
              Problems Solved
            </div>
            {isSyncing && summary.totalProblemsSolved === 0 ? (
              <div className="mt-1.5 h-8 w-24 rounded-lg bg-[#0d1424] border border-white/[0.05] skeleton-shimmer" />
            ) : (
              <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight mt-0.5">
                {summary.totalProblemsSolved > 0
                  ? summary.totalProblemsSolved.toLocaleString()
                  : '—'}
              </div>
            )}
          </div>

          {summary.githubRepos > 0 && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                GitHub Public Repos
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight mt-0.5">
                {summary.githubRepos.toLocaleString()}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
              Live Synced Platforms
            </div>
            {isSyncing && !lastSyncedAt ? (
              <div className="mt-1.5 h-8 w-20 rounded-lg bg-[#0d1424] border border-emerald-500/15 skeleton-shimmer" />
            ) : (
              <div className="text-2xl sm:text-3xl font-bold text-emerald-300 tabular-nums tracking-tight mt-0.5">
                {summary.liveCount}
                <span className="text-base font-normal text-slate-400">
                  /{summary.totalCount}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between xl:justify-end gap-3">
          {allowVisitorLayoutSwitch && (
            <div
              role="tablist"
              aria-label="Coding profiles layout"
              className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
            >
              {CODING_PROFILES_LAYOUTS.map((layout) => {
                const isActive = activeLayout === layout.id;
                return (
                  <button
                    key={layout.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedLayout(layout.id)}
                    className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {layout.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="text-xs font-mono text-slate-400 hidden sm:block">
              {isSyncing
                ? 'Syncing...'
                : lastSyncedAt
                ? `Updated ${formatSyncTime(lastSyncedAt)}`
                : 'Auto-syncs live'}
            </div>

            <button
              type="button"
              onClick={() => syncLiveProfiles(true)}
              disabled={isSyncing}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/[0.1] hover:border-emerald-400/40 text-xs font-mono font-semibold text-slate-200 inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : 'Refresh Live'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* LAYOUT 0: ARENA CARDS (Platform-Unique Live Telemetry Cards) */}
      {activeLayout === 'arena-cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {mergedProfiles.map((profile, idx) => (
            <CodingProfileSpotlightCard
              key={profile.id || `arena-card-${idx}`}
              profile={profile}
              index={idx}
              prefersReduced={prefersReduced}
              isExpanded={expandedId === profile.id}
              isSyncing={isSyncing}
              onToggleExpand={(id) =>
                setExpandedId((prev) => (prev === id ? null : id))
              }
              soundFx={soundFx}
            />
          ))}
        </div>
      )}

      {/* LAYOUT 1: TELEMETRY GRID (3-Column Detailed Live Cards) */}
      {activeLayout === 'telemetry-grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {mergedProfiles.map((profile, idx) => {
            const v = extractProfileView(profile);
            const IconComponent = v.IconComponent;
            const isExpanded = expandedId === profile.id;

            return (
              <motion.article
                key={profile.id || `live-coding-${idx}`}
                initial={{ opacity: 1, y: 0 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between rounded-2xl bg-[#0a0f1d] border border-white/[0.08] hover:border-white/[0.2] p-6 transition-colors"
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-slate-950 border border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden">
                        {profile.logoUrl ? (
                          <img
                            src={profile.logoUrl}
                            alt={v.platformName}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 object-contain"
                          />
                        ) : (
                          <IconComponent className={`w-5 h-5 ${v.accentClass}`} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] font-mono">
                          <span className={`inline-flex items-center gap-1.5 ${v.isLive ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                            {v.isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />}
                            <span>{v.isLive ? 'Live Synced' : 'Verified Profile'}</span>
                          </span>
                          {v.badge && (
                            <>
                              <span className="text-slate-600" aria-hidden="true">·</span>
                              <span className="text-slate-400 truncate">{v.badge}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-white tracking-tight truncate">
                          {v.platformName}
                        </h3>
                        <p className="text-xs font-mono text-slate-400 truncate">
                          @{profile.username}
                        </p>
                      </div>
                    </div>

                    {v.safeUrl && (
                      <a
                        href={v.safeUrl}
                        target={profile.openInNewTab !== false ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        aria-label={`Open ${v.platformName} profile`}
                        className="p-2 rounded-xl border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/[0.25] transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  <div data-preserve-grid="true" className="grid grid-cols-2 gap-3 sm:gap-4 py-3.5 sm:py-4 border-y border-white/[0.07]">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400 truncate">
                        {v.metric1Label}
                      </div>
                      <div className="text-lg font-bold text-white tabular-nums mt-0.5 truncate" title={v.primarySolved}>
                        {v.primarySolved}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400 truncate">
                        {v.metric2Label}
                      </div>
                      <div className={`text-lg font-bold tabular-nums mt-0.5 truncate ${v.accentClass}`} title={v.primaryRank}>
                        {v.primaryRank}
                      </div>
                    </div>

                    {v.secondaryStat && v.secondaryStat !== '—' && (
                      <div className="col-span-2 pt-2 border-t border-white/[0.05] flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400 font-mono uppercase text-[10px] tracking-wider">{v.metric3Label}</span>
                        <span className="text-slate-200 font-mono font-semibold truncate tabular-nums">
                          {v.secondaryStat}
                        </span>
                      </div>
                    )}
                  </div>

                  {v.diffTotal > 0 && (
                    <div className="space-y-2">
                      <div className="h-1.5 w-full rounded-full overflow-hidden bg-slate-900 flex">
                        {v.diffBasic > 0 && (
                          <div className="h-full bg-sky-400" style={{ width: `${(v.diffBasic / v.diffTotal) * 100}%` }} />
                        )}
                        {v.diffEasy > 0 && (
                          <div className="h-full bg-emerald-400" style={{ width: `${(v.diffEasy / v.diffTotal) * 100}%` }} />
                        )}
                        {v.diffMedium > 0 && (
                          <div className="h-full bg-amber-400" style={{ width: `${(v.diffMedium / v.diffTotal) * 100}%` }} />
                        )}
                        {v.diffHard > 0 && (
                          <div className="h-full bg-rose-400" style={{ width: `${(v.diffHard / v.diffTotal) * 100}%` }} />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
                        {v.diffBasic > 0 && <span>Basic <strong className="text-sky-300">{v.diffBasic}</strong></span>}
                        <span>Easy <strong className="text-emerald-300">{v.diffEasy}</strong></span>
                        <span>Med <strong className="text-amber-300">{v.diffMedium}</strong></span>
                        <span>Hard <strong className="text-rose-300">{v.diffHard}</strong></span>
                      </div>
                    </div>
                  )}

                  {v.extraMetrics.length > 0 && (
                    <div data-preserve-grid="true" className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      {v.extraMetrics.map((m, mIdx) => (
                        <div key={`${m.label}-${mIdx}`} className="flex items-baseline justify-between gap-2 min-w-0">
                          <span className="text-slate-400 font-mono text-[11px] truncate">{m.label}</span>
                          <span className="text-slate-200 font-mono font-semibold tabular-nums shrink-0">{m.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {v.recentItems.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                      <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                        Recent Activity
                      </div>
                      <ul className="space-y-1.5">
                        {v.recentItems.slice(0, 3).map((item, rIdx) => (
                          <li key={`${item.title}-${rIdx}`} className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-slate-300 truncate">{item.title}</span>
                            <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                              {formatActivityDate(item.timestamp) || item.status || ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {v.recentItems.length === 0 && profile.description && (
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                      {profile.description}
                    </p>
                  )}

                  {isExpanded && v.highlights.length > 0 && (
                    <ul className="space-y-1.5 pt-3 border-t border-white/[0.06] text-xs text-slate-300">
                      {v.highlights.map((h, hIdx) => (
                        <li key={hIdx} className="leading-relaxed">— {h}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-slate-400 truncate">
                    {v.languages || (v.live?.syncedAt ? `Synced ${formatSyncTime(v.live.syncedAt)}` : v.platformName)}
                  </span>

                  <div className="flex items-center gap-3 shrink-0">
                    {v.highlights.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedId((prev) => (prev === profile.id ? null : profile.id))}
                        className="font-mono text-slate-400 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>{isExpanded ? 'Less' : 'Notes'}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}

                    {v.safeUrl && (
                      <a
                        href={v.safeUrl}
                        target={profile.openInNewTab !== false ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        className="font-mono font-semibold text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1 transition-colors"
                      >
                        <span>Profile</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* LAYOUT 2: DOSSIER LEDGER (Full-Width Editorial Hairline Rows) */}
      {activeLayout === 'dossier-rows' && (
        <div className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
          {mergedProfiles.map((profile, idx) => {
            const v = extractProfileView(profile);
            const IconComponent = v.IconComponent;
            const isExpanded = expandedId === profile.id;

            return (
              <div key={profile.id || `row-${idx}`} className="py-5 px-2 -mx-2 rounded-xl hover:bg-white/[0.025] transition-colors">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
                  {/* Col 1: Identity */}
                  <div className="lg:col-span-4 flex items-center gap-3.5 min-w-0">
                    <span className="text-xs font-mono text-slate-600 tabular-nums shrink-0 w-6">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-slate-950 border border-white/[0.08] flex items-center justify-center shrink-0">
                      {profile.logoUrl ? (
                        <img src={profile.logoUrl} alt={v.platformName} referrerPolicy="no-referrer" className="w-6 h-6 object-contain" />
                      ) : (
                        <IconComponent className={`w-4 h-4 ${v.accentClass}`} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-white truncate">{v.platformName}</h3>
                        <span className={`inline-flex items-center gap-1 text-[11px] font-mono shrink-0 ${v.isLive ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                          {v.isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />}
                          <span>{v.isLive ? 'Live Synced' : 'Verified Profile'}</span>
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-400 truncate">
                        @{profile.username}{v.badge ? ` · ${v.badge}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Col 2: Platform-Unique Primary Metrics */}
                  <div data-preserve-grid="true" className="lg:col-span-4 grid grid-cols-2 gap-4">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400 truncate">
                        {v.metric1Label}
                      </div>
                      <div className="text-sm sm:text-base font-bold text-white tabular-nums truncate">
                        {v.primarySolved}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400 truncate">
                        {v.metric2Label}
                      </div>
                      <div className={`text-sm sm:text-base font-bold tabular-nums truncate ${v.accentClass}`}>
                        {v.primaryRank}
                      </div>
                    </div>
                  </div>

                  {/* Col 3: Standing + Actions */}
                  <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-4 text-xs font-mono">
                    <span className="text-slate-400 truncate max-w-[180px]" title={`${v.metric3Label}: ${v.secondaryStat}`}>
                      {v.secondaryStat && v.secondaryStat !== '—' ? `${v.metric3Label}: ${v.secondaryStat}` : v.languages || 'Verified'}
                    </span>

                    <div className="flex items-center gap-3 shrink-0">
                      {(v.diffTotal > 0 || v.extraMetrics.length > 0 || v.recentItems.length > 0 || v.highlights.length > 0) && (
                        <button
                          type="button"
                          onClick={() => setExpandedId((prev) => (prev === profile.id ? null : profile.id))}
                          className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>{isExpanded ? 'Hide' : 'Details'}</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      {v.safeUrl && (
                        <a
                          href={v.safeUrl}
                          target={profile.openInNewTab !== false ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          className="text-emerald-300 hover:text-emerald-200 font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 lg:pl-10 border-t border-white/[0.06] grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    {v.extraMetrics.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          {v.platformName} Live Metrics
                        </div>
                        <div data-preserve-grid="true" className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                          {v.extraMetrics.map((m, mIdx) => (
                            <div key={`${m.label}-${mIdx}`} className="flex items-baseline justify-between gap-2 min-w-0">
                              <span className="text-slate-400 font-mono text-[11px] truncate">{m.label}</span>
                              <span className="text-slate-200 font-mono font-semibold tabular-nums shrink-0 truncate max-w-[55%]" title={m.value}>{m.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {v.diffTotal > 0 && (
                      <div className="space-y-2">
                        <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          Problem Difficulty Breakdown
                        </div>
                        <div className="h-1.5 w-full rounded-full overflow-hidden bg-slate-900 flex">
                          {v.diffBasic > 0 && <div className="h-full bg-sky-400" style={{ width: `${(v.diffBasic / v.diffTotal) * 100}%` }} />}
                          {v.diffEasy > 0 && <div className="h-full bg-emerald-400" style={{ width: `${(v.diffEasy / v.diffTotal) * 100}%` }} />}
                          {v.diffMedium > 0 && <div className="h-full bg-amber-400" style={{ width: `${(v.diffMedium / v.diffTotal) * 100}%` }} />}
                          {v.diffHard > 0 && <div className="h-full bg-rose-400" style={{ width: `${(v.diffHard / v.diffTotal) * 100}%` }} />}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-slate-400">
                          {v.diffBasic > 0 && <span>Basic <strong className="text-sky-300">{v.diffBasic}</strong></span>}
                          <span>Easy <strong className="text-emerald-300">{v.diffEasy}</strong></span>
                          <span>Med <strong className="text-amber-300">{v.diffMedium}</strong></span>
                          <span>Hard <strong className="text-rose-300">{v.diffHard}</strong></span>
                        </div>
                      </div>
                    )}

                    {v.recentItems.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          Recent Activity
                        </div>
                        {v.recentItems.slice(0, 3).map((item, rIdx) => (
                          <div key={rIdx} className="flex items-center justify-between gap-3">
                            <span className="text-slate-300 truncate">{item.title}</span>
                            <span className="text-slate-400 font-mono tabular-nums shrink-0">
                              {formatActivityDate(item.timestamp) || item.status || ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {v.highlights.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          Highlights
                        </div>
                        <ul className="space-y-1 text-slate-300">
                          {v.highlights.map((h, hIdx) => (
                            <li key={hIdx}>— {h}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* LAYOUT 3: SPOTLIGHT STAGE (Left Platform Selector + Right Live Deep Telemetry Stage) */}
      {activeLayout === 'spotlight-deck' && activeSpotlight && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 Columns: Interactive Platform Rail */}
          <div className="lg:col-span-4 divide-y divide-white/[0.06] border border-white/[0.08] rounded-2xl overflow-hidden bg-[#070b14]">
            {mergedProfiles.map((profile) => {
              const v = extractProfileView(profile);
              const IconComponent = v.IconComponent;
              const isSelected = activeSpotlight.id === profile.id;

              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setSpotlightId(profile.id)}
                  className={`w-full text-left p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center shrink-0">
                      {profile.logoUrl ? (
                        <img src={profile.logoUrl} alt={v.platformName} referrerPolicy="no-referrer" className="w-5 h-5 object-contain" />
                      ) : (
                        <IconComponent className={`w-4 h-4 ${v.accentClass}`} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                        {v.platformName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        @{profile.username}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-xs font-mono font-bold tabular-nums ${v.accentClass}`}>
                      {v.primaryRank}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {v.primarySolved}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 8 Columns: Active Platform Spotlight Stage */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {(() => {
                const v = extractProfileView(activeSpotlight);
                const IconComponent = v.IconComponent;
                return (
                  <motion.div
                    key={activeSpotlight.id}
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="rounded-2xl bg-[#090e1a] border border-white/[0.09] p-6 sm:p-8 space-y-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/[0.08]">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-white/[0.1] flex items-center justify-center shrink-0">
                          {activeSpotlight.logoUrl ? (
                            <img src={activeSpotlight.logoUrl} alt={v.platformName} referrerPolicy="no-referrer" className="w-8 h-8 object-contain" />
                          ) : (
                            <IconComponent className={`w-6 h-6 ${v.accentClass}`} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-mono">
                            <span className={`inline-flex items-center gap-1.5 ${v.isLive ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                              {v.isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />}
                              <span>{v.isLive ? 'Live Synced' : 'Verified Profile'}</span>
                            </span>
                            {v.badge && (
                              <>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="text-slate-400">{v.badge}</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-2xl font-bold text-white tracking-tight mt-0.5">
                            {v.platformName}
                          </h3>
                          <p className="text-xs font-mono text-slate-400">
                            @{activeSpotlight.username}{v.languages ? ` · ${v.languages}` : ''}
                          </p>
                        </div>
                      </div>

                      {v.safeUrl && (
                        <a
                          href={v.safeUrl}
                          target={activeSpotlight.openInNewTab !== false ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>Open Live Profile</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          {v.metric1Label}
                        </div>
                        <div className="text-2xl font-bold text-white tabular-nums mt-1">
                          {v.primarySolved}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          {v.metric2Label}
                        </div>
                        <div className={`text-2xl font-bold tabular-nums mt-1 ${v.accentClass}`}>
                          {v.primaryRank}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          {v.metric3Label}
                        </div>
                        <div className="text-lg font-semibold text-slate-200 mt-1 tabular-nums">
                          {v.secondaryStat}
                        </div>
                      </div>
                    </div>

                    {v.diffTotal > 0 && (
                      <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                          <span>Difficulty Distribution</span>
                          <span className="tabular-nums text-white">{v.diffTotal} categorized</span>
                        </div>
                        <div className="h-2 w-full rounded-full overflow-hidden bg-slate-900 flex">
                          {v.diffBasic > 0 && <div className="h-full bg-sky-400" style={{ width: `${(v.diffBasic / v.diffTotal) * 100}%` }} />}
                          {v.diffEasy > 0 && <div className="h-full bg-emerald-400" style={{ width: `${(v.diffEasy / v.diffTotal) * 100}%` }} />}
                          {v.diffMedium > 0 && <div className="h-full bg-amber-400" style={{ width: `${(v.diffMedium / v.diffTotal) * 100}%` }} />}
                          {v.diffHard > 0 && <div className="h-full bg-rose-400" style={{ width: `${(v.diffHard / v.diffTotal) * 100}%` }} />}
                        </div>
                        <div className="flex flex-wrap items-center gap-6 text-xs font-mono tabular-nums text-slate-400">
                          {v.diffBasic > 0 && <span>Basic <strong className="text-sky-300">{v.diffBasic}</strong></span>}
                          <span>Easy <strong className="text-emerald-300">{v.diffEasy}</strong></span>
                          <span>Medium <strong className="text-amber-300">{v.diffMedium}</strong></span>
                          <span>Hard <strong className="text-rose-300">{v.diffHard}</strong></span>
                        </div>
                      </div>
                    )}

                    {v.extraMetrics.length > 0 && (
                      <div data-preserve-grid="true" className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/[0.07]">
                        {v.extraMetrics.map((m, i) => (
                          <div key={i}>
                            <div className="text-[11px] font-mono text-slate-400 truncate">{m.label}</div>
                            <div className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">{m.value}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {v.recentItems.length > 0 && (
                      <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                          Recent Verified Submissions &amp; Commits
                        </div>
                        <ul className="divide-y divide-white/[0.05]">
                          {v.recentItems.map((item, i) => (
                            <li key={i} className="py-2 flex items-center justify-between gap-4 text-xs">
                              <span className="text-slate-200 truncate">{item.title}</span>
                              <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                                {formatActivityDate(item.timestamp) || item.status || ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {activeSpotlight.description && (
                      <p className="text-sm text-slate-400 leading-relaxed pt-2">
                        {activeSpotlight.description}
                      </p>
                    )}
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* LAYOUT 4: COMPACT MATRIX (Flush 1px Hairline Bento Matrix) */}
      {activeLayout === 'compact-matrix' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
          {mergedProfiles.map((profile, idx) => {
            const v = extractProfileView(profile);
            const IconComponent = v.IconComponent;
            return (
              <a
                key={profile.id || `matrix-${idx}`}
                href={v.safeUrl || '#coding-profiles'}
                target={v.safeUrl && profile.openInNewTab !== false ? '_blank' : undefined}
                rel={v.safeUrl ? 'noopener noreferrer' : undefined}
                className="group bg-[#070b14] hover:bg-[#0c1322] p-5 flex flex-col justify-between gap-5 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center shrink-0">
                      {profile.logoUrl ? (
                        <img src={profile.logoUrl} alt={v.platformName} referrerPolicy="no-referrer" className="w-5 h-5 object-contain" />
                      ) : (
                        <IconComponent className={`w-4 h-4 ${v.accentClass}`} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                        {v.platformName}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400 truncate">
                        @{profile.username}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-emerald-400 transition-colors shrink-0" />
                </div>

                <div className="space-y-1 pt-2 border-t border-white/[0.06]">
                  <div className="text-xl font-bold text-white tabular-nums tracking-tight truncate">
                    {v.primarySolved}
                  </div>
                  <div className={`text-xs font-mono font-semibold tabular-nums truncate ${v.accentClass}`}>
                    {v.primaryRank}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 pt-1">
                    <span className="truncate">{v.secondaryStat || v.platformName}</span>
                    <span className={`inline-flex items-center gap-1 shrink-0 ${v.isLive ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                      {v.isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />}
                      <span>{v.isLive ? 'Live Synced' : 'Verified Profile'}</span>
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LiveCodingProfilesSection;
