import { LiveCodingStatsSnapshot } from '../data/cmsMockData';

export interface ParsedCodingProfileClient {
  platform: string;
  username: string;
  canonicalUrl: string;
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const CLIENT_TIMEOUT_MS = 7000;

function sanitizeHandle(raw: string): string | null {
  const cleaned = decodeURIComponent(raw || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\/+$/, '');
  if (!cleaned || !USERNAME_RE.test(cleaned)) return null;
  return cleaned;
}

function formatNum(n: number | null | undefined): string {
  if (typeof n !== 'number' || Number.isNaN(n)) return '—';
  return n.toLocaleString('en-US');
}

export function parseCodingProfileUrlClient(
  rawUrl: string,
  hintPlatform?: string,
  hintUsername?: string
): ParsedCodingProfileClient | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (host === 'github.com' || host === 'www.github.com') {
    const user = sanitizeHandle(segments[0] || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'GitHub',
      username: user,
      canonicalUrl: `https://github.com/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'leetcode.com' || host === 'www.leetcode.com') {
    let rawUser = segments[0] || '';
    if ((rawUser === 'u' || rawUser === 'profile') && segments[1]) {
      rawUser = segments[1];
    }
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'LeetCode',
      username: user,
      canonicalUrl: `https://leetcode.com/u/${encodeURIComponent(user)}/`,
    };
  }

  if (host === 'codeforces.com' || host === 'www.codeforces.com') {
    const rawUser = segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'Codeforces',
      username: user,
      canonicalUrl: `https://codeforces.com/profile/${encodeURIComponent(user)}`,
    };
  }

  if (
    host === 'geeksforgeeks.org' ||
    host === 'www.geeksforgeeks.org' ||
    host === 'auth.geeksforgeeks.org' ||
    host === 'practice.geeksforgeeks.org'
  ) {
    const rawUser =
      segments[0] === 'user' || segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'GeeksforGeeks',
      username: user,
      canonicalUrl: `https://www.geeksforgeeks.org/profile/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'codechef.com' || host === 'www.codechef.com') {
    const rawUser = segments[0] === 'users' ? segments[1] : segments[0];
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'CodeChef',
      username: user,
      canonicalUrl: `https://www.codechef.com/users/${encodeURIComponent(user)}`,
    };
  }

  if (
    host === 'naukri.com' ||
    host === 'www.naukri.com' ||
    host === 'codingninjas.com' ||
    host === 'www.codingninjas.com'
  ) {
    const profileIdx = segments.findIndex((s) => s.toLowerCase() === 'profile');
    const rawUser =
      profileIdx >= 0 && segments[profileIdx + 1]
        ? segments[profileIdx + 1]
        : segments[segments.length - 1] || '';
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'Coding Ninjas',
      username: user,
      canonicalUrl: `https://www.naukri.com/code360/profile/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'hackerrank.com' || host === 'www.hackerrank.com') {
    const rawUser = segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'HackerRank',
      username: user,
      canonicalUrl: `https://www.hackerrank.com/profile/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'atcoder.jp' || host === 'www.atcoder.jp') {
    const rawUser = segments[0] === 'users' ? segments[1] : segments[0];
    const user = sanitizeHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'AtCoder',
      username: user,
      canonicalUrl: `https://atcoder.jp/users/${encodeURIComponent(user)}`,
    };
  }

  if (hintPlatform && hintUsername) {
    const user = sanitizeHandle(hintUsername);
    if (user) {
      return {
        platform: hintPlatform,
        username: user,
        canonicalUrl: trimmed,
      };
    }
  }

  return null;
}

async function fetchJsonWithTimeout(url: string): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGitHubDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const [user, repos] = await Promise.all([
    fetchJsonWithTimeout(`https://api.github.com/users/${safeUser}`),
    fetchJsonWithTimeout(`https://api.github.com/users/${safeUser}/repos?per_page=100&sort=updated`),
  ]);
  if (!user || !user.login) return null;

  const repoList = Array.isArray(repos) ? repos : [];
  const totalStars = repoList.reduce((acc: number, r: any) => acc + (Number(r.stargazers_count) || 0), 0);
  const totalForks = repoList.reduce((acc: number, r: any) => acc + (Number(r.forks_count) || 0), 0);
  const langCounts: Record<string, number> = {};
  repoList.forEach((r: any) => {
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  });
  const topLangs = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([lang]) => lang);

  const publicRepos = Number(user.public_repos) || repoList.length;
  const followers = Number(user.followers) || 0;
  const memberSince = user.created_at ? new Date(user.created_at).getUTCFullYear() : null;

  return {
    platform: 'GitHub',
    username: user.login,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: publicRepos,
    rating: totalStars,
    rankLabel: `${formatNum(totalStars)} ★ · ${formatNum(totalForks)} Forks`,
    problemsSolvedLabel: `${formatNum(publicRepos)} Public Repos`,
    streakOrPercentile: `${formatNum(followers)} Followers`,
    primaryLanguage: topLangs.join(' · ') || 'Repositories',
    badgeLabel: memberSince ? `Since ${memberSince}` : 'GitHub Profile',
    avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : undefined,
    primaryMetrics: [
      { label: 'PUBLIC REPOS', value: formatNum(publicRepos), tone: 'default' },
      { label: 'STARS EARNED', value: `${formatNum(totalStars)} ★`, tone: 'accent' },
      { label: 'FOLLOWERS', value: formatNum(followers), tone: 'secondary' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Public Repos', value: formatNum(publicRepos) },
      { label: 'Total Stars', value: formatNum(totalStars) },
      { label: 'Total Forks', value: formatNum(totalForks) },
      { label: 'Followers', value: formatNum(followers) },
    ],
  };
}

async function fetchCodeforcesDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const [infoRes, statusRes] = await Promise.all([
    fetchJsonWithTimeout(`https://codeforces.com/api/user.info?handles=${safeUser}`),
    fetchJsonWithTimeout(`https://codeforces.com/api/user.status?handle=${safeUser}&from=1&count=500`),
  ]);
  const user = infoRes?.status === 'OK' ? infoRes.result?.[0] : null;
  if (!user) return null;

  const submissions = statusRes?.status === 'OK' && Array.isArray(statusRes.result) ? statusRes.result : [];
  const solvedSet = new Set<string>();
  const langCounts: Record<string, number> = {};
  for (const sub of submissions) {
    if (sub.verdict === 'OK' && sub.problem) {
      solvedSet.add(`${sub.problem.contestId || 'gym'}-${sub.problem.index || sub.problem.name}`);
      if (sub.programmingLanguage) {
        const cleanLang = String(sub.programmingLanguage).split(' ')[0];
        langCounts[cleanLang] = (langCounts[cleanLang] || 0) + 1;
      }
    }
  }
  const topLangs = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([l]) => l);
  const rating = typeof user.rating === 'number' ? user.rating : null;
  const maxRating = typeof user.maxRating === 'number' ? user.maxRating : null;
  const rankTitle = user.rank
    ? String(user.rank).replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Unrated';

  return {
    platform: 'Codeforces',
    username: user.handle || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: solvedSet.size,
    rating,
    maxRating,
    rankLabel: rating !== null ? `${rankTitle} · ${formatNum(rating)}` : rankTitle,
    problemsSolvedLabel: `${formatNum(solvedSet.size)} Solved`,
    streakOrPercentile: maxRating !== null ? `Peak ${formatNum(maxRating)}` : rankTitle,
    primaryLanguage: topLangs.join(' · ') || 'Competitive',
    badgeLabel: rankTitle,
    avatarUrl: user.titlePhoto || user.avatar || undefined,
    primaryMetrics: [
      { label: 'RATING', value: rating !== null ? formatNum(rating) : 'Unrated', tone: 'accent' },
      { label: 'RANK TITLE', value: rankTitle, tone: 'secondary' },
      { label: 'PROBLEMS SOLVED', value: formatNum(solvedSet.size), tone: 'default' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Current Rating', value: rating !== null ? formatNum(rating) : 'Unrated' },
      { label: 'Peak Rating', value: maxRating !== null ? formatNum(maxRating) : '—' },
      { label: 'Problems Solved', value: formatNum(solvedSet.size) },
    ],
  };
}

async function fetchLeetCodeDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const stats = await fetchJsonWithTimeout(`https://leetcode-stats-api.herokuapp.com/${safeUser}`);
  if (!stats || stats.status !== 'success') return null;

  const totalSolved = Number(stats.totalSolved) || 0;
  const easy = Number(stats.easySolved) || 0;
  const medium = Number(stats.mediumSolved) || 0;
  const hard = Number(stats.hardSolved) || 0;
  const ranking = typeof stats.ranking === 'number' && stats.ranking > 0 ? stats.ranking : null;

  return {
    platform: 'LeetCode',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved,
    rating: ranking,
    rankLabel: ranking ? `Global #${formatNum(ranking)}` : 'LeetCode',
    problemsSolvedLabel: `${formatNum(totalSolved)} Solved`,
    streakOrPercentile:
      typeof stats.acceptanceRate === 'number' ? `${stats.acceptanceRate.toFixed(1)}% Acceptance` : 'Active',
    primaryLanguage: 'DSA & Algorithms',
    badgeLabel: 'LeetCode',
    difficultyBreakdown: { easy, medium, hard },
    primaryMetrics: [
      { label: 'PROBLEMS SOLVED', value: formatNum(totalSolved), tone: 'default' },
      { label: 'GLOBAL RANK', value: ranking ? `#${formatNum(ranking)}` : '—', tone: 'accent' },
      { label: 'ACCEPTANCE', value: typeof stats.acceptanceRate === 'number' ? `${stats.acceptanceRate.toFixed(1)}%` : '—', tone: 'secondary' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Easy Solved', value: formatNum(easy) },
      { label: 'Medium Solved', value: formatNum(medium) },
      { label: 'Hard Solved', value: formatNum(hard) },
    ],
  };
}

async function fetchCodeChefDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const data = await fetchJsonWithTimeout(`https://codechef-api.vercel.app/handle/${safeUser}`);
  if (!data || data.success === false || (data.currentRating === undefined && data.stars === undefined)) {
    return null;
  }

  const rating = typeof data.currentRating === 'number' ? data.currentRating : Number(data.currentRating) || null;
  const maxRating = typeof data.highestRating === 'number' ? data.highestRating : Number(data.highestRating) || null;
  const stars = typeof data.stars === 'string' && data.stars.trim() ? data.stars.trim() : '';
  const globalRank = data.globalRank ? `#${formatNum(Number(data.globalRank))}` : null;
  const countryRank = data.countryRank ? `#${formatNum(Number(data.countryRank))}` : null;
  const badge = stars || (rating !== null ? `Rating ${formatNum(rating)}` : 'CodeChef');

  return {
    platform: 'CodeChef',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: null,
    rating,
    maxRating,
    rankLabel: rating !== null ? `${badge} · ${formatNum(rating)}` : badge,
    problemsSolvedLabel: rating !== null ? `Rating ${formatNum(rating)}` : 'CodeChef Profile',
    streakOrPercentile: globalRank ? `Global ${globalRank}` : maxRating ? `Peak ${formatNum(maxRating)}` : 'Competitive',
    primaryLanguage: 'Competitive Programming',
    badgeLabel: badge,
    avatarUrl: typeof data.profile === 'string' && data.profile.startsWith('http') ? data.profile : undefined,
    metaSummary: countryRank ? `Country ${countryRank}` : undefined,
    primaryMetrics: [
      { label: 'RATING', value: rating !== null ? formatNum(rating) : 'Unrated', tone: 'accent' },
      { label: 'STARS', value: badge, tone: 'secondary' },
      { label: globalRank ? 'GLOBAL RANK' : 'PEAK RATING', value: globalRank || (maxRating ? formatNum(maxRating) : '—'), tone: 'default' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Current Rating', value: rating !== null ? formatNum(rating) : 'Unrated' },
      { label: 'Highest Rating', value: maxRating !== null ? formatNum(maxRating) : '—' },
      { label: 'Global Rank', value: globalRank || '—' },
      { label: 'Country Rank', value: countryRank || '—' },
    ],
  };
}

async function fetchAtCoderDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const acRank = await fetchJsonWithTimeout(
    `https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${safeUser}`
  );
  if (!acRank || typeof acRank.count !== 'number') return null;

  return {
    platform: 'AtCoder',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: acRank.count,
    rating: null,
    rankLabel: acRank.rank ? `AC Rank #${formatNum(Number(acRank.rank))}` : 'AtCoder',
    problemsSolvedLabel: `${formatNum(acRank.count)} Accepted`,
    streakOrPercentile: acRank.rank ? `Global #${formatNum(Number(acRank.rank))}` : 'Active',
    primaryLanguage: 'Algorithms',
    badgeLabel: 'AtCoder',
    primaryMetrics: [
      { label: 'ACCEPTED', value: formatNum(acRank.count), tone: 'default' },
      { label: 'AC RANK', value: acRank.rank ? `#${formatNum(Number(acRank.rank))}` : '—', tone: 'accent' },
      { label: 'PLATFORM', value: 'AtCoder', tone: 'secondary' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Accepted Problems', value: formatNum(acRank.count) },
      { label: 'AC Rank', value: acRank.rank ? `#${formatNum(Number(acRank.rank))}` : '—' },
    ],
  };
}

/**
 * Browser-side fallback live stats fetcher used if the backend proxy route
 * is unreachable, times out on serverless cold start, or returns non-JSON.
 */
export async function fetchLiveCodingStatsClientFallback(
  rawUrl: string,
  hintPlatform?: string,
  hintUsername?: string
): Promise<{ parsed: ParsedCodingProfileClient | null; liveStats: LiveCodingStatsSnapshot | null }> {
  const parsed = parseCodingProfileUrlClient(rawUrl, hintPlatform, hintUsername);
  if (!parsed) {
    return { parsed: null, liveStats: null };
  }

  let liveStats: LiveCodingStatsSnapshot | null = null;
  switch (parsed.platform) {
    case 'GitHub':
      liveStats = await fetchGitHubDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'Codeforces':
      liveStats = await fetchCodeforcesDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'LeetCode':
      liveStats = await fetchLeetCodeDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'CodeChef':
      liveStats = await fetchCodeChefDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'AtCoder':
      liveStats = await fetchAtCoderDirect(parsed.username, parsed.canonicalUrl);
      break;
    default:
      liveStats = null;
      break;
  }

  return { parsed, liveStats };
}
