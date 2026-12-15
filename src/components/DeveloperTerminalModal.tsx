import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Terminal, X, Maximize2, Minimize2, 
  Check, Copy, Mail, AlertCircle, Sparkles, Move, Minus,
  Cpu, Layers, Palette, Compass, Zap, Play, ArrowUpRight
} from 'lucide-react';
import {
  compareExperiencesChronologically,
  isExperienceCurrent,
} from '../utils/experienceDates';
import {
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
  initialProjects,
  initialSkills,
  initialTools,
  initialArticles,
  initialExperiences,
  initialEducation,
  initialCertificates,
  initialAchievements,
  initialCodingProfiles,
  initialTestimonials,
  initialSocialLinks,
  initialResumes,
  initialPortfolioMetrics,
  initialProfile
} from '../data/cmsMockData';
import { notifyCmsUpdate } from '../utils/notifyCmsSync';
import { fetchAllPortfolioSectionsFromFirestore } from '../services/firestoreSectionsSync';
import { fetchProfileFromFirestore } from '../services/firestoreProfileSync';

export interface PortfolioStateMutation {
  type:
    | 'SET_THEME'
    | 'SET_HERO_BADGE'
    | 'SET_AVAILABILITY'
    | 'TOGGLE_PROJECT_FEATURED'
    | 'FILTER_PROJECTS'
    | 'SET_PROJECT_VIEW'
    | 'BOOST_SKILL'
    | 'SET_METRIC'
    | 'TOGGLE_3D_CORE'
    | 'SCROLL_SECTION'
    | 'NAVIGATE_ROUTE'
    | 'OPEN_CMS'
    | 'PULSE_TELEMETRY'
    | 'RESET_STATE';
  payload?: any;
}

export interface DeveloperTerminalModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects?: ProjectItem[];
  skills?: SkillItem[];
  tools?: ToolItem[];
  articles?: ArticleItem[];
  experiences?: ExperienceItem[];
  education?: EducationItem[];
  certificates?: CertificateItem[];
  achievements?: AchievementItem[];
  codingProfiles?: CodingProfileItem[];
  testimonials?: TestimonialItem[];
  socialLinks?: SocialLinkItem[];
  activeResume?: ResumeItem | null;
  metrics?: PortfolioMetricItem[];
  profile?: any;
  currentRoute?: string;
  onNavigate?: (routeOrTab: string) => void;
  onSelectProject?: (projectId: string | number) => void;
}

interface CommandHistoryItem {
  id: string;
  command: string;
  output: React.ReactNode;
  timestamp: string;
  badge?: string;
}

const COMMAND_LIST = [
  'help',
  'sections',
  'ls',
  'search',
  'sync',
  'refresh',
  'state',
  'status',
  'whoami',
  'projects',
  'project open',
  'project show',
  'project feature',
  'projects --featured',
  'projects --filter',
  'projects --view grid',
  'projects --view showcase',
  'skills',
  'skill boost',
  'tools',
  'articles',
  'experience',
  'education',
  'certificates',
  'achievements',
  'coding',
  'testimonials',
  'resume',
  'socials',
  'metrics',
  'metric set',
  'contact',
  'theme emerald',
  'theme cyan',
  'theme violet',
  'theme amber',
  'theme rose',
  'badge set',
  'availability online',
  '3d toggle',
  'pulse',
  'goto about',
  'goto projects',
  'goto articles',
  'goto coding',
  'goto skills',
  'goto tools',
  'goto experience',
  'goto education',
  'goto certificates',
  'goto achievements',
  'goto testimonials',
  'goto contact',
  'goto admin',
  'goto explorer',
  'goto schema',
  'sudo hire chandru',
  'reset',
  'clear',
  'exit'
];

const THEME_PRESETS: Record<string, { primary: string; secondary: string; label: string }> = {
  emerald: { primary: '#10b981', secondary: '#06b6d4', label: 'Emerald Cyber Core (#10b981)' },
  cyan: { primary: '#06b6d4', secondary: '#3b82f6', label: 'Quantum Cyan Mesh (#06b6d4)' },
  violet: { primary: '#8b5cf6', secondary: '#ec4899', label: 'Deep Nebula Violet (#8b5cf6)' },
  amber: { primary: '#f59e0b', secondary: '#10b981', label: 'Solaris Gold Matrix (#f59e0b)' },
  rose: { primary: '#f43f5e', secondary: '#8b5cf6', label: 'Crimson Plasma (#f43f5e)' },
};

export function dispatchPortfolioMutation(mutation: PortfolioStateMutation) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('portfolio-cli-mutation', { detail: mutation }));
  }
}

function TerminalHireForm({ onClose }: { onClose: () => void }) {
  const [recruiterName, setRecruiterName] = useState('');
  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Senior Full-Stack Engineer / Lead Architect');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [deliveryMode, setDeliveryMode] = useState<'smtp' | 'relay' | 'activation_needed' | 'cms_only'>('smtp');
  const [statusNote, setStatusNote] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [error, setError] = useState('');

  const targetEmail = "chandrumohan550@gmail.com";

  const dynamicSubject = encodeURIComponent(
    roleTitle 
      ? `Interview Opportunity: ${roleTitle} (${companyName || 'Engineering Role'})`
      : `Software Engineering Opportunity for Chandru Mohan`
  );
  
  const dynamicBody = encodeURIComponent(
    `Hi Chandru,\n\n` +
    (recruiterName || companyName 
      ? `I am ${recruiterName || 'a recruiter'}${companyName ? ` from ${companyName}` : ''}.\n\n` 
      : `I came across your interactive architecture portfolio and was impressed by your engineering work.\n\n`) +
    (message 
      ? `${message}\n\n` 
      : `We would love to schedule a brief introductory call to discuss a ${roleTitle || 'Senior Full-Stack / Systems Architect'} opportunity with our engineering team.\n\n`) +
    `Best regards,\n` +
    `${recruiterName || '[Your Name]'}\n` +
    `${recruiterEmail ? `Email: ${recruiterEmail}` : ''}`
  );

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${targetEmail}&su=${dynamicSubject}&body=${dynamicBody}`;
  const defaultMailtoUrl = `mailto:${targetEmail}?subject=${dynamicSubject}&body=${dynamicBody}`;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(targetEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleDirectSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recruiterName.trim() || !recruiterEmail.trim() || !message.trim()) {
      setError('Please fill in your Name, Email, and Message.');
      return;
    }

    setError('');
    setIsSending(true);
    setStatusNote('Saving to Portfolio CMS Inbox & dispatching to chandrumohan550@gmail.com...');

    const subjectLine = `🚀 [Terminal Hire Request] ${roleTitle || 'Engineering Role'} at ${companyName || 'Organization'} — from ${recruiterName}`;
    const formattedMessage = `Recruiter / Sender: ${recruiterName}\nEmail: ${recruiterEmail}\nCompany: ${companyName || 'Not specified'}\nRole / Position: ${roleTitle || 'Not specified'}\n\nMessage:\n${message}`;

    let backendSaved = false;
    let backendSmtpSent = false;
    let relaySent = false;
    let relayNeedsActivation = false;

    try {
      const cmsRes = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: `${recruiterName}${companyName ? ` (${companyName})` : ''}`,
          name: `${recruiterName}${companyName ? ` (${companyName})` : ''}`,
          senderEmail: recruiterEmail,
          email: recruiterEmail,
          subject: subjectLine,
          messageContent: formattedMessage,
          message: formattedMessage
        })
      });

      if (cmsRes.ok) {
        backendSaved = true;
        const cmsData = await cmsRes.json().catch(() => ({}));
        if (cmsData.emailDelivered) {
          backendSmtpSent = true;
        }
      }

      if (!backendSmtpSent) {
        try {
          const { getCachedContactConfig, isOriginAllowed, getCurrentOrigin } = await import('../services/contactRoutingService');
          const routingConfig = getCachedContactConfig();
          const relayTarget = routingConfig.formsubmitEndpoint || targetEmail;
          if (isOriginAllowed(getCurrentOrigin(), routingConfig.allowedOrigins)) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 6000);
            try {
              const relayRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(relayTarget)}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json'
                },
                signal: controller.signal,
                body: JSON.stringify({
                  name: recruiterName,
                  email: recruiterEmail,
                  _replyto: recruiterEmail,
                  company: companyName || 'Direct Recruiter Outreach',
                  role: roleTitle || 'Full-Stack / Backend Architect',
                  _subject: subjectLine,
                  message: message,
                  _template: 'table',
                  _captcha: 'false'
                })
              });

              const relayData = await relayRes.json().catch(() => ({}));
              const relayMsg = String(relayData?.message || '').toLowerCase();

              if (relayRes.ok && (relayData?.success === 'true' || relayData?.success === true)) {
                relaySent = true;
              } else if (relayMsg.includes('activate') || relayMsg.includes('confirm') || relayMsg.includes('activation')) {
                relayNeedsActivation = true;
              }
            } finally {
              clearTimeout(timer);
            }
          }
        } catch {
          // Ignore external relay network/timeout errors
        }
      }

      notifyCmsUpdate();

      if (backendSmtpSent) {
        setDeliveryMode('smtp');
      } else if (relaySent) {
        setDeliveryMode('relay');
      } else if (relayNeedsActivation) {
        setDeliveryMode('activation_needed');
      } else if (backendSaved) {
        setDeliveryMode('cms_only');
      }

      setIsSent(true);
    } catch {
      setError('Network error while dispatching message. Please use the 1-Click Gmail button below.');
    } finally {
      setIsSending(false);
      setStatusNote('');
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className="space-y-3 text-xs font-mono py-3 px-4 bg-emerald-950/25 border border-emerald-500/40 rounded-xl my-1 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 pb-2">
        <p className="text-emerald-400 font-bold text-sm flex items-center gap-2">
          <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>⚡ Direct Interview & Hire Dispatcher [sudo hire chandru]</span>
        </p>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] bg-slate-900/90 border border-slate-700 text-cyan-300 px-2 py-0.5 rounded font-mono">
            To: {targetEmail}
          </span>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] border border-slate-700 transition cursor-pointer flex items-center gap-1"
          >
            {copiedEmail ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copiedEmail ? 'Copied!' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {isSent ? (
        <div className="bg-slate-900/90 border border-emerald-500/50 rounded-xl p-4 space-y-3 text-slate-200">
          <div className="flex items-start gap-2.5 text-emerald-400 font-bold text-xs">
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p>✓ Message Recorded in Chandru&apos;s Admin CMS Inbox!</p>
              {deliveryMode === 'smtp' && (
                <p className="text-[11px] text-emerald-300/90 font-normal mt-1">
                  Delivered directly to <span className="text-white font-semibold">{targetEmail}</span> via authenticated SMTP.
                </p>
              )}
              {deliveryMode === 'relay' && (
                <p className="text-[11px] text-emerald-300/90 font-normal mt-1">
                  Dispatched to <span className="text-white font-semibold">{targetEmail}</span> and saved to the Admin CMS Messages tab.
                </p>
              )}
              {(deliveryMode === 'activation_needed' || deliveryMode === 'cms_only') && (
                <p className="text-[11px] text-amber-300/90 font-normal mt-1">
                  Saved in the Admin CMS Messages Inbox! To also send an instant copy from your own email address to <span className="text-white font-semibold">{targetEmail}</span>, click Gmail or Mail App below:
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md transition cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Also Open in Gmail Web (1-Click Send) ↗</span>
            </a>

            <a
              href={defaultMailtoUrl}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>Open Default Mail App ↗</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setIsSent(false);
                setMessage('');
              }}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-xs transition cursor-pointer ml-auto"
            >
              Send Another Message
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleDirectSend} className="space-y-3">
          <p className="text-slate-300 leading-relaxed text-[11px]">
            Fill out the quick dispatch form below to send your interview invitation directly to <span className="text-emerald-300 font-bold">{targetEmail}</span> &amp; Chandru&apos;s Admin Inbox:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Your Name *</label>
              <input
                type="text"
                required
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                className="w-full px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700/80 focus:border-emerald-400 text-slate-100 text-xs outline-none transition"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Your Work Email *</label>
              <input
                type="email"
                required
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                placeholder="e.g. sarah@company.com"
                className="w-full px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700/80 focus:border-emerald-400 text-slate-100 text-xs outline-none transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Company / Organization</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Stripe / Google / Startup"
                className="w-full px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700/80 focus:border-emerald-400 text-slate-100 text-xs outline-none transition"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Role / Opportunity</label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Senior Java Full-Stack Engineer"
                className="w-full px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700/80 focus:border-emerald-400 text-slate-100 text-xs outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Message / Interview Details *</label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi Chandru, we reviewed your portfolio and would love to schedule a technical interview..."
              className="w-full px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700/80 focus:border-emerald-400 text-slate-100 text-xs outline-none transition resize-y"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-rose-400 bg-rose-950/40 border border-rose-500/30 px-3 py-2 rounded-lg text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {statusNote && (
            <p className="text-cyan-300 text-[11px] animate-pulse">{statusNote}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="submit"
              disabled={isSending}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isSending ? 'Dispatching to Chandru...' : '🚀 Send Direct Message Now'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 font-semibold text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>Open in Gmail ↗</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  const contactSection = document.getElementById('contact');
                  if (contactSection) {
                    contactSection.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-medium text-[11px] transition cursor-pointer"
              >
                Scroll to Contact Form
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default function DeveloperTerminalModal({
  isOpen,
  onClose,
  projects: propProjects,
  skills: propSkills,
  tools: propTools,
  articles: propArticles,
  experiences: propExperiences,
  education: propEducation,
  certificates: propCertificates,
  achievements: propAchievements,
  codingProfiles: propCodingProfiles,
  testimonials: propTestimonials,
  socialLinks: propSocialLinks,
  activeResume: propActiveResume,
  metrics: propMetrics,
  profile: propProfile,
  currentRoute,
  onNavigate,
  onSelectProject
}: DeveloperTerminalModalProps) {
  const [inputVal, setInputVal] = useState('');
  const [history, setHistory] = useState<CommandHistoryItem[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [pastCommands, setPastCommands] = useState<string[]>([]);
  const [windowMode, setWindowMode] = useState<'floating' | 'maximized' | 'minimized'>('floating');
  const [copied, setCopied] = useState(false);

  // Live synchronized portfolio state hydrated strictly from Firestore props
  const [liveProjects, setLiveProjects] = useState<ProjectItem[]>(propProjects ?? initialProjects);
  const [liveSkills, setLiveSkills] = useState<SkillItem[]>(propSkills ?? initialSkills);
  const [liveTools, setLiveTools] = useState<ToolItem[]>(propTools ?? initialTools);
  const [liveArticles, setLiveArticles] = useState<ArticleItem[]>(propArticles ?? initialArticles);
  const [liveExperiences, setLiveExperiences] = useState<ExperienceItem[]>(propExperiences ?? initialExperiences);
  const [liveEducation, setLiveEducation] = useState<EducationItem[]>(propEducation ?? initialEducation);
  const [liveCertificates, setLiveCertificates] = useState<CertificateItem[]>(propCertificates ?? initialCertificates);
  const [liveAchievements, setLiveAchievements] = useState<AchievementItem[]>(propAchievements ?? initialAchievements);
  const [liveCodingProfiles, setLiveCodingProfiles] = useState<CodingProfileItem[]>(propCodingProfiles ?? initialCodingProfiles);
  const [liveTestimonials, setLiveTestimonials] = useState<TestimonialItem[]>(propTestimonials ?? initialTestimonials);
  const [liveSocialLinks, setLiveSocialLinks] = useState<SocialLinkItem[]>(propSocialLinks ?? initialSocialLinks);
  const [liveResume, setLiveResume] = useState<ResumeItem | null>(propActiveResume !== undefined ? propActiveResume : (initialResumes[0] || null));
  const [liveMetrics, setLiveMetrics] = useState<PortfolioMetricItem[]>(propMetrics ?? initialPortfolioMetrics);
  const [liveProfile, setLiveProfile] = useState<any>(propProfile && Object.keys(propProfile).length > 0 ? propProfile : initialProfile);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => new Date().toLocaleTimeString());
  const [activeThemeName, setActiveThemeName] = useState<string>('emerald');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [is3DCoreEnabled, setIs3DCoreEnabled] = useState<boolean>(true);
  const [mutationCount, setMutationCount] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Keep console state synced whenever live Firestore props update (including additions, edits & deletions)
  useEffect(() => { if (propProjects !== undefined) setLiveProjects(propProjects); }, [propProjects]);
  useEffect(() => { if (propSkills !== undefined) setLiveSkills(propSkills); }, [propSkills]);
  useEffect(() => { if (propTools !== undefined) setLiveTools(propTools); }, [propTools]);
  useEffect(() => { if (propArticles !== undefined) setLiveArticles(propArticles); }, [propArticles]);
  useEffect(() => { if (propExperiences !== undefined) setLiveExperiences(propExperiences); }, [propExperiences]);
  useEffect(() => { if (propEducation !== undefined) setLiveEducation(propEducation); }, [propEducation]);
  useEffect(() => { if (propCertificates !== undefined) setLiveCertificates(propCertificates); }, [propCertificates]);
  useEffect(() => { if (propAchievements !== undefined) setLiveAchievements(propAchievements); }, [propAchievements]);
  useEffect(() => { if (propCodingProfiles !== undefined) setLiveCodingProfiles(propCodingProfiles); }, [propCodingProfiles]);
  useEffect(() => { if (propTestimonials !== undefined) setLiveTestimonials(propTestimonials); }, [propTestimonials]);
  useEffect(() => { if (propSocialLinks !== undefined) setLiveSocialLinks(propSocialLinks); }, [propSocialLinks]);
  useEffect(() => { if (propActiveResume !== undefined) setLiveResume(propActiveResume); }, [propActiveResume]);
  useEffect(() => { if (propMetrics !== undefined) setLiveMetrics(propMetrics); }, [propMetrics]);
  useEffect(() => {
    if (propProfile && Object.keys(propProfile).length > 0) setLiveProfile(propProfile);
  }, [propProfile]);

  const jumpToProject = (project: ProjectItem) => {
    if (onSelectProject) {
      onSelectProject(project.id);
    } else {
      const cardEl = document.getElementById(`project-${project.id}`) || document.getElementById('projects');
      cardEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    onClose();
  };

  // Live project instant filter for the Command Console input bar (matches newly added Firestore projects immediately)
  const matchingQuickProjects = useMemo(() => {
    const q = inputVal.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    const normalized = q.replace(/^(search|find|project open|project show|open)\s+/, '').trim();
    if (!normalized) return [];
    return liveProjects
      .filter((p) => {
        const skillsStr = Array.isArray(p.skills) ? p.skills.join(' ') : '';
        const haystack = `${p.title || ''} ${p.slug || ''} ${p.category || ''} ${p.description || ''} ${skillsStr}`.toLowerCase();
        return haystack.includes(normalized);
      })
      .slice(0, 6);
  }, [inputVal, liveProjects]);

  const fetchLivePortfolioSnapshot = async () => {
    try {
      const [sectionsResult, remoteProfile] = await Promise.all([
        fetchAllPortfolioSectionsFromFirestore(),
        fetchProfileFromFirestore().catch(() => null),
      ]);

      const lists = sectionsResult.lists;
      const summary = {
        projects: liveProjects,
        skills: liveSkills,
        tools: liveTools,
        articles: liveArticles,
        experiences: liveExperiences,
        education: liveEducation,
        certificates: liveCertificates,
        achievements: liveAchievements,
        codingProfiles: liveCodingProfiles,
        testimonials: liveTestimonials,
      };

      if (lists.projects?.exists) {
        setLiveProjects(lists.projects.items as ProjectItem[]);
        summary.projects = lists.projects.items as ProjectItem[];
      }
      if (lists.skills?.exists) {
        setLiveSkills(lists.skills.items as SkillItem[]);
        summary.skills = lists.skills.items as SkillItem[];
      }
      if (lists.tools?.exists) {
        setLiveTools(lists.tools.items as ToolItem[]);
        summary.tools = lists.tools.items as ToolItem[];
      }
      if (lists.articles?.exists) {
        setLiveArticles(lists.articles.items as ArticleItem[]);
        summary.articles = lists.articles.items as ArticleItem[];
      }
      if (lists.experience?.exists) {
        setLiveExperiences(lists.experience.items as ExperienceItem[]);
        summary.experiences = lists.experience.items as ExperienceItem[];
      }
      if (lists.education?.exists) {
        setLiveEducation(lists.education.items as EducationItem[]);
        summary.education = lists.education.items as EducationItem[];
      }
      if (lists.certificates?.exists) {
        setLiveCertificates(lists.certificates.items as CertificateItem[]);
        summary.certificates = lists.certificates.items as CertificateItem[];
      }
      if (lists.achievements?.exists) {
        setLiveAchievements(lists.achievements.items as AchievementItem[]);
        summary.achievements = lists.achievements.items as AchievementItem[];
      }
      if (lists.coding_profiles?.exists) {
        setLiveCodingProfiles(lists.coding_profiles.items as CodingProfileItem[]);
        summary.codingProfiles = lists.coding_profiles.items as CodingProfileItem[];
      }
      if (lists.testimonials?.exists) {
        setLiveTestimonials(lists.testimonials.items as TestimonialItem[]);
        summary.testimonials = lists.testimonials.items as TestimonialItem[];
      }
      if (sectionsResult.contact?.exists) {
        const contactData = sectionsResult.contact.data;
        if (Array.isArray(contactData.socialLinks)) setLiveSocialLinks(contactData.socialLinks as SocialLinkItem[]);
        if (Array.isArray(contactData.portfolioMetrics)) setLiveMetrics(contactData.portfolioMetrics as PortfolioMetricItem[]);
      }
      if (remoteProfile && Object.keys(remoteProfile).length > 0) {
        setLiveProfile((prev: any) => ({ ...prev, ...remoteProfile }));
      }

      setLastSyncedAt(new Date().toLocaleTimeString());
      return summary;
    } catch {
      return null;
    }
  };

  // Refresh from live Firestore on open AND whenever CMS updates occur in same or another tab
  useEffect(() => {
    if (!isOpen) return;
    void fetchLivePortfolioSnapshot();

    const handleCmsEvent = () => {
      void fetchLivePortfolioSnapshot();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cms_update_timestamp') {
        void fetchLivePortfolioSnapshot();
      }
    };
    window.addEventListener('cms-data-updated', handleCmsEvent);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('cms-data-updated', handleCmsEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, [isOpen]);

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && windowMode !== 'minimized') {
      setTimeout(() => inputRef.current?.focus(), 120);
      scrollToBottom();
      if (history.length === 0) {
        setHistory([
          {
            id: 'init-1',
            command: 'console --attach-state',
            timestamp: new Date().toLocaleTimeString(),
            badge: 'LIVE DB SYNCED',
            output: (
              <div className="text-slate-300 space-y-2 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-emerald-400 font-bold">
                    ⚡ {liveProfile?.fullName || 'Chandru Mohan'} [Developer Command Console • Live State Runtime]
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                    ALL SECTIONS LIVE
                  </span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Live-synced with every section in the portfolio database. Run <span className="text-emerald-300 font-bold bg-slate-900 px-1.5 py-0.5 rounded">sections</span> to browse all sections, <span className="text-cyan-300 font-bold bg-slate-900 px-1.5 py-0.5 rounded">search &lt;keyword&gt;</span> to find any newly added project or item, <span className="text-amber-300 font-bold bg-slate-900 px-1.5 py-0.5 rounded">sync</span> to refresh live data, or <span className="text-emerald-300 font-bold bg-slate-900 px-1.5 py-0.5 rounded">help</span> for all commands.
                </p>
              </div>
            )
          }
        ]);
      }
    }
  }, [isOpen, windowMode]);

  useEffect(() => {
    scrollToBottom();
  }, [history]);

  const getAuthToken = () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');
  };

  const handleCommandExecution = (cmd: string) => {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    setPastCommands(prev => [...prev, trimmed]);
    setHistoryIndex(-1);

    const parts = trimmed.split(/\s+/);
    const mainCmd = parts[0].toLowerCase();
    const subCmd = parts[1]?.toLowerCase() || '';
    const restArgs = parts.slice(2).join(' ');

    let outputNode: React.ReactNode = null;
    let badgeText: string | undefined = undefined;

    switch (mainCmd) {
      case 'help':
      case '?':
        badgeText = 'MANUAL';
        outputNode = (
          <div className="space-y-3 text-xs font-mono py-1">
            <div>
              <p className="text-cyan-400 font-bold uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>1. Live Portfolio Inspection &amp; Search (Auto-Synced):</span>
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-1.5 text-slate-300 bg-slate-900/60 border border-slate-800/90 rounded-xl p-2.5">
                <div><span className="text-cyan-400 font-bold">sections / ls</span> — View all sections &amp; live counts</div>
                <div><span className="text-cyan-400 font-bold">search &lt;keyword&gt;</span> — Search across EVERY section</div>
                <div><span className="text-cyan-400 font-bold">sync / refresh</span> — Force-fetch latest DB changes</div>
                <div><span className="text-cyan-400 font-bold">whoami</span> — Live owner profile &amp; bio</div>
                <div><span className="text-cyan-400 font-bold">projects [--featured]</span> — All live projects</div>
                <div><span className="text-cyan-400 font-bold">project show &lt;id|name&gt;</span> — Full project details</div>
                <div><span className="text-cyan-400 font-bold">skills [--backend|--frontend]</span> — Skills matrix</div>
                <div><span className="text-cyan-400 font-bold">tools</span> — Developer tools &amp; ecosystem</div>
                <div><span className="text-cyan-400 font-bold">articles / blog</span> — Published technical articles</div>
                <div><span className="text-cyan-400 font-bold">experience / education</span> — Work &amp; education</div>
                <div><span className="text-cyan-400 font-bold">certificates / achievements</span> — Certs &amp; awards</div>
                <div><span className="text-cyan-400 font-bold">coding / testimonials</span> — Coding &amp; reviews</div>
                <div><span className="text-cyan-400 font-bold">resume / socials / metrics</span> — CV, links &amp; KPIs</div>
                <div><span className="text-emerald-400 font-bold">contact / sudo hire chandru</span> — Direct contact</div>
              </div>
            </div>

            <div>
              <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>2. Navigation &amp; Live UI Mutation Commands:</span>
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-1.5 text-slate-300 bg-slate-900/60 border border-slate-800/90 rounded-xl p-2.5">
                <div><span className="text-amber-300 font-bold">goto &lt;section|admin&gt;</span> — Jump to any section</div>
                <div><span className="text-amber-300 font-bold">state</span> — Inspect live portfolio state store</div>
                <div><span className="text-amber-300 font-bold">theme &lt;emerald|cyan|violet|amber|rose&gt;</span> — Switch accent</div>
                <div><span className="text-amber-300 font-bold">badge set &lt;TEXT&gt;</span> — Update live Hero badge</div>
                <div><span className="text-amber-300 font-bold">project feature &lt;id|name&gt;</span> — Toggle featured</div>
                <div><span className="text-amber-300 font-bold">skill boost &lt;name&gt; [99]</span> — Boost proficiency</div>
                <div><span className="text-amber-300 font-bold">metric set &lt;index&gt; &lt;value&gt;</span> — Update KPI card</div>
                <div><span className="text-amber-300 font-bold">3d toggle / pulse / reset</span> — Engine &amp; reset</div>
              </div>
            </div>
          </div>
        );
        break;

      case 'sections':
      case 'ls':
      case 'dir': {
        badgeText = 'LIVE DIRECTORY';
        const sectionItems = [
          { cmd: 'whoami', label: 'Profile & About', count: liveProfile?.fullName || 'Chandru Mohan' },
          { cmd: 'projects', label: 'Projects', count: `${liveProjects.length} live` },
          { cmd: 'skills', label: 'Skills', count: `${liveSkills.length} live` },
          { cmd: 'tools', label: 'Tools', count: `${liveTools.length} live` },
          { cmd: 'articles', label: 'Articles', count: `${liveArticles.length} live` },
          { cmd: 'experience', label: 'Experience', count: `${liveExperiences.length} roles` },
          { cmd: 'education', label: 'Education', count: `${liveEducation.length} entries` },
          { cmd: 'certificates', label: 'Certificates', count: `${liveCertificates.length} verified` },
          { cmd: 'achievements', label: 'Achievements', count: `${liveAchievements.length} honors` },
          { cmd: 'coding', label: 'Coding Profiles', count: `${liveCodingProfiles.length} profiles` },
          { cmd: 'testimonials', label: 'Testimonials', count: `${liveTestimonials.length} reviews` },
          { cmd: 'metrics', label: 'Metrics / KPIs', count: `${liveMetrics.length} metrics` },
          { cmd: 'socials', label: 'Social Links', count: `${liveSocialLinks.length} links` },
          { cmd: 'resume', label: 'Resume / CV', count: liveResume ? (liveResume.version || 'Active') : 'Available' }
        ];
        outputNode = (
          <div className="space-y-2.5 text-xs font-mono py-1">
            <div className="flex items-center justify-between">
              <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                All Live Portfolio Sections (Synced {lastSyncedAt}):
              </p>
              <button
                type="button"
                onClick={() => handleCommandExecution('sync')}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500/20 text-cyan-300 border border-slate-700 cursor-pointer transition"
              >
                ↻ sync now
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sectionItems.map((sec) => (
                <button
                  key={sec.cmd}
                  type="button"
                  onClick={() => handleCommandExecution(sec.cmd)}
                  className="text-left bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/40 rounded-xl p-2.5 transition cursor-pointer group"
                >
                  <span className="text-cyan-300 group-hover:text-emerald-300 font-bold block text-[11px]">{sec.label}</span>
                  <span className="text-slate-400 text-[10px]">{sec.count}</span>
                </button>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'sync':
      case 'refresh': {
        badgeText = 'FIRESTORE SYNC';
        fetchLivePortfolioSnapshot().then((data) => {
          if (!data) return;
          setHistory(prev => [
            ...prev,
            {
              id: `sync-${Date.now()}`,
              command: 'sync --done',
              timestamp: new Date().toLocaleTimeString(),
              badge: 'UP TO DATE',
              output: (
                <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl space-y-1">
                  <p className="text-emerald-400 font-bold">
                    ✓ Synced latest live Firestore portfolio snapshot (portfolio_public/*)
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Projects: <strong className="text-cyan-300">{data.projects?.length ?? 0}</strong> • Skills: <strong className="text-cyan-300">{data.skills?.length ?? 0}</strong> • Tools: <strong className="text-cyan-300">{data.tools?.length ?? 0}</strong> • Articles: <strong className="text-cyan-300">{data.articles?.length ?? 0}</strong> • Certs: <strong className="text-cyan-300">{data.certificates?.length ?? 0}</strong> • Achievements: <strong className="text-cyan-300">{data.achievements?.length ?? 0}</strong> • Testimonials: <strong className="text-cyan-300">{data.testimonials?.length ?? 0}</strong>
                  </p>
                </div>
              )
            }
          ]);
        });
        outputNode = (
          <p className="text-cyan-300 text-xs font-mono">
            Fetching latest live portfolio records from Firestore...
          </p>
        );
        break;
      }

      case 'search':
      case 'find': {
        const keyword = parts.slice(1).join(' ').trim();
        if (!keyword) {
          outputNode = (
            <p className="text-amber-300 text-xs font-mono">
              Usage: <span className="text-white font-bold">search &lt;keyword&gt;</span> (searches live across Projects, Skills, Tools, Articles, Experience, Education, Certificates, Achievements, Coding Profiles &amp; Testimonials)
            </p>
          );
          break;
        }
        const kw = keyword.toLowerCase();
        const matches: Array<{ section: string; title: string; detail: string; cmd: string; project?: ProjectItem }> = [];

        liveProjects.forEach(p => {
          const skillsStr = Array.isArray(p.skills) ? p.skills.join(' ') : '';
          if (`${p.title} ${p.slug || ''} ${p.category || ''} ${p.description || ''} ${skillsStr}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Project', title: p.title, detail: p.description || p.category || '', cmd: `project open ${p.id}`, project: p });
          }
        });
        liveSkills.forEach(s => {
          if (`${s.name} ${s.category || ''}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Skill', title: s.name, detail: `${s.category || 'Core'}${s.proficiency ? ` • ${s.proficiency}%` : ''}`, cmd: 'skills' });
          }
        });
        liveTools.forEach(t => {
          if (`${t.name} ${t.category || ''} ${t.description || ''}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Tool', title: t.name, detail: `${t.category || 'Tool'}${t.description ? ` — ${t.description}` : ''}`, cmd: 'tools' });
          }
        });
        liveArticles.forEach(a => {
          const tagsStr = Array.isArray(a.tags) ? a.tags.join(' ') : '';
          if (`${a.title} ${a.category || ''} ${a.excerpt || ''} ${tagsStr}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Article', title: a.title, detail: a.excerpt || a.category || '', cmd: 'articles' });
          }
        });
        liveExperiences.forEach(e => {
          if (`${e.role} ${e.company} ${e.description || ''} ${e.location || ''}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Experience', title: `${e.role} @ ${e.company}`, detail: e.description || '', cmd: 'experience' });
          }
        });
        liveEducation.forEach(ed => {
          if (`${ed.degree} ${ed.fieldOfStudy || ''} ${ed.institution}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Education', title: ed.degree, detail: ed.institution, cmd: 'education' });
          }
        });
        liveCertificates.forEach((c: any) => {
          const name = c.name || c.title || '';
          const issuer = c.issuingOrganization || c.issuer || '';
          if (`${name} ${issuer}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Certificate', title: name, detail: issuer, cmd: 'certificates' });
          }
        });
        liveAchievements.forEach((a: any) => {
          if (`${a.title} ${a.organization || ''} ${a.description || ''} ${a.shortDescription || ''}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Achievement', title: a.title, detail: a.organization || a.shortDescription || '', cmd: 'achievements' });
          }
        });
        liveCodingProfiles.forEach((c: any) => {
          if (`${c.displayName || ''} ${c.platformType || ''} ${c.username || ''}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Coding', title: c.displayName || c.platformType, detail: `@${c.username || ''}`, cmd: 'coding' });
          }
        });
        liveTestimonials.forEach((t: any) => {
          if (`${t.name} ${t.role || ''} ${t.company || ''} ${t.testimonialText || ''}`.toLowerCase().includes(kw)) {
            matches.push({ section: 'Testimonial', title: `${t.name} (${t.company || t.role || ''})`, detail: t.testimonialText || '', cmd: 'testimonials' });
          }
        });

        badgeText = `${matches.length} MATCHES`;
        outputNode = matches.length === 0 ? (
          <p className="text-amber-300 text-xs font-mono">
            No live records matched &apos;{keyword}&apos;. Try <span className="text-emerald-300 font-bold">sync</span> if you just added it, or run <span className="text-cyan-300 font-bold">sections</span>.
          </p>
        ) : (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Live Search Results for &quot;{keyword}&quot; ({matches.length}):
            </p>
            <div className="space-y-1.5">
              {matches.map((m, i) => (
                <button
                  key={`${m.section}-${i}`}
                  type="button"
                  onClick={() => {
                    if (m.project) {
                      jumpToProject(m.project);
                    } else {
                      handleCommandExecution(m.cmd);
                    }
                  }}
                  className="w-full text-left bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/40 p-2 rounded-xl transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-cyan-300 font-bold flex items-center gap-1.5">
                      <span>{m.title}</span>
                      {m.project && <ArrowUpRight className="w-3 h-3 text-emerald-400 shrink-0" />}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {m.project ? 'Open Project ↗' : m.section}
                    </span>
                  </div>
                  {m.detail && <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{m.detail}</p>}
                </button>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'state':
      case 'status': {
        badgeText = 'STATE SNAPSHOT';
        const featuredCount = liveProjects.filter(p => p.isFeatured).length;
        const currentUrlPath = currentRoute || (typeof window !== 'undefined' ? window.location.pathname : '/');
        outputNode = (
          <div className="space-y-2.5 text-xs font-mono py-1">
            <div className="bg-slate-900/80 border border-emerald-500/30 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                  Live Portfolio State Store (Synced {lastSyncedAt})
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Mutations: {mutationCount}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-slate-500 block text-[10px]">OWNER IDENTITY</span>
                  <span className="text-slate-100 font-bold">{liveProfile?.fullName || 'Chandru Mohan'}</span>
                </div>
                <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-slate-500 block text-[10px]">ACTIVE ROUTE</span>
                  <span className="text-cyan-300 font-bold">{currentUrlPath}</span>
                </div>
                <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-slate-500 block text-[10px]">PROJECTS &amp; ARTICLES</span>
                  <span className="text-slate-100 font-bold">{liveProjects.length} Proj ({featuredCount}★) • {liveArticles.length} Art</span>
                </div>
                <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-slate-500 block text-[10px]">SKILLS &amp; TOOLS</span>
                  <span className="text-emerald-300 font-bold">{liveSkills.length} Skills • {liveTools.length} Tools</span>
                </div>
                <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-slate-500 block text-[10px]">CAREER &amp; CREDENTIALS</span>
                  <span className="text-amber-300 font-bold">{liveExperiences.length} Exp • {liveEducation.length} Edu • {liveCertificates.length} Cert</span>
                </div>
                <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                  <span className="text-slate-500 block text-[10px]">AWARDS &amp; REVIEWS</span>
                  <span className="text-cyan-300 font-bold">{liveAchievements.length} Ach • {liveTestimonials.length} Rev • {liveCodingProfiles.length} Code</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-slate-400">Quick Run:</span>
                {['sections', 'projects', 'tools', 'articles', 'sync', 'theme cyan'].map(q => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleCommandExecution(q)}
                    className="px-2 py-0.5 rounded bg-slate-950 hover:bg-emerald-500/20 border border-slate-800 hover:border-emerald-500/40 text-cyan-300 text-[10px] transition cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
        break;
      }

      case 'theme': {
        const requestedTheme = (subCmd.replace('--', '') || 'emerald').toLowerCase();
        const preset = THEME_PRESETS[requestedTheme];
        if (!preset) {
          outputNode = (
            <div className="space-y-1.5 text-xs font-mono">
              <p className="text-amber-300">
                Usage: <span className="text-white font-bold">theme &lt;emerald|cyan|violet|amber|rose&gt;</span>
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {Object.keys(THEME_PRESETS).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleCommandExecution(`theme ${t}`)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-emerald-300 font-bold cursor-pointer"
                  >
                    theme {t}
                  </button>
                ))}
              </div>
            </div>
          );
          break;
        }

        setActiveThemeName(requestedTheme);
        setMutationCount(c => c + 1);
        document.documentElement.style.setProperty('--theme-primary', preset.primary);
        document.documentElement.style.setProperty('--theme-secondary', preset.secondary);

        dispatchPortfolioMutation({
          type: 'SET_THEME',
          payload: {
            primaryColor: preset.primary,
            secondaryColor: preset.secondary,
            name: requestedTheme
          }
        });

        const token = getAuthToken();
        if (token) {
          fetch('/api/theme', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              primaryColor: preset.primary,
              secondaryColor: preset.secondary
            })
          }).then(() => notifyCmsUpdate()).catch(() => {});
        }

        badgeText = 'STATE MUTATED';
        outputNode = (
          <div className="flex items-center gap-2.5 text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
              style={{ backgroundColor: preset.primary, boxShadow: `0 0 12px ${preset.primary}` }}
            />
            <div>
              <p className="text-emerald-400 font-bold">
                ✓ Portfolio Theme State Updated → {preset.label}
              </p>
              <p className="text-[11px] text-slate-400">
                Applied live CSS custom properties (<code className="text-cyan-300">--theme-primary: {preset.primary}</code>) across active viewport components.
              </p>
            </div>
          </div>
        );
        break;
      }

      case 'badge': {
        const badgeTextValue = subCmd === 'set' ? restArgs.trim() : parts.slice(1).join(' ').trim();
        if (!badgeTextValue) {
          outputNode = (
            <p className="text-amber-300 text-xs font-mono">
              Usage: <span className="text-white font-bold">badge set &lt;NEW HERO BADGE&gt;</span> (e.g. <code className="text-emerald-300">badge set PRINCIPAL CLOUD ARCHITECT</code>)
            </p>
          );
          break;
        }
        const finalBadge = badgeTextValue === 'reset' ? 'SENIOR CLOUD ARCHITECT' : badgeTextValue.toUpperCase();
        setLiveProfile((prev: any) => ({ ...prev, heroBadge: finalBadge }));
        setMutationCount(c => c + 1);

        dispatchPortfolioMutation({
          type: 'SET_HERO_BADGE',
          payload: { heroBadge: finalBadge }
        });

        const token = getAuthToken();
        if (token) {
          fetch('/api/profile', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              ...liveProfile,
              fullName: 'Chandru Mohan',
              email: 'chandrumohan550@gmail.com',
              heroBadge: finalBadge
            })
          }).then(() => notifyCmsUpdate()).catch(() => {});
        }

        badgeText = 'STATE MUTATED';
        outputNode = (
          <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl space-y-1">
            <p className="text-emerald-400 font-bold">
              ✓ Hero Badge State Updated → <span className="text-cyan-300">[{finalBadge}]</span>
            </p>
            <p className="text-[11px] text-slate-400">
              Live Hero section badge mutated for Chandru Mohan.
            </p>
          </div>
        );
        break;
      }

      case 'availability': {
        const rawStatus = (subCmd || 'online').toLowerCase();
        const statusMap: Record<string, string> = {
          online: 'Online',
          available: 'Available for Work',
          open: 'Open to Opportunities',
          busy: 'In Deep Architecture Sprint'
        };
        const nextStatus = statusMap[rawStatus] || parts.slice(1).join(' ') || 'Online';
        setLiveProfile((prev: any) => ({ ...prev, availabilityStatus: nextStatus }));
        setMutationCount(c => c + 1);

        dispatchPortfolioMutation({
          type: 'SET_AVAILABILITY',
          payload: { availabilityStatus: nextStatus }
        });

        badgeText = 'STATE MUTATED';
        outputNode = (
          <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl">
            <p className="text-emerald-400 font-bold">
              ✓ Candidate Availability State → <span className="text-cyan-300">{nextStatus}</span>
            </p>
          </div>
        );
        break;
      }

      case 'project': {
        if (subCmd === 'open' || subCmd === 'goto' || subCmd === 'launch') {
          const targetQuery = restArgs.trim().toLowerCase();
          const targetProject = liveProjects.find(
            (p, idx) =>
              String(p.id) === targetQuery ||
              (p.slug || '').toLowerCase() === targetQuery ||
              String(idx + 1) === targetQuery ||
              p.title.toLowerCase().includes(targetQuery)
          );
          if (!targetQuery || !targetProject) {
            outputNode = (
              <p className="text-amber-300 text-xs font-mono">
                Usage: <span className="text-white font-bold">project open &lt;id or name&gt;</span>. Run <span className="text-emerald-300 font-bold">projects</span> to see all {liveProjects.length} live projects.
              </p>
            );
            break;
          }
          setInputVal('');
          jumpToProject(targetProject);
          return;
        }
        if (subCmd === 'show' || subCmd === 'info' || subCmd === 'view') {
          const targetQuery = restArgs.trim().toLowerCase();
          const targetProject = liveProjects.find(
            (p, idx) =>
              String(p.id) === targetQuery ||
              (p.slug || '').toLowerCase() === targetQuery ||
              String(idx + 1) === targetQuery ||
              p.title.toLowerCase().includes(targetQuery)
          );
          if (!targetQuery || !targetProject) {
            outputNode = (
              <p className="text-amber-300 text-xs font-mono">
                Usage: <span className="text-white font-bold">project show &lt;id or name&gt;</span>. Run <span className="text-emerald-300 font-bold">projects</span> to see all {liveProjects.length} projects.
              </p>
            );
            break;
          }
          const techTags = Array.isArray(targetProject.skills) ? targetProject.skills : [];
          badgeText = 'PROJECT DETAIL';
          outputNode = (
            <div className="bg-slate-900/80 border border-emerald-500/30 p-3 rounded-xl space-y-2 text-xs font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-cyan-300 font-bold text-sm">{targetProject.title}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {targetProject.category || 'Production'}{targetProject.status ? ` • ${targetProject.status}` : ''}
                </span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">{targetProject.description}</p>
              {techTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {techTags.map((sk, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-emerald-300">
                      {sk}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => jumpToProject(targetProject)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer transition"
                >
                  <span>Open Project Modal</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
                {targetProject.liveUrl && (
                  <a href={targetProject.liveUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline font-bold">
                    Live Demo ↗
                  </a>
                )}
                {targetProject.githubUrl && (
                  <a href={targetProject.githubUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline font-bold">
                    GitHub Source ↗
                  </a>
                )}
              </div>
            </div>
          );
          break;
        }
        if (subCmd === 'feature' || subCmd === 'unfeature' || subCmd === 'toggle') {
          const targetQuery = restArgs.trim().toLowerCase();
          if (!targetQuery) {
            outputNode = (
              <p className="text-amber-300 text-xs font-mono">
                Usage: <span className="text-white font-bold">project feature &lt;project-id or title keyword&gt;</span> (e.g. <code className="text-emerald-300">project feature 1</code>)
              </p>
            );
            break;
          }

          const targetProject = liveProjects.find(
            (p, idx) =>
              String(p.id) === targetQuery ||
              String(idx + 1) === targetQuery ||
              p.title.toLowerCase().includes(targetQuery)
          );

          if (!targetProject) {
            outputNode = (
              <p className="text-rose-400 text-xs font-mono">
                Project matching &apos;{restArgs}&apos; not found. Run <span className="text-emerald-300 font-bold">projects</span> to list IDs.
              </p>
            );
            break;
          }

          const nextFeatured =
            subCmd === 'feature'
              ? true
              : subCmd === 'unfeature'
              ? false
              : !targetProject.isFeatured;

          const updatedProjects = liveProjects.map(p =>
            p.id === targetProject.id ? { ...p, isFeatured: nextFeatured } : p
          );
          setLiveProjects(updatedProjects);
          setMutationCount(c => c + 1);

          dispatchPortfolioMutation({
            type: 'TOGGLE_PROJECT_FEATURED',
            payload: { projectId: targetProject.id, isFeatured: nextFeatured }
          });

          const token = getAuthToken();
          if (token) {
            fetch(`/api/projects/${targetProject.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ ...targetProject, isFeatured: nextFeatured })
            }).then(() => notifyCmsUpdate()).catch(() => {});
          }

          badgeText = 'STATE MUTATED';
          outputNode = (
            <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl space-y-1">
              <p className="text-emerald-400 font-bold">
                ✓ Project [{targetProject.title}] → isFeatured: <span className="text-cyan-300">{String(nextFeatured)}</span>
              </p>
              <p className="text-[11px] text-slate-400">
                Portfolio project showcase state synchronized.
              </p>
            </div>
          );
          break;
        }
        outputNode = (
          <p className="text-amber-300 text-xs font-mono">
            Try <span className="text-emerald-300 font-bold">project show 1</span>, <span className="text-emerald-300 font-bold">project feature 1</span>, or <span className="text-emerald-300 font-bold">projects</span>.
          </p>
        );
        break;
      }

      case 'skill': {
        if (subCmd === 'boost' || subCmd === 'set') {
          const skillArgs = parts.slice(2);
          if (skillArgs.length === 0) {
            outputNode = (
              <p className="text-amber-300 text-xs font-mono">
                Usage: <span className="text-white font-bold">skill boost &lt;skill-name&gt; [proficiency]</span> (e.g. <code className="text-emerald-300">skill boost Java 99</code>)
              </p>
            );
            break;
          }
          const lastArgNum = Number(skillArgs[skillArgs.length - 1]);
          const hasExplicitNum = !Number.isNaN(lastArgNum) && skillArgs.length > 1;
          const skillNameQuery = (hasExplicitNum ? skillArgs.slice(0, -1).join(' ') : skillArgs.join(' ')).toLowerCase();

          const matchedSkill = liveSkills.find(s => s.name.toLowerCase().includes(skillNameQuery));
          if (!matchedSkill) {
            outputNode = (
              <p className="text-rose-400 text-xs font-mono">
                Skill matching &apos;{skillNameQuery}&apos; not found. Run <span className="text-emerald-300 font-bold">skills</span> to inspect available skills.
              </p>
            );
            break;
          }

          const newProficiency = hasExplicitNum
            ? Math.max(10, Math.min(100, lastArgNum))
            : Math.min(100, (matchedSkill.proficiency || 90) + 5);

          setLiveSkills(prev =>
            prev.map(s => (s.id === matchedSkill.id ? { ...s, proficiency: newProficiency } : s))
          );
          setMutationCount(c => c + 1);

          dispatchPortfolioMutation({
            type: 'BOOST_SKILL',
            payload: { skillId: matchedSkill.id, name: matchedSkill.name, proficiency: newProficiency }
          });

          const token = getAuthToken();
          if (token) {
            fetch(`/api/skills/${matchedSkill.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ ...matchedSkill, proficiency: newProficiency })
            }).then(() => notifyCmsUpdate()).catch(() => {});
          }

          badgeText = 'STATE MUTATED';
          outputNode = (
            <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl">
              <p className="text-emerald-400 font-bold">
                ✓ Skill Proficiency Mutated: <span className="text-cyan-300">{matchedSkill.name}</span> → <span className="text-amber-300">{newProficiency}%</span>
              </p>
            </div>
          );
          break;
        }
        outputNode = (
          <p className="text-amber-300 text-xs font-mono">
            Try <span className="text-emerald-300 font-bold">skill boost Java 99</span> or <span className="text-emerald-300 font-bold">skills</span>.
          </p>
        );
        break;
      }

      case 'metric': {
        if (subCmd === 'set') {
          const targetIdxOrName = parts[2];
          const newValue = parts.slice(3).join(' ');
          if (!targetIdxOrName || !newValue) {
            outputNode = (
              <p className="text-amber-300 text-xs font-mono">
                Usage: <span className="text-white font-bold">metric set &lt;1..{liveMetrics.length}&gt; &lt;new-value&gt;</span> (e.g. <code className="text-emerald-300">metric set 1 24.8k+ RPS</code>)
              </p>
            );
            break;
          }
          const idx = Number(targetIdxOrName) - 1;
          const targetMetric =
            !Number.isNaN(idx) && liveMetrics[idx]
              ? liveMetrics[idx]
              : liveMetrics.find(m => m.title.toLowerCase().includes(targetIdxOrName.toLowerCase()));

          if (!targetMetric) {
            outputNode = (
              <p className="text-rose-400 text-xs font-mono">
                Metric not found. Run <span className="text-emerald-300 font-bold">metrics</span> to view indices.
              </p>
            );
            break;
          }

          setLiveMetrics(prev =>
            prev.map(m => (m.id === targetMetric.id ? { ...m, value: newValue } : m))
          );
          setMutationCount(c => c + 1);

          dispatchPortfolioMutation({
            type: 'SET_METRIC',
            payload: { metricId: targetMetric.id, value: newValue }
          });

          badgeText = 'STATE MUTATED';
          outputNode = (
            <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl">
              <p className="text-emerald-400 font-bold">
                ✓ Metric [{targetMetric.title}] Updated → <span className="text-cyan-300">{newValue}</span>
              </p>
            </div>
          );
          break;
        }
        outputNode = (
          <p className="text-amber-300 text-xs font-mono">
            Usage: <span className="text-emerald-300 font-bold">metric set 1 25k+ RPS</span> or <span className="text-emerald-300 font-bold">metrics</span>.
          </p>
        );
        break;
      }

      case '3d': {
        const next3D = subCmd === 'off' ? false : subCmd === 'on' ? true : !is3DCoreEnabled;
        setIs3DCoreEnabled(next3D);
        setMutationCount(c => c + 1);
        dispatchPortfolioMutation({
          type: 'TOGGLE_3D_CORE',
          payload: { enabled: next3D }
        });
        badgeText = '3D ENGINE';
        outputNode = (
          <div className="text-xs font-mono bg-slate-900/80 border border-emerald-500/30 px-3 py-2 rounded-xl">
            <p className="text-emerald-400 font-bold">
              ✓ 3D Cyber-Core Engine → <span className="text-cyan-300">{next3D ? 'ONLINE (60FPS WebGL)' : 'PAUSED (Low-Power Mode)'}</span>
            </p>
          </div>
        );
        break;
      }

      case 'pulse':
      case 'telemetry': {
        setMutationCount(c => c + 1);
        dispatchPortfolioMutation({
          type: 'PULSE_TELEMETRY',
          payload: { timestamp: Date.now() }
        });
        fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'cli_telemetry_pulse' })
        }).catch(() => {});

        const simulatedRps = (16400 + Math.floor(Math.random() * 3200)).toLocaleString();
        const simulatedLatency = (0.72 + Math.random() * 0.35).toFixed(2);
        badgeText = 'TELEMETRY PULSE';
        outputNode = (
          <div className="text-xs font-mono bg-slate-900/80 border border-cyan-500/30 px-3 py-2.5 rounded-xl space-y-1">
            <p className="text-cyan-300 font-bold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>⚡ Cluster Telemetry Pulse Dispatched [ap-south-1 • Spring Boot 3.4]</span>
            </p>
            <p className="text-[11px] text-slate-300">
              Throughput: <span className="text-emerald-400 font-bold">{simulatedRps} RPS</span> • P99 Latency: <span className="text-emerald-400 font-bold">{simulatedLatency}ms</span> • Analytics Counter Incremented
            </p>
          </div>
        );
        break;
      }

      case 'goto':
      case 'nav':
      case 'cd': {
        const target = (subCmd || 'home').replace(/^\/+/, '').toLowerCase();
        badgeText = 'NAVIGATION';
        if (['admin', 'dashboard', 'cms'].includes(target)) {
          if (onNavigate) {
            onNavigate('/admin/dashboard');
          } else {
            dispatchPortfolioMutation({ type: 'OPEN_CMS' });
          }
          outputNode = (
            <p className="text-emerald-400 text-xs font-mono font-bold">
              ✓ Switching viewport to Interactive CMS Dashboard...
            </p>
          );
          break;
        }
        if (['explorer', 'schema'].includes(target)) {
          if (onNavigate) {
            onNavigate(target);
          } else {
            dispatchPortfolioMutation({ type: 'NAVIGATE_ROUTE', payload: { target } });
          }
          outputNode = (
            <p className="text-emerald-400 text-xs font-mono font-bold">
              ✓ Navigating to Architecture [{target.toUpperCase()}] module...
            </p>
          );
          break;
        }
        if (['portfolio', 'root', '~'].includes(target)) {
          if (onNavigate) onNavigate('/');
          outputNode = (
            <p className="text-emerald-400 text-xs font-mono font-bold">
              ✓ Navigating to Public Portfolio Home (/)...
            </p>
          );
          break;
        }

        // Scroll to section on portfolio page
        if (onNavigate && window.location.pathname.startsWith('/admin')) {
          onNavigate('/');
        }
        setTimeout(() => {
          dispatchPortfolioMutation({
            type: 'SCROLL_SECTION',
            payload: { section: target }
          });
          const el = document.getElementById(target);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          } else if (target === 'home' || target === 'top') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 80);

        outputNode = (
          <p className="text-emerald-400 text-xs font-mono font-bold">
            ✓ Smooth-scrolling viewport to section <span className="text-cyan-300">#{target}</span>
          </p>
        );
        break;
      }

      case 'reset': {
        setActiveThemeName('emerald');
        setActiveFilter('All');
        setIs3DCoreEnabled(true);
        document.documentElement.style.setProperty('--theme-primary', '#10b981');
        document.documentElement.style.setProperty('--theme-secondary', '#06b6d4');
        dispatchPortfolioMutation({ type: 'RESET_STATE' });
        badgeText = 'STATE RESET';
        outputNode = (
          <p className="text-emerald-400 text-xs font-mono font-bold">
            ✓ Portfolio UI state restored to default production baseline (Emerald Cyber Core).
          </p>
        );
        break;
      }

      case 'whoami':
      case 'bio':
      case 'about': {
        const locationLabel = [liveProfile?.location, liveProfile?.country].filter(Boolean).join(', ') || 'Bengaluru, India';
        const availabilityLabel = liveProfile?.availability || liveProfile?.availabilityStatus || liveProfile?.statusBadgeText || liveProfile?.onlineStatus || 'Open to Opportunities';
        outputNode = (
          <div className="space-y-2 text-xs font-mono py-1 text-slate-200">
            <p className="text-emerald-400 font-bold text-sm">
              {liveProfile?.fullName || liveProfile?.heroName || 'Chandru Mohan'}
            </p>
            <p className="text-cyan-300 font-medium">
              {liveProfile?.heroTitle || liveProfile?.title || 'Principal Systems Architect & Full Stack Java Developer'}
            </p>
            <p className="text-slate-300 leading-relaxed max-w-2xl">
              {liveProfile?.heroDescription || liveProfile?.shortBio || liveProfile?.aboutDescription || 'Engineering resilient distributed platforms, high-performance web applications, and database architectures.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-slate-400">
              <span>📍 {locationLabel}</span>
              <span>🟢 {availabilityLabel}</span>
              <span>📧 {liveProfile?.email || 'chandrumohan550@gmail.com'}</span>
              {(liveProfile?.phone || liveProfile?.phoneNumber) && (
                <span>📞 {liveProfile.phone || liveProfile.phoneNumber}</span>
              )}
            </div>
          </div>
        );
        break;
      }

      case 'skills': {
        let filteredSkills = liveSkills;
        if (subCmd === '--backend') {
          filteredSkills = liveSkills.filter(s => (s.category || '').toLowerCase().includes('backend'));
        } else if (subCmd === '--frontend') {
          filteredSkills = liveSkills.filter(s => (s.category || '').toLowerCase().includes('frontend'));
        }

        outputNode = (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Technical Skills Matrix ({filteredSkills.length} live) {subCmd ? `[${subCmd}]` : ''}:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {filteredSkills.map((s, idx) => (
                <span 
                  key={s.id || idx} 
                  className="bg-slate-900/90 border border-slate-700/80 text-emerald-300 px-2.5 py-1 rounded-lg text-xs font-medium"
                >
                  {s.name} {s.proficiency ? <span className="text-cyan-400 text-[10px]">({s.proficiency}%)</span> : ''}
                </span>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'tools': {
        badgeText = `${liveTools.length} TOOLS`;
        outputNode = liveTools.length === 0 ? (
          <p className="text-slate-400 text-xs font-mono">No tools currently listed in the database.</p>
        ) : (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Developer Tools &amp; Ecosystem ({liveTools.length} live):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {liveTools.map((t, idx) => (
                <span
                  key={t.id || idx}
                  className="bg-slate-900/90 border border-slate-700/80 text-cyan-300 px-2.5 py-1 rounded-lg text-xs font-medium"
                >
                  {t.name} {t.category ? <span className="text-slate-400 text-[10px]">[{t.category}]</span> : ''}
                </span>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'articles':
      case 'blog':
      case 'blogs': {
        const visibleArticles = liveArticles.filter(a => a.isPublished !== false);
        badgeText = `${visibleArticles.length} ARTICLES`;
        outputNode = visibleArticles.length === 0 ? (
          <p className="text-slate-400 text-xs font-mono">No published articles yet.</p>
        ) : (
          <div className="space-y-2.5 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Published Technical Articles ({visibleArticles.length} live):
            </p>
            <div className="space-y-2">
              {visibleArticles.map((a, idx) => (
                <div key={a.id || idx} className="bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-cyan-300 font-bold">#{idx + 1} {a.title}</span>
                    <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded shrink-0">
                      {a.category || 'Engineering'}{a.readTimeMinutes ? ` • ${a.readTimeMinutes}m` : ''}
                    </span>
                  </div>
                  {a.excerpt && <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">{a.excerpt}</p>}
                </div>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'certificates':
      case 'certs': {
        badgeText = `${liveCertificates.length} CERTS`;
        outputNode = liveCertificates.length === 0 ? (
          <p className="text-slate-400 text-xs font-mono">No certifications currently listed.</p>
        ) : (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Verified Certifications ({liveCertificates.length} live):
            </p>
            <div className="space-y-2">
              {liveCertificates.map((c: any, idx) => (
                <div key={c.id || idx} className="bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-cyan-300 font-bold">{c.name || c.title}</span>
                    {c.issueDate && <span className="text-[10px] text-slate-400">{c.issueDate}</span>}
                  </div>
                  <p className="text-[11px] text-emerald-400/90 mt-0.5">{c.issuingOrganization || c.issuer || c.organization}</p>
                  {c.credentialUrl && (
                    <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-cyan-400 hover:underline mt-1 inline-block">
                      Verify Credential ↗
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'achievements':
      case 'awards': {
        badgeText = `${liveAchievements.length} HONORS`;
        outputNode = liveAchievements.length === 0 ? (
          <p className="text-slate-400 text-xs font-mono">No achievements currently listed.</p>
        ) : (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Honors &amp; Achievements ({liveAchievements.length} live):
            </p>
            <div className="space-y-2">
              {liveAchievements.map((a: any, idx) => (
                <div key={a.id || idx} className="bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-cyan-300 font-bold">{a.title}</span>
                    {(a.achievementDate || a.year) && <span className="text-[10px] text-amber-300">{a.achievementDate || a.year}</span>}
                  </div>
                  {a.organization && <p className="text-[11px] text-emerald-400/90">{a.organization}</p>}
                  {(a.shortDescription || a.description) && (
                    <p className="text-[11px] text-slate-400 mt-1">{a.shortDescription || a.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'coding':
      case 'coding-profiles': {
        const profileCodingLinks = [
          liveProfile?.githubUrl ? { name: 'GitHub', url: liveProfile.githubUrl } : null,
          liveProfile?.leetcodeUrl ? { name: 'LeetCode', url: liveProfile.leetcodeUrl } : null,
          liveProfile?.hackerrankUrl ? { name: 'HackerRank', url: liveProfile.hackerrankUrl } : null,
          liveProfile?.codechefUrl ? { name: 'CodeChef', url: liveProfile.codechefUrl } : null,
          liveProfile?.codeforcesUrl ? { name: 'Codeforces', url: liveProfile.codeforcesUrl } : null,
        ].filter(Boolean) as Array<{ name: string; url: string }>;

        badgeText = 'CODING PROFILES';
        outputNode = (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Competitive Coding &amp; Developer Profiles:
            </p>
            {liveCodingProfiles.length > 0 && (
              <div className="space-y-1.5">
                {liveCodingProfiles.map((cp: any, idx) => (
                  <div key={cp.id || idx} className="bg-slate-900/60 border border-slate-800 p-2 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <span className="text-cyan-300 font-bold">{cp.displayName || cp.platformType}</span>
                      {cp.username && <span className="text-slate-400 ml-2 text-[11px]">@{cp.username}</span>}
                    </div>
                    {cp.profileUrl && (
                      <a href={cp.profileUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline text-[11px]">
                        Open ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
            {profileCodingLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {profileCodingLinks.map((lnk) => (
                  <a
                    key={lnk.name}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 hover:border-emerald-400 text-[11px]"
                  >
                    {lnk.name} ↗
                  </a>
                ))}
              </div>
            )}
          </div>
        );
        break;
      }

      case 'testimonials':
      case 'reviews': {
        badgeText = `${liveTestimonials.length} REVIEWS`;
        outputNode = liveTestimonials.length === 0 ? (
          <p className="text-slate-400 text-xs font-mono">No public testimonials listed right now.</p>
        ) : (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Client &amp; Peer Testimonials ({liveTestimonials.length} live):
            </p>
            <div className="space-y-2">
              {liveTestimonials.map((t: any, idx) => (
                <div key={t.id || idx} className="bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-cyan-300 font-bold">{t.name}</span>
                    <span className="text-[10px] text-amber-300">{'★'.repeat(Math.max(1, Math.min(5, Number(t.rating) || 5)))}</span>
                  </div>
                  <p className="text-[10px] text-emerald-400/80">{[t.role, t.company].filter(Boolean).join(' @ ')}</p>
                  <p className="text-[11px] text-slate-300 mt-1 italic">&quot;{t.testimonialText}&quot;</p>
                </div>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'resume':
      case 'cv': {
        const resumeHref = liveResume?.fileUrl || liveProfile?.resumeUrl;
        badgeText = 'RESUME';
        outputNode = (
          <div className="bg-slate-900/70 border border-emerald-500/30 p-3 rounded-xl space-y-2 text-xs font-mono">
            <p className="text-emerald-400 font-bold">
              {liveResume?.title || `${liveProfile?.fullName || 'Chandru Mohan'} — Resume`}
              {liveResume?.version ? <span className="text-cyan-300 ml-2">({liveResume.version})</span> : null}
            </p>
            {liveResume?.description && <p className="text-slate-300 text-[11px]">{liveResume.description}</p>}
            {liveResume?.fileName && <p className="text-slate-400 text-[10px]">File: {liveResume.fileName}</p>}
            {resumeHref && (
              <a
                href={resumeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]"
              >
                Open / Download Active Resume ↗
              </a>
            )}
          </div>
        );
        break;
      }

      case 'socials':
      case 'links': {
        badgeText = `${liveSocialLinks.length} LINKS`;
        outputNode = (
          <div className="space-y-1.5 text-xs font-mono py-1 text-slate-300">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">Live Social &amp; Profile Links:</p>
            {liveSocialLinks.filter(s => s.isVisible !== false).map((s, idx) => (
              <p key={s.id || idx}>
                • <span className="text-slate-200 font-bold">{s.platform}:</span>{' '}
                <a href={s.profileUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">
                  {s.profileUrl}
                </a>
              </p>
            ))}
          </div>
        );
        break;
      }

      case 'projects': {
        if (subCmd === '--filter' && restArgs) {
          const category = restArgs.trim();
          setActiveFilter(category);
          setMutationCount(c => c + 1);
          dispatchPortfolioMutation({
            type: 'FILTER_PROJECTS',
            payload: { category }
          });
          badgeText = 'STATE MUTATED';
          outputNode = (
            <p className="text-emerald-400 text-xs font-mono font-bold">
              ✓ Live Portfolio Projects filtered by category → <span className="text-cyan-300">[{category}]</span>
            </p>
          );
          break;
        }

        if (subCmd === '--view' && restArgs) {
          const mode = restArgs.trim().toLowerCase() === 'grid' ? 'grid' : 'showcase';
          setMutationCount(c => c + 1);
          dispatchPortfolioMutation({
            type: 'SET_PROJECT_VIEW',
            payload: { mode }
          });
          badgeText = 'STATE MUTATED';
          outputNode = (
            <p className="text-emerald-400 text-xs font-mono font-bold">
              ✓ Portfolio Projects display mode switched to → <span className="text-cyan-300 uppercase">[{mode}]</span>
            </p>
          );
          break;
        }

        const displayProjects = subCmd === '--featured' 
          ? liveProjects.filter(p => p.isFeatured) 
          : liveProjects;

        outputNode = (
          <div className="space-y-3 text-xs font-mono py-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                Engineering Projects Directory ({displayProjects.length} live • Filter: {activeFilter}):
              </p>
              <span className="text-[10px] text-slate-400">
                Try: <code className="text-amber-300">project show 1</code> or <code className="text-amber-300">project feature 1</code>
              </span>
            </div>
            <div className="space-y-2">
              {displayProjects.map((p, idx) => (
                <div key={p.id} className="bg-slate-900/60 border border-slate-800 hover:border-emerald-500/35 p-2.5 rounded-xl transition">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => jumpToProject(p)}
                      className="text-cyan-300 hover:text-emerald-300 font-bold text-xs text-left cursor-pointer transition inline-flex items-center gap-1.5"
                    >
                      <span>#{idx + 1} {p.title} {p.isFeatured ? <span className="text-amber-300 text-[10px]">★ Featured</span> : ''}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => jumpToProject(p)}
                        className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold cursor-pointer transition"
                      >
                        Open ↗
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCommandExecution(`project show ${p.id}`)}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer transition"
                      >
                        Details
                      </button>
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded font-mono">
                        {p.category || 'Production'}
                      </span>
                    </div>
                  </div>
                  <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">{p.description}</p>
                  {Array.isArray(p.skills) && p.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {p.skills.map((sk, sIdx) => (
                        <span key={sIdx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-emerald-300/90">
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
        break;
      }

      case 'experience':
        outputNode = (
          <div className="space-y-2.5 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Professional Experience Timeline ({liveExperiences.length} live):
            </p>
            <div className="space-y-2">
              {[...liveExperiences].sort(compareExperiencesChronologically).map((exp) => (
                <div key={exp.id} className="border-l-2 border-emerald-500/50 pl-3 py-1">
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="font-bold text-cyan-300">{exp.role}</span>
                    <span className="text-[10px] text-slate-500">
                      {exp.startDate} - {isExperienceCurrent(exp) ? 'Present' : (exp.endDate || 'Completed')}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-400/80 font-medium">{exp.company}{exp.location ? ` • ${exp.location}` : ''}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{exp.description}</p>
                </div>
              ))}
            </div>
          </div>
        );
        break;

      case 'education':
        outputNode = (
          <div className="space-y-2 text-xs font-mono py-1">
            <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              Education Milestones ({liveEducation.length} live):
            </p>
            <div className="space-y-2">
              {liveEducation.map((edu) => (
                <div key={edu.id} className="bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                  <span className="text-cyan-300 font-bold">{edu.degree}{edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ''}</span>
                  <p className="text-[11px] text-slate-300">{edu.institution}</p>
                  <p className="text-[10px] text-emerald-400/80 mt-0.5">
                    Timeline: {edu.startDate ? `${edu.startDate} - ${edu.isCurrent ? 'Present' : edu.endDate}` : edu.endDate}
                    {edu.grade ? ` • Grade: ${edu.grade}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
        break;

      case 'contact':
      case 'email': {
        const liveEmail = liveProfile?.email || 'chandrumohan550@gmail.com';
        const livePhone = liveProfile?.phone || liveProfile?.phoneNumber || '+91 9655384140';
        const liveGithub = liveProfile?.githubUrl || 'https://github.com/Chandru9842';
        const liveLinkedin = liveProfile?.linkedinUrl || 'https://www.linkedin.com/in/chandru9842/';
        if (subCmd === '--send' || subCmd === 'send' || subCmd === liveEmail.toLowerCase()) {
          outputNode = <TerminalHireForm onClose={onClose} />;
          break;
        }
        outputNode = (
          <div className="space-y-2.5 text-xs font-mono py-1 text-slate-300">
            <p className="text-emerald-400 font-bold text-[11px] uppercase tracking-wider">Direct Coordinates (Live):</p>
            <p>• Email: <a href={`mailto:${liveEmail}`} className="text-cyan-300 hover:underline">{liveEmail}</a></p>
            <p>• Phone / WhatsApp: <span className="text-slate-100">{livePhone}</span></p>
            <p>• Location: <span className="text-slate-100">{[liveProfile?.location, liveProfile?.country].filter(Boolean).join(', ') || 'Bengaluru, India'}</span></p>
            <p>• GitHub: <a href={liveGithub} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">{liveGithub}</a></p>
            <p>• LinkedIn: <a href={liveLinkedin} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline">{liveLinkedin}</a></p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => handleCommandExecution('sudo hire chandru')}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-400" />
                <span>🚀 Launch Direct Email Dispatcher ({liveEmail})</span>
              </button>
            </div>
          </div>
        );
        break;
      }

      case 'mail':
      case 'send':
      case 'hire':
        outputNode = <TerminalHireForm onClose={onClose} />;
        break;

      case 'metrics':
      case 'stats':
        outputNode = (
          <div className="space-y-2 text-xs font-mono py-1">
            <div className="flex items-center justify-between">
              <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">Live Portfolio Metrics ({liveMetrics.length}):</p>
              <span className="text-[10px] text-slate-400">Mutate via: <code className="text-amber-300">metric set 1 24k+ RPS</code></span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {liveMetrics.map((m, idx) => (
                <div key={m.id} className="bg-slate-900/70 border border-slate-800 p-2 rounded-xl text-center">
                  <p className="text-base font-extrabold text-emerald-400">{m.value}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">#{idx + 1} {m.title}</p>
                </div>
              ))}
            </div>
          </div>
        );
        break;

      case 'sudo':
        if (trimmed.toLowerCase() === 'sudo hire chandru' || trimmed.toLowerCase() === 'sudo hire' || trimmed.toLowerCase().startsWith('sudo hire') || trimmed.toLowerCase().startsWith('sudo mail') || trimmed.toLowerCase().startsWith('sudo send')) {
          outputNode = <TerminalHireForm onClose={onClose} />;
        } else {
          outputNode = (
            <p className="text-red-400 font-mono text-xs">
              sudo: &apos;{trimmed}&apos; is not authorized. Did you mean <span className="text-emerald-400 font-bold">sudo hire chandru</span>?
            </p>
          );
        }
        break;

      case 'clear':
      case 'cls':
        setHistory([]);
        setInputVal('');
        return;

      case 'exit':
      case 'quit':
        onClose();
        setInputVal('');
        return;

      default: {
        // Check if the user typed a live project title, slug, or tech stack keyword directly
        const queryLower = trimmed.toLowerCase();
        const directProjectMatches = liveProjects.filter((p) => {
          const skillsStr = Array.isArray(p.skills) ? p.skills.join(' ') : '';
          return `${p.title || ''} ${p.slug || ''} ${p.category || ''} ${skillsStr}`
            .toLowerCase()
            .includes(queryLower);
        });

        if (directProjectMatches.length === 1) {
          setInputVal('');
          jumpToProject(directProjectMatches[0]);
          return;
        }

        if (directProjectMatches.length > 1) {
          badgeText = `${directProjectMatches.length} PROJECTS`;
          outputNode = (
            <div className="space-y-2 text-xs font-mono py-1">
              <p className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                Matching Live Projects ({directProjectMatches.length}) — click to open:
              </p>
              <div className="space-y-1.5">
                {directProjectMatches.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => jumpToProject(proj)}
                    className="w-full text-left bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/40 p-2 rounded-xl transition cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-cyan-300 font-bold block truncate">{proj.title}</span>
                      {Array.isArray(proj.skills) && proj.skills.length > 0 && (
                        <span className="text-[10px] text-slate-400 truncate block">
                          {proj.skills.slice(0, 5).join(' · ')}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                      Open ↗
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
          break;
        }

        outputNode = (
          <p className="text-red-400 font-mono text-xs">
            zsh: command not found: <span className="text-slate-200 font-bold">{trimmed}</span>. Type <span className="text-emerald-300 font-bold">projects</span>, <span className="text-cyan-300 font-bold">search &lt;keyword&gt;</span>, or <span className="text-emerald-300 font-bold">help</span>.
          </p>
        );
        break;
      }
    }

    setHistory(prev => [
      ...prev,
      {
        id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        command: trimmed,
        output: outputNode,
        timestamp: new Date().toLocaleTimeString(),
        badge: badgeText
      }
    ]);
    setInputVal('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommandExecution(inputVal);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (pastCommands.length === 0) return;
      const nextIndex = historyIndex === -1 ? pastCommands.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInputVal(pastCommands[nextIndex]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1 && historyIndex < pastCommands.length - 1) {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInputVal(pastCommands[nextIndex]);
      } else {
        setHistoryIndex(-1);
        setInputVal('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const current = inputVal.toLowerCase().trim();
      if (!current) return;
      const match = COMMAND_LIST.find(cmd => cmd.startsWith(current));
      if (match) {
        setInputVal(match);
      }
    }
  };

  const handleCopyLogs = () => {
    const text = history.map(h => `$ ${h.command}\n`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && windowMode === 'minimized' && (
        <motion.div
          key="console-minimized-bar"
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.95 }}
          className="fixed bottom-16 left-4 z-[120] glass-card rounded-2xl px-4 py-2.5 flex items-center gap-3 border border-emerald-500/35 shadow-2xl font-mono text-xs"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span className="text-slate-200 font-bold">Developer Command Console</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Theme: {activeThemeName} • Mutations: {mutationCount}
          </span>
          <button
            type="button"
            onClick={() => setWindowMode('floating')}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold cursor-pointer transition"
          >
            Restore Window
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer transition"
            title="Close Console"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}

      {isOpen && windowMode !== 'minimized' && (
        <div
          key="console-window-wrapper"
          className={
            windowMode === 'maximized'
              ? 'fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-md'
              : 'fixed bottom-16 left-4 sm:left-6 z-[120] pointer-events-none flex items-end justify-start'
          }
        >
          {windowMode === 'maximized' && (
            <div className="absolute inset-0" onClick={onClose} />
          )}

          {/* Floating Draggable Command Console Window */}
          <motion.div
            drag={windowMode === 'floating'}
            dragMomentum={false}
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 24 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto relative z-10 glass-card ${
              windowMode === 'maximized'
                ? 'w-full h-[88vh] max-w-6xl'
                : 'w-[92vw] sm:w-[650px] lg:w-[720px] h-[470px] sm:h-[510px]'
            } rounded-2xl border border-emerald-500/30 shadow-[0_28px_70px_-15px_rgba(2,6,23,0.92),0_0_40px_-10px_rgba(16,185,129,0.22)] flex flex-col overflow-hidden text-slate-100 font-mono`}
          >
            {/* Draggable Console Title Bar */}
            <div className="px-4 py-2.5 bg-slate-900/90 border-b border-white/[0.08] flex items-center justify-between select-none cursor-grab active:cursor-grabbing">
              {/* Window Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-400 transition cursor-pointer"
                  title="Close Console (exit)"
                />
                <button
                  type="button"
                  onClick={() => setWindowMode('minimized')}
                  className="w-3 h-3 rounded-full bg-amber-500 hover:bg-amber-400 transition cursor-pointer"
                  title="Minimize to HUD bar"
                />
                <button
                  type="button"
                  onClick={() => setWindowMode(windowMode === 'maximized' ? 'floating' : 'maximized')}
                  className="w-3 h-3 rounded-full bg-emerald-500 hover:bg-emerald-400 transition cursor-pointer"
                  title="Toggle Floating / Maximized"
                />
              </div>

              {/* Console Title & Live State Badge */}
              <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold truncate">
                <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">Developer Command Console — chandru@state-engine</span>
                {windowMode === 'floating' && (
                  <span className="hidden md:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-slate-800/90 text-slate-400 border border-slate-700/70">
                    <Move className="w-2.5 h-2.5 text-emerald-400" />
                    Drag Window
                  </span>
                )}
              </div>

              {/* Right Action Buttons */}
              <div className="flex items-center gap-1 text-slate-400">
                <button
                  type="button"
                  onClick={handleCopyLogs}
                  className="p-1.5 rounded-lg hover:text-emerald-400 hover:bg-slate-800/80 transition cursor-pointer"
                  title="Copy command history"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setWindowMode('minimized')}
                  className="p-1.5 rounded-lg hover:text-amber-300 hover:bg-slate-800/80 transition cursor-pointer"
                  title="Minimize Console"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setWindowMode(windowMode === 'maximized' ? 'floating' : 'maximized')}
                  className="p-1.5 rounded-lg hover:text-slate-200 hover:bg-slate-800/80 transition cursor-pointer"
                  title={windowMode === 'maximized' ? "Restore Floating Window" : "Maximize Console"}
                >
                  {windowMode === 'maximized' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:text-rose-400 hover:bg-slate-800/80 transition cursor-pointer"
                  title="Close (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Live State Status Strip */}
            <div className="px-4 py-1.5 bg-slate-950/80 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 select-none">
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  STATE CONNECTED
                </span>
                <span>Theme: <strong className="text-cyan-300 uppercase">{activeThemeName}</strong></span>
                <span>Badge: <strong className="text-amber-300">{liveProfile?.heroBadge || 'SENIOR CLOUD ARCHITECT'}</strong></span>
                <span>Projects: <strong className="text-slate-200">{liveProjects.length}</strong></span>
                <span>3D Core: <strong className="text-emerald-300">{is3DCoreEnabled ? 'ACTIVE' : 'PAUSED'}</strong></span>
              </div>
              <span className="text-slate-500 hidden sm:inline">Mutations: {mutationCount}</span>
            </div>

            {/* Console Output Scroll Area */}
            <div 
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('input, textarea, button, a, form, select')) return;
                inputRef.current?.focus();
              }}
              className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs font-mono cursor-text bg-slate-950/60"
            >
              {history.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="text-emerald-400 font-bold">chandru@console</span>
                    <span className="text-slate-600">:</span>
                    <span className="text-cyan-400 font-bold">~</span>
                    <span className="text-slate-500">$</span>
                    <span className="text-slate-100 font-semibold">{item.command}</span>
                    {item.badge && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                        {item.badge}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-600 ml-auto">{item.timestamp}</span>
                  </div>
                  <div className="pl-3 sm:pl-4">{item.output}</div>
                </div>
              ))}

              {/* Instant Live Firestore Project Matches (click to scroll & open modal immediately) */}
              {matchingQuickProjects.length > 0 && (
                <div className="mt-2 p-2 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-emerald-400 font-bold uppercase tracking-wider px-1">
                    <span>Live Projects ({matchingQuickProjects.length} match{matchingQuickProjects.length === 1 ? '' : 'es'})</span>
                    <span className="text-slate-400 normal-case font-normal">Click to jump &amp; open</span>
                  </div>
                  <div className="space-y-1">
                    {matchingQuickProjects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => jumpToProject(proj)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <span className="text-cyan-300 font-bold text-xs block truncate">{proj.title}</span>
                          {Array.isArray(proj.skills) && proj.skills.length > 0 && (
                            <span className="text-[10px] text-slate-400 block truncate">
                              {proj.skills.slice(0, 4).join(' · ')}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold inline-flex items-center gap-1 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Active Command Input Line */}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-emerald-400 font-bold shrink-0">chandru@console</span>
                <span className="text-slate-600 shrink-0">:</span>
                <span className="text-cyan-400 font-bold shrink-0">~</span>
                <span className="text-slate-500 shrink-0">$</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 bg-transparent border-none outline-none text-emerald-300 font-mono text-xs caret-emerald-400"
                  autoFocus
                  placeholder="Type a project name, tech stack, or CLI command ('projects', 'search', 'whoami', 'help')..."
                />
              </div>

              <div ref={terminalEndRef} />
            </div>

            {/* Interactive Quick Command Chips */}
            <div className="px-3.5 py-2 bg-slate-900/80 border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px] text-slate-400 select-none">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="text-[10px] font-bold text-emerald-400 uppercase shrink-0 flex items-center gap-1">
                  <Play className="w-2.5 h-2.5" />
                  Run:
                </span>
                {[
                  'sections',
                  'projects',
                  'skills',
                  'tools',
                  'articles',
                  'experience',
                  'certificates',
                  'achievements',
                  'sync',
                  'sudo hire chandru',
                  'help'
                ].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleCommandExecution(c)}
                    className="hover:text-emerald-300 hover:border-emerald-500/40 transition cursor-pointer text-[10px] font-mono bg-slate-950/90 px-2 py-0.5 rounded-md border border-slate-800 shrink-0"
                  >
                    {c}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-500 shrink-0 hidden md:inline">
                <span className="text-slate-300 font-bold">Ctrl+K</span> Toggle
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
