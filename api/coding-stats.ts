import type { LiveCodingStatsSnapshot } from '../src/data/cmsMockData';

const ALLOWED_PLATFORMS = [
  'codeforces',
  'hackerrank',
  'leetcode',
  'github',
  'codechef',
  'geeksforgeeks',
  'codingninjas',
  'atcoder',
] as const;

type NormalizedPlatformKey = (typeof ALLOWED_PLATFORMS)[number];

const USERNAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const UPSTREAM_TIMEOUT_MS = 5000;
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export interface CodingStatsApiResponse {
  ok: boolean;
  fallbackRequired: boolean;
  platform: string;
  username: string;
  profileUrl?: string;
  syncedAt?: string;
  reason?: string;
  metrics?: {
    solvedCount: number | null;
    rating: number | null;
    maxRating?: number | null;
    rankLabel: string;
    problemsSolvedLabel: string;
    streakOrPercentile: string;
    primaryLanguage: string;
    badgeLabel: string;
  };
  liveStats: LiveCodingStatsSnapshot | null;
}

function formatNum(n: number | null | undefined): string {
  if (typeof n !== 'number' || Number.isNaN(n)) return '—';
  return n.toLocaleString('en-US');
}

function normalizePlatformKey(raw: string): NormalizedPlatformKey | null {
  const key = (raw || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (!key) return null;
  if (key === 'codeforces' || key === 'cf') return 'codeforces';
  if (key === 'hackerrank' || key === 'hr') return 'hackerrank';
  if (key === 'leetcode' || key === 'lc') return 'leetcode';
  if (key === 'github' || key === 'gh') return 'github';
  if (key === 'codechef' || key === 'cc') return 'codechef';
  if (key === 'geeksforgeeks' || key === 'gfg') return 'geeksforgeeks';
  if (
    key === 'codingninjas' ||
    key === 'naukri' ||
    key === 'code360' ||
    key === 'naukricode360' ||
    key === 'naukricodingninjas'
  ) {
    return 'codingninjas';
  }
  if (key === 'atcoder') return 'atcoder';
  return null;
}

function platformDisplayName(key: NormalizedPlatformKey): string {
  switch (key) {
    case 'codeforces':
      return 'Codeforces';
    case 'hackerrank':
      return 'HackerRank';
    case 'leetcode':
      return 'LeetCode';
    case 'github':
      return 'GitHub';
    case 'codechef':
      return 'CodeChef';
    case 'geeksforgeeks':
      return 'GeeksforGeeks';
    case 'codingninjas':
      return 'Coding Ninjas';
    case 'atcoder':
      return 'AtCoder';
  }
}

function buildCanonicalUrl(key: NormalizedPlatformKey, username: string): string {
  const safe = encodeURIComponent(username);
  switch (key) {
    case 'codeforces':
      return `https://codeforces.com/profile/${safe}`;
    case 'hackerrank':
      return `https://www.hackerrank.com/profile/${safe}`;
    case 'leetcode':
      return `https://leetcode.com/u/${safe}/`;
    case 'github':
      return `https://github.com/${safe}`;
    case 'codechef':
      return `https://www.codechef.com/users/${safe}`;
    case 'geeksforgeeks':
      return `https://www.geeksforgeeks.org/profile/${safe}`;
    case 'codingninjas':
      return `https://www.naukri.com/code360/profile/${safe}`;
    case 'atcoder':
      return `https://atcoder.jp/users/${safe}`;
  }
}

function sanitizeUsername(raw: string): string | null {
  let decoded = raw || '';
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // keep raw
  }
  const cleaned = decoded.trim().replace(/^@+/, '').replace(/\/+$/, '');
  if (!cleaned || !USERNAME_RE.test(cleaned)) return null;
  return cleaned;
}

function createTimeoutSignal(ms = UPSTREAM_TIMEOUT_MS): AbortSignal {
  if (typeof AbortSignal !== 'undefined' && typeof (AbortSignal as any).timeout === 'function') {
    return (AbortSignal as any).timeout(ms);
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

async function fetchUpstreamJson(
  url: string,
  options: RequestInit = {},
  timeoutMs = UPSTREAM_TIMEOUT_MS
): Promise<any | null> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'application/json',
        ...(options.headers || {}),
      },
      signal: createTimeoutSignal(timeoutMs),
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

async function fetchUpstreamText(
  url: string,
  options: RequestInit = {},
  timeoutMs = UPSTREAM_TIMEOUT_MS
): Promise<string | null> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        ...(options.headers || {}),
      },
      signal: createTimeoutSignal(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function buildSuccessResponse(snapshot: LiveCodingStatsSnapshot): CodingStatsApiResponse {
  return {
    ok: true,
    fallbackRequired: false,
    platform: snapshot.platform,
    username: snapshot.username,
    profileUrl: snapshot.profileUrl,
    syncedAt: snapshot.syncedAt,
    metrics: {
      solvedCount: snapshot.solvedCount,
      rating: snapshot.rating,
      maxRating: snapshot.maxRating,
      rankLabel: snapshot.rankLabel,
      problemsSolvedLabel: snapshot.problemsSolvedLabel,
      streakOrPercentile: snapshot.streakOrPercentile,
      primaryLanguage: snapshot.primaryLanguage,
      badgeLabel: snapshot.badgeLabel,
    },
    liveStats: snapshot,
  };
}

function buildFallbackResponse(
  platform: string,
  username: string,
  reason: string
): CodingStatsApiResponse {
  return {
    ok: false,
    fallbackRequired: true,
    platform,
    username,
    reason,
    liveStats: null,
  };
}

/* 1. CODEFORCES */
async function fetchCodeforces(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('codeforces', username);

  const [infoRes, statusRes] = await Promise.all([
    fetchUpstreamJson(`https://codeforces.com/api/user.info?handles=${safeUser}`),
    fetchUpstreamJson(`https://codeforces.com/api/user.status?handle=${safeUser}`),
  ]);

  const user = infoRes?.status === 'OK' ? infoRes.result?.[0] : null;
  if (!user) {
    return buildFallbackResponse(
      'Codeforces',
      username,
      'Codeforces API did not return user info for this handle.'
    );
  }

  const submissions =
    statusRes?.status === 'OK' && Array.isArray(statusRes.result) ? statusRes.result : [];
  const solvedSet = new Set<string>();
  const langCounts: Record<string, number> = {};

  for (const sub of submissions) {
    if (sub?.verdict === 'OK' && sub?.problem) {
      const problemKey = `${sub.problem.contestId ?? 'gym'}-${sub.problem.index ?? sub.problem.name}`;
      solvedSet.add(problemKey);
      if (sub.programmingLanguage) {
        const cleanLang = String(sub.programmingLanguage).split(' ')[0];
        langCounts[cleanLang] = (langCounts[cleanLang] || 0) + 1;
      }
    }
  }

  const sortedLangs = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);
  const topLangs = sortedLangs.slice(0, 3).map(([l]) => l);
  const languageBreakdown = sortedLangs.slice(0, 5).map(([name, count]) => ({ name, count }));

  const rating = typeof user.rating === 'number' && user.rating > 0 ? user.rating : null;
  const maxRating = typeof user.maxRating === 'number' && user.maxRating > 0 ? user.maxRating : null;
  const rankTitle = user.rank
    ? String(user.rank).replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Unrated';

  if (solvedSet.size === 0 && rating === null) {
    return buildFallbackResponse(
      'Codeforces',
      username,
      'Codeforces returned 0 solved problems and no active rating.'
    );
  }

  const snapshot: LiveCodingStatsSnapshot = {
    platform: 'Codeforces',
    username: user.handle || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: solvedSet.size > 0 ? solvedSet.size : null,
    rating,
    maxRating,
    rankLabel: rating !== null ? `${rankTitle} · ${formatNum(rating)}` : rankTitle,
    problemsSolvedLabel:
      solvedSet.size > 0 ? `${formatNum(solvedSet.size)} Solved` : rankTitle,
    streakOrPercentile:
      maxRating !== null ? `Peak ${formatNum(maxRating)}` : rankTitle,
    primaryLanguage: topLangs.join(' · ') || 'Competitive',
    badgeLabel: rankTitle,
    avatarUrl:
      typeof (user.titlePhoto || user.avatar) === 'string'
        ? user.titlePhoto || user.avatar
        : undefined,
    primaryMetrics: [
      {
        label: 'PROBLEMS SOLVED',
        value: solvedSet.size > 0 ? formatNum(solvedSet.size) : '—',
        tone: 'default',
      },
      {
        label: 'RATING',
        value: rating !== null ? formatNum(rating) : 'Unrated',
        tone: 'accent',
      },
      {
        label: 'RANK TITLE',
        value: rankTitle,
        tone: 'secondary',
      },
    ],
    languageBreakdown: languageBreakdown.length > 0 ? languageBreakdown : undefined,
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: solvedSet.size > 0 ? formatNum(solvedSet.size) : '—' },
      { label: 'Current Rating', value: rating !== null ? formatNum(rating) : 'Unrated' },
      { label: 'Peak Rating', value: maxRating !== null ? formatNum(maxRating) : '—' },
      { label: 'Rank', value: rankTitle },
    ],
  };

  return buildSuccessResponse(snapshot);
}

/* 2. HACKERRANK */
async function fetchHackerRank(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('hackerrank', username);
  const hrHeaders = {
    'User-Agent': BROWSER_USER_AGENT,
    Accept: 'application/json',
    Referer: `https://www.hackerrank.com/profile/${safeUser}`,
  };

  const [badgesRes, scoresRes] = await Promise.all([
    fetchUpstreamJson(`https://www.hackerrank.com/rest/hackers/${safeUser}/badges`, {
      headers: hrHeaders,
    }),
    fetchUpstreamJson(`https://www.hackerrank.com/rest/hackers/${safeUser}/scores_elo`, {
      headers: hrHeaders,
    }),
  ]);

  const badgeModels: any[] = Array.isArray(badgesRes?.models)
    ? badgesRes.models
    : Array.isArray(badgesRes)
    ? badgesRes
    : [];
  const earnedBadges = badgeModels.filter(
    (b) => Number(b?.stars || 0) > 0 || Number(b?.current_points || 0) > 0 || b?.badge_name
  );
  const maxStars = earnedBadges.reduce((max, b) => Math.max(max, Number(b?.stars) || 0), 0);
  const totalStars = earnedBadges.reduce((sum, b) => sum + (Number(b?.stars) || 0), 0);
  const totalBadgeSolved = earnedBadges.reduce((sum, b) => sum + (Number(b?.solved) || 0), 0);

  const scoresList: any[] = Array.isArray(scoresRes) ? scoresRes : [];
  let totalScoreSolved = 0;
  let topScore = 0;
  const trackNames: string[] = [];

  for (const item of scoresList) {
    const prac = item?.practice;
    const score = Number(prac?.score ?? item?.score ?? 0) || 0;
    const solved = Number(prac?.solved ?? item?.solved ?? 0) || 0;
    if (score > topScore) topScore = Math.round(score);
    totalScoreSolved += solved;
    if (item?.name && (score > 0 || solved > 0)) {
      trackNames.push(String(item.name));
    }
  }

  for (const b of earnedBadges) {
    const label = b?.badge_name || b?.name;
    if (label && !trackNames.includes(String(label))) {
      trackNames.push(String(label));
    }
  }

  const totalSolved = Math.max(totalScoreSolved, totalBadgeSolved);
  const badgeCount = earnedBadges.length;

  if (totalSolved <= 0 && topScore <= 0 && badgeCount <= 0 && maxStars <= 0) {
    return buildFallbackResponse(
      'HackerRank',
      username,
      'HackerRank blocked or returned no public badge/track data; using verified fallback stats.'
    );
  }

  const tierLabel =
    maxStars >= 5
      ? '5★ Gold'
      : maxStars > 0
      ? `${maxStars}★ Verified`
      : badgeCount > 0
      ? `${badgeCount} Badges`
      : 'HackerRank';

  const rankLabel =
    maxStars > 0 && badgeCount > 0
      ? `${maxStars}★ · ${badgeCount} Badge${badgeCount > 1 ? 's' : ''}`
      : topScore > 0
      ? `Score ${formatNum(topScore)}`
      : tierLabel;

  const problemsLabel =
    totalSolved > 0
      ? `${formatNum(totalSolved)} Solved`
      : badgeCount > 0
      ? `${badgeCount} Earned Badge${badgeCount > 1 ? 's' : ''}`
      : `${trackNames.length} Tracks`;

  const snapshot: LiveCodingStatsSnapshot = {
    platform: 'HackerRank',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved > 0 ? totalSolved : null,
    rating: topScore > 0 ? topScore : maxStars > 0 ? maxStars : null,
    rankLabel,
    problemsSolvedLabel: problemsLabel,
    streakOrPercentile:
      totalStars > 0
        ? `${totalStars} Total Stars`
        : `${trackNames.length} Active Track${trackNames.length === 1 ? '' : 's'}`,
    primaryLanguage: trackNames.slice(0, 3).join(' · ') || 'Skills & Algorithms',
    badgeLabel: tierLabel,
    primaryMetrics: [
      {
        label: totalSolved > 0 ? 'PROBLEMS SOLVED' : 'BADGES EARNED',
        value: totalSolved > 0 ? formatNum(totalSolved) : formatNum(badgeCount),
        tone: 'default',
      },
      {
        label: maxStars > 0 ? 'TOP STAR TIER' : 'TOP TRACK SCORE',
        value: maxStars > 0 ? `${maxStars}★ (${totalStars}★ total)` : formatNum(topScore),
        tone: 'accent',
      },
      {
        label: topScore > 0 ? 'TOP SCORE' : 'ACTIVE TRACKS',
        value: topScore > 0 ? formatNum(topScore) : formatNum(trackNames.length),
        tone: 'secondary',
      },
    ],
    recentActivity: [],
    extraMetrics: [
      ...(totalSolved > 0 ? [{ label: 'Problems Solved', value: formatNum(totalSolved) }] : []),
      ...(badgeCount > 0 ? [{ label: 'Earned Badges', value: formatNum(badgeCount) }] : []),
      ...(totalStars > 0 ? [{ label: 'Total Stars', value: `${totalStars}★` }] : []),
      ...(topScore > 0 ? [{ label: 'Top Track Score', value: formatNum(topScore) }] : []),
      ...(trackNames.length > 0
        ? [{ label: 'Top Tracks', value: trackNames.slice(0, 4).join(', ') }]
        : []),
    ],
  };

  return buildSuccessResponse(snapshot);
}

/* 3. LEETCODE */
async function fetchLeetCode(username: string): Promise<CodingStatsApiResponse> {
  const canonicalUrl = buildCanonicalUrl('leetcode', username);

  const query = `
    query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile {
          ranking
          userAvatar
          reputation
        }
        submitStats {
          acSubmissionNum {
            difficulty
            count
          }
        }
      }
      userContestRanking(username: $username) {
        attendedContestsCount
        rating
        globalRanking
        topPercentage
      }
    }
  `;

  const gql = await fetchUpstreamJson('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/',
      Origin: 'https://leetcode.com',
    },
    body: JSON.stringify({
      query,
      variables: { username },
    }),
  });

  let totalSolved = 0;
  let easy = 0;
  let medium = 0;
  let hard = 0;
  let globalRank: number | null = null;
  let contestRating: number | null = null;
  let topPercentage: number | null = null;
  let avatarUrl: string | undefined;

  const matched = gql?.data?.matchedUser;
  if (matched) {
    const acList: any[] = matched?.submitStats?.acSubmissionNum || [];
    for (const row of acList) {
      const diff = String(row?.difficulty || '').toLowerCase();
      const cnt = Number(row?.count) || 0;
      if (diff === 'all') totalSolved = cnt;
      else if (diff === 'easy') easy = cnt;
      else if (diff === 'medium') medium = cnt;
      else if (diff === 'hard') hard = cnt;
    }
    if (totalSolved <= 0) totalSolved = easy + medium + hard;

    const profileRank = Number(matched?.profile?.ranking);
    if (Number.isFinite(profileRank) && profileRank > 0) globalRank = Math.round(profileRank);
    if (typeof matched?.profile?.userAvatar === 'string' && matched.profile.userAvatar.startsWith('http')) {
      avatarUrl = matched.profile.userAvatar;
    }

    const contest = gql?.data?.userContestRanking;
    if (contest) {
      const r = Number(contest.rating);
      if (Number.isFinite(r) && r > 0) contestRating = Math.round(r);
      const pct = Number(contest.topPercentage);
      if (Number.isFinite(pct) && pct > 0) topPercentage = pct;
    }
  } else {
    // Secondary fallback if LeetCode GraphQL rate-limits serverless IP
    const safeUser = encodeURIComponent(username);
    const alfa = await fetchUpstreamJson(`https://alfa-leetcode-api.onrender.com/${safeUser}/solved`);
    if (alfa && typeof alfa.solvedProblem === 'number' && alfa.solvedProblem > 0) {
      totalSolved = Number(alfa.solvedProblem) || 0;
      easy = Number(alfa.easySolved) || 0;
      medium = Number(alfa.mediumSolved) || 0;
      hard = Number(alfa.hardSolved) || 0;
    }
  }

  if (totalSolved <= 0 && contestRating === null) {
    return buildFallbackResponse(
      'LeetCode',
      username,
      'LeetCode GraphQL did not return solved stats for this username.'
    );
  }

  const rankLabel =
    contestRating !== null
      ? `Rating ${formatNum(contestRating)}`
      : globalRank !== null
      ? `Global #${formatNum(globalRank)}`
      : 'Active Coder';

  const snapshot: LiveCodingStatsSnapshot = {
    platform: 'LeetCode',
    username: matched?.username || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved > 0 ? totalSolved : null,
    rating: contestRating ?? globalRank,
    rankLabel,
    problemsSolvedLabel: `${formatNum(totalSolved)} Solved`,
    streakOrPercentile:
      topPercentage !== null
        ? `Top ${topPercentage.toFixed(1)}%`
        : `E:${easy} · M:${medium} · H:${hard}`,
    primaryLanguage: 'DSA & Algorithms',
    badgeLabel:
      contestRating !== null && contestRating >= 1850
        ? 'Knight'
        : contestRating !== null
        ? `${formatNum(contestRating)} Rating`
        : 'LeetCode',
    avatarUrl,
    difficultyBreakdown: { easy, medium, hard },
    primaryMetrics: [
      { label: 'PROBLEMS SOLVED', value: formatNum(totalSolved), tone: 'default' },
      { label: 'MEDIUM / HARD', value: `${formatNum(medium)} / ${formatNum(hard)}`, tone: 'accent' },
      {
        label: contestRating !== null ? 'CONTEST RATING' : 'GLOBAL RANK',
        value:
          contestRating !== null
            ? formatNum(contestRating)
            : globalRank !== null
            ? `#${formatNum(globalRank)}`
            : `${formatNum(easy)} Easy`,
        tone: 'secondary',
      },
    ],
    recentActivity: [],
    extraMetrics: [
      { label: 'Total Solved', value: formatNum(totalSolved) },
      { label: 'Easy Solved', value: formatNum(easy) },
      { label: 'Medium Solved', value: formatNum(medium) },
      { label: 'Hard Solved', value: formatNum(hard) },
      ...(contestRating !== null ? [{ label: 'Contest Rating', value: formatNum(contestRating) }] : []),
      ...(globalRank !== null ? [{ label: 'Global Rank', value: `#${formatNum(globalRank)}` }] : []),
    ],
  };

  return buildSuccessResponse(snapshot);
}

/* 4. GITHUB */
async function fetchGitHub(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('github', username);
  const ghHeaders: Record<string, string> = {
    'User-Agent': 'chandru-portfolio-coding-stats',
    Accept: 'application/vnd.github+json',
  };
  if (typeof process !== 'undefined' && process.env?.GITHUB_TOKEN) {
    ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const [user, repos] = await Promise.all([
    fetchUpstreamJson(`https://api.github.com/users/${safeUser}`, { headers: ghHeaders }),
    fetchUpstreamJson(`https://api.github.com/users/${safeUser}/repos?per_page=100&sort=updated`, {
      headers: ghHeaders,
    }),
  ]);

  if (!user || !user.login) {
    return buildFallbackResponse(
      'GitHub',
      username,
      'GitHub API did not return profile info (rate limit or invalid handle).'
    );
  }

  const repoList = Array.isArray(repos) ? repos : [];
  const totalStars = repoList.reduce((acc, r) => acc + (Number(r?.stargazers_count) || 0), 0);
  const totalForks = repoList.reduce((acc, r) => acc + (Number(r?.forks_count) || 0), 0);
  const langCounts: Record<string, number> = {};
  for (const r of repoList) {
    if (r?.language) {
      langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    }
  }
  const sortedLangs = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);
  const topLangs = sortedLangs.slice(0, 3).map(([l]) => l);
  const languageBreakdown = sortedLangs.slice(0, 5).map(([name, count]) => ({ name, count }));

  const publicRepos = Number(user.public_repos) || repoList.length;
  const followers = Number(user.followers) || 0;
  const memberSince = user.created_at ? new Date(user.created_at).getUTCFullYear() : null;

  const snapshot: LiveCodingStatsSnapshot = {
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
    ],
  };

  return buildSuccessResponse(snapshot);
}

/* 5. CODECHEF */
async function fetchCodeChef(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('codechef', username);

  let rating: number | null = null;
  let maxRating: number | null = null;
  let stars = '';
  let globalRank: string | null = null;
  let countryRank: string | null = null;
  let solvedCount: number | null = null;
  let avatarUrl: string | undefined;

  const data = await fetchUpstreamJson(`https://codechef-api.vercel.app/handle/${safeUser}`);
  if (data && data.success !== false && (data.currentRating !== undefined || data.stars !== undefined)) {
    const parsedRating = Number(data.currentRating);
    if (Number.isFinite(parsedRating) && parsedRating > 0) rating = Math.round(parsedRating);
    const parsedMax = Number(data.highestRating);
    if (Number.isFinite(parsedMax) && parsedMax > 0) maxRating = Math.round(parsedMax);
    if (typeof data.stars === 'string' && data.stars.trim()) stars = data.stars.trim();
    if (Number(data.globalRank) > 0) globalRank = `#${formatNum(Number(data.globalRank))}`;
    if (Number(data.countryRank) > 0) countryRank = `#${formatNum(Number(data.countryRank))}`;
    const apiSolved = Number(data.problemsSolved ?? data.totalProblemsSolved ?? data.fullySolved);
    if (Number.isFinite(apiSolved) && apiSolved > 0) solvedCount = Math.round(apiSolved);
    if (typeof data.profile === 'string' && data.profile.startsWith('http')) avatarUrl = data.profile;
  }

  // Server-side HTML extraction fallback if solved count or rating still missing
  if (solvedCount === null || rating === null) {
    const html = await fetchUpstreamText(canonicalUrl);
    if (html && !html.includes('Could not find page')) {
      const solvedMatch =
        html.match(/Total Problems Solved:\s*(\d+)/i) ||
        html.match(/Fully Solved\s*\((\d+)\)/i);
      const ratingMatch = html.match(/<div[^>]*class="[^"]*rating-number[^"]*"[^>]*>\s*(\d+)/i);
      const maxMatch = html.match(/Highest Rating\s+(\d+)/i);
      const starsMatch = html.match(/<div[^>]*class="[^"]*rating-star[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
      const starCount = starsMatch ? (starsMatch[1].match(/&#9733;|★/g) || []).length : 0;

      if (solvedMatch && Number(solvedMatch[1]) > 0) {
        solvedCount = Number(solvedMatch[1]);
      }
      if (rating === null && ratingMatch && Number(ratingMatch[1]) > 0) {
        rating = Number(ratingMatch[1]);
      }
      if (maxRating === null && maxMatch && Number(maxMatch[1]) > 0) {
        maxRating = Number(maxMatch[1]);
      }
      if (!stars && starCount > 0) {
        stars = `${starCount}★`;
      }
    }
  }

  if ((solvedCount === null || solvedCount <= 0) && (rating === null || rating <= 0)) {
    return buildFallbackResponse(
      'CodeChef',
      username,
      'CodeChef rate-limited or returned no public solved/rating metrics; using verified fallback stats.'
    );
  }

  const badge = stars || (rating !== null ? `Rating ${formatNum(rating)}` : 'CodeChef');
  const snapshot: LiveCodingStatsSnapshot = {
    platform: 'CodeChef',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount,
    rating,
    maxRating,
    rankLabel: rating !== null ? `${badge} · ${formatNum(rating)}` : badge,
    problemsSolvedLabel:
      solvedCount !== null
        ? `${formatNum(solvedCount)} Solved`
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
        value: solvedCount !== null ? formatNum(solvedCount) : '—',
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
      { label: 'Problems Solved', value: solvedCount !== null ? formatNum(solvedCount) : '—' },
      { label: 'Current Rating', value: rating !== null ? formatNum(rating) : 'Unrated' },
      { label: 'Highest Rating', value: maxRating !== null ? formatNum(maxRating) : '—' },
      { label: 'Global Rank', value: globalRank || '—' },
      { label: 'Country Rank', value: countryRank || '—' },
    ],
  };

  return buildSuccessResponse(snapshot);
}

/* 6. GEEKSFORGEEKS */
async function fetchGeeksforGeeks(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('geeksforgeeks', username);

  const data = await fetchUpstreamJson(`https://geeks-for-geeks-api.vercel.app/${safeUser}`);
  if (!data || data.error) {
    return buildFallbackResponse(
      'GeeksforGeeks',
      username,
      'GeeksforGeeks upstream API unavailable or timed out; using verified fallback stats.'
    );
  }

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
  const streak = Number(info.currentStreak ?? info.maxStreak ?? data.currentStreak) || 0;

  if (rawSolved <= 0 && (codingScore === null || codingScore <= 0)) {
    return buildFallbackResponse(
      'GeeksforGeeks',
      username,
      'GeeksforGeeks returned 0 solved problems; using verified fallback stats.'
    );
  }

  const snapshot: LiveCodingStatsSnapshot = {
    platform: 'GeeksforGeeks',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: rawSolved > 0 ? rawSolved : null,
    rating: codingScore,
    rankLabel:
      codingScore !== null ? `Score ${formatNum(codingScore)}` : instituteRank || 'GFG Practice',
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

  return buildSuccessResponse(snapshot);
}

/* 7. NAUKRI CODING NINJAS (CODE360) */
async function fetchCodingNinjas(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('codingninjas', username);

  const details = await fetchUpstreamJson(
    `https://www.naukri.com/code360/api/v3/public_section/profile/user_details?uuid=${safeUser}`,
    {
      headers: {
        Referer: canonicalUrl,
        Origin: 'https://www.naukri.com',
      },
    }
  );

  const d = details?.data || null;
  if (!d) {
    return buildFallbackResponse(
      'Coding Ninjas',
      username,
      'Naukri Code360 blocked automated fetch or timed out; using verified fallback stats.'
    );
  }

  const problemStats = d?.dsa_domain_data?.problem_count_data || d?.problem_count || {};
  const totalSolved =
    Number(
      problemStats.total_problems_solved ??
        problemStats.total_count ??
        d?.total_problems_solved
    ) || 0;
  const easy = Number(problemStats.easy_count ?? problemStats.easy) || 0;
  const medium = Number(problemStats.moderate_count ?? problemStats.medium) || 0;
  const hard = Number(problemStats.hard_count ?? problemStats.hard) || 0;
  const rating = Number(d?.dsa_domain_data?.rating_data?.current_user_rating ?? d?.rating) || null;
  const levelName = d?.dsa_domain_data?.rating_data?.level_name || d?.level_name || 'Code360';

  if (totalSolved <= 0 && (rating === null || rating <= 0)) {
    return buildFallbackResponse(
      'Coding Ninjas',
      username,
      'Code360 returned 0 solved problems; using verified fallback stats.'
    );
  }

  const snapshot: LiveCodingStatsSnapshot = {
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

  return buildSuccessResponse(snapshot);
}

/* 8. ATCODER */
async function fetchAtCoder(username: string): Promise<CodingStatsApiResponse> {
  const safeUser = encodeURIComponent(username);
  const canonicalUrl = buildCanonicalUrl('atcoder', username);

  const acRank = await fetchUpstreamJson(
    `https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${safeUser}`
  );
  if (!acRank || typeof acRank.count !== 'number' || acRank.count <= 0) {
    return buildFallbackResponse(
      'AtCoder',
      username,
      'AtCoder API returned no solved stats; using verified fallback stats.'
    );
  }

  const snapshot: LiveCodingStatsSnapshot = {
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

  return buildSuccessResponse(snapshot);
}

/**
 * Core reusable server-side coding stats fetcher used by both the Vercel Serverless Function
 * (`api/coding-stats.ts`) and local Express dev server (`server.ts`).
 */
export async function fetchCodingStatsServer(
  platformRaw: string,
  usernameRaw: string
): Promise<{ status: number; body: CodingStatsApiResponse }> {
  const platformKey = normalizePlatformKey(platformRaw);
  if (!platformKey) {
    return {
      status: 400,
      body: buildFallbackResponse(
        String(platformRaw || 'Unknown'),
        String(usernameRaw || ''),
        'Unsupported platform. Supported platforms: Codeforces, HackerRank, LeetCode, GitHub, CodeChef, GeeksforGeeks, Coding Ninjas, AtCoder.'
      ),
    };
  }

  const username = sanitizeUsername(usernameRaw);
  if (!username) {
    return {
      status: 400,
      body: buildFallbackResponse(
        platformDisplayName(platformKey),
        String(usernameRaw || ''),
        'Invalid or missing username handle.'
      ),
    };
  }

  try {
    switch (platformKey) {
      case 'codeforces':
        return { status: 200, body: await fetchCodeforces(username) };
      case 'hackerrank':
        return { status: 200, body: await fetchHackerRank(username) };
      case 'leetcode':
        return { status: 200, body: await fetchLeetCode(username) };
      case 'github':
        return { status: 200, body: await fetchGitHub(username) };
      case 'codechef':
        return { status: 200, body: await fetchCodeChef(username) };
      case 'geeksforgeeks':
        return { status: 200, body: await fetchGeeksforGeeks(username) };
      case 'codingninjas':
        return { status: 200, body: await fetchCodingNinjas(username) };
      case 'atcoder':
        return { status: 200, body: await fetchAtCoder(username) };
    }
  } catch {
    return {
      status: 200,
      body: buildFallbackResponse(
        platformDisplayName(platformKey),
        username,
        'Upstream platform temporarily unavailable; using verified fallback stats.'
      ),
    };
  }
}

/**
 * Vercel Serverless Function entrypoint: GET /api/coding-stats?platform=<platform>&username=<username>
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(405).json({
      ok: false,
      fallbackRequired: true,
      reason: 'Method not allowed. Use GET /api/coding-stats?platform=...&username=...',
      liveStats: null,
    });
  }

  const query = req.query || {};
  const platformRaw = Array.isArray(query.platform) ? query.platform[0] : String(query.platform || '');
  const usernameRaw = Array.isArray(query.username) ? query.username[0] : String(query.username || '');

  const result = await fetchCodingStatsServer(platformRaw, usernameRaw);
  return res.status(result.status).json(result.body);
}
