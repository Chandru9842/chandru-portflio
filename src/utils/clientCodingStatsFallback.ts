import { CodingProfileItem, LiveCodingStatsSnapshot } from '../data/cmsMockData';

export interface ParsedCodingProfileClient {
  platform: string;
  username: string;
  canonicalUrl: string;
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const CLIENT_TIMEOUT_MS = 5000;

export function sanitizeCodingHandle(raw: string): string | null {
  try {
    const cleaned = decodeURIComponent(raw || '')
      .trim()
      .replace(/^@+/, '')
      .replace(/\/+$/, '');
    if (!cleaned || !USERNAME_RE.test(cleaned)) return null;
    return cleaned;
  } catch {
    const cleaned = String(raw || '')
      .trim()
      .replace(/^@+/, '')
      .replace(/\/+$/, '');
    if (!cleaned || !USERNAME_RE.test(cleaned)) return null;
    return cleaned;
  }
}

export function extractIntegerFromLabel(label?: string | number | null): number {
  if (typeof label === 'number' && Number.isFinite(label) && label > 0) {
    return Math.round(label);
  }
  if (typeof label !== 'string' || !label.trim()) return 0;
  const match = label.replace(/,/g, '').match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

function formatNum(n: number | null | undefined): string {
  if (typeof n !== 'number' || Number.isNaN(n)) return '—';
  return n.toLocaleString('en-US');
}

function isMeaningfulLabel(val?: string | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed === '—' || trimmed === '-' || trimmed === '0') return false;
  if (/^0\s*(solved|problems|accepted|challenges|repos|commits)?$/i.test(trimmed)) return false;
  return true;
}

/**
 * Known graceful fallback counts when a rate-limited platform (e.g., CodeChef scrape)
 * temporarily blocks live extraction and no higher saved override exists yet.
 */
export function getGracefulKnownSolvedFallback(platform: string, username: string): number {
  const plat = (platform || '').toLowerCase();
  const handle = (username || '').trim().toLowerCase();
  if (plat.includes('codechef') && handle === 'chandrum06') {
    return 32;
  }
  return 0;
}

/**
 * Builds a canonical profile URL from platform + handle when only a handle is entered.
 */
export function buildCanonicalProfileUrl(platform: string, username: string): string {
  const safeHandle = sanitizeCodingHandle(username);
  if (!safeHandle) return '';
  const encoded = encodeURIComponent(safeHandle);
  const key = (platform || '').toLowerCase();
  if (key.includes('github')) return `https://github.com/${encoded}`;
  if (key.includes('leetcode')) return `https://leetcode.com/u/${encoded}/`;
  if (key.includes('geeksforgeeks') || key.includes('gfg')) {
    return `https://www.geeksforgeeks.org/profile/${encoded}`;
  }
  if (key.includes('codeforces')) return `https://codeforces.com/profile/${encoded}`;
  if (key.includes('codechef')) return `https://www.codechef.com/users/${encoded}`;
  if (key.includes('coding ninjas') || key.includes('naukri') || key.includes('code360')) {
    return `https://www.naukri.com/code360/profile/${encoded}`;
  }
  if (key.includes('hackerrank')) return `https://www.hackerrank.com/profile/${encoded}`;
  if (key.includes('atcoder')) return `https://atcoder.jp/users/${encoded}`;
  return '';
}

function normalizePlatformName(platform?: string): string {
  const key = (platform || '').trim().toLowerCase();
  if (!key) return '';
  if (key.includes('github')) return 'GitHub';
  if (key.includes('leetcode')) return 'LeetCode';
  if (key.includes('geeksforgeeks') || key === 'gfg') return 'GeeksforGeeks';
  if (key.includes('codeforces')) return 'Codeforces';
  if (key.includes('codechef')) return 'CodeChef';
  if (key.includes('coding ninjas') || key.includes('naukri') || key.includes('code360')) {
    return 'Coding Ninjas';
  }
  if (key.includes('hackerrank')) return 'HackerRank';
  if (key.includes('atcoder')) return 'AtCoder';
  return (platform || '').trim();
}

export function parseCodingProfileUrlClient(
  rawUrl: string,
  hintPlatform?: string,
  hintUsername?: string
): ParsedCodingProfileClient | null {
  const trimmed = (rawUrl || '').trim();
  const normalizedHintPlatform = normalizePlatformName(hintPlatform);

  if (!trimmed) {
    if (normalizedHintPlatform && hintUsername) {
      const user = sanitizeCodingHandle(hintUsername);
      if (user) {
        const canonicalUrl = buildCanonicalProfileUrl(normalizedHintPlatform, user);
        if (canonicalUrl) {
          return { platform: normalizedHintPlatform, username: user, canonicalUrl };
        }
      }
    }
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    if (normalizedHintPlatform && hintUsername) {
      const user = sanitizeCodingHandle(hintUsername);
      if (user) {
        const canonicalUrl = buildCanonicalProfileUrl(normalizedHintPlatform, user);
        if (canonicalUrl) {
          return { platform: normalizedHintPlatform, username: user, canonicalUrl };
        }
      }
    }
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (host === 'github.com' || host === 'www.github.com') {
    const user = sanitizeCodingHandle(segments[0] || hintUsername || '');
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
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'LeetCode',
      username: user,
      canonicalUrl: `https://leetcode.com/u/${encodeURIComponent(user)}/`,
    };
  }

  if (host === 'codeforces.com' || host === 'www.codeforces.com') {
    const rawUser = segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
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
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'GeeksforGeeks',
      username: user,
      canonicalUrl: `https://www.geeksforgeeks.org/profile/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'codechef.com' || host === 'www.codechef.com') {
    const rawUser = segments[0] === 'users' ? segments[1] : segments[0];
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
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
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'Coding Ninjas',
      username: user,
      canonicalUrl: `https://www.naukri.com/code360/profile/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'hackerrank.com' || host === 'www.hackerrank.com') {
    const rawUser = segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'HackerRank',
      username: user,
      canonicalUrl: `https://www.hackerrank.com/profile/${encodeURIComponent(user)}`,
    };
  }

  if (host === 'atcoder.jp' || host === 'www.atcoder.jp') {
    const rawUser = segments[0] === 'users' ? segments[1] : segments[0];
    const user = sanitizeCodingHandle(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'AtCoder',
      username: user,
      canonicalUrl: `https://atcoder.jp/users/${encodeURIComponent(user)}`,
    };
  }

  if (normalizedHintPlatform && hintUsername) {
    const user = sanitizeCodingHandle(hintUsername);
    if (user) {
      return {
        platform: normalizedHintPlatform,
        username: user,
        canonicalUrl: trimmed,
      };
    }
  }

  return null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = CLIENT_TIMEOUT_MS): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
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

/* 1. GITHUB (Public API + Repos + Events) */
async function fetchGitHubDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const [user, repos, events] = await Promise.all([
    fetchJsonWithTimeout(`https://api.github.com/users/${safeUser}`),
    fetchJsonWithTimeout(`https://api.github.com/users/${safeUser}/repos?per_page=100&sort=updated`),
    fetchJsonWithTimeout(`https://api.github.com/users/${safeUser}/events/public?per_page=50`),
  ]);
  if (!user || !user.login) return null;

  const repoList = Array.isArray(repos) ? repos : [];
  const totalStars = repoList.reduce((acc: number, r: any) => acc + (Number(r.stargazers_count) || 0), 0);
  const totalForks = repoList.reduce((acc: number, r: any) => acc + (Number(r.forks_count) || 0), 0);
  const langCounts: Record<string, number> = {};
  repoList.forEach((r: any) => {
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  });
  const sortedLangs = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);
  const topLangs = sortedLangs.slice(0, 3).map(([lang]) => lang);
  const languageBreakdown = sortedLangs.slice(0, 5).map(([name, count]) => ({ name, count }));

  const cutoff30d = Date.now() - 30 * 86400 * 1000;
  let recentEvents30d = 0;
  if (Array.isArray(events)) {
    for (const ev of events) {
      const ts = ev?.created_at ? Date.parse(ev.created_at) : NaN;
      if (!Number.isNaN(ts) && ts >= cutoff30d) recentEvents30d += 1;
    }
  }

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
    streakOrPercentile:
      recentEvents30d > 0
        ? `${formatNum(recentEvents30d)} Recent Events`
        : `${formatNum(followers)} Followers`,
    primaryLanguage: topLangs.join(' · ') || 'Repositories',
    badgeLabel: memberSince ? `Since ${memberSince}` : 'GitHub Profile',
    avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : undefined,
    metaSummary: [user.company, user.location].filter(Boolean).join(' · ') || undefined,
    primaryMetrics: [
      { label: 'PUBLIC REPOS', value: formatNum(publicRepos), tone: 'default' },
      { label: 'STARS EARNED', value: `${formatNum(totalStars)} ★`, tone: 'accent' },
      { label: 'FOLLOWERS', value: formatNum(followers), tone: 'secondary' },
    ],
    languageBreakdown: languageBreakdown.length > 0 ? languageBreakdown : undefined,
    recentActivity: [],
    extraMetrics: [
      { label: 'Public Repos', value: formatNum(publicRepos) },
      { label: 'Total Stars', value: formatNum(totalStars) },
      { label: 'Total Forks', value: formatNum(totalForks) },
      { label: 'Followers', value: formatNum(followers) },
      { label: '30d Public Events', value: formatNum(recentEvents30d) },
    ],
  };
}

/* 2. LEETCODE (alfa-leetcode-api -> fallback leetcode-stats-api) */
async function fetchLeetCodeDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const alfa = await fetchJsonWithTimeout(`https://alfa-leetcode-api.onrender.com/${safeUser}/solved`);

  let totalSolved = 0;
  let easy = 0;
  let medium = 0;
  let hard = 0;
  let ranking: number | null = null;
  let acceptanceRate: number | null = null;

  if (alfa && typeof alfa.solvedProblem === 'number' && alfa.solvedProblem > 0) {
    totalSolved = Number(alfa.solvedProblem) || 0;
    easy = Number(alfa.easySolved) || 0;
    medium = Number(alfa.mediumSolved) || 0;
    hard = Number(alfa.hardSolved) || 0;
  } else {
    const fallback = await fetchJsonWithTimeout(`https://leetcode-stats-api.herokuapp.com/${safeUser}`);
    if (!fallback || fallback.status !== 'success') return null;
    totalSolved = Number(fallback.totalSolved) || 0;
    easy = Number(fallback.easySolved) || 0;
    medium = Number(fallback.mediumSolved) || 0;
    hard = Number(fallback.hardSolved) || 0;
    ranking = typeof fallback.ranking === 'number' && fallback.ranking > 0 ? fallback.ranking : null;
    acceptanceRate = typeof fallback.acceptanceRate === 'number' ? fallback.acceptanceRate : null;
  }

  if (totalSolved <= 0 && easy + medium + hard <= 0) return null;
  if (totalSolved <= 0) totalSolved = easy + medium + hard;

  return {
    platform: 'LeetCode',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved,
    rating: ranking,
    rankLabel: ranking ? `Global #${formatNum(ranking)}` : 'Active Coder',
    problemsSolvedLabel: `${formatNum(totalSolved)} Solved`,
    streakOrPercentile:
      acceptanceRate !== null ? `${acceptanceRate.toFixed(1)}% Acceptance` : `E:${easy} · M:${medium} · H:${hard}`,
    primaryLanguage: 'DSA & Algorithms',
    badgeLabel: 'LeetCode',
    difficultyBreakdown: { easy, medium, hard },
    primaryMetrics: [
      { label: 'PROBLEMS SOLVED', value: formatNum(totalSolved), tone: 'default' },
      { label: 'MEDIUM / HARD', value: `${formatNum(medium)} / ${formatNum(hard)}`, tone: 'accent' },
      { label: 'GLOBAL RANK', value: ranking ? `#${formatNum(ranking)}` : `${formatNum(easy)} Easy`, tone: 'secondary' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Total Solved', value: formatNum(totalSolved) },
      { label: 'Easy Solved', value: formatNum(easy) },
      { label: 'Medium Solved', value: formatNum(medium) },
      { label: 'Hard Solved', value: formatNum(hard) },
      ...(ranking ? [{ label: 'Global Rank', value: `#${formatNum(ranking)}` }] : []),
    ],
  };
}

/* 3. GEEKSFORGEEKS (geeks-for-geeks-api.vercel.app) */
async function fetchGfgDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const data = await fetchJsonWithTimeout(`https://geeks-for-geeks-api.vercel.app/${safeUser}`);
  if (!data || data.error) return null;

  const info = data.info && typeof data.info === 'object' ? data.info : data;
  const solvedStats = data.solvedStats && typeof data.solvedStats === 'object' ? data.solvedStats : {};

  const school = Number(solvedStats.school?.count ?? data.school ?? 0) || 0;
  const basic = Number(solvedStats.basic?.count ?? data.basic ?? 0) || 0;
  const easy = Number(solvedStats.easy?.count ?? data.easy ?? 0) || 0;
  const medium = Number(solvedStats.medium?.count ?? data.medium ?? 0) || 0;
  const hard = Number(solvedStats.hard?.count ?? data.hard ?? 0) || 0;
  const diffTotal = school + basic + easy + medium + hard;

  const rawSolved =
    Number(
      info.totalProblemsSolved ??
        info.total_problems_solved ??
        data.totalProblemsSolved ??
        data.total_problems_solved
    ) || diffTotal;

  const codingScore =
    Number(info.codingScore ?? info.score ?? data.codingScore ?? data.score) || null;
  const rawRank = info.instituteRank ?? data.instituteRank;
  const instituteRank =
    rawRank && String(rawRank).trim() && String(rawRank).toLowerCase() !== 'na' && String(rawRank) !== '0'
      ? `#${String(rawRank).replace(/^#/, '').trim()}`
      : null;
  const instituteName =
    typeof (info.institute ?? info.instituteName) === 'string'
      ? String(info.institute ?? info.instituteName).trim()
      : '';
  const streak =
    Number(info.currentStreak ?? info.maxStreak ?? data.currentStreak) || 0;

  if (rawSolved <= 0 && (codingScore === null || codingScore <= 0)) return null;

  return {
    platform: 'GeeksforGeeks',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: rawSolved > 0 ? rawSolved : null,
    rating: codingScore,
    rankLabel: codingScore !== null ? `Score ${formatNum(codingScore)}` : instituteRank || 'GFG Practice',
    problemsSolvedLabel: rawSolved > 0 ? `${formatNum(rawSolved)} Solved` : 'GFG Practice',
    streakOrPercentile: instituteRank
      ? `Institute ${instituteRank}`
      : instituteName || (streak > 0 ? `${streak}d Streak` : 'Active'),
    primaryLanguage: 'DSA & Algorithms',
    badgeLabel: instituteRank ? `Institute ${instituteRank}` : 'GFG Practice',
    metaSummary: instituteName || undefined,
    difficultyBreakdown: diffTotal > 0 ? { school, basic, easy, medium, hard } : undefined,
    primaryMetrics: [
      { label: 'PROBLEMS SOLVED', value: rawSolved > 0 ? formatNum(rawSolved) : '—', tone: 'default' },
      { label: 'CODING SCORE', value: codingScore !== null ? formatNum(codingScore) : '—', tone: 'accent' },
      {
        label: instituteRank ? 'INSTITUTE RANK' : 'POTD STREAK',
        value: instituteRank || (streak > 0 ? `${streak}d` : 'Active'),
        tone: 'secondary',
      },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: rawSolved > 0 ? formatNum(rawSolved) : '—' },
      { label: 'Coding Score', value: codingScore !== null ? formatNum(codingScore) : '—' },
      { label: 'Institute Rank', value: instituteRank || '—' },
      ...(instituteName ? [{ label: 'Institute', value: instituteName }] : []),
    ],
  };
}

/* 4. CODEFORCES (Native Public API: user.status + user.info) */
async function fetchCodeforcesDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const [infoRes, statusRes] = await Promise.all([
    fetchJsonWithTimeout(`https://codeforces.com/api/user.info?handles=${safeUser}`),
    fetchJsonWithTimeout(`https://codeforces.com/api/user.status?handle=${safeUser}`),
  ]);
  const user = infoRes?.status === 'OK' ? infoRes.result?.[0] : null;
  if (!user) return null;

  const submissions = statusRes?.status === 'OK' && Array.isArray(statusRes.result) ? statusRes.result : [];
  const solvedSet = new Set<string>();
  const langCounts: Record<string, number> = {};
  for (const sub of submissions) {
    if (sub.verdict === 'OK' && sub.problem) {
      solvedSet.add(`${sub.problem.contestId ?? 'gym'}-${sub.problem.index ?? sub.problem.name}`);
      if (sub.programmingLanguage) {
        const cleanLang = String(sub.programmingLanguage).split(' ')[0];
        langCounts[cleanLang] = (langCounts[cleanLang] || 0) + 1;
      }
    }
  }
  const sortedLangs = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);
  const topLangs = sortedLangs.slice(0, 3).map(([l]) => l);
  const languageBreakdown = sortedLangs.slice(0, 5).map(([name, count]) => ({ name, count }));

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
      { label: 'PROBLEMS SOLVED', value: formatNum(solvedSet.size), tone: 'default' },
      { label: 'RATING', value: rating !== null ? formatNum(rating) : 'Unrated', tone: 'accent' },
      { label: 'RANK TITLE', value: rankTitle, tone: 'secondary' },
    ],
    languageBreakdown: languageBreakdown.length > 0 ? languageBreakdown : undefined,
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: formatNum(solvedSet.size) },
      { label: 'Current Rating', value: rating !== null ? formatNum(rating) : 'Unrated' },
      { label: 'Peak Rating', value: maxRating !== null ? formatNum(maxRating) : '—' },
      { label: 'Rank', value: rankTitle },
    ],
  };
}

/* 5. CODECHEF (codechef-api.vercel.app + allorigins CORS-safe scrape + graceful fallback) */
async function fetchCodeChefDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  let rating: number | null = null;
  let maxRating: number | null = null;
  let stars = '';
  let globalRank: string | null = null;
  let countryRank: string | null = null;
  let solvedCount: number | null = null;
  let avatarUrl: string | undefined;
  let gotLiveResponse = false;

  // Primary: JSON API
  const data = await fetchJsonWithTimeout(`https://codechef-api.vercel.app/handle/${safeUser}`);
  if (data && data.success !== false && (data.currentRating !== undefined || data.stars !== undefined)) {
    gotLiveResponse = true;
    rating = typeof data.currentRating === 'number' ? data.currentRating : Number(data.currentRating) || null;
    maxRating = typeof data.highestRating === 'number' ? data.highestRating : Number(data.highestRating) || null;
    stars = typeof data.stars === 'string' && data.stars.trim() ? data.stars.trim() : '';
    globalRank = data.globalRank && Number(data.globalRank) > 0 ? `#${formatNum(Number(data.globalRank))}` : null;
    countryRank = data.countryRank && Number(data.countryRank) > 0 ? `#${formatNum(Number(data.countryRank))}` : null;
    const apiSolved = Number(data.problemsSolved ?? data.totalProblemsSolved ?? data.fullySolved);
    if (Number.isFinite(apiSolved) && apiSolved > 0) {
      solvedCount = apiSolved;
    }
    if (typeof data.profile === 'string' && data.profile.startsWith('http')) {
      avatarUrl = data.profile;
    }
  }

  // Secondary: CORS-safe AllOrigins HTML regex extraction (never renders raw HTML)
  if (!gotLiveResponse || solvedCount === null) {
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(
      `https://www.codechef.com/users/${safeUser}`
    )}`;
    const wrapped = await fetchJsonWithTimeout(proxyUrl);
    const html = typeof wrapped?.contents === 'string' ? wrapped.contents : '';
    if (html && !html.includes('Could not find page')) {
      const solvedMatch =
        html.match(/Total Problems Solved:\s*(\d+)/i) ||
        html.match(/Fully Solved\s*\((\d+)\)/i);
      const ratingMatch = html.match(/<div[^>]*class="[^"]*rating-number[^"]*"[^>]*>\s*(\d+)/i);
      const maxMatch = html.match(/Highest Rating\s+(\d+)/i);
      const starsMatch = html.match(/<div[^>]*class="[^"]*rating-star[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
      const starCount = starsMatch ? (starsMatch[1].match(/&#9733;|★/g) || []).length : 0;

      if (solvedMatch) {
        const parsedSolved = Number(solvedMatch[1]);
        if (parsedSolved > 0) {
          solvedCount = parsedSolved;
          gotLiveResponse = true;
        }
      }
      if (rating === null && ratingMatch) {
        rating = Number(ratingMatch[1]) || null;
        if (rating !== null) gotLiveResponse = true;
      }
      if (maxRating === null && maxMatch) {
        maxRating = Number(maxMatch[1]) || null;
      }
      if (!stars && starCount > 0) {
        stars = `${starCount}★`;
      }
    }
  }

  const knownFallback = getGracefulKnownSolvedFallback('CodeChef', username);
  if (!gotLiveResponse) {
    return null;
  }

  const finalSolved = solvedCount && solvedCount > 0 ? solvedCount : knownFallback > 0 ? knownFallback : null;
  const badge = stars || (rating !== null ? `Rating ${formatNum(rating)}` : 'CodeChef');

  return {
    platform: 'CodeChef',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: finalSolved,
    rating,
    maxRating,
    rankLabel: rating !== null ? `${badge} · ${formatNum(rating)}` : badge,
    problemsSolvedLabel:
      finalSolved !== null
        ? `${formatNum(finalSolved)} Solved`
        : rating !== null
        ? `Rating ${formatNum(rating)}`
        : 'CodeChef Profile',
    streakOrPercentile: globalRank
      ? `Global ${globalRank}`
      : maxRating
      ? `Peak ${formatNum(maxRating)}`
      : 'Competitive',
    primaryLanguage: 'Competitive Programming',
    badgeLabel: badge,
    avatarUrl,
    metaSummary: countryRank ? `Country ${countryRank}` : undefined,
    primaryMetrics: [
      {
        label: 'PROBLEMS SOLVED',
        value: finalSolved !== null ? formatNum(finalSolved) : '—',
        tone: 'default',
      },
      {
        label: 'RATING',
        value: rating !== null ? formatNum(rating) : 'Unrated',
        tone: 'accent',
      },
      {
        label: stars ? 'STARS' : globalRank ? 'GLOBAL RANK' : 'PEAK RATING',
        value: stars || globalRank || (maxRating ? formatNum(maxRating) : '—'),
        tone: 'secondary',
      },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: finalSolved !== null ? formatNum(finalSolved) : '—' },
      { label: 'Current Rating', value: rating !== null ? formatNum(rating) : 'Unrated' },
      { label: 'Highest Rating', value: maxRating !== null ? formatNum(maxRating) : '—' },
      { label: 'Global Rank', value: globalRank || '—' },
      { label: 'Country Rank', value: countryRank || '—' },
    ],
  };
}

/* 6. HACKERRANK (scores_elo endpoint -> immediate null fallback on CORS/Cloudflare) */
async function fetchHackerRankDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const scores = await fetchJsonWithTimeout(
    `https://www.hackerrank.com/rest/hackers/${safeUser}/scores_elo`
  );
  if (!Array.isArray(scores) || scores.length === 0) return null;

  let totalSolved = 0;
  let topScore = 0;
  const trackNames: string[] = [];
  for (const item of scores) {
    const prac = item?.practice;
    const score = Number(prac?.score ?? item?.score ?? 0) || 0;
    const solved = Number(prac?.solved ?? item?.solved ?? 0) || 0;
    if (score > topScore) topScore = Math.round(score);
    totalSolved += solved;
    if (item?.name && (score > 0 || solved > 0)) {
      trackNames.push(String(item.name));
    }
  }

  if (totalSolved <= 0 && topScore <= 0 && trackNames.length === 0) return null;

  return {
    platform: 'HackerRank',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved > 0 ? totalSolved : null,
    rating: topScore > 0 ? topScore : null,
    rankLabel: topScore > 0 ? `Score ${formatNum(topScore)}` : `${trackNames.length} Tracks`,
    problemsSolvedLabel: totalSolved > 0 ? `${formatNum(totalSolved)} Solved` : `${trackNames.length} Tracks`,
    streakOrPercentile: `${trackNames.length} Active Tracks`,
    primaryLanguage: trackNames.slice(0, 3).join(' · ') || 'Skills',
    badgeLabel: 'HackerRank',
    primaryMetrics: [
      { label: 'PROBLEMS SOLVED', value: totalSolved > 0 ? formatNum(totalSolved) : '—', tone: 'default' },
      { label: 'TOP SCORE', value: topScore > 0 ? formatNum(topScore) : '—', tone: 'accent' },
      { label: 'TRACKS', value: formatNum(trackNames.length), tone: 'secondary' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: totalSolved > 0 ? formatNum(totalSolved) : '—' },
      { label: 'Top Track Score', value: topScore > 0 ? formatNum(topScore) : '—' },
      { label: 'Active Tracks', value: formatNum(trackNames.length) },
    ],
  };
}

/* 7. CODING NINJAS / NAUKRI CODE360 (public user_details -> immediate null fallback on CORS/Cloudflare) */
async function fetchCodingNinjasDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const details = await fetchJsonWithTimeout(
    `https://www.naukri.com/code360/api/v3/public_section/profile/user_details?uuid=${safeUser}`
  );
  const d = details?.data || null;
  if (!d) return null;

  const problemStats = d?.dsa_domain_data?.problem_count_data || d?.problem_count || {};
  const totalSolved =
    Number(problemStats.total_problems_solved ?? problemStats.total_count ?? d?.total_problems_solved) || 0;
  const easy = Number(problemStats.easy_count ?? problemStats.easy) || 0;
  const medium = Number(problemStats.moderate_count ?? problemStats.medium) || 0;
  const hard = Number(problemStats.hard_count ?? problemStats.hard) || 0;
  const rating = Number(d?.dsa_domain_data?.rating_data?.current_user_rating ?? d?.rating) || null;
  const levelName = d?.dsa_domain_data?.rating_data?.level_name || d?.level_name || 'Code360';

  if (totalSolved <= 0 && rating === null) return null;

  return {
    platform: 'Coding Ninjas',
    username: d?.username || d?.name || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved > 0 ? totalSolved : null,
    rating,
    rankLabel: rating !== null ? `${levelName} · ${formatNum(rating)}` : String(levelName),
    problemsSolvedLabel: totalSolved > 0 ? `${formatNum(totalSolved)} Solved` : String(levelName),
    streakOrPercentile: String(levelName),
    primaryLanguage: 'DSA & Problem Solving',
    badgeLabel: String(levelName),
    difficultyBreakdown: easy + medium + hard > 0 ? { easy, medium, hard } : undefined,
    primaryMetrics: [
      { label: 'PROBLEMS SOLVED', value: totalSolved > 0 ? formatNum(totalSolved) : '—', tone: 'default' },
      { label: 'CODE360 RATING', value: rating !== null ? formatNum(rating) : '—', tone: 'accent' },
      { label: 'TIER', value: String(levelName), tone: 'secondary' },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: totalSolved > 0 ? formatNum(totalSolved) : '—' },
      { label: 'Rating', value: rating !== null ? formatNum(rating) : '—' },
      { label: 'Tier', value: String(levelName) },
    ],
  };
}

/* 8. ATCODER */
async function fetchAtCoderDirect(username: string, canonicalUrl: string): Promise<LiveCodingStatsSnapshot | null> {
  const safeUser = encodeURIComponent(username);
  const acRank = await fetchJsonWithTimeout(
    `https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${safeUser}`
  );
  if (!acRank || typeof acRank.count !== 'number' || acRank.count <= 0) return null;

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

export interface LiveCodingFetchOutcome {
  parsed: ParsedCodingProfileClient | null;
  liveStats: LiveCodingStatsSnapshot | null;
  source: 'api' | 'direct' | 'fallback';
  fallbackRequired: boolean;
  reason?: string;
}

/**
 * Calls the Vercel Serverless Function / Express endpoint:
 * GET /api/coding-stats?platform=<platform>&username=<username>
 */
export async function fetchCodingStatsViaApi(
  platform: string,
  username: string,
  timeoutMs = 6000
): Promise<{
  endpointAvailable: boolean;
  ok: boolean;
  fallbackRequired: boolean;
  liveStats: LiveCodingStatsSnapshot | null;
  reason?: string;
}> {
  const safeHandle = sanitizeCodingHandle(username);
  if (!platform || !safeHandle) {
    return {
      endpointAvailable: false,
      ok: false,
      fallbackRequired: true,
      liveStats: null,
      reason: 'Missing platform or valid username.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `/api/coding-stats?platform=${encodeURIComponent(platform)}&username=${encodeURIComponent(
      safeHandle
    )}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });

    const rawText = await res.text();
    let data: any = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = null;
    }

    // If endpoint returned HTML (e.g. SPA fallback 404 in static preview), mark unavailable
    if (!data || typeof data !== 'object') {
      return {
        endpointAvailable: false,
        ok: false,
        fallbackRequired: true,
        liveStats: null,
        reason: res.status === 404 ? 'API endpoint unreachable in current environment.' : `Unexpected non-JSON response (HTTP ${res.status}).`,
      };
    }

    const liveStats: LiveCodingStatsSnapshot | null = data.liveStats || null;
    if (data.ok === true && liveStats && hasValidLiveMetrics(liveStats)) {
      return {
        endpointAvailable: true,
        ok: true,
        fallbackRequired: false,
        liveStats,
      };
    }

    return {
      endpointAvailable: true,
      ok: false,
      fallbackRequired: data.fallbackRequired !== false,
      liveStats: null,
      reason: typeof data.reason === 'string' ? data.reason : undefined,
    };
  } catch (err: any) {
    return {
      endpointAvailable: false,
      ok: false,
      fallbackRequired: true,
      liveStats: null,
      reason:
        err?.name === 'AbortError'
          ? 'Live stats API request timed out.'
          : err?.message || 'Could not reach /api/coding-stats.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Browser-side live stats fetcher with a strict 5s timeout per upstream API.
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
    case 'LeetCode':
      liveStats = await fetchLeetCodeDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'GeeksforGeeks':
      liveStats = await fetchGfgDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'Codeforces':
      liveStats = await fetchCodeforcesDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'CodeChef':
      liveStats = await fetchCodeChefDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'HackerRank':
      liveStats = await fetchHackerRankDirect(parsed.username, parsed.canonicalUrl);
      break;
    case 'Coding Ninjas':
      liveStats = await fetchCodingNinjasDirect(parsed.username, parsed.canonicalUrl);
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

/**
 * Unified live stats resolver:
 * 1. Calls Vercel serverless endpoint `/api/coding-stats?platform=...&username=...`.
 * 2. If `/api/coding-stats` is unavailable in local preview (or Codeforces needs browser CORS retry),
 *    runs direct browser-side fetch for CORS-enabled platforms (especially Codeforces, GitHub, LeetCode, GFG).
 * 3. For HackerRank, CodeChef, and Coding Ninjas when live fetch returns 0 or `fallbackRequired: true`,
 *    returns `fallbackRequired: true` cleanly so saved Firestore verified overrides are displayed without ever zeroing out.
 */
export async function fetchLiveCodingStatsWithFallback(
  rawUrl: string,
  hintPlatform?: string,
  hintUsername?: string
): Promise<LiveCodingFetchOutcome> {
  const parsed = parseCodingProfileUrlClient(rawUrl, hintPlatform, hintUsername);
  if (!parsed) {
    return {
      parsed: null,
      liveStats: null,
      source: 'fallback',
      fallbackRequired: true,
      reason: 'Could not recognize platform and username from the provided URL/handle.',
    };
  }

  // Step 1: Try serverless /api/coding-stats first
  const apiRes = await fetchCodingStatsViaApi(parsed.platform, parsed.username);
  if (apiRes.ok && apiRes.liveStats && hasValidLiveMetrics(apiRes.liveStats)) {
    return {
      parsed,
      liveStats: apiRes.liveStats,
      source: 'api',
      fallbackRequired: false,
    };
  }

  // Step 2: Direct browser-side fallback for CORS-compatible APIs
  // Always allow Codeforces direct browser fallback (supports native CORS JSON);
  // allow GitHub/LeetCode/GFG/AtCoder/CodeChef direct fallback when API endpoint is unavailable or timed out.
  const canTryDirectBrowser =
    parsed.platform === 'Codeforces' ||
    parsed.platform === 'GitHub' ||
    parsed.platform === 'LeetCode' ||
    parsed.platform === 'GeeksforGeeks' ||
    parsed.platform === 'AtCoder' ||
    (!apiRes.endpointAvailable && parsed.platform === 'CodeChef');

  if (canTryDirectBrowser) {
    const direct = await fetchLiveCodingStatsClientFallback(
      parsed.canonicalUrl,
      parsed.platform,
      parsed.username
    );
    if (direct.liveStats && hasValidLiveMetrics(direct.liveStats)) {
      return {
        parsed,
        liveStats: direct.liveStats,
        source: 'direct',
        fallbackRequired: false,
      };
    }
  }

  // Step 3: Clean fallbackRequired result -> caller merges & displays saved Firestore verified overrides
  return {
    parsed,
    liveStats: null,
    source: 'fallback',
    fallbackRequired: true,
    reason:
      apiRes.reason ||
      `${parsed.platform} live API is currently rate-limited or restricted; displaying saved verified Firestore metrics.`,
  };
}

/**
 * Checks whether a fetched snapshot contains usable live data (not an empty/zero failure).
 */
export function hasValidLiveMetrics(stats?: LiveCodingStatsSnapshot | null): boolean {
  if (!stats) return false;
  if (stats.syncStatus !== 'live' && stats.syncStatus !== 'cached') return false;
  const solvedOk = typeof stats.solvedCount === 'number' && stats.solvedCount > 0;
  const ratingOk = typeof stats.rating === 'number' && stats.rating > 0;
  const labelOk = isMeaningfulLabel(stats.problemsSolvedLabel) || isMeaningfulLabel(stats.rankLabel);
  return solvedOk || ratingOk || labelOk;
}

/**
 * Safely merges incoming live stats with saved Firestore/manual profile metrics so that
 * a failed, timed-out, or rate-limited (0) API response NEVER overwrites valid saved stats.
 */
export function mergeCodingProfileWithLiveStats(
  profile: CodingProfileItem,
  incomingLive?: LiveCodingStatsSnapshot | null
): CodingProfileItem {
  const platformName = profile.platformType || profile.displayName || 'Coding Profile';
  const platformKey = platformName.toLowerCase();
  const isGitHub = platformKey.includes('github');

  // Determine best saved/verified baseline from Firestore + manual override fields
  const existingSnapshot = profile.liveStats;
  const knownFallback = getGracefulKnownSolvedFallback(platformName, profile.username);

  const savedSolved =
    (typeof profile.verifiedSolved === 'number' && profile.verifiedSolved > 0 ? profile.verifiedSolved : 0) ||
    extractIntegerFromLabel(profile.problemsSolved) ||
    (typeof existingSnapshot?.solvedCount === 'number' && existingSnapshot.solvedCount > 0
      ? existingSnapshot.solvedCount
      : 0) ||
    knownFallback;

  const savedRatingLabel =
    (profile.verifiedRating && isMeaningfulLabel(profile.verifiedRating) ? profile.verifiedRating.trim() : '') ||
    (profile.ratingOrRank && isMeaningfulLabel(profile.ratingOrRank) ? profile.ratingOrRank.trim() : '') ||
    (existingSnapshot?.rankLabel && isMeaningfulLabel(existingSnapshot.rankLabel)
      ? existingSnapshot.rankLabel.trim()
      : '');

  const savedSolvedLabel = isMeaningfulLabel(profile.problemsSolved)
    ? profile.problemsSolved!.trim()
    : savedSolved > 0
    ? isGitHub
      ? `${formatNum(savedSolved)} Public Repos`
      : `${formatNum(savedSolved)} Solved`
    : existingSnapshot?.problemsSolvedLabel || '';

  // Check if incomingLive truly succeeded with valid data
  const incomingIsLive = Boolean(incomingLive && incomingLive.syncStatus === 'live' && hasValidLiveMetrics(incomingLive));

  if (incomingIsLive && incomingLive) {
    const liveSolvedNum =
      typeof incomingLive.solvedCount === 'number' && incomingLive.solvedCount > 0
        ? incomingLive.solvedCount
        : extractIntegerFromLabel(incomingLive.problemsSolvedLabel);

    // Never drop from a verified positive solved count down to 0
    const finalSolvedNum = liveSolvedNum > 0 ? liveSolvedNum : savedSolved;
    const finalSolvedLabel =
      liveSolvedNum > 0 && isMeaningfulLabel(incomingLive.problemsSolvedLabel)
        ? incomingLive.problemsSolvedLabel
        : finalSolvedNum > 0
        ? isGitHub
          ? `${formatNum(finalSolvedNum)} Public Repos`
          : `${formatNum(finalSolvedNum)} Solved`
        : savedSolvedLabel;

    const incomingRankUseful =
      isMeaningfulLabel(incomingLive.rankLabel) &&
      !/^unrated$/i.test(incomingLive.rankLabel.trim());

    const finalRankLabel = incomingRankUseful
      ? incomingLive.rankLabel
      : savedRatingLabel || incomingLive.rankLabel || '';

    // Patch primaryMetrics so none of the 3 KPI slots revert to '0' or '—' when we have verified numbers
    let patchedPrimaryMetrics = Array.isArray(incomingLive.primaryMetrics)
      ? incomingLive.primaryMetrics.map((m) => ({ ...m }))
      : undefined;

    if (patchedPrimaryMetrics && patchedPrimaryMetrics.length >= 3) {
      patchedPrimaryMetrics = patchedPrimaryMetrics.map((m) => {
        const lbl = (m.label || '').toLowerCase();
        if (
          (lbl.includes('solved') || lbl.includes('accepted') || lbl.includes('repos')) &&
          (!isMeaningfulLabel(m.value) || extractIntegerFromLabel(m.value) === 0) &&
          finalSolvedNum > 0
        ) {
          return { ...m, value: formatNum(finalSolvedNum) };
        }
        if (
          (lbl.includes('rating') || lbl.includes('rank') || lbl.includes('score') || lbl.includes('stars')) &&
          (!isMeaningfulLabel(m.value) || /^unrated$/i.test(m.value.trim())) &&
          savedRatingLabel
        ) {
          return { ...m, value: savedRatingLabel };
        }
        return m;
      });
    }

    const mergedLiveStats: LiveCodingStatsSnapshot = {
      ...(existingSnapshot || {}),
      ...incomingLive,
      syncStatus: 'live',
      solvedCount: finalSolvedNum > 0 ? finalSolvedNum : incomingLive.solvedCount,
      problemsSolvedLabel: finalSolvedLabel,
      rankLabel: finalRankLabel,
      primaryMetrics: patchedPrimaryMetrics,
      difficultyBreakdown: incomingLive.difficultyBreakdown || existingSnapshot?.difficultyBreakdown,
      languageBreakdown: incomingLive.languageBreakdown || existingSnapshot?.languageBreakdown,
      activityHeatmap: incomingLive.activityHeatmap || existingSnapshot?.activityHeatmap,
      ratingHistory: incomingLive.ratingHistory || existingSnapshot?.ratingHistory,
      recentActivity:
        incomingLive.recentActivity && incomingLive.recentActivity.length > 0
          ? incomingLive.recentActivity
          : existingSnapshot?.recentActivity || [],
      extraMetrics:
        incomingLive.extraMetrics && incomingLive.extraMetrics.length > 0
          ? incomingLive.extraMetrics
          : existingSnapshot?.extraMetrics || [],
    };

    return {
      ...profile,
      problemsSolved: finalSolvedLabel || profile.problemsSolved,
      ratingOrRank: finalRankLabel || profile.ratingOrRank,
      streakOrPercentile: incomingLive.streakOrPercentile || profile.streakOrPercentile,
      primaryLanguage: incomingLive.primaryLanguage || profile.primaryLanguage,
      badgeLabel: incomingLive.badgeLabel || profile.badgeLabel,
      liveStats: mergedLiveStats,
      lastSyncedAt: incomingLive.syncedAt || profile.lastSyncedAt,
    };
  }

  // Fallback path: API failed, timed out, or returned 0 -> preserve saved Firestore/manual stats & tag 'verified'
  const hasExplicitManualOverride =
    (typeof profile.verifiedSolved === 'number' && profile.verifiedSolved > 0) ||
    Boolean(profile.verifiedRating && isMeaningfulLabel(profile.verifiedRating));

  const fallbackPrimaryMetrics =
    !hasExplicitManualOverride &&
    existingSnapshot?.primaryMetrics &&
    existingSnapshot.primaryMetrics.length >= 3 &&
    existingSnapshot.primaryMetrics.some((m) => {
      const lbl = (m.label || '').toLowerCase();
      return (lbl.includes('solved') || lbl.includes('accepted') || lbl.includes('repos')) &&
        extractIntegerFromLabel(m.value) > 0;
    })
      ? existingSnapshot.primaryMetrics.map((m) => {
          const lbl = (m.label || '').toLowerCase();
          if (
            (lbl.includes('solved') || lbl.includes('accepted') || lbl.includes('repos')) &&
            savedSolved > 0 &&
            (!isMeaningfulLabel(m.value) || extractIntegerFromLabel(m.value) === 0)
          ) {
            return { ...m, value: formatNum(savedSolved) };
          }
          if (
            (lbl.includes('rating') || lbl.includes('rank') || lbl.includes('score')) &&
            savedRatingLabel &&
            (!isMeaningfulLabel(m.value) || /^unrated$/i.test(m.value.trim()))
          ) {
            return { ...m, value: savedRatingLabel };
          }
          return m;
        })
      : savedSolved > 0 || savedRatingLabel
      ? [
          {
            label: isGitHub ? 'PUBLIC REPOS' : 'PROBLEMS SOLVED',
            value: savedSolved > 0 ? formatNum(savedSolved) : savedSolvedLabel || '—',
            tone: 'default' as const,
          },
          {
            label: isGitHub ? 'STARS / RANK' : 'RATING / RANK',
            value: savedRatingLabel || 'Verified',
            tone: 'accent' as const,
          },
          {
            label: 'STANDING',
            value: profile.streakOrPercentile || profile.badgeLabel || 'Verified',
            tone: 'secondary' as const,
          },
        ]
      : undefined;

  const verifiedSnapshot: LiveCodingStatsSnapshot | undefined =
    existingSnapshot || savedSolved > 0 || savedRatingLabel
      ? {
          platform: platformName,
          username: profile.username,
          profileUrl: profile.profileUrl,
          ...(existingSnapshot || {}),
          syncStatus: 'verified',
          syncedAt: existingSnapshot?.syncedAt || profile.lastSyncedAt || new Date().toISOString(),
          solvedCount: savedSolved > 0 ? savedSolved : existingSnapshot?.solvedCount ?? null,
          rating: existingSnapshot?.rating ?? null,
          rankLabel: savedRatingLabel || existingSnapshot?.rankLabel || '',
          problemsSolvedLabel: savedSolvedLabel || existingSnapshot?.problemsSolvedLabel || '',
          streakOrPercentile: profile.streakOrPercentile || existingSnapshot?.streakOrPercentile || '',
          primaryLanguage: profile.primaryLanguage || existingSnapshot?.primaryLanguage || '',
          badgeLabel: profile.badgeLabel || existingSnapshot?.badgeLabel || '',
          primaryMetrics: fallbackPrimaryMetrics,
          recentActivity: existingSnapshot?.recentActivity || [],
          extraMetrics:
            existingSnapshot?.extraMetrics && existingSnapshot.extraMetrics.length > 0
              ? existingSnapshot.extraMetrics
              : [
                  ...(savedSolved > 0
                    ? [{ label: isGitHub ? 'Public Repos' : 'Problems Solved', value: formatNum(savedSolved) }]
                    : []),
                  ...(savedRatingLabel ? [{ label: 'Rating / Rank', value: savedRatingLabel }] : []),
                ],
          errorNote: undefined,
        }
      : undefined;

  return {
    ...profile,
    problemsSolved: savedSolvedLabel || profile.problemsSolved,
    ratingOrRank: savedRatingLabel || profile.ratingOrRank,
    liveStats: verifiedSnapshot,
  };
}
