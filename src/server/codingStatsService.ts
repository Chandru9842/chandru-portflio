export interface LiveCodingRecentItem {
  title: string;
  timestamp?: string;
  status?: string;
}

export interface LiveCodingMetricPair {
  label: string;
  value: string;
}

export interface LiveCodingStats {
  platform: string;
  username: string;
  profileUrl: string;
  syncStatus: 'live' | 'cached' | 'unavailable';
  syncedAt: string;
  solvedCount: number | null;
  rating: number | null;
  maxRating?: number | null;
  rankLabel: string;
  problemsSolvedLabel: string;
  streakOrPercentile: string;
  primaryLanguage: string;
  badgeLabel: string;
  avatarUrl?: string;
  difficultyBreakdown?: {
    easy?: number;
    medium?: number;
    hard?: number;
  };
  recentActivity: LiveCodingRecentItem[];
  extraMetrics: LiveCodingMetricPair[];
  errorNote?: string;
}

export interface ParsedCodingUrl {
  platform: string;
  username: string;
  canonicalUrl: string;
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const FETCH_TIMEOUT_MS = 7500;
const CACHE_TTL_MS = 60 * 1000; // 60s short live cache; bypass with forceRefresh=true

const statsCache = new Map<string, { expiresAt: number; data: LiveCodingStats }>();

function sanitizeUsername(raw: string): string | null {
  const cleaned = decodeURIComponent(raw || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\/+$/, '');
  if (!cleaned || !USERNAME_RE.test(cleaned)) return null;
  return cleaned;
}

/**
 * Strictly parses a coding platform profile URL using a fixed hostname allowlist.
 * Returns null for unrecognized hosts, non-HTTP(S) schemes, or invalid handles.
 */
export function parseCodingProfileUrl(
  rawUrl: string,
  hintPlatform?: string,
  hintUsername?: string
): ParsedCodingUrl | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  // 1. GitHub: github.com/<username>
  if (host === 'github.com' || host === 'www.github.com') {
    const user = sanitizeUsername(segments[0] || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'GitHub',
      username: user,
      canonicalUrl: `https://github.com/${encodeURIComponent(user)}`,
    };
  }

  // 2. LeetCode: leetcode.com/u/<username> or leetcode.com/<username>
  if (host === 'leetcode.com' || host === 'www.leetcode.com') {
    let rawUser = segments[0] || '';
    if ((rawUser === 'u' || rawUser === 'profile') && segments[1]) {
      rawUser = segments[1];
    }
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'LeetCode',
      username: user,
      canonicalUrl: `https://leetcode.com/u/${encodeURIComponent(user)}/`,
    };
  }

  // 3. Codeforces: codeforces.com/profile/<handle>
  if (host === 'codeforces.com' || host === 'www.codeforces.com') {
    let rawUser = segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'Codeforces',
      username: user,
      canonicalUrl: `https://codeforces.com/profile/${encodeURIComponent(user)}`,
    };
  }

  // 4. GeeksforGeeks: geeksforgeeks.org/user/<username> or auth.geeksforgeeks.org/user/<username>
  if (
    host === 'geeksforgeeks.org' ||
    host === 'www.geeksforgeeks.org' ||
    host === 'auth.geeksforgeeks.org' ||
    host === 'practice.geeksforgeeks.org'
  ) {
    let rawUser =
      segments[0] === 'user' || segments[0] === 'profile'
        ? segments[1]
        : segments[0];
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'GeeksforGeeks',
      username: user,
      canonicalUrl: `https://www.geeksforgeeks.org/user/${encodeURIComponent(user)}/`,
    };
  }

  // 5. CodeChef: codechef.com/users/<username>
  if (host === 'codechef.com' || host === 'www.codechef.com') {
    let rawUser = segments[0] === 'users' ? segments[1] : segments[0];
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'CodeChef',
      username: user,
      canonicalUrl: `https://www.codechef.com/users/${encodeURIComponent(user)}`,
    };
  }

  // 6. Coding Ninjas / Naukri Code360:
  //    naukri.com/code360/profile/<uuid_or_handle>
  //    codingninjas.com/studio/profile/<uuid_or_handle>
  //    codingninjas.com/codestudio/profile/<uuid_or_handle>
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
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'Coding Ninjas',
      username: user,
      canonicalUrl: `https://www.naukri.com/code360/profile/${encodeURIComponent(user)}`,
    };
  }

  // 7. HackerRank: hackerrank.com/profile/<user> or hackerrank.com/<user>
  if (host === 'hackerrank.com' || host === 'www.hackerrank.com') {
    const rawUser = segments[0] === 'profile' ? segments[1] : segments[0];
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'HackerRank',
      username: user,
      canonicalUrl: `https://www.hackerrank.com/profile/${encodeURIComponent(user)}`,
    };
  }

  // 8. AtCoder: atcoder.jp/users/<user>
  if (host === 'atcoder.jp' || host === 'www.atcoder.jp') {
    const rawUser = segments[0] === 'users' ? segments[1] : segments[0];
    const user = sanitizeUsername(rawUser || hintUsername || '');
    if (!user) return null;
    return {
      platform: 'AtCoder',
      username: user,
      canonicalUrl: `https://atcoder.jp/users/${encodeURIComponent(user)}`,
    };
  }

  // Strictly reject any unrecognized or non-allowlisted hostnames
  return null;
}

export const SUPPORTED_CODING_PLATFORMS = [
  'GitHub',
  'LeetCode',
  'GeeksforGeeks',
  'Codeforces',
  'CodeChef',
  'Coding Ninjas',
  'HackerRank',
  'AtCoder',
] as const;

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; PortfolioLiveSync/1.0)',
  Accept: 'application/json, text/plain, */*',
};

async function fetchJsonSafe(url: string, init?: RequestInit): Promise<any | null> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        ...DEFAULT_HEADERS,
        ...(init?.headers || {}),
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchTextSafe(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

/* 1. GITHUB LIVE FETCHER */
async function fetchGitHubLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  const ghHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PortfolioLiveSync/1.0',
  };
  if (process.env.GITHUB_TOKEN) {
    ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const [user, repos, events] = await Promise.all([
    fetchJsonSafe(`https://api.github.com/users/${safeUser}`, { headers: ghHeaders }),
    fetchJsonSafe(`https://api.github.com/users/${safeUser}/repos?per_page=100&sort=updated`, {
      headers: ghHeaders,
    }),
    fetchJsonSafe(`https://api.github.com/users/${safeUser}/events/public?per_page=20`, {
      headers: ghHeaders,
    }),
  ]);

  const syncedAt = new Date().toISOString();
  if (!user || !user.login) {
    return makeUnavailable('GitHub', username, canonicalUrl, 'GitHub profile unavailable or rate-limited.');
  }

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

  const recentActivity: LiveCodingRecentItem[] = [];
  if (Array.isArray(events)) {
    for (const ev of events) {
      if (recentActivity.length >= 3) break;
      if (ev.type === 'PushEvent') {
        const repoName = (ev.repo?.name || '').split('/')[1] || ev.repo?.name || 'repository';
        const commitMsg = ev.payload?.commits?.[0]?.message?.split('\n')[0];
        recentActivity.push({
          title: commitMsg ? `${repoName}: ${commitMsg}` : `Pushed to ${repoName}`,
          timestamp: ev.created_at,
          status: 'Push',
        });
      } else if (ev.type === 'CreateEvent' || ev.type === 'PullRequestEvent') {
        const repoName = (ev.repo?.name || '').split('/')[1] || ev.repo?.name || 'repository';
        recentActivity.push({
          title: `${ev.type === 'PullRequestEvent' ? 'PR in' : 'Created'} ${repoName}`,
          timestamp: ev.created_at,
          status: ev.type === 'PullRequestEvent' ? 'PR' : 'Create',
        });
      }
    }
  }

  const publicRepos = Number(user.public_repos) || repoList.length;
  const followers = Number(user.followers) || 0;

  return {
    platform: 'GitHub',
    username: user.login,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt,
    solvedCount: publicRepos,
    rating: totalStars,
    rankLabel: `${publicRepos} Public Repos · ${totalStars} ★`,
    problemsSolvedLabel: `${publicRepos} Repositories`,
    streakOrPercentile: `${followers} Followers`,
    primaryLanguage: topLangs.join(' · ') || 'Full-Stack',
    badgeLabel: totalStars >= 50 ? 'Open Source Maintainer' : 'Active Builder',
    avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : undefined,
    recentActivity,
    extraMetrics: [
      { label: 'Public Repos', value: String(publicRepos) },
      { label: 'Total Stars', value: String(totalStars) },
      { label: 'Forks', value: String(totalForks) },
      { label: 'Followers', value: String(followers) },
    ],
  };
}

/* 2. LEETCODE LIVE FETCHER (Official GraphQL API) */
async function fetchLeetCodeLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const query = `
    query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile {
          ranking
          reputation
          userAvatar
        }
        submitStatsGlobal {
          acSubmissionNum {
            difficulty
            count
          }
        }
        userCalendar {
          streak
          totalActiveDays
        }
        activeBadge {
          displayName
        }
        languageProblemCount {
          languageName
          problemsSolved
        }
      }
      userContestRanking(username: $username) {
        rating
        globalRanking
        topPercentage
        attendedContestsCount
      }
      recentAcSubmissionList(username: $username, limit: 4) {
        title
        timestamp
      }
    }
  `;

  const payload = await fetchJsonSafe('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/',
      Origin: 'https://leetcode.com',
    },
    body: JSON.stringify({ query, variables: { username } }),
  });

  const matched = payload?.data?.matchedUser;
  if (!matched) {
    return makeUnavailable('LeetCode', username, canonicalUrl, 'LeetCode handle not found or temporarily unreachable.');
  }

  const acNums = Array.isArray(matched.submitStatsGlobal?.acSubmissionNum)
    ? matched.submitStatsGlobal.acSubmissionNum
    : [];
  const getCount = (diff: string) =>
    Number(acNums.find((x: any) => String(x.difficulty).toLowerCase() === diff)?.count) || 0;

  const totalSolved = getCount('all');
  const easy = getCount('easy');
  const medium = getCount('medium');
  const hard = getCount('hard');

  const contest = payload?.data?.userContestRanking;
  const contestRating = contest?.rating ? Math.round(Number(contest.rating)) : null;
  const topPct = contest?.topPercentage ? Number(contest.topPercentage).toFixed(1) : null;
  const globalRank = matched.profile?.ranking ? Number(matched.profile.ranking) : null;
  const streak = matched.userCalendar?.streak ? Number(matched.userCalendar.streak) : 0;

  const langs = Array.isArray(matched.languageProblemCount)
    ? [...matched.languageProblemCount]
        .sort((a: any, b: any) => (b.problemsSolved || 0) - (a.problemsSolved || 0))
        .slice(0, 3)
        .map((l: any) => l.languageName)
    : [];

  const recentRaw = Array.isArray(payload?.data?.recentAcSubmissionList)
    ? payload.data.recentAcSubmissionList
    : [];
  const recentActivity: LiveCodingRecentItem[] = recentRaw.slice(0, 3).map((item: any) => ({
    title: String(item.title || 'Accepted Solution'),
    timestamp: item.timestamp ? new Date(Number(item.timestamp) * 1000).toISOString() : undefined,
    status: 'Accepted',
  }));

  const rankParts: string[] = [];
  if (contestRating) rankParts.push(`${contestRating} Rating`);
  if (topPct) rankParts.push(`Top ${topPct}%`);
  else if (globalRank) rankParts.push(`Rank #${globalRank.toLocaleString()}`);

  return {
    platform: 'LeetCode',
    username: matched.username || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved,
    rating: contestRating,
    rankLabel: rankParts.join(' · ') || 'Active Solver',
    problemsSolvedLabel: `${totalSolved} Solved`,
    streakOrPercentile: streak > 0 ? `${streak}d Streak` : topPct ? `Top ${topPct}%` : `${matched.userCalendar?.totalActiveDays || 0} Active Days`,
    primaryLanguage: langs.join(' · ') || 'Algorithms & DSA',
    badgeLabel: matched.activeBadge?.displayName || (contestRating && contestRating >= 1850 ? 'Knight' : 'Problem Solver'),
    avatarUrl: matched.profile?.userAvatar || undefined,
    difficultyBreakdown: { easy, medium, hard },
    recentActivity,
    extraMetrics: [
      { label: 'Easy', value: String(easy) },
      { label: 'Medium', value: String(medium) },
      { label: 'Hard', value: String(hard) },
      { label: contestRating ? 'Contest Rating' : 'Global Rank', value: contestRating ? String(contestRating) : globalRank ? `#${globalRank.toLocaleString()}` : '—' },
    ],
  };
}

/* 3. CODEFORCES LIVE FETCHER (Official REST API) */
async function fetchCodeforcesLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  const [infoRes, statusRes] = await Promise.all([
    fetchJsonSafe(`https://codeforces.com/api/user.info?handles=${safeUser}`),
    fetchJsonSafe(`https://codeforces.com/api/user.status?handle=${safeUser}&from=1&count=1000`),
  ]);

  const user = infoRes?.status === 'OK' ? infoRes.result?.[0] : null;
  if (!user) {
    return makeUnavailable('Codeforces', username, canonicalUrl, 'Codeforces handle not found or API temporarily busy.');
  }

  const submissions = statusRes?.status === 'OK' && Array.isArray(statusRes.result) ? statusRes.result : [];
  const solvedSet = new Set<string>();
  const langCounts: Record<string, number> = {};
  const recentActivity: LiveCodingRecentItem[] = [];

  for (const sub of submissions) {
    if (sub.verdict === 'OK' && sub.problem) {
      const key = `${sub.problem.contestId || 'gym'}-${sub.problem.index || sub.problem.name}`;
      if (!solvedSet.has(key)) {
        solvedSet.add(key);
        if (recentActivity.length < 3) {
          recentActivity.push({
            title: `${sub.problem.index ? `${sub.problem.index}. ` : ''}${sub.problem.name || 'Accepted'}`,
            timestamp: sub.creationTimeSeconds
              ? new Date(sub.creationTimeSeconds * 1000).toISOString()
              : undefined,
            status: 'AC',
          });
        }
      }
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
    rankLabel: rating ? `${rankTitle} · ${rating}` : rankTitle,
    problemsSolvedLabel: `${solvedSet.size} Solved`,
    streakOrPercentile: maxRating ? `Max Rating ${maxRating}` : `${submissions.length} Submissions`,
    primaryLanguage: topLangs.join(' · ') || 'C++ · Java',
    badgeLabel: rankTitle,
    avatarUrl: user.titlePhoto || user.avatar || undefined,
    recentActivity,
    extraMetrics: [
      { label: 'Solved', value: String(solvedSet.size) },
      { label: 'Current Rating', value: rating ? String(rating) : 'Unrated' },
      { label: 'Peak Rating', value: maxRating ? String(maxRating) : '—' },
      { label: 'Rank', value: rankTitle },
    ],
  };
}

/* 4. GEEKSFORGEEKS LIVE FETCHER */
async function fetchGfgLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  // Try official practice API first, then parse public profile __NEXT_DATA__
  const apiData = await fetchJsonSafe(
    `https://practiceapi.geeksforgeeks.org/api/vr/user-profile/${safeUser}/`
  );

  let totalSolved: number | null = null;
  let codingScore: number | null = null;
  let instituteRank: string | null = null;
  let streak: string | null = null;
  let easy: number | undefined;
  let medium: number | undefined;
  let hard: number | undefined;

  if (apiData && typeof apiData === 'object') {
    const d = apiData.data || apiData;
    if (typeof d.total_problems_solved === 'number') totalSolved = d.total_problems_solved;
    if (typeof d.score === 'number') codingScore = d.score;
    if (d.institute_rank) instituteRank = `#${d.institute_rank}`;
    if (d.pod_solved_longest_streak) streak = `${d.pod_solved_longest_streak}d Streak`;
  }

  if (totalSolved === null) {
    const html = await fetchTextSafe(`https://www.geeksforgeeks.org/user/${safeUser}/`);
    if (html) {
      const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      if (nextDataMatch?.[1]) {
        try {
          const nextJson = JSON.parse(nextDataMatch[1]);
          const userInfo =
            nextJson?.props?.pageProps?.userInfo ||
            nextJson?.props?.pageProps?.userSubmissionsInfo;
          const stats = nextJson?.props?.pageProps?.userInfo;
          if (stats) {
            if (stats.total_problems_solved !== undefined) {
              totalSolved = Number(stats.total_problems_solved);
            }
            if (stats.score !== undefined) codingScore = Number(stats.score);
            if (stats.institute_rank) instituteRank = `#${stats.institute_rank}`;
            if (stats.pod_solved_current_streak || stats.pod_solved_longest_streak) {
              streak = `${stats.pod_solved_current_streak || stats.pod_solved_longest_streak}d Streak`;
            }
          }
          const subs = nextJson?.props?.pageProps?.userSubmissionsInfo;
          if (subs && typeof subs === 'object') {
            const countObj = (k: string) =>
              subs[k] && typeof subs[k] === 'object' ? Object.keys(subs[k]).length : 0;
            easy = countObj('Easy') + countObj('Basic') + countObj('School');
            medium = countObj('Medium');
            hard = countObj('Hard');
            if (totalSolved === null) {
              totalSolved = easy + medium + hard;
            }
          }
          void userInfo;
        } catch {
          // fall through to regex fallback
        }
      }

      if (totalSolved === null) {
        const solvedMatch = html.match(/"total_problems_solved"\s*:\s*(\d+)/);
        if (solvedMatch) totalSolved = Number(solvedMatch[1]);
      }
      if (codingScore === null) {
        const scoreMatch = html.match(/"score"\s*:\s*(\d+)/);
        if (scoreMatch) codingScore = Number(scoreMatch[1]);
      }
    }
  }

  if (totalSolved === null && codingScore === null) {
    return makeUnavailable('GeeksforGeeks', username, canonicalUrl, 'GeeksforGeeks profile could not be read live right now.');
  }

  const solvedNum = totalSolved ?? 0;
  return {
    platform: 'GeeksforGeeks',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: solvedNum,
    rating: codingScore,
    rankLabel: instituteRank
      ? `Institute ${instituteRank}${codingScore ? ` · ${codingScore} Score` : ''}`
      : codingScore
      ? `Coding Score ${codingScore}`
      : 'Verified Solver',
    problemsSolvedLabel: `${solvedNum} Solved`,
    streakOrPercentile: streak || (codingScore ? `${codingScore} Coding Score` : 'Active'),
    primaryLanguage: 'DSA · Java · C++',
    badgeLabel: solvedNum >= 300 ? 'DSA Veteran' : 'GFG Solver',
    difficultyBreakdown:
      easy !== undefined || medium !== undefined || hard !== undefined
        ? { easy, medium, hard }
        : undefined,
    recentActivity: [],
    extraMetrics: [
      { label: 'Problems Solved', value: String(solvedNum) },
      { label: 'Coding Score', value: codingScore !== null ? String(codingScore) : '—' },
      { label: 'Institute Rank', value: instituteRank || '—' },
      { label: 'Streak', value: streak || '—' },
    ],
  };
}

/* 5. CODECHEF LIVE FETCHER */
async function fetchCodeChefLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  const html = await fetchTextSafe(`https://www.codechef.com/users/${safeUser}`);
  if (!html || html.includes('Could not find page')) {
    return makeUnavailable('CodeChef', username, canonicalUrl, 'CodeChef profile not found or temporarily unreachable.');
  }

  const ratingMatch = html.match(/class="rating-number">(\d+)/);
  const maxRatingMatch = html.match(/Highest Rating\s+(\d+)/i);
  const starsMatch = html.match(/class="rating-star"[^>]*>([\s\S]*?)<\/div>/i);
  const starCount = starsMatch ? (starsMatch[1].match(/&#9733;|★/g) || []).length : 0;
  const globalRankMatch = html.match(/Global Rank[\s\S]*?<strong[^>]*>(\d+)<\/strong>/i);
  const solvedMatch =
    html.match(/Total Problems Solved:\s*(\d+)/i) ||
    html.match(/Fully Solved\s*\((\d+)\)/i);

  const rating = ratingMatch ? Number(ratingMatch[1]) : null;
  const maxRating = maxRatingMatch ? Number(maxRatingMatch[1]) : null;
  const solved = solvedMatch ? Number(solvedMatch[1]) : null;
  const globalRank = globalRankMatch ? Number(globalRankMatch[1]) : null;

  if (rating === null && solved === null) {
    return makeUnavailable('CodeChef', username, canonicalUrl, 'Unable to parse CodeChef stats right now.');
  }

  const starBadge = starCount > 0 ? `${starCount}★ Coder` : rating ? `Rating ${rating}` : 'CodeChef';

  return {
    platform: 'CodeChef',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: solved,
    rating,
    maxRating,
    rankLabel: rating ? `${starBadge} · ${rating}` : starBadge,
    problemsSolvedLabel: solved !== null ? `${solved} Solved` : 'Active Competitor',
    streakOrPercentile: globalRank
      ? `Global #${globalRank.toLocaleString()}`
      : maxRating
      ? `Peak ${maxRating}`
      : 'Competitive',
    primaryLanguage: 'Algorithms · Competitive',
    badgeLabel: starBadge,
    recentActivity: [],
    extraMetrics: [
      { label: 'Rating', value: rating !== null ? String(rating) : 'Unrated' },
      { label: 'Stars', value: starCount > 0 ? `${starCount}★` : '—' },
      { label: 'Problems Solved', value: solved !== null ? String(solved) : '—' },
      { label: 'Peak Rating', value: maxRating !== null ? String(maxRating) : '—' },
    ],
  };
}

/* 6. CODING NINJAS / NAUKRI CODE360 LIVE FETCHER */
async function fetchCodingNinjasLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  const [details, stats] = await Promise.all([
    fetchJsonSafe(
      `https://api.codingninjas.com/api/v3/public_section/profile/user_details?uuid=${safeUser}`
    ),
    fetchJsonSafe(
      `https://api.codingninjas.com/api/v3/public_section/profile/user_submission_stats?uuid=${safeUser}`
    ),
  ]);

  const d = details?.data || null;
  const s = stats?.data || null;

  if (!d && !s) {
    return makeUnavailable(
      'Coding Ninjas',
      username,
      canonicalUrl,
      'Code360 profile API requires a public profile UUID/handle.'
    );
  }

  const problemStats = s?.problem_count || d?.dsa_domain_data?.problem_count_data || {};
  const totalSolved =
    Number(
      problemStats.total_problems_solved ??
        problemStats.total_count ??
        d?.dsa_domain_data?.problem_count_data?.total_count
    ) || 0;
  const easy = Number(problemStats.easy_count ?? problemStats.easy) || undefined;
  const medium = Number(problemStats.moderate_count ?? problemStats.medium) || undefined;
  const hard = Number(problemStats.hard_count ?? problemStats.hard) || undefined;
  const rating =
    Number(d?.dsa_domain_data?.rating_data?.current_user_rating ?? d?.rating) || null;
  const streak = Number(d?.streak_data?.current_streak ?? d?.current_streak) || 0;
  const levelName = d?.dsa_domain_data?.rating_data?.level_name || d?.level_name || 'Code360 Solver';

  return {
    platform: 'Coding Ninjas',
    username: d?.username || d?.name || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved,
    rating,
    rankLabel: rating ? `${levelName} · ${rating}` : levelName,
    problemsSolvedLabel: `${totalSolved} Solved`,
    streakOrPercentile: streak > 0 ? `${streak}d Streak` : 'Code360 Active',
    primaryLanguage: 'DSA · Java · C++',
    badgeLabel: String(levelName),
    avatarUrl: d?.image || undefined,
    difficultyBreakdown:
      easy !== undefined || medium !== undefined || hard !== undefined
        ? { easy, medium, hard }
        : undefined,
    recentActivity: [],
    extraMetrics: [
      { label: 'Solved', value: String(totalSolved) },
      { label: 'Rating', value: rating ? String(rating) : '—' },
      { label: 'Streak', value: streak ? `${streak}d` : '—' },
      { label: 'Tier', value: String(levelName) },
    ],
  };
}

/* 7. HACKERRANK LIVE FETCHER */
async function fetchHackerRankLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  const [profileRes, badgesRes] = await Promise.all([
    fetchJsonSafe(`https://www.hackerrank.com/rest/contests/master/hackers/${safeUser}/profile`),
    fetchJsonSafe(`https://www.hackerrank.com/rest/hackers/${safeUser}/badges`),
  ]);

  const model = profileRes?.model;
  const badges = Array.isArray(badgesRes?.models) ? badgesRes.models : [];

  if (!model && badges.length === 0) {
    return makeUnavailable('HackerRank', username, canonicalUrl, 'HackerRank profile unavailable right now.');
  }

  const totalSolved = badges.reduce((acc: number, b: any) => acc + (Number(b.solved) || 0), 0);
  const goldBadges = badges.filter((b: any) => Number(b.stars) >= 5);
  const topTrack = badges
    .sort((a: any, b: any) => (b.stars || 0) - (a.stars || 0))
    .slice(0, 3)
    .map((b: any) => b.badge_name)
    .filter(Boolean);

  return {
    platform: 'HackerRank',
    username: model?.username || username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: totalSolved > 0 ? totalSolved : null,
    rating: badges.length,
    rankLabel: goldBadges.length > 0 ? `${goldBadges.length}× 5★ Gold Badges` : `${badges.length} Skill Badges`,
    problemsSolvedLabel: totalSolved > 0 ? `${totalSolved} Solved` : `${badges.length} Tracks`,
    streakOrPercentile: model?.country ? `${model.country} · Verified` : 'Verified Skills',
    primaryLanguage: topTrack.join(' · ') || 'Java · SQL · Algorithms',
    badgeLabel: goldBadges.length > 0 ? '5★ Gold Tier' : 'Verified Coder',
    avatarUrl: model?.avatar || undefined,
    recentActivity: [],
    extraMetrics: [
      { label: 'Skill Badges', value: String(badges.length) },
      { label: '5★ Gold', value: String(goldBadges.length) },
      { label: 'Solved', value: totalSolved > 0 ? String(totalSolved) : '—' },
      { label: 'Level', value: model?.level ? `Lvl ${model.level}` : '—' },
    ],
  };
}

/* 8. ATCODER LIVE FETCHER */
async function fetchAtCoderLive(username: string, canonicalUrl: string): Promise<LiveCodingStats> {
  const safeUser = encodeURIComponent(username);
  const acRank = await fetchJsonSafe(
    `https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${safeUser}`
  );
  if (!acRank || typeof acRank.count !== 'number') {
    return makeUnavailable('AtCoder', username, canonicalUrl, 'AtCoder handle not found.');
  }

  return {
    platform: 'AtCoder',
    username,
    profileUrl: canonicalUrl,
    syncStatus: 'live',
    syncedAt: new Date().toISOString(),
    solvedCount: acRank.count,
    rating: null,
    rankLabel: acRank.rank ? `AC Rank #${Number(acRank.rank).toLocaleString()}` : 'AtCoder Competitor',
    problemsSolvedLabel: `${acRank.count} Solved`,
    streakOrPercentile: acRank.rank ? `Global #${Number(acRank.rank).toLocaleString()}` : 'Active',
    primaryLanguage: 'Algorithms · Math',
    badgeLabel: 'AtCoder Solver',
    recentActivity: [],
    extraMetrics: [
      { label: 'Accepted', value: String(acRank.count) },
      { label: 'AC Rank', value: acRank.rank ? `#${Number(acRank.rank).toLocaleString()}` : '—' },
    ],
  };
}

function makeUnavailable(
  platform: string,
  username: string,
  profileUrl: string,
  errorNote: string
): LiveCodingStats {
  return {
    platform,
    username,
    profileUrl,
    syncStatus: 'unavailable',
    syncedAt: new Date().toISOString(),
    solvedCount: null,
    rating: null,
    rankLabel: '',
    problemsSolvedLabel: '',
    streakOrPercentile: '',
    primaryLanguage: '',
    badgeLabel: '',
    recentActivity: [],
    extraMetrics: [],
    errorNote,
  };
}

/**
 * Fetches live statistics for a supported coding platform profile URL.
 * Uses a strict hostname allowlist and fixed official platform API origins.
 */
export async function fetchLiveCodingStats(
  rawUrl: string,
  options?: {
    hintPlatform?: string;
    hintUsername?: string;
    forceRefresh?: boolean;
  }
): Promise<LiveCodingStats | null> {
  const parsed = parseCodingProfileUrl(rawUrl, options?.hintPlatform, options?.hintUsername);
  if (!parsed) return null;

  const cacheKey = `${parsed.platform.toLowerCase()}::${parsed.username.toLowerCase()}`;
  const now = Date.now();
  if (!options?.forceRefresh) {
    const cached = statsCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return { ...cached.data, syncStatus: cached.data.syncStatus === 'live' ? 'cached' : cached.data.syncStatus };
    }
  }

  let result: LiveCodingStats;
  switch (parsed.platform) {
    case 'GitHub':
      result = await fetchGitHubLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'LeetCode':
      result = await fetchLeetCodeLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'Codeforces':
      result = await fetchCodeforcesLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'GeeksforGeeks':
      result = await fetchGfgLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'CodeChef':
      result = await fetchCodeChefLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'Coding Ninjas':
      result = await fetchCodingNinjasLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'HackerRank':
      result = await fetchHackerRankLive(parsed.username, parsed.canonicalUrl);
      break;
    case 'AtCoder':
      result = await fetchAtCoderLive(parsed.username, parsed.canonicalUrl);
      break;
    default:
      result = makeUnavailable(
        parsed.platform,
        parsed.username,
        parsed.canonicalUrl,
        'Live auto-sync is supported for GitHub, LeetCode, Codeforces, GeeksforGeeks, CodeChef, Coding Ninjas, HackerRank, and AtCoder.'
      );
      break;
  }

  // Cache live responses for 60s so rapid re-renders stay snappy while forceRefresh always pulls fresh data
  if (result.syncStatus === 'live') {
    statsCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, data: result });
  }

  return result;
}
