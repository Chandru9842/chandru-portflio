import { GoogleGenAI } from '@google/genai';

interface ChatTurnInput {
  role?: string;
  content?: string;
}

interface SanitizedPortfolioContext {
  profile: Record<string, any>;
  projects: Array<Record<string, any>>;
  experiences: Array<Record<string, any>>;
  skills: Array<Record<string, any>>;
  tools: Array<Record<string, any>>;
  education: Array<Record<string, any>>;
  certificates: Array<Record<string, any>>;
  achievements: Array<Record<string, any>>;
  codingProfiles: Array<Record<string, any>>;
  articles: Array<Record<string, any>>;
  contact: Record<string, any>;
  testimonials: Array<Record<string, any>>;
  socialLinks: Array<Record<string, any>>;
  portfolioMetrics: Array<Record<string, any>>;
  activeResume: Record<string, any> | null;
}

const GEMINI_MODELS = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
const GEMINI_TIMEOUT_MS = 22000;
const MAX_ATTEMPTS_PER_MODEL = 2;

function cleanApiKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/[\r\n\t\s]+/g, '')
    .trim();
}

function parseGeminiErrorDetails(err: any): {
  httpStatus: number;
  statusCode: string;
  rawMessage: string;
} {
  let httpStatus = Number(err?.status ?? err?.statusCode ?? err?.code ?? 0) || 0;
  let statusCode = typeof err?.error?.status === 'string' ? err.error.status : '';
  let rawMessage = typeof err?.message === 'string' ? err.message : '';

  // @google/genai sometimes embeds the JSON error body inside err.message
  if (rawMessage.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed?.error) {
        if (!httpStatus && parsed.error.code) httpStatus = Number(parsed.error.code) || 0;
        if (!statusCode && parsed.error.status) statusCode = String(parsed.error.status);
        if (parsed.error.message) rawMessage = String(parsed.error.message);
      }
    } catch {
      // Keep rawMessage
    }
  }

  return { httpStatus, statusCode, rawMessage };
}

function isInvalidKeyError(httpStatus: number, statusCode: string, rawMessage: string): boolean {
  const upper = `${statusCode} ${rawMessage}`.toUpperCase();
  return (
    httpStatus === 401 ||
    httpStatus === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API KEY EXPIRED') ||
    upper.includes('UNAUTHENTICATED')
  );
}

function isRateLimitError(httpStatus: number, statusCode: string, rawMessage: string): boolean {
  const upper = `${statusCode} ${rawMessage}`.toUpperCase();
  return httpStatus === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA');
}

function isModelUnavailableOrRetryable(httpStatus: number, statusCode: string, rawMessage: string): boolean {
  const upper = `${statusCode} ${rawMessage}`.toUpperCase();
  return (
    httpStatus === 404 ||
    httpStatus === 500 ||
    httpStatus === 502 ||
    httpStatus === 503 ||
    httpStatus === 504 ||
    upper.includes('NOT_FOUND') ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('OVERLOADED') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('DEADLINE_EXCEEDED')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith('data:')) return '';
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function cleanStrArr(val: unknown, maxItems = 15, maxLen = 120): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .slice(0, maxItems)
    .map((item) => cleanStr(typeof item === 'string' ? item : (item as any)?.name, maxLen))
    .filter(Boolean);
}

function sanitizePortfolioContext(raw: any): SanitizedPortfolioContext | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const p = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
  const profile = {
    fullName: cleanStr(p.fullName || p.heroName, 120) || 'Chandru Mohan',
    displayName: cleanStr(p.displayName, 120),
    heroTitle: cleanStr(p.heroTitle || p.title, 200),
    heroSubtitle: cleanStr(p.heroSubtitle || p.subtitle, 240),
    shortTagline: cleanStr(p.shortTagline, 240),
    heroDescription: cleanStr(p.heroDescription, 600),
    shortBio: cleanStr(p.shortBio, 600),
    aboutDescription: cleanStr(p.aboutDescription, 1000),
    biography: cleanStr(p.biography, 1200),
    careerObjective: cleanStr(p.careerObjective, 500),
    experienceSummary: cleanStr(p.experienceSummary, 500),
    skillsSummary: cleanStr(p.skillsSummary, 500),
    location: cleanStr(p.location, 120),
    country: cleanStr(p.country, 80),
    email: cleanStr(p.email, 160),
    phone: cleanStr(p.phone || p.phoneNumber, 40),
    whatsapp: cleanStr(p.whatsapp, 40),
    availability: cleanStr(p.availability || p.availabilityStatus, 120),
    yearsExperience: cleanStr(String(p.yearsExperience ?? ''), 40),
    currentCompany: cleanStr(p.currentCompany, 120),
    currentPosition: cleanStr(p.currentPosition, 160),
    highlightTags: cleanStrArr(p.highlightTags, 15, 60),
    githubUrl: cleanStr(p.githubUrl, 240),
    linkedinUrl: cleanStr(p.linkedinUrl, 240),
    portfolioUrl: cleanStr(p.portfolioUrl || p.websiteUrl, 240),
    leetcodeUrl: cleanStr(p.leetcodeUrl, 240),
    hackerrankUrl: cleanStr(p.hackerrankUrl, 240),
    codechefUrl: cleanStr(p.codechefUrl, 240),
    codeforcesUrl: cleanStr(p.codeforcesUrl, 240),
  };

  const projects = Array.isArray(raw.projects)
    ? raw.projects
        .slice(0, 50)
        .map((proj: any, idx: number) => ({
          id: cleanStr(String(proj?.id ?? idx + 1), 80),
          slug: cleanStr(proj?.slug, 120),
          title: cleanStr(proj?.title, 180),
          category: cleanStr(proj?.category, 80),
          role: cleanStr(proj?.role, 120),
          status: cleanStr(proj?.status, 60),
          isFeatured: Boolean(proj?.isFeatured),
          startDate: cleanStr(proj?.startDate, 40),
          endDate: cleanStr(proj?.endDate, 40),
          description: cleanStr(proj?.description, 700),
          shortDescription: cleanStr(proj?.shortDescription, 400),
          problemStatement: cleanStr(proj?.problemStatement, 400),
          contributionSummary: cleanStr(proj?.contributionSummary, 400),
          outcomeSummary: cleanStr(proj?.outcomeSummary, 400),
          skills: cleanStrArr(proj?.skills, 15, 60),
          highlights: cleanStrArr(proj?.highlights, 6, 160),
          metricsBadge: cleanStr(proj?.metricsBadge || proj?.metrics, 120),
          liveUrl: cleanStr(proj?.liveUrl, 260),
          githubUrl: cleanStr(proj?.githubUrl, 260),
        }))
        .filter((proj: any) => Boolean(proj.title))
    : [];

  const rawExperiences = Array.isArray(raw.experiences)
    ? raw.experiences
    : Array.isArray(raw.experience)
    ? raw.experience
    : [];

  const experiences = rawExperiences
    .slice(0, 30)
    .map((e: any) => ({
      role: cleanStr(e?.role || e?.title, 160),
      company: cleanStr(e?.company, 160),
      employmentType: cleanStr(e?.employmentType, 60),
      location: cleanStr(e?.location, 120),
      locationType: cleanStr(e?.locationType, 60),
      startDate: cleanStr(e?.startDate, 40),
      endDate: cleanStr(e?.endDate, 40),
      isCurrent: Boolean(e?.isCurrent) && !cleanStr(e?.endDate, 40),
      description: cleanStr(e?.description, 700),
      skills: cleanStrArr(e?.skills, 12, 60),
    }))
    .filter((e: any) => Boolean(e.role || e.company));

  const skills = Array.isArray(raw.skills)
    ? raw.skills
        .slice(0, 80)
        .map((s: any) => ({
          name: cleanStr(s?.name, 80),
          category: cleanStr(s?.category, 80),
          proficiency: Number.isFinite(Number(s?.proficiency))
            ? Math.min(100, Math.max(0, Number(s?.proficiency)))
            : 0,
        }))
        .filter((s: any) => Boolean(s.name))
    : [];

  const tools = Array.isArray(raw.tools)
    ? raw.tools
        .slice(0, 60)
        .map((t: any) => ({
          name: cleanStr(t?.name, 80),
          category: cleanStr(t?.category, 80),
          description: cleanStr(t?.description, 240),
          yearsOfExperience: cleanStr(String(t?.yearsOfExperience ?? ''), 20),
        }))
        .filter((t: any) => Boolean(t.name))
    : [];

  const education = Array.isArray(raw.education)
    ? raw.education
        .slice(0, 20)
        .map((ed: any) => ({
          degree: cleanStr(ed?.degree, 160),
          fieldOfStudy: cleanStr(ed?.fieldOfStudy, 160),
          institution: cleanStr(ed?.institution, 200),
          startDate: cleanStr(ed?.startDate, 40),
          endDate: cleanStr(ed?.endDate, 40),
          isCurrent: Boolean(ed?.isCurrent),
          grade: cleanStr(ed?.grade, 60),
        }))
        .filter((ed: any) => Boolean(ed.degree || ed.institution))
    : [];

  const certificates = Array.isArray(raw.certificates)
    ? raw.certificates
        .slice(0, 40)
        .map((c: any) => ({
          name: cleanStr(c?.name || c?.title, 180),
          issuingOrganization: cleanStr(c?.issuingOrganization || c?.issuer, 160),
          issueDate: cleanStr(c?.issueDate, 40),
          credentialId: cleanStr(c?.credentialId, 100),
          credentialUrl: cleanStr(c?.credentialUrl, 260),
        }))
        .filter((c: any) => Boolean(c.name))
    : [];

  const achievements = Array.isArray(raw.achievements)
    ? raw.achievements
        .slice(0, 40)
        .map((a: any) => ({
          title: cleanStr(a?.title, 180),
          subtitle: cleanStr(a?.subtitle, 160),
          organization: cleanStr(a?.organization, 160),
          achievementDate: cleanStr(a?.achievementDate, 40),
          position: cleanStr(a?.position, 80),
          description: cleanStr(a?.description, 500),
        }))
        .filter((a: any) => Boolean(a.title))
    : [];

  const rawCodingProfiles = Array.isArray(raw.codingProfiles)
    ? raw.codingProfiles
    : Array.isArray(raw.coding_profiles)
    ? raw.coding_profiles
    : [];

  const codingProfiles = rawCodingProfiles
    .slice(0, 20)
    .map((cp: any) => ({
      displayName: cleanStr(cp?.displayName || cp?.platform, 80),
      username: cleanStr(cp?.username, 80),
      rating: cleanStr(String(cp?.rating ?? ''), 40),
      rank: cleanStr(String(cp?.rank ?? ''), 60),
      problemsSolved: cleanStr(String(cp?.problemsSolved ?? ''), 40),
      profileUrl: cleanStr(cp?.profileUrl, 260),
    }))
    .filter((cp: any) => Boolean(cp.displayName || cp.username));

  const articles = Array.isArray(raw.articles)
    ? raw.articles
        .slice(0, 30)
        .map((a: any) => ({
          title: cleanStr(a?.title, 180),
          category: cleanStr(a?.category, 80),
          excerpt: cleanStr(a?.excerpt, 400),
          tags: cleanStrArr(a?.tags, 8, 40),
          readTimeMinutes: Number.isFinite(Number(a?.readTimeMinutes)) ? Number(a?.readTimeMinutes) : 0,
          publishedAt: cleanStr(a?.publishedAt, 40),
        }))
        .filter((a: any) => Boolean(a.title))
    : [];

  const rawContact = raw.contact && typeof raw.contact === 'object' ? raw.contact : {};
  const contact = {
    email: cleanStr(rawContact.email || profile.email, 160) || 'chandrumohan550@gmail.com',
    phone: cleanStr(rawContact.phone || profile.phone, 40),
    whatsapp: cleanStr(rawContact.whatsapp || profile.whatsapp, 40),
    location: cleanStr(rawContact.location || profile.location, 120),
    availability: cleanStr(rawContact.availability || profile.availability, 120),
    siteTitle: cleanStr(rawContact.siteTitle, 140),
    footerContactInfo: cleanStr(rawContact.footerContactInfo, 260),
  };

  const testimonials = Array.isArray(raw.testimonials)
    ? raw.testimonials
        .slice(0, 20)
        .map((t: any) => ({
          name: cleanStr(t?.name, 120),
          role: cleanStr(t?.role, 120),
          company: cleanStr(t?.company, 120),
          rating: Number.isFinite(Number(t?.rating)) ? Math.min(5, Math.max(1, Number(t?.rating))) : 5,
          testimonialText: cleanStr(t?.testimonialText, 500),
        }))
        .filter((t: any) => Boolean(t.name && t.testimonialText))
    : [];

  const socialLinks = Array.isArray(raw.socialLinks)
    ? raw.socialLinks
        .slice(0, 20)
        .map((s: any) => ({
          platform: cleanStr(s?.platform, 60),
          profileUrl: cleanStr(s?.profileUrl, 260),
          username: cleanStr(s?.username, 80),
        }))
        .filter((s: any) => Boolean(s.platform && s.profileUrl))
    : [];

  const portfolioMetrics = Array.isArray(raw.portfolioMetrics)
    ? raw.portfolioMetrics
        .slice(0, 16)
        .map((m: any) => ({
          title: cleanStr(m?.title, 100),
          value: cleanStr(String(m?.value ?? ''), 60),
          subtitle: cleanStr(m?.subtitle, 120),
        }))
        .filter((m: any) => Boolean(m.title && m.value))
    : [];

  const activeResume =
    raw.activeResume && typeof raw.activeResume === 'object'
      ? {
          title: cleanStr(raw.activeResume.title, 140) || 'Resume',
          version: cleanStr(raw.activeResume.version, 40),
          fileName: cleanStr(raw.activeResume.fileName, 140),
        }
      : null;

  return {
    profile,
    projects,
    experiences,
    skills,
    tools,
    education,
    certificates,
    achievements,
    codingProfiles,
    articles,
    contact,
    testimonials,
    socialLinks,
    portfolioMetrics,
    activeResume,
  };
}

function extractMentionedProjectIds(replyText: string, projects: Array<Record<string, any>>): string[] {
  if (!replyText || !Array.isArray(projects) || projects.length === 0) return [];
  const lower = replyText.toLowerCase();
  const hits: Array<{ id: string; index: number }> = [];
  const seen = new Set<string>();

  for (const p of projects) {
    const id = String(p?.id ?? '').trim();
    const title = String(p?.title ?? '').trim();
    if (!id || seen.has(id)) continue;

    let matchIdx = -1;
    if (title.length >= 3) {
      matchIdx = lower.indexOf(title.toLowerCase());
    }
    if (matchIdx === -1 && typeof p?.slug === 'string' && p.slug.trim().length >= 3) {
      matchIdx = lower.indexOf(p.slug.trim().toLowerCase());
    }
    if (matchIdx !== -1) {
      seen.add(id);
      hits.push({ id, index: matchIdx });
    }
  }

  hits.sort((a, b) => a.index - b.index);
  return hits.slice(0, 15).map((h) => h.id);
}

function serializeBoundedPortfolioJson(liveContext: SanitizedPortfolioContext): string {
  const full = JSON.stringify(liveContext);
  if (full.length <= 90000) return full;

  // Preserve profile and ALL projects intact while trimming secondary prose fields if needed
  const compact: SanitizedPortfolioContext = {
    ...liveContext,
    articles: liveContext.articles.slice(0, 15).map((a) => ({
      title: a.title,
      category: a.category,
      tags: a.tags,
      publishedAt: a.publishedAt,
    })),
    testimonials: liveContext.testimonials.slice(0, 10).map((t) => ({
      name: t.name,
      role: t.role,
      company: t.company,
      rating: t.rating,
    })),
  };
  return JSON.stringify(compact);
}


export async function handlePortfolioChatRequest(body: any): Promise<{
  status: number;
  body: Record<string, any>;
}> {
  try {
    const payload = body && typeof body === 'object' ? body : {};
    const { message, messages, portfolioContext } = payload;

    const rawQuery =
      (typeof message === 'string' ? message : '') ||
      (Array.isArray(messages) && messages.length > 0
        ? String((messages[messages.length - 1] as ChatTurnInput)?.content || '')
        : '');
    const userQuery = rawQuery.trim().slice(0, 1500);

    if (!userQuery) {
      return {
        status: 400,
        body: { status: 'error', error: 'Query message is required.' },
      };
    }

    const apiKey = cleanApiKey(process.env.GEMINI_API_KEY) || cleanApiKey(process.env.GOOGLE_API_KEY);
    if (!apiKey) {
      return {
        status: 503,
        body: {
          status: 'offline',
          offline: true,
          error: "Ask CHANDRU's AI is currently offline because GEMINI_API_KEY is not configured on the server.",
        },
      };
    }

    const liveContext = sanitizePortfolioContext(portfolioContext);
    if (!liveContext) {
      return {
        status: 400,
        body: {
          status: 'error',
          error: 'Live Firestore portfolio context is required so answers stay grounded in real data.',
        },
      };
    }

    const ownerName = liveContext.profile.fullName || 'Chandru Mohan';
    const ownerEmail = liveContext.contact.email || liveContext.profile.email || 'chandrumohan550@gmail.com';
    const liveProjectTitles = liveContext.projects.map((p) => p.title).filter(Boolean);
    const serializedPortfolioJson = serializeBoundedPortfolioJson(liveContext);

    const systemInstruction = `You are ${ownerName}'s official AI Portfolio & Career Assistant.
You answer questions from recruiters, hiring managers, clients, and visitors STRICTLY and EXCLUSIVELY from the live Firestore portfolio JSON below (synced from database ai-studio-chandrudev-fba7ae6f-6676-4785-9018-51e02c6e1104).

LIVE PROJECTS INDEX (${liveProjectTitles.length} live projects in Firestore):
${liveProjectTitles.length > 0 ? liveProjectTitles.map((t, i) => `${i + 1}. ${t}`).join('\n') : '(No projects currently stored in live Firestore payload)'}

LIVE FIRESTORE PORTFOLIO JSON:
${serializedPortfolioJson}

Strict Grounding & Formatting Rules:
1. Treat the JSON above as your ONLY source of truth. Every live profile field, project, work experience, skill, tool, education entry, certificate, achievement, coding profile, article, testimonial, resume, and contact detail is already inside that JSON.
2. NEVER invent, guess, or fabricate projects, metrics, dates, companies, roles, skills, or URLs that are not present in the JSON above.
3. Whenever you mention or recommend any project from "projects", write its EXACT "title" verbatim (for example **Exact Project Title**) so the UI can attach a direct one-click button that opens that project.
4. If the visitor asks to list all live projects, list EVERY SINGLE project from LIVE PROJECTS INDEX above with its exact title, short overview, tech stack (\`skills\`), and live/GitHub links when present.
5. If a requested detail is not present in the JSON (or if a section array is currently empty), state honestly that it is not listed in the live portfolio yet and share ${ownerEmail} for direct follow-up.
6. Be concise, accurate, and recruiter-ready. Use clean markdown (bullet points, **bold** highlights, \`inline code\` for tech stack, and markdown links for URLs present in the JSON).`;

    const historyTurns: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    if (Array.isArray(messages) && messages.length > 0) {
      for (const m of messages.slice(-8) as ChatTurnInput[]) {
        const role = m?.role === 'user' ? 'user' : 'model';
        const text = typeof m?.content === 'string' ? m.content.trim().slice(0, 1500) : '';
        if (!text) continue;
        if (historyTurns.length === 0 && role !== 'user') continue;
        if (historyTurns.length > 0 && historyTurns[historyTurns.length - 1].role === role) {
          historyTurns[historyTurns.length - 1].parts[0].text += `\n${text}`;
        } else {
          historyTurns.push({ role, parts: [{ text }] });
        }
      }
    }
    if (historyTurns.length === 0 || historyTurns[historyTurns.length - 1].role !== 'user') {
      historyTurns.push({ role: 'user', parts: [{ text: userQuery }] });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
        timeout: GEMINI_TIMEOUT_MS,
      },
    });

    let replyText = '';
    let lastErrorInfo: { httpStatus: number; statusCode: string; rawMessage: string } | null = null;

    outerLoop: for (let i = 0; i < GEMINI_MODELS.length; i++) {
      const model = GEMINI_MODELS[i];
      for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: historyTurns,
            config: {
              systemInstruction,
            },
          });
          const candidateText = (response.text ?? '').trim();
          if (candidateText) {
            replyText = candidateText;
            break outerLoop;
          }
        } catch (err: any) {
          const details = parseGeminiErrorDetails(err);
          lastErrorInfo = details;

          // Do not retry if the API key itself is invalid/unauthorized or quota is exhausted
          if (isInvalidKeyError(details.httpStatus, details.statusCode, details.rawMessage)) {
            console.error(
              `[POST /api/chat] Gemini authentication failed (HTTP ${details.httpStatus || 'ERR'} ${details.statusCode || ''})`
            );
            return {
              status: 503,
              body: {
                status: 'offline',
                offline: true,
                error:
                  "Ask CHANDRU's AI could not authenticate with Gemini (API key rejected or restricted). Please check GEMINI_API_KEY in Vercel Environment Variables or Settings > Secrets.",
              },
            };
          }

          if (isRateLimitError(details.httpStatus, details.statusCode, details.rawMessage)) {
            console.error(
              `[POST /api/chat] Gemini rate/quota limit reached (HTTP ${details.httpStatus || 429} ${details.statusCode || ''})`
            );
            return {
              status: 429,
              body: {
                status: 'offline',
                offline: true,
                error:
                  "Ask CHANDRU's AI hit a Gemini rate/quota limit (HTTP 429). Please wait a few seconds and try again, or verify your API key's quota.",
              },
            };
          }

          const retryable = isModelUnavailableOrRetryable(
            details.httpStatus,
            details.statusCode,
            details.rawMessage
          );

          // Immediately move to fallback model on 404 NOT_FOUND
          if (details.httpStatus === 404 || details.statusCode.toUpperCase().includes('NOT_FOUND')) {
            console.warn(
              `[POST /api/chat] Model "${model}" unavailable (404), trying fallback model.`
            );
            break;
          }

          // Exponential backoff on transient 503/5xx overload before retrying or falling back
          if (retryable && attempt < MAX_ATTEMPTS_PER_MODEL) {
            console.warn(
              `[POST /api/chat] Transient error on "${model}" (HTTP ${details.httpStatus || 'ERR'} ${details.statusCode || ''}), retrying...`
            );
            await sleep(500 * attempt);
            continue;
          }

          if (retryable && i < GEMINI_MODELS.length - 1) {
            console.warn(
              `[POST /api/chat] Model "${model}" temporarily overloaded (HTTP ${details.httpStatus || 'ERR'}), switching to fallback model.`
            );
            await sleep(300);
            break;
          }

          break;
        }
      }
    }

    if (!replyText) {
      const diagTag = lastErrorInfo
        ? [
            lastErrorInfo.httpStatus ? `HTTP ${lastErrorInfo.httpStatus}` : '',
            lastErrorInfo.statusCode || '',
          ]
            .filter(Boolean)
            .join(' · ')
        : '';
      console.error(`[POST /api/chat] All Gemini model attempts failed (${diagTag || 'unknown error'})`);
      return {
        status: 503,
        body: {
          status: 'offline',
          offline: true,
          error: diagTag
            ? `Ask CHANDRU's AI could not complete the Gemini request (${diagTag}). Please try again shortly.`
            : "Ask CHANDRU's AI is temporarily unable to reach Gemini. Please try again shortly.",
        },
      };
    }

    const mentionedProjectIds = extractMentionedProjectIds(replyText, liveContext.projects);
    return {
      status: 200,
      body: {
        status: 'success',
        reply: replyText,
        source: 'gemini',
        mentionedProjectIds,
      },
    };
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    console.error('[POST /api/chat Error]:', isAbort ? 'Gemini request timed out' : err?.message || 'Gemini request failed');
    return {
      status: 503,
      body: {
        status: 'offline',
        offline: true,
        error: isAbort
          ? "Ask CHANDRU's AI timed out waiting for Gemini. Please try again."
          : "Ask CHANDRU's AI is temporarily unable to reach Gemini. Please try again shortly.",
      },
    };
  }
}

/**
 * Vercel Serverless Function entrypoint: POST /api/chat
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({
      status: 'error',
      error: 'Method not allowed. Use POST /api/chat.',
    });
  }

  let parsedBody = req.body;
  if (Buffer.isBuffer(parsedBody)) {
    parsedBody = parsedBody.toString('utf8');
  }
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      return res.status(400).json({
        status: 'error',
        error: 'Invalid JSON request body.',
      });
    }
  }

  const result = await handlePortfolioChatRequest(parsedBody);
  return res.status(result.status).json(result.body);
}
