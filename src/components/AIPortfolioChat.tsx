import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  RefreshCw,
  ExternalLink,
  ArrowUpRight,
  AlertCircle,
} from 'lucide-react';
import {
  compareExperiencesChronologically,
  isExperienceCurrent,
} from '../utils/experienceDates';
import { fetchSectionListFromFirestore } from '../services/firestoreSectionsSync';
import type {
  ProjectItem,
  SkillItem,
  ToolItem,
  ArticleItem,
  ExperienceItem,
  EducationItem,
  CertificateItem,
  AchievementItem,
  CodingProfileItem,
  TestimonialItem,
  SocialLinkItem,
  ResumeItem,
  PortfolioMetricItem,
} from '../data/cmsMockData';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: string;
  mentionedProjectIds?: string[];
  isOfflineNotice?: boolean;
}

const SUGGESTED_PROMPTS = [
  "List all of Chandru's live projects",
  "Summarize his skills, tools & tech stack",
  "Show his experience, education & certifications",
  "What achievements & coding profiles are live?",
  "How can I contact Chandru for an interview?",
];

export interface AIPortfolioChatProps {
  profile?: any;
  projects?: ProjectItem[];
  experiences?: ExperienceItem[];
  skills?: SkillItem[];
  tools?: ToolItem[];
  education?: EducationItem[];
  certificates?: CertificateItem[];
  achievements?: AchievementItem[];
  codingProfiles?: CodingProfileItem[];
  articles?: ArticleItem[];
  contact?: {
    email?: string;
    phone?: string;
    whatsapp?: string;
    location?: string;
    availability?: string;
    siteTitle?: string;
    footerContactInfo?: string;
  };
  testimonials?: TestimonialItem[];
  socialLinks?: SocialLinkItem[];
  activeResume?: ResumeItem | null;
  metrics?: PortfolioMetricItem[];
  onSelectProject?: (projectId: string | number) => void;
  initialOpen?: boolean;
}

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed);
}

function stripDataUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.startsWith('data:') ? '' : val;
}

function buildCompactPortfolioContext(props: AIPortfolioChatProps) {
  const p = props.profile || {};
  const cleanProfile = {
    fullName: p.fullName || p.heroName || 'Chandru Mohan',
    displayName: p.displayName || '',
    heroTitle: p.heroTitle || p.title || p.currentPosition || '',
    heroSubtitle: p.heroSubtitle || p.subtitle || '',
    shortTagline: p.shortTagline || '',
    heroDescription: p.heroDescription || '',
    shortBio: p.shortBio || '',
    aboutDescription: p.aboutDescription || '',
    biography: p.biography || '',
    careerObjective: p.careerObjective || '',
    experienceSummary: p.experienceSummary || '',
    skillsSummary: p.skillsSummary || '',
    location: p.location || '',
    country: p.country || '',
    email: p.email || 'chandrumohan550@gmail.com',
    phone: p.phone || p.phoneNumber || '',
    whatsapp: p.whatsapp || '',
    availability: p.availability || p.availabilityStatus || p.statusBadgeText || '',
    yearsExperience: p.yearsExperience || '',
    currentCompany: p.currentCompany || '',
    currentPosition: p.currentPosition || '',
    highlightTags: Array.isArray(p.highlightTags) ? p.highlightTags.slice(0, 15) : [],
    githubUrl: stripDataUrl(p.githubUrl),
    linkedinUrl: stripDataUrl(p.linkedinUrl),
    portfolioUrl: stripDataUrl(p.portfolioUrl || p.websiteUrl),
    leetcodeUrl: stripDataUrl(p.leetcodeUrl),
    hackerrankUrl: stripDataUrl(p.hackerrankUrl),
    codechefUrl: stripDataUrl(p.codechefUrl),
    codeforcesUrl: stripDataUrl(p.codeforcesUrl),
  };

  const cleanProjects = (props.projects || [])
    .filter((proj) => proj && proj.isVisible !== false && (proj as any).visibility !== false)
    .slice(0, 50)
    .map((proj) => ({
      id: String(proj.id),
      slug: proj.slug || '',
      title: proj.title || '',
      category: proj.category || '',
      role: proj.role || '',
      status: proj.status || '',
      isFeatured: Boolean(proj.isFeatured),
      startDate: proj.startDate || '',
      endDate: proj.endDate || '',
      description: proj.description || '',
      shortDescription: (proj as any).shortDescription || '',
      problemStatement: proj.problemStatement || '',
      contributionSummary: proj.contributionSummary || '',
      outcomeSummary: proj.outcomeSummary || '',
      skills: Array.isArray(proj.skills) ? proj.skills.slice(0, 15) : [],
      highlights: Array.isArray(proj.highlights) ? proj.highlights.slice(0, 6) : [],
      metricsBadge: proj.metricsBadge || '',
      liveUrl: stripDataUrl(proj.liveUrl),
      githubUrl: stripDataUrl(proj.githubUrl),
    }));

  const cleanExperiences = (props.experiences || [])
    .filter((e) => e && e.isVisible !== false)
    .sort(compareExperiencesChronologically)
    .slice(0, 30)
    .map((e) => ({
      id: String(e.id),
      role: e.role || '',
      company: e.company || '',
      employmentType: e.employmentType || '',
      location: e.location || '',
      locationType: e.locationType || '',
      startDate: e.startDate || '',
      endDate: e.endDate || '',
      isCurrent: isExperienceCurrent(e),
      description: e.description || '',
      skills: Array.isArray(e.skills) ? e.skills.slice(0, 12) : [],
    }));

  const cleanSkills = (props.skills || [])
    .filter((s: any) => s && s.isVisible !== false)
    .slice(0, 80)
    .map((s) => ({
      name: s.name || '',
      category: s.category || '',
      proficiency: s.proficiency || 0,
    }));

  const cleanTools = (props.tools || [])
    .filter((t) => t && t.isVisible !== false)
    .slice(0, 60)
    .map((t) => ({
      name: t.name || '',
      category: t.category || '',
      description: t.description || '',
      yearsOfExperience: t.yearsOfExperience || '',
    }));

  const cleanEducation = (props.education || [])
    .filter((ed) => ed && ed.isVisible !== false)
    .slice(0, 20)
    .map((ed) => ({
      degree: ed.degree || '',
      fieldOfStudy: ed.fieldOfStudy || '',
      institution: ed.institution || '',
      startDate: ed.startDate || '',
      endDate: ed.endDate || '',
      isCurrent: Boolean(ed.isCurrent),
      grade: ed.grade || '',
    }));

  const cleanCertificates = (props.certificates || [])
    .filter((c: any) => c && c.isVisible !== false)
    .slice(0, 40)
    .map((c: any) => ({
      name: c.name || c.title || '',
      issuingOrganization: c.issuingOrganization || c.issuer || c.organization || '',
      issueDate: c.issueDate || c.year || '',
      credentialId: c.credentialId || '',
      credentialUrl: stripDataUrl(c.credentialUrl),
    }));

  const cleanAchievements = (props.achievements || [])
    .filter((a: any) => a && a.isVisible !== false)
    .slice(0, 40)
    .map((a: any) => ({
      title: a.title || '',
      subtitle: a.subtitle || '',
      organization: a.organization || a.issuer || '',
      achievementDate: a.achievementDate || a.year || '',
      position: a.position || '',
      description: a.shortDescription || a.description || '',
    }));

  const cleanCodingProfiles = (props.codingProfiles || [])
    .filter((cp: any) => cp && cp.isVisible !== false)
    .slice(0, 20)
    .map((cp: any) => ({
      displayName: cp.displayName || cp.platformType || cp.platform || '',
      username: cp.username || '',
      rating: cp.rating || '',
      rank: cp.rank || '',
      problemsSolved: cp.problemsSolved || cp.solvedCount || '',
      profileUrl: stripDataUrl(cp.profileUrl),
    }));

  const cleanArticles = (props.articles || [])
    .filter((a) => a && a.isPublished !== false)
    .slice(0, 30)
    .map((a) => ({
      title: a.title || '',
      category: a.category || '',
      excerpt: a.excerpt || '',
      tags: Array.isArray(a.tags) ? a.tags.slice(0, 8) : [],
      readTimeMinutes: a.readTimeMinutes || 0,
      publishedAt: a.publishedAt || '',
    }));

  const cleanTestimonials = (props.testimonials || [])
    .filter((t: any) => t && t.isVisible !== false)
    .slice(0, 20)
    .map((t: any) => ({
      name: t.name || '',
      role: t.role || '',
      company: t.company || '',
      rating: t.rating || 5,
      testimonialText: t.testimonialText || t.quote || '',
    }));

  const cleanSocialLinks = (props.socialLinks || [])
    .filter((s) => s && s.isVisible !== false)
    .slice(0, 20)
    .map((s) => ({
      platform: s.platform || '',
      profileUrl: stripDataUrl(s.profileUrl),
      username: s.username || '',
    }));

  const cleanMetrics = (props.metrics || []).slice(0, 16).map((m) => ({
    title: m.title || '',
    value: m.value || '',
    subtitle: m.subtitle || '',
  }));

  const cleanResume = props.activeResume
    ? {
        title: props.activeResume.title || 'Resume',
        version: props.activeResume.version || '',
        fileName: props.activeResume.fileName || '',
      }
    : null;

  const c = props.contact || {};
  const cleanContact = {
    email: c.email || cleanProfile.email || 'chandrumohan550@gmail.com',
    phone: c.phone || cleanProfile.phone || '',
    whatsapp: c.whatsapp || cleanProfile.whatsapp || '',
    location: c.location || cleanProfile.location || '',
    availability: c.availability || cleanProfile.availability || '',
    siteTitle: c.siteTitle || '',
    footerContactInfo: c.footerContactInfo || '',
  };

  return {
    profile: cleanProfile,
    projects: cleanProjects,
    experiences: cleanExperiences,
    skills: cleanSkills,
    tools: cleanTools,
    education: cleanEducation,
    certificates: cleanCertificates,
    achievements: cleanAchievements,
    codingProfiles: cleanCodingProfiles,
    articles: cleanArticles,
    contact: cleanContact,
    testimonials: cleanTestimonials,
    socialLinks: cleanSocialLinks,
    portfolioMetrics: cleanMetrics,
    activeResume: cleanResume,
  };
}

function matchMentionedProjects(
  replyText: string,
  serverIds: string[] | undefined,
  liveProjects: ProjectItem[]
): ProjectItem[] {
  if (!liveProjects.length) return [];
  const found: ProjectItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (proj: ProjectItem | undefined) => {
    if (!proj) return;
    const key = String(proj.id);
    if (seen.has(key)) return;
    seen.add(key);
    found.push(proj);
  };

  if (Array.isArray(serverIds)) {
    for (const rawId of serverIds) {
      const idStr = String(rawId || '').trim();
      if (!idStr) continue;
      const match =
        liveProjects.find((p) => String(p.id) === idStr) ||
        liveProjects.find((p) => (p.slug || '').toLowerCase() === idStr.toLowerCase());
      pushUnique(match);
    }
  }

  const replyLower = replyText.toLowerCase();
  const titleMatches: Array<{ proj: ProjectItem; idx: number }> = [];
  for (const proj of liveProjects) {
    const title = (proj.title || '').trim();
    if (title.length >= 3) {
      const idx = replyLower.indexOf(title.toLowerCase());
      if (idx !== -1) {
        titleMatches.push({ proj, idx });
      }
    }
  }
  titleMatches.sort((a, b) => a.idx - b.idx);
  for (const item of titleMatches) {
    pushUnique(item.proj);
  }

  return found.slice(0, 15);
}

export default function AIPortfolioChat(props: AIPortfolioChatProps) {
  const {
    profile,
    projects: propProjects = [],
    onSelectProject,
    initialOpen = false,
  } = props;

  const [fallbackProjects, setFallbackProjects] = useState<ProjectItem[]>([]);
  const projects = propProjects.length > 0 ? propProjects : fallbackProjects;

  const ownerName = profile?.fullName || profile?.heroName || 'Chandru Mohan';
  const ownerFirstName = ownerName.split(' ')[0] || 'Chandru';
  const ownerEmail = props.contact?.email || profile?.email || 'chandrumohan550@gmail.com';

  const [isOpen, setIsOpen] = useState(initialOpen);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `Hi! I'm **${ownerFirstName}'s AI Portfolio Assistant**.\n\nI'm grounded directly in this portfolio's live Firestore data — including every newly added **project, skill, tool, experience, education, certification, achievement, coding profile, article, and contact detail**.\n\nAsk me anything or click any project I recommend to jump straight to it!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'firestore',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const livePortfolioContext = useMemo(
    () => buildCompactPortfolioContext({ ...props, projects }),
    [
      props.profile,
      projects,
      props.experiences,
      props.skills,
      props.tools,
      props.education,
      props.certificates,
      props.achievements,
      props.codingProfiles,
      props.articles,
      props.contact,
      props.testimonials,
      props.socialLinks,
      props.activeResume,
      props.metrics,
    ]
  );

  // Auto-scroll chat to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages]);

  const handleOpenProjectFromChat = (project: ProjectItem) => {
    if (onSelectProject) {
      onSelectProject(project.id);
    } else {
      const cardEl =
        document.getElementById(`project-${project.id}`) ||
        document.getElementById('projects');
      cardEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextThread = messages.concat(userMessage);
    setMessages(nextThread);
    setInputQuery('');
    setIsLoading(true);

    try {
      const conversationHistory = nextThread
        .filter((m) => !m.id.startsWith('welcome-') && !m.id.startsWith('error-') && !m.isOfflineNotice)
        .slice(-8)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          content: m.content,
        }));

      let activeProjects = projects;
      let contextPayload = livePortfolioContext;
      if (activeProjects.length === 0) {
        try {
          const snap = await fetchSectionListFromFirestore<ProjectItem>('projects');
          if (snap.exists && Array.isArray(snap.items) && snap.items.length > 0) {
            activeProjects = snap.items;
            setFallbackProjects(snap.items);
            contextPayload = buildCompactPortfolioContext({ ...props, projects: snap.items });
          }
        } catch {
          // Proceed with current hydrated context if on-demand refresh fails
        }
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          message: query,
          messages: conversationHistory,
          portfolioContext: contextPayload,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data && typeof data.reply === 'string' && data.reply.trim()) {
        const matchedProjects = matchMentionedProjects(
          data.reply,
          Array.isArray(data.mentionedProjectIds) ? data.mentionedProjectIds : undefined,
          activeProjects
        );

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: data.source || 'gemini',
          mentionedProjectIds: matchedProjects.map((p) => String(p.id)),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        const serverMsg =
          data && typeof data.error === 'string' && data.error.trim()
            ? data.error.trim()
            : `Ask ${ownerFirstName}'s AI is currently offline.`;
        const offlineMessage: ChatMessage = {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: `${serverMsg}\n\nYou can still browse all **${activeProjects.length} live projects** on this page, open the **Command Console (Ctrl+K)**, or reach out directly at [${ownerEmail}](mailto:${ownerEmail}).`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: 'offline',
          isOfflineNotice: true,
        };
        setMessages((prev) => [...prev, offlineMessage]);
      }
    } catch {
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `Ask ${ownerFirstName}'s AI is currently offline and couldn't reach the server.\n\nPlease try again in a moment, or reach out directly at [${ownerEmail}](mailto:${ownerEmail}).`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: 'offline',
        isOfflineNotice: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: `Chat cleared! Ask me anything about **${ownerFirstName}'s** ${projects.length} live projects, skills, experience, certifications, achievements, or contact details.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: 'firestore',
      },
    ]);
  };

  // Helper to format markdown (headings, numbered lists, bullet points, bold, code, safe links)
  const renderFormattedText = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={idx} className="h-1.5" />;

          if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
            const headingText = trimmed.replace(/^#{2,3}\s+/, '');
            return (
              <p key={idx} className="font-bold text-emerald-300 text-xs sm:text-[13px] pt-1">
                {renderInlineStyles(headingText)}
              </p>
            );
          }

          // Bullet point
          if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
            const content = trimmed.substring(2);
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="text-emerald-400 font-bold shrink-0 mt-0.5">•</span>
                <span>{renderInlineStyles(content)}</span>
              </div>
            );
          }

          // Numbered list
          const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
          if (numberedMatch) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-0.5">
                <span className="text-emerald-400 font-mono font-bold shrink-0">{numberedMatch[1]}.</span>
                <span>{renderInlineStyles(numberedMatch[2])}</span>
              </div>
            );
          }

          return <p key={idx}>{renderInlineStyles(trimmed)}</p>;
        })}
      </div>
    );
  };

  const renderInlineStyles = (str: string) => {
    const parts = str.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\)|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-emerald-300">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="bg-slate-900 border border-slate-800 text-emerald-300 font-mono text-[11px] px-1.5 py-0.5 rounded"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
        const linkText = part.substring(1, part.indexOf(']('));
        const url = part.substring(part.indexOf('](') + 2, part.length - 1);
        if (!isSafeExternalUrl(url)) {
          return <span key={i}>{linkText}</span>;
        }
        return (
          <a
            key={i}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 font-medium inline-flex items-center gap-0.5"
          >
            {linkText}
            <ExternalLink className="w-3 h-3 inline ml-0.5" />
          </a>
        );
      }
      return part;
    });
  };

  return (
    <>
      {/* Floating Trigger Launcher Button */}
      <div className="fixed bottom-4 right-14 sm:right-16 md:right-20 z-[90] flex items-center">
        <motion.button
          data-floating-control="ai"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-full border shadow-2xl backdrop-blur-xl transition-all duration-300 cursor-pointer ${
            isOpen
              ? 'bg-slate-900 border-emerald-500/50 text-emerald-400 shadow-emerald-500/20 ring-2 ring-emerald-500/20'
              : 'bg-gradient-to-r from-slate-950/90 via-slate-900/95 to-slate-950/90 hover:from-emerald-950/60 hover:to-slate-900/95 border-emerald-500/30 hover:border-emerald-400/60 text-slate-100 shadow-emerald-500/10'
          }`}
          aria-label={`Ask ${ownerFirstName}'s AI Career Assistant`}
        >
          <span className="flex h-2 w-2 sm:h-2.5 sm:w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 bg-emerald-500"></span>
          </span>
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 animate-pulse shrink-0" />
          <span className="text-[11px] sm:text-xs font-mono font-bold tracking-wide whitespace-nowrap">
            {isOpen ? (
              'Close'
            ) : (
              <>
                <span className="hidden sm:inline">Ask {ownerFirstName}&apos;s </span>AI
              </>
            )}
          </span>
        </motion.button>
      </div>

      {/* Interactive AI Chat Drawer / Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-ai-drawer="true"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed bottom-20 right-4 sm:right-6 md:right-20 z-[95] w-[calc(100vw-2rem)] sm:w-[420px] max-h-[580px] h-[82vh] bg-slate-950/95 border border-slate-800/90 shadow-2xl shadow-emerald-950/40 rounded-3xl flex flex-col overflow-hidden backdrop-blur-2xl text-slate-100 font-sans"
          >
            {/* Top Glow Accent */}
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />

            {/* Chat Header */}
            <div className="p-4 border-b border-slate-800/80 bg-slate-900/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 flex items-center justify-center shadow-inner">
                  <Bot className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                    {ownerFirstName}&apos;s AI Assistant
                    <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[9px] font-mono px-1.5 py-0.5 rounded font-semibold">
                      Live Firestore
                    </span>
                  </h3>
                  <p className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                    {projects.length} live project{projects.length === 1 ? '' : 's'} synced
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close chat"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat Body Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs font-sans">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const linkedProjects =
                  !isUser && Array.isArray(msg.mentionedProjectIds) && msg.mentionedProjectIds.length > 0
                    ? msg.mentionedProjectIds
                        .map((id) => projects.find((p) => String(p.id) === String(id)))
                        .filter((p): p is ProjectItem => Boolean(p))
                    : [];

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center mt-0.5 border ${
                        isUser
                          ? 'bg-slate-800 border-slate-700 text-slate-300'
                          : msg.isOfflineNotice
                          ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                      }`}
                    >
                      {isUser ? (
                        <User className="w-3.5 h-3.5" />
                      ) : msg.isOfflineNotice ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                    </div>

                    {/* Message Bubble + Clickable Live Project Cards */}
                    <div className="max-w-[84%] space-y-2">
                      <div
                        className={`rounded-2xl p-3.5 shadow-sm ${
                          isUser
                            ? 'bg-gradient-to-tr from-emerald-600 to-emerald-500 text-slate-950 font-medium rounded-tr-none'
                            : msg.isOfflineNotice
                            ? 'bg-amber-950/30 border border-amber-500/30 text-amber-100 rounded-tl-none'
                            : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-none'
                        }`}
                      >
                        {isUser ? (
                          <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          renderFormattedText(msg.content)
                        )}

                        <div
                          className={`mt-1.5 flex items-center gap-1.5 text-[9px] font-mono ${
                            isUser ? 'text-emerald-950/70 justify-end' : 'text-slate-500 justify-start'
                          }`}
                        >
                          <span>{msg.timestamp}</span>
                          {!isUser && msg.source && (
                            <span
                              className={`text-[8px] uppercase tracking-wider ${
                                msg.isOfflineNotice ? 'text-amber-400/80' : 'text-emerald-500/60'
                              }`}
                            >
                              • {msg.source}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Clickable Project Jump Buttons for Mentioned Live Firestore Projects */}
                      {linkedProjects.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pl-0.5">
                          {linkedProjects.map((proj) => (
                            <button
                              key={proj.id}
                              type="button"
                              onClick={() => handleOpenProjectFromChat(proj)}
                              className="group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/25 border border-emerald-500/35 hover:border-emerald-400/70 text-emerald-300 hover:text-emerald-200 text-[11px] font-mono font-semibold transition-all cursor-pointer text-left max-w-full"
                              title={`Jump to & open ${proj.title}`}
                            >
                              <span className="truncate max-w-[210px]">{proj.title}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {/* Typing indicator while generating */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-slate-400 text-xs pl-9"
                >
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 py-2 px-3 rounded-2xl">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 animate-pulse">Reading live Firestore context...</span>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-3 py-2 bg-slate-950/80 border-t border-slate-900 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {SUGGESTED_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSendMessage(prompt)}
                  disabled={isLoading}
                  className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/30 text-slate-400 hover:text-emerald-300 text-[10px] font-mono whitespace-nowrap transition-all shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-slate-900/80 border-t border-slate-800/80 flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask about live projects, skills, or hiring..."
                disabled={isLoading}
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:ring-1 focus:ring-emerald-500/20 font-sans"
              />

              <button
                type="submit"
                disabled={!inputQuery.trim() || isLoading}
                className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 transition shadow-md shadow-emerald-500/10 cursor-pointer shrink-0"
                title="Send message"
              >
                {isLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                ) : (
                  <Send className="w-4 h-4 text-slate-950" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
