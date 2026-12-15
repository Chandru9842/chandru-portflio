import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  Layers, Cpu, Database, Award, Briefcase, GraduationCap, 
  Mail, Github, ExternalLink, ShieldAlert, Activity, ChevronRight, 
  Send, Check, MapPin, Calendar, ArrowDown, ArrowUp, Globe, Eye, Users, ShieldCheck,
  Code2, Sparkles, MessageSquare, Terminal, X, ChevronLeft, Video, Play, Film, Pause, LayoutGrid, Gauge, Zap, ArrowRight, RotateCcw,
  Image as ImageIcon, Smartphone, Network, Braces, Cloud, Lock, Settings, Sliders, Palette,
  Download, Phone, FileText, Linkedin, Youtube, Instagram, Facebook, Link, Twitter,
  Menu, XCircle, AlertCircle, Star, Wrench, Search, BookOpen, BookOpenCheck, MessageSquareQuote, Quote, Clock, Share2,
  Volume2, VolumeX, ChevronDown, ChevronUp, Building2, CheckCircle2, Copy, Flame, TrendingUp, SlidersHorizontal, ArrowUpDown, Sun, Moon
} from 'lucide-react';
import DynamicBackground from './DynamicBackground';
import SkillMediaRenderer from './SkillMediaRenderer';
import { lazyWithRetry, prefetchModulesSafely } from '../utils/lazyWithRetry';
const ProjectPerformanceDashboard = lazyWithRetry(() => import('./ProjectPerformanceDashboard'));
const ProjectRechartsMetricsPanel = lazyWithRetry(() => import('./ProjectRechartsMetricsPanel'));
const ArticleMonographCard = lazyWithRetry(() => import('./ArticleMonographCard'));
const CodingProfileSpotlightCard = lazyWithRetry(() => import('./CodingProfileSpotlightCard'));
const SkillsArchitectureShowcase = lazyWithRetry(() => import('./SkillsArchitectureShowcase'));
const ToolsEcosystemWorkbench = lazyWithRetry(() => import('./ToolsEcosystemWorkbench'));
const ExperienceEducationShowcase = lazyWithRetry(() => import('./ExperienceEducationShowcase'));
const CertificationsAchievementsShowcase = lazyWithRetry(() => import('./CertificationsAchievementsShowcase'));
import { AnimatedProfileAvatar } from './AnimatedProfileAvatar';
import AboutHeroSection from './AboutHeroSection';
const ProjectsShowcaseEngine = lazyWithRetry(() => import('./ProjectsShowcaseEngine'));
const ArticlesShowcaseEngine = lazyWithRetry(() => import('./ArticlesShowcaseEngine'));
const LiveCodingProfilesSection = lazyWithRetry(() => import('./LiveCodingProfilesSection'));
const TestimonialsShowcase = lazyWithRetry(() => import('./TestimonialsShowcase'));
const WelcomeOverlay = lazyWithRetry(() => import('./WelcomeOverlay'));
const ProjectFullCaseStudyModal = lazyWithRetry(() => import('./ProjectFullCaseStudyModal'));
import { soundFx } from '../utils/soundEffects';
import { notifyCmsUpdate } from '../utils/notifyCmsSync';
import { updateFavicon } from '../utils/dynamicFavicon';
import { sanitizeSectionLayoutsConfig } from '../utils/sectionLayoutsConfig';
import { resolveEngineeringStackConfig } from '../utils/engineeringStackConfig';
import {
  fetchProfileFromFirestore,
  mergeProfileRevisions,
  parseProfileTimestamp,
  subscribePublicProfile,
  toDirectResumeDownloadUrl,
  toDirectResumeViewUrl,
} from '../services/firestoreProfileSync';
import {
  CLOUD_RESUME_POINTER,
  fetchActiveResumeFromFirestore,
  subscribeActiveResumeFromFirestore,
} from '../services/firestoreResumeSync';
import {
  ContactSectionData,
  PortfolioListSectionDocId,
  fetchAllPortfolioSectionsFromFirestore,
  sortSectionItems,
  subscribeAllPortfolioSections,
} from '../services/firestoreSectionsSync';
import {
  FullPagePortfolioSkeleton,
  SectionSkeleton,
  SectionSkeletonVariant,
} from './SkeletonUI';
import HireMeSection from './HireMeSection';
import {
  buildMailtoUrl,
  ContactRoutingConfig,
  DEFAULT_RECIPIENT_EMAIL,
  dispatchPortfolioInquiry,
  getCachedContactConfig,
  subscribeContactConfig,
} from '../services/contactRoutingService';
const AIPortfolioChat = lazyWithRetry(() => import('./AIPortfolioChat'));
const DeveloperTerminalModal = lazyWithRetry(() => import('./DeveloperTerminalModal'));

// Background chunk preloader triggered on first user scroll or navigation jump
let hasPreloadedHeavyChunks = false;
const preloadHeavyPortfolioChunks = () => {
  if (hasPreloadedHeavyChunks) return;
  hasPreloadedHeavyChunks = true;
  prefetchModulesSafely([
    () => import('./ProjectsShowcaseEngine'),
    () => import('./ArticlesShowcaseEngine'),
    () => import('./LiveCodingProfilesSection'),
    () => import('./SkillsArchitectureShowcase'),
    () => import('./ToolsEcosystemWorkbench'),
    () => import('./ExperienceEducationShowcase'),
    () => import('./CertificationsAchievementsShowcase'),
    () => import('./TestimonialsShowcase'),
    () => import('./CodingProfileSpotlightCard'),
    () => import('./ArticleMonographCard'),
    () => import('./ProjectPerformanceDashboard'),
  ]);
};

class LazyChunkErrorBoundary extends React.Component<
  { children: React.ReactNode; label?: string },
  { hasError: boolean; retryKey: number }
> {
  constructor(props: { children: React.ReactNode; label?: string }) {
    super(props);
    this.state = { hasError: false, retryKey: 0 };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    console.warn(`Lazy section failed to load (${this.props.label || 'section'}):`, error);
  }
  handleRetry = () => {
    this.setState((prev) => ({ hasError: false, retryKey: prev.retryKey + 1 }));
  };
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full rounded-2xl border border-white/[0.08] bg-slate-900/50 p-6 text-center">
          <p className="text-sm text-slate-300 mb-3">
            This section took too long to load.
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reload section
          </button>
        </div>
      );
    }
    return <React.Fragment key={this.state.retryKey}>{this.props.children}</React.Fragment>;
  }
}

const LazySectionSkeleton: React.FC<{
  minHeight?: string;
  label?: string;
  variant?: SectionSkeletonVariant;
  fallbackAnchors?: string[];
}> = ({
  minHeight = '320px',
  variant = 'cards',
  fallbackAnchors = [],
}) => (
  <SectionSkeleton
    variant={variant}
    minHeight={minHeight}
    fallbackAnchors={fallbackAnchors}
  />
);

const LazySectionBoundary: React.FC<{
  children: React.ReactNode;
  minHeight?: string;
  label?: string;
  variant?: SectionSkeletonVariant;
  forceHydrate?: boolean;
  fallbackAnchors?: string[];
}> = ({
  children,
  minHeight = '320px',
  label,
  variant = 'cards',
  forceHydrate = false,
  fallbackAnchors = [],
}) => {
  const [shouldRender, setShouldRender] = useState<boolean>(forceHydrate);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (forceHydrate) {
      setShouldRender(true);
    }
  }, [forceHydrate]);

  useEffect(() => {
    if (shouldRender) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender]);

  return (
    <div ref={hostRef} className="w-full">
      {shouldRender ? (
        <LazyChunkErrorBoundary label={label}>
          <React.Suspense
            fallback={
              <LazySectionSkeleton
                minHeight={minHeight}
                label={label}
                variant={variant}
                fallbackAnchors={fallbackAnchors}
              />
            }
          >
            {children}
          </React.Suspense>
        </LazyChunkErrorBoundary>
      ) : (
        <LazySectionSkeleton
          minHeight={minHeight}
          label={label}
          variant={variant}
          fallbackAnchors={fallbackAnchors}
        />
      )}
    </div>
  );
};

class CanvasErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: any) {
    console.warn("3D Canvas rendering handled cleanly:", error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 rounded-2xl border border-slate-800/50 p-4 text-center">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">3D Experience Mode</span>
        </div>
      );
    }
    return this.props.children;
  }
}
import { 
  ProjectItem, SkillItem, CertificateItem, ExperienceItem, EducationItem, SettingsConfig, 
  AnalyticsMetric, SocialLinkItem, ResumeItem, AchievementItem, CodingProfileItem, ToolItem, 
  PortfolioMetricItem, TestimonialItem, ArticleItem, initialTools, initialProfile, initialProjects, 
  initialSkills, initialCertificates, initialAchievements, initialExperiences, initialEducation, 
  initialSettings, initialFooter, initialSocialLinks, initialThemeSettings, initialAnalytics, 
  initialResumes, initialCodingProfiles, initialPortfolioMetrics, initialTestimonials, initialArticles,
  initialTechStack 
} from '../data/cmsMockData';
import rawDbData from '../data/db.json';

// Synchronous 0ms Zero-Flash Cache Hydration Engine
const getInstantState = <T,>(key: string, fallback: T): T => {
  if (typeof window !== 'undefined') {
    try {
      // 1. Check specific key overrides (e.g. for profile / hero assets)
      if (key === 'profile') {
        const localOverrides = localStorage.getItem('cms_profile_overrides');
        const deletedStr = localStorage.getItem('cms_deleted_hero_assets');
        let prof = (rawDbData as any)?.profile ? { ...(rawDbData as any).profile } : { ...(fallback as any) };
        if (localOverrides) {
          try {
            prof = { ...prof, ...JSON.parse(localOverrides) };
          } catch (e) {}
        }
        if (deletedStr) {
          try {
            const deleted = JSON.parse(deletedStr);
            if (deleted?.heroAvatar || deleted?.heroPortraitUrl) {
              prof.heroAvatar = '';
              prof.heroPortraitUrl = '';
            }
          } catch (e) {}
        }
        return prof as T;
      }

      if (key === 'activeResume') {
        const localActive = localStorage.getItem('cms_custom_active_resume');
        if (localActive) {
          try {
            const parsed = JSON.parse(localActive);
            if (parsed && (parsed.fileUrl || parsed.title)) return parsed as T;
          } catch (e) {}
        }
        const dbResumes = (rawDbData as any)?.resumes;
        if (Array.isArray(dbResumes) && dbResumes.length > 0) {
          const active = dbResumes.find((r: any) => r.isActive) || dbResumes[0];
          if (active) return active as T;
        }
      }

      // 2. Check full combined portfolio cache
      const cachedCombined = localStorage.getItem('cms_portfolio_combined_cache');
      if (cachedCombined) {
        const parsed = JSON.parse(cachedCombined);
        if (parsed && parsed[key] !== undefined && parsed[key] !== null) {
          return parsed[key] as T;
        }
      }
    } catch (e) {}
  }
  
  // 3. Fallback to synchronous bundled db.json data, then fallback variable
  if (key === 'activeResume') {
    const dbResumes = (rawDbData as any)?.resumes;
    if (Array.isArray(dbResumes) && dbResumes.length > 0) {
      return (dbResumes.find((r: any) => r.isActive) || dbResumes[0]) as T;
    }
  }

  if (key === 'footerSocialLinks') {
    const dbSocial = (rawDbData as any)?.footerSocialLinks || (rawDbData as any)?.socialLinks;
    if (Array.isArray(dbSocial) && dbSocial.length > 0) {
      return dbSocial.filter((s: any) => s.isVisible !== false) as T;
    }
  }

  const dbVal = (rawDbData as any)?.[key];
  if (dbVal !== undefined && dbVal !== null) {
    if (Array.isArray(dbVal)) {
      if (key === 'projects') {
        return [...dbVal].filter((p: any) => p.title && p.title.trim() !== '').sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (key === 'skills') {
        return [...dbVal].sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (key === 'articles') {
        return [...dbVal].filter((a: any) => a.isPublished !== false).sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (key === 'codingProfiles') {
        return [...dbVal].filter((p: any) => p.visible !== false).sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (key === 'tools') {
        return [...dbVal].filter((t: any) => t.isVisible !== false).sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (key === 'portfolioMetrics') {
        return [...dbVal].filter((m: any) => m.visible !== false).sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (key === 'testimonials') {
        return [...dbVal].filter((t: any) => t.isVisible !== false).sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)) as T;
      }
      if (dbVal.length > 0) return dbVal as T;
    }
    if (typeof dbVal === 'object' && Object.keys(dbVal).length > 0) return dbVal as T;
  }
  return fallback;
};

import { 
  getPlatformIconComponent, 
  getCodingPlatformIconComponent, 
  ToolIconRenderer, 
  MetricIconRenderer, 
  COLOR_ACCENTS 
} from '../utils/portfolioIconHelpers';

const getFooterPlatformIconComponent = (platform: string) => {
  switch (platform) {
    case 'LinkedIn': return Linkedin;
    case 'GitHub': return Github;
    case 'Instagram': return Instagram;
    case 'X (Twitter)': return Twitter;
    case 'YouTube': return Youtube;
    case 'Facebook': return Facebook;
    case 'Email': return Mail;
    case 'LeetCode': return Code2;
    case 'HackerRank': return Terminal;
    case 'WhatsApp': return Phone;
    case 'Portfolio Website': return Globe;
    default: return Link;
  }
};

const SocialLinkAnchor = ({ link, className, childrenClassName, onClick, isFooter = false }: { link: any, className: string, childrenClassName?: string, onClick?: () => void, isFooter?: boolean }) => {
  const [imgError, setImgError] = React.useState(false);
  const IconComponent = isFooter ? getFooterPlatformIconComponent(link.platform) : getPlatformIconComponent(link.platform);
  const url = link.profileUrl || link.url;
  const tooltipText = link.tooltip || `${link.platform}${link.username ? `: ${link.username}` : ''}`;
  const openInNewTab = link.openInNewTab !== false;

  return (
    <a
      href={url}
      target={openInNewTab ? "_blank" : "_self"}
      rel={openInNewTab ? "noopener noreferrer" : undefined}
      onClick={onClick}
      className={`relative group inline-flex items-center justify-center ${className}`}
      title={tooltipText}
      aria-label={tooltipText}
    >
      {link.customSvg ? (
        <span 
          className={childrenClassName || "w-4 h-4 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:fill-current"}
          dangerouslySetInnerHTML={{ __html: link.customSvg }} 
        />
      ) : link.logoUrl && !imgError ? (
        <img 
          src={link.logoUrl} 
          alt={link.platform} 
          className={childrenClassName || "w-4 h-4 object-contain"} 
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
        />
      ) : (
        <IconComponent className={childrenClassName || "w-4 h-4 stroke-[2]"} />
      )}
      {tooltipText && !isFooter && (
        <span className="absolute bottom-full mb-2 scale-0 group-hover:scale-100 transition-all duration-200 bg-slate-900 border border-slate-800 text-slate-200 text-[9px] font-mono py-1 px-2 rounded shadow-xl whitespace-nowrap z-50 pointer-events-none">
          {tooltipText}
        </span>
      )}
    </a>
  );
};

const HeroTypewriter: React.FC<{ wordsString?: string }> = ({ wordsString }) => {
  const words = useMemo(() => {
    if (!wordsString || !wordsString.trim()) {
      return ["Principal Systems Architect", "Full-Stack Pioneer", "Clean Code Advocate"];
    }
    return wordsString.split(',').map(w => w.trim()).filter(Boolean);
  }, [wordsString]);

  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (words.length === 0) return;
    const currentWord = words[currentWordIndex % words.length];
    const typingSpeed = isDeleting ? 35 : 75;
    const pauseDelay = isDeleting ? 30 : 2000;

    let timeout: any;

    if (!isDeleting && currentText === currentWord) {
      timeout = setTimeout(() => setIsDeleting(true), pauseDelay);
    } else if (isDeleting && currentText === '') {
      setIsDeleting(false);
      setCurrentWordIndex((prev) => (prev + 1) % words.length);
    } else {
      timeout = setTimeout(() => {
        const nextText = isDeleting
          ? currentWord.substring(0, currentText.length - 1)
          : currentWord.substring(0, currentText.length + 1);
        setCurrentText(nextText);
      }, typingSpeed);
    }

    return () => clearTimeout(timeout);
  }, [currentText, isDeleting, currentWordIndex, words]);

  return (
    <span className="inline-flex items-center text-emerald-400 font-mono font-semibold">
      <span>{currentText}</span>
      <span className="w-1.5 h-4 ml-1 bg-emerald-400 animate-pulse inline-block" />
    </span>
  );
};

const getFooterThemeClasses = (themeName?: string) => {
  const name = themeName || 'emerald';
  switch (name) {
    case 'blue':
      return {
        text: 'text-blue-400',
        textMuted: 'text-blue-500/80',
        border: 'border-blue-500/30',
        bgHover: 'hover:bg-blue-500/5 hover:border-blue-500/40',
        icon: 'text-blue-400',
        sessionViews: 'text-blue-400'
      };
    case 'purple':
    case 'violet':
      return {
        text: 'text-purple-400',
        textMuted: 'text-purple-500/80',
        border: 'border-purple-500/30',
        bgHover: 'hover:bg-purple-500/5 hover:border-purple-500/40',
        icon: 'text-purple-400',
        sessionViews: 'text-purple-400'
      };
    case 'rose':
      return {
        text: 'text-rose-400',
        textMuted: 'text-rose-500/80',
        border: 'border-rose-500/30',
        bgHover: 'hover:bg-rose-500/5 hover:border-rose-500/40',
        icon: 'text-rose-400',
        sessionViews: 'text-rose-400'
      };
    case 'amber':
    case 'yellow':
      return {
        text: 'text-amber-400',
        textMuted: 'text-amber-500/80',
        border: 'border-amber-500/30',
        bgHover: 'hover:bg-amber-500/5 hover:border-amber-500/40',
        icon: 'text-amber-400',
        sessionViews: 'text-amber-400'
      };
    case 'slate':
    case 'gray':
      return {
        text: 'text-slate-300',
        textMuted: 'text-slate-400/80',
        border: 'border-slate-500/30',
        bgHover: 'hover:bg-slate-500/5 hover:border-slate-500/40',
        icon: 'text-slate-300',
        sessionViews: 'text-slate-300'
      };
    case 'emerald':
    default:
      return {
        text: 'text-emerald-400',
        textMuted: 'text-emerald-500/80',
        border: 'border-emerald-500/30',
        bgHover: 'hover:bg-emerald-500/5 hover:border-emerald-500/40',
        icon: 'text-emerald-400',
        sessionViews: 'text-emerald-400'
      };
  }
};

interface PortfolioFrontendProps {
  onEnterCMS: () => void;
}

const desktopNavItems = [
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "coding-profiles", label: "Coding Profiles" },
  { id: "skills", label: "Skills" },
  { id: "tools", label: "Tools" },
  { id: "timeline", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "credentials", label: "Certificates" },
  { id: "achievements", label: "Achievements" },
  { id: "articles", label: "Articles" },
  { id: "testimonials", label: "Testimonials" },
  { id: "contact", label: "Contact" },
];

const mobileNavItems = [
  { id: "hero", label: "Hero" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "coding-profiles", label: "Coding Profiles" },
  { id: "skills", label: "Skills" },
  { id: "tools", label: "Tools & Technologies" },
  { id: "timeline", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "credentials", label: "Certificates" },
  { id: "achievements", label: "Achievements" },
  { id: "articles", label: "Articles & Blog" },
  { id: "testimonials", label: "Testimonials" },
  { id: "contact", label: "Contact" },
];

interface DeploymentLogEntry {
  timestamp: string;
  stage: "INIT" | "BUILD" | "VERIFY" | "DEPLOY" | "READY";
  message: string;
}

function buildProjectDeploymentLogs(proj: ProjectItem): DeploymentLogEntry[] {
  const customLines = Array.isArray(proj.deploymentLogs)
    ? proj.deploymentLogs.map((l) => l.trim()).filter(Boolean)
    : [];

  if (customLines.length > 0) {
    const stages: Array<DeploymentLogEntry["stage"]> = [
      "INIT",
      "BUILD",
      "VERIFY",
      "DEPLOY",
      "READY",
    ];
    return customLines.map((line, idx) => ({
      timestamp: `00:0${Math.min(idx + 1, 9)}.${(idx * 17 + 12) % 90 + 10}s`,
      stage:
        idx === customLines.length - 1
          ? "READY"
          : stages[idx % (stages.length - 1)],
      message: line,
    }));
  }

  const slugName =
    proj.slug ||
    proj.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") ||
    "service-core";
  const skills = (proj.skills || (proj as any).tags || []) as string[];
  const primaryStack =
    skills.slice(0, 3).join(", ") || "Java 21, Spring Boot, React";
  const secondaryStack =
    skills.slice(3, 6).join(", ") || "Docker, MySQL, REST API";
  const archLabel =
    proj.architectureType || `${proj.category || "Full-Stack"} Architecture`;
  const targetEndpoint =
    proj.liveUrl && proj.liveUrl !== "#"
      ? proj.liveUrl
      : `https://${slugName}.production.cluster.local`;

  return [
    {
      timestamp: "00:00.14s",
      stage: "INIT",
      message: `Cloning repository /${slugName} (${archLabel})`,
    },
    {
      timestamp: "00:00.82s",
      stage: "BUILD",
      message: `Compiling runtime modules [${primaryStack}] — 0 warnings, 0 errors`,
    },
    {
      timestamp: "00:01.64s",
      stage: "VERIFY",
      message: `Binding ${secondaryStack} & executing integration health checks... PASS`,
    },
    {
      timestamp: "00:02.38s",
      stage: "DEPLOY",
      message: `Publishing immutable container image sha256:${slugName.slice(0, 8)}9f4a to edge cluster`,
    },
    {
      timestamp: "00:02.95s",
      stage: "READY",
      message: `Status: ${proj.status || "Completed"} · Active endpoint → ${targetEndpoint}`,
    },
  ];
}

interface ProjectCardProps {
  proj: ProjectItem;
  index?: number;
  prefersReduced: boolean;
  isExpanded?: boolean;
  onToggleExpand?: (id: number) => void;
  setSelectedProjectForModal: (proj: ProjectItem) => void;
  setActiveSlideIndex: (index: number) => void;
  trackProjectView: (slug: string, title: string) => void;
  onSelectTechTag?: (tag: string) => void;
}

function ProjectCard({
  proj,
  index = 0,
  prefersReduced,
  isExpanded = false,
  onToggleExpand,
  setSelectedProjectForModal,
  setActiveSlideIndex,
  trackProjectView,
  onSelectTechTag,
}: ProjectCardProps) {
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [parallaxOffset, setParallaxOffset] = useState({ nx: 0, ny: 0 });
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [previewFrameIdx, setPreviewFrameIdx] = useState(0);
  const [spotlightMediaTab, setSpotlightMediaTab] = useState<
    "screenshots" | "video"
  >("screenshots");
  const [spotlightConsoleTab, setSpotlightConsoleTab] = useState<
    "overview" | "metrics"
  >("overview");
  const [visibleLogCount, setVisibleLogCount] = useState<number>(5);
  const [copiedDeployLog, setCopiedDeployLog] = useState(false);

  const allFrames = useMemo(() => {
    const frames: string[] = [];
    if (proj.imageUrl) frames.push(proj.imageUrl);
    if (Array.isArray(proj.gallery)) {
      proj.gallery.forEach((g) => {
        if (g && !frames.includes(g)) frames.push(g);
      });
    }
    return frames;
  }, [proj.imageUrl, proj.gallery]);

  const activeImageSrc = allFrames[previewFrameIdx] || proj.imageUrl || "";

  const deploymentLogs = useMemo(
    () => buildProjectDeploymentLogs(proj),
    [proj]
  );

  useEffect(() => {
    if (!isExpanded) {
      setVisibleLogCount(deploymentLogs.length);
      return;
    }
    setVisibleLogCount(1);
    const interval = window.setInterval(() => {
      setVisibleLogCount((prev) => {
        if (prev >= deploymentLogs.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 220);
    return () => window.clearInterval(interval);
  }, [isExpanded, deploymentLogs.length]);

  const handleRerunDeploymentSimulation = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFx.playClick(980);
    setVisibleLogCount(0);
    window.setTimeout(() => {
      let step = 0;
      const timer = window.setInterval(() => {
        step += 1;
        setVisibleLogCount(step);
        if (step >= deploymentLogs.length) {
          window.clearInterval(timer);
        }
      }, 210);
    }, 60);
  };

  const handleCopyDeploymentLog = (e: React.MouseEvent) => {
    e.stopPropagation();
    const formatted = deploymentLogs
      .map((l) => `[${l.timestamp}] [${l.stage}] ${l.message}`)
      .join("\n");
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(formatted).catch(() => {});
    }
    setCopiedDeployLog(true);
    soundFx.playClick(1080);
    window.setTimeout(() => setCopiedDeployLog(false), 2000);
  };

  const rafMoveRef = useRef<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReduced || (typeof window !== "undefined" && window.innerWidth < 768)) return;
    const currentTarget = e.currentTarget;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafMoveRef.current !== null) return;
    rafMoveRef.current = window.requestAnimationFrame(() => {
      rafMoveRef.current = null;
      const rect = currentTarget.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      setCoords({ x, y });

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const nx = centerX > 0 ? (x - centerX) / centerX : 0;
      const ny = centerY > 0 ? (y - centerY) / centerY : 0;
      setParallaxOffset({ nx, ny });
      const maxTilt = isExpanded ? 1.8 : 5.5;
      setTilt({
        rotateX: ny * -maxTilt,
        rotateY: nx * maxTilt,
      });
    });
  };

  const handleMouseLeave = () => {
    if (rafMoveRef.current !== null) {
      window.cancelAnimationFrame(rafMoveRef.current);
      rafMoveRef.current = null;
    }
    setIsHovered(false);
    setParallaxOffset({ nx: 0, ny: 0 });
    setTilt({ rotateX: 0, rotateY: 0 });
    if (!isExpanded) {
      setPreviewFrameIdx(0);
    }
  };

  const projectSkills = (proj.skills || (proj as any).tags || []) as string[];
  const projectHighlights = Array.isArray(proj.highlights)
    ? proj.highlights.filter(Boolean)
    : [];
  const projectMetrics = Array.isArray(proj.metrics)
    ? proj.metrics.filter((m) => m && (m.label || m.value))
    : [];

  const handleCardToggle = () => {
    soundFx.playClick(isExpanded ? 740 : 920);
    if (onToggleExpand) {
      onToggleExpand(proj.id);
      if (!isExpanded) {
        trackProjectView(proj.slug, proj.title);
      }
    } else {
      soundFx.playModalOpen();
      setSelectedProjectForModal(proj);
      setActiveSlideIndex(0);
      trackProjectView(proj.slug, proj.title);
    }
  };

  return (
    <div style={{ perspective: 1400, transformStyle: "preserve-3d" }} className="h-full">
      <article
        style={{
          transform: prefersReduced
            ? undefined
            : `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)${isHovered && !isExpanded ? ' translateY(-6px)' : ''}`,
          transformStyle: 'preserve-3d',
          transitionDuration: isHovered ? '140ms' : '420ms',
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        onClick={handleCardToggle}
        className={`glass-card relative rounded-2xl overflow-hidden flex flex-col h-full group border backdrop-blur-xl transition-all duration-300 cursor-pointer ${
          isExpanded
            ? "spotlight-card-active-pulse border-emerald-400/90 bg-gradient-to-b from-slate-900/98 via-slate-950/98 to-[#020617] ring-1 ring-emerald-400/50 z-30"
            : isHovered && !prefersReduced
            ? "spotlight-card-active-pulse border-emerald-400/85 bg-gradient-to-b from-slate-900/98 via-slate-950/98 to-[#020617] z-20"
            : "border-white/[0.08] bg-gradient-to-b from-slate-900/95 via-slate-950/95 to-[#020617] shadow-xl shadow-black/50"
        }`}
      >
        {/* Glowing Pulse-Animated Active Perimeter Border Overlay + Laser Sweep */}
        {(isHovered || isExpanded) && (
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl z-30 spotlight-ring-pulse overflow-hidden"
            style={{
              boxShadow:
                "inset 0 0 0 1.5px rgba(52, 211, 153, 0.78), inset 0 0 28px rgba(16, 185, 129, 0.22)",
            }}
          >
            {/* Top & Bottom Glowing Laser Edge Accents */}
            <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_12px_rgba(52,211,153,0.95)]" />
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-300 to-transparent animate-laser-sweep" />
            <div className="absolute bottom-0 left-10 right-10 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/90 to-transparent shadow-[0_0_10px_rgba(56,189,248,0.85)]" />
          </div>
        )}

        {/* Interactive Radial 3D Mouse Spotlight Glare */}
        {!prefersReduced && isHovered && (
          <div
            className="pointer-events-none absolute -inset-px rounded-2xl opacity-100 transition-opacity duration-300 z-10"
            style={{
              background: `radial-gradient(520px circle at ${coords.x}px ${coords.y}px, rgba(16, 185, 129, 0.16), rgba(56, 189, 248, 0.06) 45%, transparent 75%)`,
            }}
          />
        )}

        {/* Top Developer Spotlight Chrome Bar */}
        <div
          className={`relative z-20 flex items-center justify-between px-4 py-2.5 border-b text-[11px] font-mono transition-colors duration-300 ${
            isHovered || isExpanded
              ? "bg-emerald-950/35 border-emerald-400/35"
              : "bg-slate-950/90 border-white/[0.06]"
          }`}
          style={
            !prefersReduced && isHovered
              ? {
                  transform: `translate3d(${parallaxOffset.nx * 4}px, ${parallaxOffset.ny * 2}px, 16px)`,
                  transition: "transform 120ms ease-out",
                }
              : undefined
          }
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-emerald-400 font-bold tabular-nums">
              {String(index + 1).padStart(2, "0")}.
            </span>
            <span className="text-slate-300 truncate max-w-[200px] sm:max-w-[260px]">
              /{proj.slug || proj.title.toLowerCase().replace(/\s+/g, "-")}
            </span>
            {isExpanded && (
              <span className="hidden sm:inline-block text-[10px] font-mono text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                3D Spotlight Active
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {proj.metricsBadge && (
              <span className="text-[10px] font-mono text-cyan-300 font-semibold hidden sm:inline">
                {proj.metricsBadge}
              </span>
            )}
            {proj.isFeatured && (
              <span className="text-[10px] font-mono font-bold text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Featured
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCardToggle();
              }}
              className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                isExpanded
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 font-bold"
                  : "bg-slate-900/90 border-white/[0.1] text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300"
              }`}
              title={
                isExpanded
                  ? "Collapse Project Spotlight"
                  : "Expand 3D Project Spotlight & Deployment Log"
              }
            >
              <span>{isExpanded ? "Collapse" : "Spotlight"}</span>
              {isExpanded ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* EXPANDED 3D PROJECT SPOTLIGHT CONSOLE VIEW                        */}
        {/* ================================================================= */}
        {isExpanded ? (
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-7 z-20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Column (5 cols): 3D Parallax Media Stage + Action Links */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {/* Media Viewport Header Switcher if Video exists */}
                {proj.videoUrl && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-slate-400">
                      INTERACTIVE MEDIA VIEWPORT
                    </span>
                    <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-white/[0.08] text-[11px] font-mono">
                      <button
                        type="button"
                        onClick={() => setSpotlightMediaTab("screenshots")}
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          spotlightMediaTab === "screenshots"
                            ? "bg-emerald-500 text-slate-950 font-bold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Frames ({allFrames.length || 1})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpotlightMediaTab("video")}
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          spotlightMediaTab === "video"
                            ? "bg-emerald-500 text-slate-950 font-bold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Video Demo
                      </button>
                    </div>
                  </div>
                )}

                {/* 3D Parallax Media Frame */}
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-white/[0.1] shadow-2xl">
                  {spotlightMediaTab === "video" && proj.videoUrl ? (
                    <iframe
                      src={proj.videoUrl}
                      title={`${proj.title} Demo Video`}
                      className="absolute inset-0 w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : activeImageSrc ? (
                    <div
                      className="w-full h-full transition-transform duration-200 ease-out"
                      style={
                        !prefersReduced && isHovered
                          ? {
                              transform: `translate3d(${parallaxOffset.nx * -12}px, ${parallaxOffset.ny * -8}px, 0) scale(1.06)`,
                            }
                          : undefined
                      }
                    >
                      <SkillMediaRenderer
                        src={activeImageSrc}
                        alt={proj.title}
                        variant="cover"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-full h-full relative flex flex-col justify-between p-6 bg-gradient-to-br from-slate-950 via-[#07131e] to-slate-950 overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-[0.08]"
                        style={{
                          backgroundImage:
                            "linear-gradient(to right, #10b981 1px, transparent 1px), linear-gradient(to bottom, #10b981 1px, transparent 1px)",
                          backgroundSize: "24px 24px",
                        }}
                      />
                      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>{proj.category || "Full-Stack"}</span>
                        {proj.architectureType && (
                          <span className="text-emerald-400">
                            {proj.architectureType}
                          </span>
                        )}
                      </div>
                      <div className="relative z-10 my-auto space-y-2">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                          <Code2 className="w-5 h-5" />
                        </div>
                        <div className="text-base font-bold text-white tracking-tight">
                          {proj.title}
                        </div>
                      </div>
                      <div className="relative z-10 text-[11px] font-mono text-slate-400 truncate">
                        {projectSkills.slice(0, 4).join(" · ") ||
                          "System Architecture"}
                      </div>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Multi-Screenshot Thumbnail Selector */}
                {allFrames.length > 1 && spotlightMediaTab === "screenshots" && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {allFrames.map((frameUrl, fIdx) => (
                      <button
                        key={fIdx}
                        type="button"
                        onClick={() => setPreviewFrameIdx(fIdx)}
                        className={`relative w-16 h-10 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                          previewFrameIdx === fIdx
                            ? "border-emerald-400 scale-105 shadow-md"
                            : "border-white/15 opacity-65 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={frameUrl}
                          alt={`${proj.title} frame ${fIdx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Custom Metrics Grid inside Expanded Spotlight */}
              {projectMetrics.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-slate-950/80 border border-white/[0.07]">
                  {projectMetrics.map((m, mIdx) => (
                    <div key={mIdx} className="space-y-0.5">
                      <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                        {m.label}
                      </div>
                      <div className="text-sm font-mono font-bold text-emerald-300 tabular-nums">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Launch Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/[0.06]">
                {proj.liveUrl && proj.liveUrl !== "#" && (
                  <a
                    href={proj.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundFx.playClick()}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Live Deployment</span>
                  </a>
                )}

                {proj.githubUrl && proj.githubUrl !== "#" && (
                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundFx.playClick()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.1] hover:border-emerald-500/40 text-slate-200 hover:text-white font-mono font-semibold text-xs transition-all flex items-center gap-1.5"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>Source Code</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playModalOpen();
                    setSelectedProjectForModal(proj);
                    setActiveSlideIndex(previewFrameIdx);
                    trackProjectView(proj.slug, proj.title);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-400/40 text-slate-300 hover:text-emerald-300 font-mono font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Fullscreen Lightbox</span>
                </button>
              </div>
            </div>

            {/* Right Column (7 cols): Segmented Console Tabs -> Overview & Deploy Log vs Performance Metrics (Recharts) */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              {/* Spotlight Subsystem Tab Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                <div className="flex items-center p-1 rounded-xl bg-slate-950/95 border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTab(780);
                      setSpotlightConsoleTab("overview");
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      spotlightConsoleTab === "overview"
                        ? "bg-emerald-500 text-slate-950 font-bold shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Architecture &amp; Deploy Log</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTab(880);
                      setSpotlightConsoleTab("metrics");
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      spotlightConsoleTab === "metrics"
                        ? "bg-emerald-500 text-slate-950 font-bold shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Gauge className="w-3.5 h-3.5" />
                    <span>Performance Metrics</span>
                  </button>
                </div>

                <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                  {spotlightConsoleTab === "metrics"
                    ? "Recharts Traffic, Latency & Resource Telemetry"
                    : "System Specs & CI/CD Pipeline"}
                </span>
              </div>

              {spotlightConsoleTab === "metrics" ? (
                <React.Suspense
                  fallback={
                    <div className="h-48 w-full rounded-2xl bg-slate-900/50 border border-white/[0.06] animate-pulse flex items-center justify-center">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">
                        Loading Recharts Telemetry...
                      </span>
                    </div>
                  }
                >
                  <ProjectRechartsMetricsPanel
                    project={proj}
                    onSoundClick={(freq) => soundFx.playClick(freq)}
                  />
                </React.Suspense>
              ) : (
                <>
                  <div className="space-y-4">
                    {/* Metadata Header */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                        <span className="text-emerald-400 font-semibold">
                          {proj.category || "Full-Stack"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            proj.status === "Completed"
                              ? "text-emerald-300"
                              : proj.status === "In Development"
                              ? "text-amber-300"
                              : "text-sky-300"
                          }
                        >
                          {proj.status || "Completed"}
                        </span>
                        {proj.startDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {proj.startDate} — {proj.endDate || "Present"}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                        {proj.title}
                      </h3>

                      {(proj.role || proj.architectureType) && (
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
                          {proj.role && (
                            <span>
                              Role: <strong className="text-white">{proj.role}</strong>
                            </span>
                          )}
                          {proj.role && proj.architectureType && (
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                          )}
                          {proj.architectureType && (
                            <span>
                              Architecture:{" "}
                              <strong className="text-emerald-300">
                                {proj.architectureType}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Full Description */}
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {proj.description}
                    </p>

                    {/* Engineering Highlights */}
                    {projectHighlights.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                          Engineering Highlights &amp; Outcomes
                        </div>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {projectHighlights.map((hl, hIdx) => (
                            <li
                              key={hIdx}
                              className="text-xs text-slate-200 flex items-start gap-2 leading-relaxed"
                            >
                              <span className="text-emerald-400 font-mono font-bold shrink-0">
                                ▹
                              </span>
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Interactive Tech Stack Filter Tags */}
                    {projectSkills.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                          Technology Stack (Click tag to filter gallery)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {projectSkills.map((skill, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                if (onSelectTechTag) {
                                  soundFx.playTab(840);
                                  onSelectTechTag(skill);
                                }
                              }}
                              className="text-[11px] font-mono bg-slate-900/90 hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/40 px-2.5 py-1 rounded-lg text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
                              title={`Filter projects by ${skill}`}
                            >
                              {skill}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* D3.js Project Performance Dashboard (Traffic, Deploy Success, Uptime Trends) */}
                  <React.Suspense fallback={<div className="h-28 w-full rounded-xl bg-slate-900/40 animate-pulse" />}>
                    <ProjectPerformanceDashboard project={proj} />
                  </React.Suspense>

                  {/* Simulated Deployment Pipeline Log Terminal */}
                  <div className="rounded-xl bg-[#030712] border border-emerald-500/25 overflow-hidden shadow-inner">
                    <div className="flex items-center justify-between px-3.5 py-2 bg-slate-950 border-b border-white/[0.07] text-[11px] font-mono">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                        <Terminal className="w-3.5 h-3.5" />
                        <span>DEPLOYMENT PIPELINE LOG</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-400 tabular-nums">
                          {Math.min(visibleLogCount, deploymentLogs.length)}/
                          {deploymentLogs.length} stages
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleRerunDeploymentSimulation}
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/30 text-[10px] font-mono text-slate-300 hover:text-emerald-300 flex items-center gap-1 transition cursor-pointer"
                          title="Replay deployment pipeline simulation"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Replay</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyDeploymentLog}
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/30 text-[10px] font-mono text-slate-300 hover:text-emerald-300 flex items-center gap-1 transition cursor-pointer"
                          title="Copy deployment log"
                        >
                          {copiedDeployLog ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-1.5 font-mono text-[11px] max-h-44 overflow-y-auto custom-scrollbar">
                      {deploymentLogs
                        .slice(0, visibleLogCount)
                        .map((entry, lIdx) => (
                          <div
                            key={lIdx}
                            className="flex items-start gap-2.5 leading-relaxed"
                          >
                            <span className="text-slate-400 tabular-nums shrink-0">
                              {entry.timestamp}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 ${
                                entry.stage === "READY"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                  : entry.stage === "DEPLOY"
                                  ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/25"
                                  : entry.stage === "VERIFY"
                                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                                  : "bg-slate-800 text-slate-300 border border-white/[0.06]"
                              }`}
                            >
                              {entry.stage}
                            </span>
                            <span
                              className={
                                entry.stage === "READY"
                                  ? "text-emerald-300 font-semibold break-all"
                                  : "text-slate-300 break-all"
                              }
                            >
                              {entry.message}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* ================================================================= */
          /* COMPACT 3D PARALLAX SPOTLIGHT CARD (CLICK TO EXPAND INLINE)       */
          /* ================================================================= */
          <>
            {/* Interactive Multi-Plane 3D Parallax Media Viewport */}
            <div className="relative aspect-video w-full overflow-hidden bg-slate-950 shrink-0 z-10 border-b border-white/[0.06]">
              {activeImageSrc ? (
                <div
                  className="w-full h-full transition-transform duration-200 ease-out"
                  style={
                    !prefersReduced && isHovered
                      ? {
                          transform: `translate3d(${parallaxOffset.nx * -12}px, ${parallaxOffset.ny * -8}px, 0) scale(1.07)`,
                        }
                      : undefined
                  }
                >
                  <SkillMediaRenderer
                    src={activeImageSrc}
                    alt={proj.title}
                    variant="cover"
                    className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500"
                  />
                </div>
              ) : (
                <div
                  className="w-full h-full relative flex flex-col justify-between p-6 bg-gradient-to-br from-slate-950 via-[#07131e] to-slate-950 overflow-hidden transition-transform duration-200 ease-out"
                  style={
                    !prefersReduced && isHovered
                      ? {
                          transform: `translate3d(${parallaxOffset.nx * -8}px, ${parallaxOffset.ny * -6}px, 0) scale(1.03)`,
                        }
                      : undefined
                  }
                >
                  <div
                    className="absolute inset-0 opacity-[0.07]"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, #10b981 1px, transparent 1px), linear-gradient(to bottom, #10b981 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  />
                  <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>{proj.category || "Full-Stack"}</span>
                    {proj.architectureType && (
                      <span className="text-emerald-400">
                        {proj.architectureType}
                      </span>
                    )}
                  </div>
                  <div className="relative z-10 my-auto space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                      <Code2 className="w-5 h-5" />
                    </div>
                    <div className="text-base font-bold text-white tracking-tight line-clamp-2">
                      {proj.title}
                    </div>
                  </div>
                  <div className="relative z-10 text-[11px] font-mono text-slate-400 truncate">
                    {projectSkills.slice(0, 4).join(" · ") ||
                      "System Architecture"}
                  </div>
                </div>
              )}

              {/* Animated Glass Sheen Sweep on Hover */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent animate-glass-sheen" />
              </div>

              {/* Subtle Contrast Vignette Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/25 to-transparent pointer-events-none" />

              {/* Interactive Screenshot Frame Scrubber (when multiple images exist) */}
              {allFrames.length > 1 && (
                <div
                  className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-20"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md border border-white/[0.1]">
                    {allFrames.slice(0, 6).map((_, fIdx) => (
                      <button
                        key={fIdx}
                        type="button"
                        onMouseEnter={() => setPreviewFrameIdx(fIdx)}
                        onClick={() => setPreviewFrameIdx(fIdx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          previewFrameIdx === fIdx
                            ? "w-5 bg-emerald-400"
                            : "w-1.5 bg-slate-500 hover:bg-slate-300"
                        }`}
                        title={`Preview snapshot ${fIdx + 1}`}
                        aria-label={`Preview snapshot ${fIdx + 1}`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-slate-200 bg-slate-950/85 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/[0.08] tabular-nums">
                    {previewFrameIdx + 1}/{allFrames.length}
                  </span>
                </div>
              )}

              {proj.videoUrl && (
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md border border-white/[0.1] text-[10px] font-mono text-sky-300 flex items-center gap-1.5 z-20">
                  <Video className="w-3 h-3 text-sky-400" />
                  <span>Video Demo</span>
                </div>
              )}
            </div>

            {/* Card Content Section with Foreground 3D Parallax Shift */}
            <div
              className="p-6 flex flex-col flex-grow justify-between gap-5 z-20"
              style={
                !prefersReduced && isHovered
                  ? {
                      transform: `translate3d(${parallaxOffset.nx * 5}px, ${parallaxOffset.ny * 4}px, 22px)`,
                      transition: "transform 140ms ease-out",
                    }
                  : undefined
              }
            >
              <div className="space-y-3">
                {/* Signature Glowing Icon Box + Clean Metadata Line */}
                <div className="flex items-center justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.22)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                    {(proj.category || "").toLowerCase().includes("database") ||
                    (proj.title || "").toLowerCase().includes("sql") ? (
                      <Database className="w-5 h-5" />
                    ) : (proj.category || "").toLowerCase().includes("security") ||
                      (proj.title || "").toLowerCase().includes("auth") ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : (proj.category || "").toLowerCase().includes("cloud") ||
                      (proj.category || "").toLowerCase().includes("microservice") ? (
                      <Cpu className="w-5 h-5" />
                    ) : (
                      <Layers className="w-5 h-5" />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px] font-mono text-slate-400">
                    <span className="text-emerald-400 font-semibold">
                      {proj.category || "Full-Stack"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        proj.status === "Completed"
                          ? "text-emerald-300 font-semibold"
                          : proj.status === "In Development"
                          ? "text-amber-300 font-semibold"
                          : "text-sky-300 font-semibold"
                      }
                    >
                      {proj.status || "Completed"}
                    </span>
                  </div>
                </div>

                {/* Project Title */}
                <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors tracking-tight leading-snug">
                  {proj.title}
                </h3>

                {/* Optional Role & Architecture Pattern */}
                {(proj.role || proj.architectureType) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-medium">
                    {proj.role && <span>{proj.role}</span>}
                    {proj.role && proj.architectureType && (
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {proj.architectureType && (
                      <span className="text-cyan-300 font-mono text-[11px]">
                        {proj.architectureType}
                      </span>
                    )}
                  </div>
                )}

                {/* Project Description */}
                <p className="text-xs sm:text-[13px] text-slate-300/90 leading-relaxed line-clamp-3">
                  {proj.description}
                </p>

                {/* Optional Custom Metrics from Admin Panel with Animated Emerald-Cyan Progress Bars */}
                {projectMetrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.05]">
                    {projectMetrics.slice(0, 2).map((m, mIdx) => (
                      <div
                        key={mIdx}
                        className="p-2.5 rounded-xl bg-[#040a18]/90 border border-emerald-500/20 space-y-1.5"
                      >
                        <div className="text-xs font-mono font-extrabold text-emerald-300 tabular-nums">
                          {m.value}
                        </div>
                        <div className="text-[9px] font-mono text-slate-300 uppercase tracking-wider font-bold truncate">
                          {m.label}
                        </div>
                        <div className="h-1 w-full rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400"
                            style={{ width: mIdx === 0 ? "92%" : "88%" }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Optional Key Highlights from Admin Panel */}
                {projectHighlights.length > 0 && (
                  <ul className="space-y-1 pt-1 border-t border-white/[0.05]">
                    {projectHighlights.slice(0, 2).map((hl, hIdx) => (
                      <li
                        key={hIdx}
                        className="text-[11px] text-slate-300 flex items-start gap-2 leading-relaxed"
                      >
                        <span className="text-emerald-400 font-bold shrink-0">
                          ▹
                        </span>
                        <span className="line-clamp-1">{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-4">
                {/* Compact D3.js Performance Telemetry Strip */}
                <React.Suspense fallback={<div className="h-12 w-full rounded-xl bg-slate-900/40" />}>
                  <ProjectPerformanceDashboard project={proj} compact />
                </React.Suspense>

                {/* Interactive Technology Stack Filter Buttons */}
                {projectSkills.length > 0 && (
                  <div
                    className="flex flex-wrap gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {projectSkills.slice(0, 6).map((skill, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (onSelectTechTag) {
                            soundFx.playTab(840);
                            onSelectTechTag(skill);
                          }
                        }}
                        className="text-[10px] font-mono bg-slate-900/90 hover:bg-emerald-500/15 border border-white/[0.07] hover:border-emerald-500/40 px-2.5 py-1 rounded-lg text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
                        title={`Filter projects by ${skill}`}
                      >
                        {skill}
                      </button>
                    ))}
                    {projectSkills.length > 6 && (
                      <span className="text-[10px] font-mono text-slate-400 px-1.5 py-1 tabular-nums">
                        +{projectSkills.length - 6}
                      </span>
                    )}
                  </div>
                )}

                {/* Card Action Footer */}
                <div className="flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all flex items-center gap-1.5 font-mono text-[11px] font-bold">
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Spotlight</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSpotlightConsoleTab("metrics");
                        if (!isExpanded && onToggleExpand) {
                          soundFx.playClick(920);
                          onToggleExpand(proj.id);
                          trackProjectView(proj.slug, proj.title);
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-semibold flex items-center gap-1 transition cursor-pointer"
                      title="Open Recharts Performance Metrics tab"
                    >
                      <Gauge className="w-3 h-3 text-cyan-400" />
                      <span>Metrics</span>
                    </button>
                  </div>

                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playModalOpen();
                        setSelectedProjectForModal(proj);
                        setActiveSlideIndex(previewFrameIdx);
                        trackProjectView(proj.slug, proj.title);
                      }}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/35 text-slate-300 hover:text-emerald-300 transition-all cursor-pointer"
                      title={`Open fullscreen view for ${proj.title}`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {proj.liveUrl && proj.liveUrl !== "#" && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => soundFx.playClick()}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 hover:text-emerald-200 text-[11px] font-mono font-semibold transition-all flex items-center gap-1"
                        title={`Live Deployment of ${proj.title}`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Live</span>
                      </a>
                    )}
                    {proj.githubUrl && proj.githubUrl !== "#" && (
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => soundFx.playClick()}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/[0.08] hover:border-emerald-500/30 text-slate-300 hover:text-white text-[11px] font-mono font-semibold transition-all flex items-center gap-1"
                        title={`Source Repository for ${proj.title}`}
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>Code</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </article>
    </div>
  );
}

export default function PortfolioFrontend({ onEnterCMS }: PortfolioFrontendProps) {
  // Dynamic API Loaded States - Initialized with getInstantState for instant zero-latency first paint
  const [projects, setProjects] = useState<ProjectItem[]>(() => getInstantState('projects', initialProjects));
  const [skills, setSkills] = useState<SkillItem[]>(() => getInstantState('skills', initialSkills));
  const [certificates, setCertificates] = useState<CertificateItem[]>(() => getInstantState('certificates', initialCertificates));
  const [achievements, setAchievements] = useState<AchievementItem[]>(() => getInstantState('achievements', initialAchievements));
  const [experiences, setExperiences] = useState<ExperienceItem[]>(() => getInstantState('experiences', initialExperiences));
  const [education, setEducation] = useState<EducationItem[]>(() => getInstantState('education', initialEducation));
  const [settings, setSettings] = useState<SettingsConfig | null>(() => getInstantState('settings', initialSettings));
  const [welcomeReplayNonce, setWelcomeReplayNonce] = useState<number>(0);
  const [showWelcomeOverlay, setShowWelcomeOverlay] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('replayWelcome') === '1') {
        params.delete('replayWelcome');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState(null, '', nextUrl);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  });

  const handleReplayWelcomeOverlay = () => {
    try {
      sessionStorage.removeItem('portfolio_welcome_seen');
    } catch {}
    setWelcomeReplayNonce((n) => n + 1);
    setShowWelcomeOverlay(true);
  };

  useEffect(() => {
    if (settings && settings.welcomeEnabled === false && showWelcomeOverlay && welcomeReplayNonce === 0) {
      setShowWelcomeOverlay(false);
    }
  }, [settings?.welcomeEnabled, showWelcomeOverlay, welcomeReplayNonce]);

  useEffect(() => {
    const onReplayEvent = () => handleReplayWelcomeOverlay();
    window.addEventListener('replay-welcome-overlay', onReplayEvent);
    return () => window.removeEventListener('replay-welcome-overlay', onReplayEvent);
  }, []);
  const [footer, setFooter] = useState<any>(() => getInstantState('footer', initialFooter));
  const [analytics, setAnalytics] = useState<AnalyticsMetric | null>(() => getInstantState('analytics', initialAnalytics));
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(() => getInstantState('socialLinks', initialSocialLinks));
  const [footerSocialLinks, setFooterSocialLinks] = useState<any[]>(() => getInstantState('footerSocialLinks', initialSocialLinks));
  const [activeResume, setActiveResume] = useState<ResumeItem | null>(() => getInstantState('activeResume', initialResumes[0] || null));
  const [profile, setProfile] = useState<any>(() => getInstantState('profile', initialProfile));
  const [theme, setTheme] = useState<any>(() => getInstantState('themeSettings', initialThemeSettings));
  const [technologies, setTechnologies] = useState<any[]>(() => getInstantState('technologies', initialTechStack));
  const [codingProfiles, setCodingProfiles] = useState<CodingProfileItem[]>(() => getInstantState('codingProfiles', initialCodingProfiles));
  const [tools, setTools] = useState<ToolItem[]>(() => getInstantState('tools', initialTools));
  const [portfolioMetrics, setPortfolioMetrics] = useState<PortfolioMetricItem[]>(() => getInstantState('portfolioMetrics', initialPortfolioMetrics));
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(() => getInstantState('testimonials', initialTestimonials));
  const [articles, setArticles] = useState<ArticleItem[]>(() => getInstantState('articles', initialArticles));
  const [selectedToolCategory, setSelectedToolCategory] = useState<string>('All');
  const [toolSearchQuery, setToolSearchQuery] = useState<string>('');
  const [toolSortMode, setToolSortMode] = useState<'default' | 'name' | 'featured'>('default');
  const [selectedToolForModal, setSelectedToolForModal] = useState<ToolItem | null>(null);
  const [selectedArticleCategory, setSelectedArticleCategory] = useState<string>('All');
  const [articleSearchQuery, setArticleSearchQuery] = useState<string>('');
  const [selectedArticleForModal, setSelectedArticleForModal] = useState<ArticleItem | null>(null);
  const [activeTestimonialIndex, setActiveTestimonialIndex] = useState<number>(0);
  const [isTestimonialAutoplay, setIsTestimonialAutoplay] = useState<boolean>(true);

  // Interactive Editorial Articles State (No auto-sliding timer)
  const [activeArticleIndex, setActiveArticleIndex] = useState<number>(0);
  const [isArticleAutoplay, setIsArticleAutoplay] = useState<boolean>(false);
  const [articleAutoplaySpeed, setArticleAutoplaySpeed] = useState<number>(5000);
  const [articleDisplayMode, setArticleDisplayMode] = useState<'showcase' | 'grid'>('grid');
  const [showFeaturedArticlesOnly, setShowFeaturedArticlesOnly] = useState<boolean>(false);
  const [articleReaderFontSize, setArticleReaderFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [articleReaderProgress, setArticleReaderProgress] = useState<number>(0);
  const [copiedCodeBlockIdx, setCopiedCodeBlockIdx] = useState<number | null>(null);
  const [isArticleHovered, setIsArticleHovered] = useState<boolean>(false);

  // Interactive Developer Portfolio Projects State (No auto-sliding timer)
  const [activeProjectIndex, setActiveProjectIndex] = useState<number>(0);
  const [isProjectAutoplay, setIsProjectAutoplay] = useState<boolean>(false);
  const [projectAutoplaySpeed, setProjectAutoplaySpeed] = useState<number>(4500);
  const [projectDisplayMode, setProjectDisplayMode] = useState<'carousel' | 'showcase' | 'grid'>('carousel');
  const [selectedProjectCategory, setSelectedProjectCategory] = useState<string>('All');
  const [showFeaturedProjectsOnly, setShowFeaturedProjectsOnly] = useState<boolean>(false);
  const [projectSearchQuery, setProjectSearchQuery] = useState<string>('');
  const [isProjectHovered, setIsProjectHovered] = useState<boolean>(false);
  const [projectActiveSubsystemTab, setProjectActiveSubsystemTab] = useState<'overview' | 'tech' | 'milestones'>('overview');
  const [explorerMediaTab, setExplorerMediaTab] = useState<'screenshots' | 'video'>('screenshots');
  const [explorerFrameIndex, setExplorerFrameIndex] = useState<number>(0);
  const [expandedSpotlightProjectId, setExpandedSpotlightProjectId] = useState<number | null>(null);
  const [expandedArticleId, setExpandedArticleId] = useState<number | null>(null);

  const [activeSection, setActiveSection] = useState<string>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [render3D, setRender3D] = useState<boolean>(true);
  const [shouldMountChat, setShouldMountChat] = useState<boolean>(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState<boolean>(true);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [prefersReduced, setPrefersReduced] = useState<boolean>(false);
  const [isMobileScreen, setIsMobileScreen] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth < 1024 : true);
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(() => soundFx.isMuted());
  
  // Interactive Timeline (Experience & Education) Animation States
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'experience' | 'education'>('all');
  const [expandedExperienceId, setExpandedExperienceId] = useState<number | null>(null);
  const [expandedEducationId, setExpandedEducationId] = useState<number | null>(null);
  const [hoveredTimelineKey, setHoveredTimelineKey] = useState<string | null>(null);
  
  // Interactive Coding Profiles & Skills Animation States
  const [selectedCodingPlatformFilter, setSelectedCodingPlatformFilter] = useState<string>('All');
  const [codingProfileSearchQuery, setCodingProfileSearchQuery] = useState<string>('');
  const [showFeaturedCodingProfilesOnly, setShowFeaturedCodingProfilesOnly] = useState<boolean>(false);
  const [expandedCodingProfileId, setExpandedCodingProfileId] = useState<number | null>(null);
  const [copiedHandleKey, setCopiedHandleKey] = useState<string | null>(null);
  const [skillSearchQuery, setSkillSearchQuery] = useState<string>('');
  const [skillSortMode, setSkillSortMode] = useState<'default' | 'proficiency' | 'name'>('default');
  const [selectedSkillForModal, setSelectedSkillForModal] = useState<SkillItem | null>(null);
  
  // Interactive Industry Certifications & Credentials Animation States
  const [selectedCertOrg, setSelectedCertOrg] = useState<string>('All');
  const [certSearchQuery, setCertSearchQuery] = useState<string>('');
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null);
  const [selectedCertForModal, setSelectedCertForModal] = useState<CertificateItem | null>(null);

  // Inbound Message Quick Topic Selector & Typing Animation States
  const [contactSubjectPreset, setContactSubjectPreset] = useState<string>('');
  const [copiedEmailSuccess, setCopiedEmailSuccess] = useState<boolean>(false);
  const [contactConfig, setContactConfig] = useState<ContactRoutingConfig>(() => getCachedContactConfig());
  const [lastDispatchedEmail, setLastDispatchedEmail] = useState<string | null>(null);

  const activeContactEmail = useMemo(() => {
    const configured = contactConfig?.recipientEmail?.trim();
    if (configured && configured.includes('@')) return configured;
    const profileMail = profile?.email?.trim();
    if (profileMail && profileMail.includes('@')) return profileMail;
    return DEFAULT_RECIPIENT_EMAIL;
  }, [contactConfig?.recipientEmail, profile?.email]);

  const effectiveProfile = useMemo(() => {
    if (!profile) return profile;
    return {
      ...profile,
      email: activeContactEmail,
    };
  }, [profile, activeContactEmail]);
  
  const hasInitialAutoScrolledRef = React.useRef(false);
  const hasLoadedOnceRef = React.useRef(false);
  const cloudHydratedDocsRef = React.useRef<Set<string>>(new Set());

  const patchCombinedCache = (patch: Record<string, any>) => {
    try {
      const raw = localStorage.getItem('cms_portfolio_combined_cache');
      const existing = raw ? JSON.parse(raw) : {};
      const merged = { ...(existing && typeof existing === 'object' ? existing : {}), ...patch };
      localStorage.setItem('cms_portfolio_combined_cache', JSON.stringify(merged));
    } catch {}
  };

  const sortPublicArticles = (items: any[]) =>
    [...items]
      .filter((a: any) => a?.isPublished !== false)
      .sort((a: any, b: any) => {
        const orderA = a?.displayOrder ?? a?.order;
        const orderB = b?.displayOrder ?? b?.order;
        if (typeof orderA === 'number' && typeof orderB === 'number' && orderA !== orderB) {
          return orderA - orderB;
        }
        return (
          new Date(b?.publishedAt || b?.createdAt || 0).getTime() -
          new Date(a?.publishedAt || a?.createdAt || 0).getTime()
        );
      });

  const applyThemeRespectingQuery = (rawTheme: any) => {
    if (!rawTheme) return;
    const themeParam = new URLSearchParams(window.location.search).get('theme');
    if (themeParam === 'light') {
      setTheme({
        ...rawTheme,
        backgroundColor: '#0f172a',
        textColor: '#f8fafc',
        cardColor: '#1e293b',
      });
    } else {
      setTheme(rawTheme);
    }
  };

  const applyCloudListSection = (docId: PortfolioListSectionDocId, rawItems: any[]) => {
    const sorted = sortSectionItems(Array.isArray(rawItems) ? rawItems : []);
    switch (docId) {
      case 'projects':
        setProjects(sorted);
        patchCombinedCache({ projects: sorted });
        break;
      case 'skills':
        setSkills(sorted);
        patchCombinedCache({ skills: sorted });
        break;
      case 'certificates':
        setCertificates(sorted);
        patchCombinedCache({ certificates: sorted });
        break;
      case 'achievements':
        setAchievements(sorted);
        patchCombinedCache({ achievements: sorted });
        break;
      case 'experience':
        setExperiences(sorted);
        patchCombinedCache({ experiences: sorted });
        break;
      case 'education':
        setEducation(sorted);
        patchCombinedCache({ education: sorted });
        break;
      case 'coding_profiles': {
        const visible = sorted.filter((p: any) => p?.visible !== false);
        setCodingProfiles(visible);
        patchCombinedCache({ codingProfiles: sorted });
        break;
      }
      case 'tools': {
        const visible = sorted.filter((t: any) => t?.isVisible !== false);
        setTools(visible);
        patchCombinedCache({ tools: sorted });
        break;
      }
      case 'testimonials': {
        const visible = sorted.filter((t: any) => t?.isVisible !== false);
        setTestimonials(visible);
        patchCombinedCache({ testimonials: sorted });
        break;
      }
      case 'articles': {
        const visible = sortPublicArticles(sorted);
        setArticles(visible);
        patchCombinedCache({ articles: sorted });
        break;
      }
    }
  };

  const applyCloudContactSection = (contactData: ContactSectionData) => {
    const cachePatch: Record<string, any> = {};
    if (contactData.settings) {
      setSettings((prev) => ({ ...prev, ...(contactData.settings as any) }));
      cachePatch.settings = contactData.settings;
    }
    if (contactData.footer) {
      setFooter(contactData.footer);
      cachePatch.footer = contactData.footer;
    }
    if (Array.isArray(contactData.socialLinks)) {
      const sorted = sortSectionItems(contactData.socialLinks);
      setSocialLinks(sorted.filter((s: any) => s?.isVisible !== false) as any);
      cachePatch.socialLinks = sorted;
    }
    if (Array.isArray(contactData.footerSocialLinks)) {
      const sorted = sortSectionItems(contactData.footerSocialLinks);
      setFooterSocialLinks(sorted.filter((s: any) => s?.isVisible !== false) as any);
      cachePatch.footerSocialLinks = sorted;
    }
    if (contactData.theme) {
      applyThemeRespectingQuery(contactData.theme);
      cachePatch.theme = contactData.theme;
    }
    if (Array.isArray(contactData.portfolioMetrics)) {
      const sorted = sortSectionItems(contactData.portfolioMetrics);
      setPortfolioMetrics(sorted.filter((m: any) => m?.visible !== false) as any);
      cachePatch.portfolioMetrics = sorted;
    }
    if (Object.keys(cachePatch).length > 0) {
      patchCombinedCache(cachePatch);
    }
  };

  const projectHoverTimeoutRef = React.useRef<any>(null);
  const articleHoverTimeoutRef = React.useRef<any>(null);

  const handleProjectMouseEnter = () => {
    setIsProjectHovered(true);
    if (projectHoverTimeoutRef.current) clearTimeout(projectHoverTimeoutRef.current);
    projectHoverTimeoutRef.current = setTimeout(() => {
      setIsProjectHovered(false);
    }, 6000); // Automatically resume after 6s of inactivity
  };

  const handleProjectMouseLeave = () => {
    if (projectHoverTimeoutRef.current) clearTimeout(projectHoverTimeoutRef.current);
    setIsProjectHovered(false);
  };

  const handleArticleMouseEnter = () => {
    setIsArticleHovered(true);
    if (articleHoverTimeoutRef.current) clearTimeout(articleHoverTimeoutRef.current);
    articleHoverTimeoutRef.current = setTimeout(() => {
      setIsArticleHovered(false);
    }, 6000); // Automatically resume after 6s of inactivity
  };

  const handleArticleMouseLeave = () => {
    if (articleHoverTimeoutRef.current) clearTimeout(articleHoverTimeoutRef.current);
    setIsArticleHovered(false);
  };

  // Auto-reset hover states on touch interaction to prevent permanent pause locks
  useEffect(() => {
    const handleResetHover = () => {
      setIsProjectHovered((prev) => (prev ? false : prev));
      setIsArticleHovered((prev) => (prev ? false : prev));
    };
    window.addEventListener('touchstart', handleResetHover, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleResetHover);
    };
  }, []);

  const [isAmbientPlaying, setIsAmbientPlaying] = useState<boolean>(() => soundFx.isAmbientPlaying());

  useEffect(() => {
    const handleAudioSync = () => {
      setIsSoundMuted(soundFx.isMuted());
      setIsAmbientPlaying(soundFx.isAmbientPlaying());
    };
    window.addEventListener('ambient-audio-state-changed', handleAudioSync);
    return () => window.removeEventListener('ambient-audio-state-changed', handleAudioSync);
  }, []);

  const handleToggleSound = () => {
    const active = soundFx.toggleAmbientSpace();
    setIsAmbientPlaying(active);
    setIsSoundMuted(soundFx.isMuted());
  };

  // Defer 3D on desktop until after initial paint; AI chat loads on demand when clicked
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      const timer = setTimeout(() => setRender3D(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Global Keyboard Shortcut & State Mutation Listener for Developer Command Console (Ctrl+K, Cmd+K, Ctrl+`)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === '`')) {
        e.preventDefault();
        setIsTerminalOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setIsTerminalOpen(false);
      }
    };

    const handleCliMutation = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { type, payload } = customEvent.detail || {};
      if (!type) return;

      switch (type) {
        case 'SET_THEME':
          setTheme((prev: any) => ({
            ...prev,
            primaryColor: payload.primaryColor,
            secondaryColor: payload.secondaryColor
          }));
          setFeedbackToast(`⚡ CLI State Mutated: Active Theme → ${String(payload.name || 'custom').toUpperCase()}`);
          break;
        case 'SET_HERO_BADGE':
          setProfile((prev: any) => ({
            ...prev,
            heroBadge: payload.heroBadge
          }));
          setFeedbackToast(`⚡ CLI State Mutated: Hero Badge → ${payload.heroBadge}`);
          break;
        case 'SET_AVAILABILITY':
          setProfile((prev: any) => ({
            ...prev,
            availability: payload.availabilityStatus,
            availabilityStatus: payload.availabilityStatus
          }));
          setFeedbackToast(`⚡ CLI State Mutated: Availability → ${payload.availabilityStatus}`);
          break;
        case 'TOGGLE_PROJECT_FEATURED':
          setProjects((prev: ProjectItem[]) =>
            prev.map(p => (p.id === payload.projectId ? { ...p, isFeatured: payload.isFeatured } : p))
          );
          setFeedbackToast(`⚡ CLI State Mutated: Project #${payload.projectId} Featured = ${payload.isFeatured}`);
          break;
        case 'FILTER_PROJECTS':
          setSelectedProjectCategory(payload.category || 'All');
          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
          setFeedbackToast(`⚡ CLI State Mutated: Projects Filter → ${payload.category}`);
          break;
        case 'SET_PROJECT_VIEW':
          setProjectDisplayMode(payload.mode === 'grid' ? 'grid' : 'showcase');
          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
          setFeedbackToast(`⚡ CLI State Mutated: Projects View → ${String(payload.mode).toUpperCase()}`);
          break;
        case 'BOOST_SKILL':
          setSkills((prev: SkillItem[]) =>
            prev.map(s => (s.id === payload.skillId ? { ...s, proficiency: payload.proficiency } : s))
          );
          setFeedbackToast(`⚡ CLI State Mutated: ${payload.name} Proficiency → ${payload.proficiency}%`);
          break;
        case 'SET_METRIC':
          setPortfolioMetrics((prev: PortfolioMetricItem[]) =>
            prev.map(m => (m.id === payload.metricId ? { ...m, value: payload.value } : m))
          );
          setFeedbackToast(`⚡ CLI State Mutated: KPI Metric Updated → ${payload.value}`);
          break;
        case 'TOGGLE_3D_CORE':
          setRender3D(Boolean(payload.enabled));
          setFeedbackToast(`⚡ CLI State Mutated: 3D Core Engine → ${payload.enabled ? 'ONLINE' : 'PAUSED'}`);
          break;
        case 'OPEN_CMS':
          if (onEnterCMS) onEnterCMS();
          break;
        case 'PULSE_TELEMETRY':
          setAnalytics((prev: any) =>
            prev
              ? {
                  ...prev,
                  totalPageViews: (prev.totalPageViews || 0) + 1,
                  uniqueVisitors: (prev.uniqueVisitors || 0) + 1
                }
              : prev
          );
          setFeedbackToast('⚡ CLI Telemetry Pulse Dispatched • Live Analytics Updated');
          break;
        case 'RESET_STATE':
          setTheme(initialThemeSettings);
          setSelectedProjectCategory('All');
          setProjectDisplayMode('showcase');
          setRender3D(true);
          setProfile((prev: any) => ({
            ...prev,
            heroBadge: initialProfile.heroBadge,
            availability: initialProfile.availability,
            availabilityStatus: initialProfile.availability
          }));
          setFeedbackToast('⚡ CLI State Reset to Default Production Baseline');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('portfolio-cli-mutation', handleCliMutation as EventListener);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('portfolio-cli-mutation', handleCliMutation as EventListener);
    };
  }, [onEnterCMS]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobileScreen(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile, { passive: true });
    return () => window.removeEventListener('resize', checkMobile);
  }, []);



  // Tablet Navigation state & ref for horizontal drag and auto-centering
  const tabletNavRef = useRef<HTMLDivElement>(null);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!tabletNavRef.current) return;
    setIsMouseDown(true);
    setStartX(e.pageX - tabletNavRef.current.offsetLeft);
    setScrollLeft(tabletNavRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    setIsMouseDown(false);
  };

  const handleMouseUp = () => {
    setIsMouseDown(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDown || !tabletNavRef.current) return;
    e.preventDefault();
    const x = e.pageX - tabletNavRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    tabletNavRef.current.scrollLeft = scrollLeft - walk;
  };

  // Center active section item in tablet navigation bar whenever activeSection changes
  useEffect(() => {
    if (tabletNavRef.current) {
      const activeEl = tabletNavRef.current.querySelector<HTMLElement>('[data-active="true"]');
      if (activeEl) {
        const nav = tabletNavRef.current;
        const navWidth = nav.clientWidth;
        const elLeft = activeEl.offsetLeft;
        const elWidth = activeEl.clientWidth;
        const targetScrollLeft = elLeft - (navWidth / 2) + (elWidth / 2);
        nav.scrollTo({
          left: targetScrollLeft,
          behavior: 'auto'
        });
      }
    }
  }, [activeSection]);

  // Enterprise Navigation System: Throttled Scroll Observer for ScrollToTop button
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      const currentScrollY = window.scrollY || 0;
      const shouldShow = currentScrollY > 200;

      setShowScrollTop((prev) => (prev !== shouldShow ? shouldShow : prev));

      // Notify parent window when scrolling near top (only when embedded in preview iframe)
      if (window.parent && window.parent !== window && currentScrollY < 50) {
        window.parent.postMessage({
          type: 'PREVIEW_ACTIVE_SECTION',
          sectionId: 'all'
        }, '*');
      }

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(handleScroll);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Listen for PREVIEW_SCROLL_TO messages from parent LivePreviewModal frame
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'PREVIEW_SCROLL_TO') {
        const targetSection = event.data.sectionId;
        if (targetSection === 'all') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const targetId = targetSection === 'techstack' ? 'techstack' :
                           targetSection === 'experience' ? 'experience' :
                           targetSection;
          const el = document.getElementById(targetId) || 
                     document.getElementById(`section-${targetId}`) ||
                     (targetId === 'experience' ? document.getElementById('timeline') : null) ||
                     (targetId === 'hero' ? document.getElementById('home') : null);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticScrollTimerRef = useRef<any>(null);
  const [forceHydrateAllSections, setForceHydrateAllSections] = useState<boolean>(false);

  // Hydrate below-the-fold chunks smoothly on first user scroll or pointer interaction (never blocking initial LCP/TBT)
  useEffect(() => {
    const triggerPreload = () => {
      preloadHeavyPortfolioChunks();
    };

    window.addEventListener('scroll', triggerPreload, { passive: true, once: true });
    window.addEventListener('pointerdown', triggerPreload, { passive: true, once: true });
    window.addEventListener('keydown', triggerPreload, { passive: true, once: true });

    return () => {
      window.removeEventListener('scroll', triggerPreload);
      window.removeEventListener('pointerdown', triggerPreload);
      window.removeEventListener('keydown', triggerPreload);
    };
  }, []);

  useEffect(() => {
    const sectionOrder: { id: string; navId: string }[] = [
      { id: "hero", navId: "about" },
      { id: "about", navId: "about" },
      { id: "projects", navId: "projects" },
      { id: "coding-profiles", navId: "coding-profiles" },
      { id: "skills", navId: "skills" },
      { id: "tools", navId: "tools" },
      { id: "experience", navId: "timeline" },
      { id: "timeline", navId: "timeline" },
      { id: "education", navId: "education" },
      { id: "credentials", navId: "credentials" },
      { id: "certificates", navId: "credentials" },
      { id: "achievements", navId: "achievements" },
      { id: "articles", navId: "articles" },
      { id: "testimonials", navId: "testimonials" },
      { id: "contact", navId: "contact" },
    ];

    let rafId = 0;

    const computeActiveSection = () => {
      rafId = 0;
      if (isProgrammaticScrollRef.current) return;

      const scrollY = window.scrollY || window.pageYOffset || 0;
      const viewportH = window.innerHeight || 800;
      const docHeight = document.documentElement.scrollHeight || 0;

      let resolvedNavId = "about";
      let resolvedRawId = "hero";

      if (scrollY < 100) {
        resolvedNavId = "about";
        resolvedRawId = "hero";
      } else if (docHeight > viewportH + 120 && scrollY + viewportH >= docHeight - 48) {
        resolvedNavId = "contact";
        resolvedRawId = "contact";
      } else {
        const activationLine = Math.min(220, Math.max(120, viewportH * 0.28));
        const seenNavIds = new Set<string>();
        const mounted: { id: string; navId: string; top: number }[] = [];

        for (const item of sectionOrder) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          const isZeroBox = rect.width === 0 && rect.height === 0;
          if (item.id === "education" && rect.height < 20) continue;
          // Skip detached or display:none elements; prefer real section containers over 0px anchor divs when same navId already found
          if (isZeroBox && seenNavIds.has(item.navId)) continue;
          if (el.offsetParent === null && window.getComputedStyle(el).position !== "fixed") continue;
          if (!seenNavIds.has(item.navId) || rect.height > 40) {
            // Replace earlier 0px anchor if a full-height section exists for the same navId
            const existingIdx = mounted.findIndex((m) => m.navId === item.navId);
            if (existingIdx >= 0) {
              if (rect.height > 40) {
                mounted[existingIdx] = { id: item.id, navId: item.navId, top: rect.top };
              }
            } else {
              mounted.push({ id: item.id, navId: item.navId, top: rect.top });
              seenNavIds.add(item.navId);
            }
          }
        }

        // Sort by visual vertical position so CMS-reordered sections track accurately too
        mounted.sort((a, b) => a.top - b.top);

        for (const sec of mounted) {
          if (sec.top <= activationLine) {
            resolvedNavId = sec.navId;
            resolvedRawId = sec.id;
          } else {
            break;
          }
        }
      }

      setActiveSection((prev) => (prev === resolvedNavId ? prev : resolvedNavId));

      if (window.parent && window.parent !== window) {
        let mappedId = resolvedRawId;
        if (mappedId === "home") mappedId = "hero";
        if (mappedId === "timeline") mappedId = "experience";
        if (scrollY < 80) mappedId = "all";
        window.parent.postMessage(
          {
            type: "PREVIEW_ACTIVE_SECTION",
            sectionId: mappedId,
          },
          "*"
        );
      }
    };

    const scheduleCheck = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(computeActiveSection);
      }
    };

    // If user manually scrolls (wheel, touch, or keyboard), immediately release programmatic scroll lock so the green underline tracks right away
    const releaseProgrammaticLock = () => {
      if (isProgrammaticScrollRef.current) {
        isProgrammaticScrollRef.current = false;
        if (programmaticScrollTimerRef.current) {
          clearTimeout(programmaticScrollTimerRef.current);
          programmaticScrollTimerRef.current = null;
        }
        scheduleCheck();
      }
    };

    const handleKeyScroll = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "PageDown" ||
        e.key === "PageUp" ||
        e.key === "Home" ||
        e.key === "End" ||
        e.key === " "
      ) {
        releaseProgrammaticLock();
      }
    };

    window.addEventListener("scroll", scheduleCheck, { passive: true });
    window.addEventListener("resize", scheduleCheck, { passive: true });
    window.addEventListener("wheel", releaseProgrammaticLock, { passive: true });
    window.addEventListener("touchstart", releaseProgrammaticLock, { passive: true });
    window.addEventListener("keydown", handleKeyScroll, { passive: true });

    // Initial sync on mount & after lazy hydration
    scheduleCheck();

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleCheck);
      window.removeEventListener("resize", scheduleCheck);
      window.removeEventListener("wheel", releaseProgrammaticLock);
      window.removeEventListener("touchstart", releaseProgrammaticLock);
      window.removeEventListener("keydown", handleKeyScroll);
    };
  }, [forceHydrateAllSections, projects.length, skills.length, certificates.length, achievements.length, experiences.length, education.length, tools.length, testimonials.length, articles.length]);

  // Prevent body scrolling when mobile drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  // Accessibility: Close mobile menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const isNavItemActive = (itemId: string, currentActive: string) => {
    if (itemId === currentActive) return true;
    if (itemId === 'about' && (currentActive === 'hero' || currentActive === 'home')) return true;
    if (itemId === 'hero' && (currentActive === 'hero' || currentActive === 'home')) return true;
    if (itemId === 'timeline' && (currentActive === 'experience' || currentActive === 'timeline')) return true;
    if (itemId === 'credentials' && (currentActive === 'credentials' || currentActive === 'certificates')) return true;
    if (itemId === 'skills' && (currentActive === 'skills' || currentActive === 'techstack')) return true;
    return false;
  };

  const scrollToSection = (targetId: string, e?: React.SyntheticEvent) => {
    if (e) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
    }

    setMobileMenuOpen(false);
    document.body.style.overflow = 'unset';

    const normalizedId = 
      targetId === 'home' ? 'hero' :
      targetId === 'experience' ? 'timeline' :
      targetId === 'certificates' ? 'credentials' :
      targetId === 'techstack' ? 'skills' :
      targetId;

    const findTargetElement = () => {
      return (
        document.getElementById(normalizedId) || 
        document.getElementById(`section-${normalizedId}`) ||
        (normalizedId === 'timeline' ? (document.getElementById('experience') || document.getElementById('timeline')) : null) ||
        (normalizedId === 'experience' ? (document.getElementById('experience') || document.getElementById('timeline')) : null) ||
        (normalizedId === 'hero' ? (document.getElementById('hero') || document.getElementById('home')) : null) ||
        (normalizedId === 'home' ? (document.getElementById('home') || document.getElementById('hero')) : null) ||
        (normalizedId === 'credentials' ? (document.getElementById('credentials') || document.getElementById('certificates')) : null) ||
        (normalizedId === 'certificates' ? (document.getElementById('certificates') || document.getElementById('credentials')) : null) ||
        (normalizedId === 'skills' ? (document.getElementById('skills') || document.getElementById('techstack')) : null) ||
        (normalizedId === 'techstack' ? (document.getElementById('techstack') || document.getElementById('skills')) : null) ||
        (normalizedId === 'education' ? document.getElementById('education') : null) ||
        (normalizedId === 'articles' ? document.getElementById('articles') : null) ||
        (normalizedId === 'testimonials' ? document.getElementById('testimonials') : null) ||
        (normalizedId === 'coding-profiles' ? document.getElementById('coding-profiles') : null) ||
        (normalizedId === 'tools' ? document.getElementById('tools') : null) ||
        (normalizedId === 'achievements' ? document.getElementById('achievements') : null) ||
        (normalizedId === 'about' ? document.getElementById('about') : null) ||
        (normalizedId === 'projects' ? document.getElementById('projects') : null) ||
        (normalizedId === 'hire-me' ? document.getElementById('hire-me') : null) ||
        (normalizedId === 'contact' ? document.getElementById('contact') : null)
      );
    };

    // Ensure all lazy sections are immediately hydrated prior to programmatic jump
    preloadHeavyPortfolioChunks();
    setForceHydrateAllSections(true);

    const performJump = () => {
      const element = findTargetElement();
      if (element) {
        const headerOffset = 76;
        const elementTop = element.getBoundingClientRect().top + window.scrollY;
        const offsetPosition = Math.max(0, elementTop - headerOffset);
        const distance = Math.abs(offsetPosition - window.scrollY);
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const isInstant = prefersReducedMotion || (normalizedId !== 'hire-me' && distance > 800);

        isProgrammaticScrollRef.current = true;
        if (programmaticScrollTimerRef.current) {
          clearTimeout(programmaticScrollTimerRef.current);
        }
        programmaticScrollTimerRef.current = setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, isInstant ? 160 : 520);

        setActiveSection(normalizedId === 'hero' || normalizedId === 'home' ? 'about' : normalizedId);

        if (window.history && window.history.replaceState) {
          try {
            window.history.replaceState(null, '', `#${normalizedId}`);
          } catch (err) {
            // Ignore state mutation errors in sandboxed iframes
          }
        }

        // Smooth scroll for Hire Me & nearby sections; instant jump for long-distance navigation
        window.scrollTo({
          top: offsetPosition,
          behavior: isInstant ? 'auto' : 'smooth'
        });
      }
    };

    performJump();
    if (!forceHydrateAllSections) {
      requestAnimationFrame(performJump);
    }
  };

  const handleNavLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    soundFx.playTab(880);
    scrollToSection(targetId, e);
  };

  const techString = useMemo(() => {
    return (technologies || [])
      .filter((t: any) => t.enabled !== false)
      .sort((a: any, b: any) => ((a.order ?? a.displayOrder) || 0) - ((b.order ?? b.displayOrder) || 0))
      .map((t: any) => t.name)
      .join(" • ");
  }, [technologies]);

  const marqueeTechItems = useMemo(() => {
    const fromTech = (technologies || [])
      .filter((t: any) => t.enabled !== false && t.name)
      .sort((a: any, b: any) => ((a.order ?? a.displayOrder) || 0) - ((b.order ?? b.displayOrder) || 0))
      .map((t: any) => String(t.name).trim());

    const fromSkills = (skills || [])
      .filter((s: any) => s.name)
      .map((s: any) => String(s.name).trim());

    const enterpriseDefaults = [
      'Java 21',
      'Spring Boot 3',
      'React 19',
      'TypeScript',
      'Microservices',
      'Apache Kafka',
      'PostgreSQL',
      'MySQL',
      'Redis',
      'Docker',
      'Kubernetes',
      'AWS Cloud',
      'System Design',
      'GraphQL',
      'Terraform',
      'CI/CD Pipelines',
    ];

    const seen = new Set<string>();
    const combined: string[] = [];

    for (const item of [...fromTech, ...fromSkills, ...enterpriseDefaults]) {
      const key = item.toLowerCase();
      if (item && !seen.has(key)) {
        seen.add(key);
        combined.push(item);
      }
    }

    return combined.slice(0, 18);
  }, [technologies, skills]);

  // Filter/tab selection for skills and projects
  const [selectedSkillCategory, setSelectedSkillCategory] = useState<string>('All');
  const [brandLogoFailed, setBrandLogoFailed] = useState(false);
  const [footerLogoFailed, setFooterLogoFailed] = useState(false);

  // Professional Day & Night (Sun / Moon) theme mode: honors saved choice first, otherwise follows system theme
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('portfolio_theme_mode');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: light)').matches
    ) {
      return 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'light') {
      import('../styles/dayMode.css').catch(() => {});
    }
    root.setAttribute('data-theme', themeMode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeMode === 'light' ? '#F8FAFC' : '#020617');
    }
  }, [themeMode]);

  // Follow system OS Day/Night changes automatically when the visitor has not locked a manual preference
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-color-scheme: light)');
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem('portfolio_theme_mode');
        if (saved === 'light' || saved === 'dark') return;
      } catch {}
      setThemeMode(e.matches ? 'light' : 'dark');
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleSystemThemeChange);
      return () => mql.removeEventListener('change', handleSystemThemeChange);
    }
    mql.addListener(handleSystemThemeChange);
    return () => mql.removeListener(handleSystemThemeChange);
  }, []);

  const handleToggleThemeMode = () => {
    soundFx.playClick(themeMode === 'dark' ? 680 : 520);
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('portfolio_theme_mode', next);
      } catch {}
      return next;
    });
  };

  const brandLogoSrc = useMemo(() => {
    const resolved =
      (profile?.profileImage || '').trim() ||
      (profile?.websiteLogo || profile?.logoUrl || '').trim() ||
      (profile?.heroAvatar || '').trim() ||
      (profile?.aboutImage || '').trim() ||
      '';
    if (
      resolved === '/assets/aistudio/chandru_portrait_cutout.png' ||
      resolved === '/assets/aistudio/chandru_portrait_cutout.webp'
    ) {
      return '/assets/aistudio/chandru_portrait_avatar.webp';
    }
    return resolved;
  }, [profile?.profileImage, profile?.websiteLogo, profile?.logoUrl, profile?.heroAvatar, profile?.aboutImage]);

  const isCustomBrandLogo = Boolean(
    (profile?.profileImage || profile?.websiteLogo || profile?.logoUrl || '').trim()
  );

  const footerLogoSrc = useMemo(() => {
    const dedicatedFooter =
      (profile?.footerImage || '').trim() ||
      (footer?.logoUrl || '').trim();
    return dedicatedFooter || brandLogoSrc;
  }, [profile?.footerImage, footer?.logoUrl, brandLogoSrc]);

  const isDedicatedFooterLogo = Boolean(
    (profile?.footerImage || '').trim() || (footer?.logoUrl || '').trim()
  );

  const navbarBrandName = useMemo(() => {
    return (
      (profile?.logoText || '').trim() ||
      (profile?.displayName || '').trim() ||
      (profile?.fullName || '').trim() ||
      'Chandru M'
    );
  }, [profile?.logoText, profile?.displayName, profile?.fullName]);

  useEffect(() => {
    setBrandLogoFailed(false);
  }, [brandLogoSrc]);

  useEffect(() => {
    setFooterLogoFailed(false);
  }, [footerLogoSrc]);

  // Keep browser tab favicon synchronized & cached in localStorage on every profile/cloud update
  useEffect(() => {
    const activeFav = typeof profile?.faviconUrl === 'string' ? profile.faviconUrl.trim() : '';
    if (activeFav) {
      updateFavicon(activeFav);
    }
  }, [profile?.faviconUrl]);

  const displayTools = useMemo(() => {
    return tools.length > 0 ? tools : initialTools;
  }, [tools]);

  const toolCategories = useMemo(() => {
    const cats = Array.from(new Set(displayTools.map(t => t.category).filter(Boolean)));
    return ['All', ...cats];
  }, [displayTools]);

  const filteredTools = useMemo(() => {
    let list = displayTools.filter(t => {
      const matchesCategory = selectedToolCategory === 'All' || t.category === selectedToolCategory;
      const q = toolSearchQuery.trim().toLowerCase();
      const matchesSearch = !q || 
        t.name.toLowerCase().includes(q) || 
        (t.category && t.category.toLowerCase().includes(q)) || 
        (t.description && t.description.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });

    if (toolSortMode === 'featured') {
      return [...list].sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    } else if (toolSortMode === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    return [...list].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  }, [displayTools, selectedToolCategory, toolSearchQuery, toolSortMode]);

  const displayArticles = useMemo(() => {
    const raw = articles.length > 0 ? articles : initialArticles;
    return raw
      .filter((a) => a.isPublished !== false)
      .slice()
      .sort(
        (a, b) =>
          (a.displayOrder ?? a.order ?? 999) -
          (b.displayOrder ?? b.order ?? 999)
      );
  }, [articles]);

  const articleCategories = useMemo(() => {
    const cats = Array.from(new Set(displayArticles.map(a => a.category).filter(Boolean)));
    return ['All', ...cats];
  }, [displayArticles]);

  const filteredArticles = useMemo(() => {
    return displayArticles.filter(a => {
      if (showFeaturedArticlesOnly && !a.isFeatured) return false;
      const matchesCategory = selectedArticleCategory === 'All' || a.category === selectedArticleCategory;
      if (!matchesCategory) return false;
      const q = articleSearchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        (a.title || '').toLowerCase().includes(q) ||
        ((a.excerpt || (a as any).summary || '').toLowerCase().includes(q)) ||
        ((a.executiveSummary || '').toLowerCase().includes(q)) ||
        (Array.isArray(a.keyTakeaways) && a.keyTakeaways.some(k => (k || '').toLowerCase().includes(q))) ||
        (a.tags && a.tags.some(tag => tag.toLowerCase().includes(q))) ||
        (a.category && a.category.toLowerCase().includes(q))
      );
    });
  }, [displayArticles, selectedArticleCategory, articleSearchQuery, showFeaturedArticlesOnly]);

  const certOrganizations = useMemo(() => {
    const orgs = new Set<string>();
    certificates.forEach(c => {
      if (c.issuingOrganization) orgs.add(c.issuingOrganization);
    });
    return ['All', ...Array.from(orgs)];
  }, [certificates]);

  const filteredCertificates = useMemo(() => {
    return certificates.filter(cert => {
      const matchOrg = selectedCertOrg === 'All' || (cert.issuingOrganization || '').toLowerCase() === selectedCertOrg.toLowerCase();
      const q = certSearchQuery.trim().toLowerCase();
      const matchQuery = !q || 
        (cert.name || '').toLowerCase().includes(q) ||
        (cert.issuingOrganization || '').toLowerCase().includes(q) ||
        (cert.credentialId || '').toLowerCase().includes(q);
      return matchOrg && matchQuery;
    });
  }, [certificates, selectedCertOrg, certSearchQuery]);

  // Article Autoplay interval with speed control, pause-on-hover, & viewport gating
  useEffect(() => {
    if (!isArticleAutoplay || isArticleHovered || filteredArticles.length <= 1 || activeSection !== 'articles') return;
    const interval = setInterval(() => {
      setActiveArticleIndex(prev => (prev + 1) % filteredArticles.length);
    }, articleAutoplaySpeed);
    return () => clearInterval(interval);
  }, [isArticleAutoplay, isArticleHovered, filteredArticles.length, articleAutoplaySpeed, activeSection]);

  // Ensure active article index stays within bounds when category/search filter changes
  useEffect(() => {
    if (activeArticleIndex >= filteredArticles.length && filteredArticles.length > 0) {
      setActiveArticleIndex(0);
    }
  }, [filteredArticles.length, activeArticleIndex]);

  const displayProjects = useMemo(() => {
    const raw = projects.length > 0 ? projects : initialProjects;
    return raw
      .filter((p) => (p as any).isVisible !== false)
      .slice()
      .sort(
        (a, b) =>
          (a.displayOrder ?? (a as any).order ?? 999) -
          (b.displayOrder ?? (b as any).order ?? 999)
      );
  }, [projects]);

  const projectCategories = useMemo(() => {
    const cats = Array.from(new Set(displayProjects.map(p => p.category).filter(Boolean)));
    return ['All', ...cats];
  }, [displayProjects]);

  const filteredProjects = useMemo(() => {
    return displayProjects.filter(p => {
      const matchesCategory = selectedProjectCategory === 'All' || p.category === selectedProjectCategory;
      const matchesFeatured = !showFeaturedProjectsOnly || Boolean(p.isFeatured);
      const q = projectSearchQuery.trim().toLowerCase();
      const projectTags = (p as any).tags || p.skills || [];
      const matchesSearch = !q || 
        p.title.toLowerCase().includes(q) || 
        ((p.description || '').toLowerCase().includes(q)) || 
        ((p.role || '').toLowerCase().includes(q)) ||
        ((p.architectureType || '').toLowerCase().includes(q)) ||
        (projectTags.some((tag: string) => tag.toLowerCase().includes(q))) ||
        (p.category && p.category.toLowerCase().includes(q));
      return matchesCategory && matchesFeatured && matchesSearch;
    });
  }, [displayProjects, selectedProjectCategory, showFeaturedProjectsOnly, projectSearchQuery]);

  // Ensure active index stays within bounds when category/search filter changes
  useEffect(() => {
    if (activeProjectIndex >= filteredProjects.length && filteredProjects.length > 0) {
      setActiveProjectIndex(0);
    }
    setExplorerFrameIndex(0);
    setExplorerMediaTab('screenshots');
  }, [filteredProjects.length, activeProjectIndex]);

  const displayTestimonials = useMemo(() => {
    return testimonials.length > 0 ? testimonials : initialTestimonials;
  }, [testimonials]);

  const sectionLayouts = useMemo(
    () => sanitizeSectionLayoutsConfig(profile?.sectionLayouts),
    [profile?.sectionLayouts]
  );

  useEffect(() => {
    if (!isTestimonialAutoplay || displayTestimonials.length <= 1 || activeSection !== 'testimonials') return;
    const interval = setInterval(() => {
      setActiveTestimonialIndex(prev => (prev + 1) % displayTestimonials.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [isTestimonialAutoplay, displayTestimonials.length, activeSection]);
  const [selectedAchievementCategory, setSelectedAchievementCategory] = useState<string>('All');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isInitialBootSkeleton, setIsInitialBootSkeleton] = useState<boolean>(true);
  const bootStartedAtRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : Date.now());
  const [isBackendOffline, setIsBackendOffline] = useState<boolean>(false);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);

  // Release initial skeletal boot screen smoothly once live payload resolves (or after safety cap)
  useEffect(() => {
    if (!isInitialBootSkeleton) return;
    if (!isLoading) {
      const elapsed =
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) -
        bootStartedAtRef.current;
      const minSkeletonMs = prefersReduced ? 0 : 420;
      const remaining = Math.max(0, minSkeletonMs - elapsed);
      const timer = window.setTimeout(() => {
        setIsInitialBootSkeleton(false);
      }, remaining);
      return () => window.clearTimeout(timer);
    }
    const hardCapTimer = window.setTimeout(() => {
      setIsInitialBootSkeleton(false);
    }, 2400);
    return () => window.clearTimeout(hardCapTimer);
  }, [isLoading, isInitialBootSkeleton, prefersReduced]);

  // Expanded Project Details Modal State & Deep-Link Highlight State
  const [selectedProjectForModal, setSelectedProjectForModal] = useState<ProjectItem | null>(null);
  const [selectedAchievementForModal, setSelectedAchievementForModal] = useState<AchievementItem | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [highlightedProjectId, setHighlightedProjectId] = useState<string | number | null>(null);
  const projectHighlightTimerRef = useRef<number | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  // Loaded successfully notification
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const isValidResumeUrl = (url: string | null | undefined): boolean => {
    if (!url) {
      return Boolean(activeResume?.fileUrl && activeResume.fileUrl.trim());
    }
    const cleanUrl = url.trim();
    if (cleanUrl === '' || cleanUrl === 'null' || cleanUrl === 'undefined') {
      return Boolean(activeResume?.fileUrl && activeResume.fileUrl.trim());
    }
    return (
      cleanUrl === CLOUD_RESUME_POINTER ||
      cleanUrl.startsWith('/') ||
      cleanUrl.startsWith('http://') ||
      cleanUrl.startsWith('https://') ||
      cleanUrl.startsWith('data:application/pdf') ||
      cleanUrl.startsWith('data:application/vnd.openxmlformats')
    );
  };

  // Tracking functions
  const trackClick = async (elementId: string, label: string) => {
    try {
      const res = await fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'click',
          metadata: { elementId, label }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'success') {
          setAnalytics(data.analytics);
        }
      }
    } catch (e) {
      console.error('Click tracking failed:', e);
    }
  };

  const trackProjectView = async (slug: string, title: string) => {
    try {
      const res = await fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'project_view',
          metadata: { slug, title }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'success') {
          setAnalytics(data.analytics);
        }
      }
    } catch (e) {
      console.error('Project view tracking failed:', e);
    }
  };

  useEffect(() => {
    return () => {
      if (projectHighlightTimerRef.current) {
        window.clearTimeout(projectHighlightTimerRef.current);
      }
    };
  }, []);

  // Shared Project Deep-Link & Modal Trigger (used by Command Console Ctrl+K and Ask CHANDRU's AI)
  const openProjectById = useCallback(
    (projectIdOrSlug: string | number) => {
      const query = String(projectIdOrSlug ?? '').trim();
      if (!query) return;
      const queryLower = query.toLowerCase();

      const targetProject =
        projects.find((p) => String(p.id) === query) ||
        projects.find((p) => (p.slug || '').trim().toLowerCase() === queryLower) ||
        projects.find((p) => (p.title || '').trim().toLowerCase() === queryLower) ||
        projects.find((p) => (p.title || '').trim().toLowerCase().includes(queryLower));

      if (!targetProject) return;

      // Ensure Projects section is hydrated and no active filter hides the target project
      setForceHydrateAllSections(true);
      setSelectedProjectCategory('All');
      setShowFeaturedProjectsOnly(false);
      setProjectSearchQuery('');

      // Briefly highlight the target project card
      setHighlightedProjectId(targetProject.id);
      if (projectHighlightTimerRef.current) {
        window.clearTimeout(projectHighlightTimerRef.current);
      }
      projectHighlightTimerRef.current = window.setTimeout(() => {
        setHighlightedProjectId((current) =>
          String(current) === String(targetProject.id) ? null : current
        );
      }, 2800);

      // Smoothly scroll to the exact project card anchor (with retry after filter reset/hydration)
      const anchorId = `project-${targetProject.id}`;
      const scrollToAnchor = () => {
        const cardEl = document.getElementById(anchorId);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
          return true;
        }
        const sectionEl = document.getElementById('projects');
        if (sectionEl) {
          sectionEl.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        }
        return false;
      };

      if (!scrollToAnchor()) {
        window.setTimeout(scrollToAnchor, 140);
      }

      // Open the project's full detail modal immediately
      setSelectedProjectForModal(targetProject);
      setActiveSlideIndex(0);
      void trackProjectView(targetProject.slug || String(targetProject.id), targetProject.title);
    },
    [projects, prefersReduced]
  );

  const trackResumeDownload = async () => {
    try {
      const res = await fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'resume_download'
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'success') {
          setAnalytics(data.analytics);
        }
      }
    } catch (e) {
      console.error('Resume download tracking failed:', e);
    }
  };

  const openBase64ResumeBlob = (dataUrl: string, fallbackMime = 'application/pdf') => {
    const commaIndex = dataUrl.indexOf(',');
    const header = commaIndex > 0 ? dataUrl.substring(0, commaIndex) : '';
    const mimeMatch = header.match(/^data:([^;]+);base64$/i);
    const mimeType = mimeMatch?.[1] || fallbackMime;
    const base64Data = commaIndex >= 0 ? dataUrl.substring(commaIndex + 1) : dataUrl;
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  const handleViewResume = async (e: React.MouseEvent<HTMLAnchorElement>, trackingKey: string, trackingLabel: string) => {
    e.preventDefault();
    trackClick(trackingKey, trackingLabel);

    const syncedResumeUrl = typeof profile?.resumeUrl === 'string' ? profile.resumeUrl.trim() : '';

    // 1. Prioritize live Firestore-synced dedicated resume doc (portfolio_public/resume — supports PDFs up to 3.5 MB + URLs)
    let resolvedActiveResume: any = activeResume;
    if (
      syncedResumeUrl === CLOUD_RESUME_POINTER &&
      !(resolvedActiveResume?.__cloudSynced && resolvedActiveResume?.fileUrl)
    ) {
      const freshCloudResume = await fetchActiveResumeFromFirestore().catch(() => null);
      if (freshCloudResume) {
        resolvedActiveResume = freshCloudResume;
        setActiveResume(freshCloudResume as any);
      }
    }

    if (resolvedActiveResume?.__cloudSynced && resolvedActiveResume?.fileUrl) {
      const cloudUrl = String(resolvedActiveResume.fileUrl).trim();
      if (cloudUrl.startsWith('data:')) {
        try {
          const blob = openBase64ResumeBlob(cloudUrl, resolvedActiveResume.fileType || 'application/pdf');
          const blobUrl = URL.createObjectURL(blob);
          window.open(blobUrl, '_blank', 'noopener,noreferrer');
          return;
        } catch (err) {
          console.warn("Cloud resume base64 blob view fallback:", err);
        }
      } else if (isValidResumeUrl(cloudUrl) && !cloudUrl.startsWith('/api/resume')) {
        window.open(toDirectResumeViewUrl(cloudUrl), '_blank', 'noopener,noreferrer');
        return;
      }
    }

    // 2. Next check live Firestore-synced profile.resumeUrl (direct/Google Drive URL or inline data URL)
    if (syncedResumeUrl && syncedResumeUrl.startsWith('data:')) {
      try {
        const blob = openBase64ResumeBlob(syncedResumeUrl);
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        return;
      } catch (err) {
        console.warn("Synced base64 blob view fallback:", err);
      }
    }

    if (
      syncedResumeUrl !== CLOUD_RESUME_POINTER &&
      isValidResumeUrl(syncedResumeUrl) &&
      !syncedResumeUrl.startsWith('/api/resume') &&
      !syncedResumeUrl.startsWith('data:')
    ) {
      window.open(toDirectResumeViewUrl(syncedResumeUrl), '_blank', 'noopener,noreferrer');
      return;
    }

    // 3. Fallback to activeResume data URL or remote URL
    if (resolvedActiveResume?.fileUrl && resolvedActiveResume.fileUrl.startsWith('data:')) {
      try {
        const blob = openBase64ResumeBlob(resolvedActiveResume.fileUrl, resolvedActiveResume.fileType || 'application/pdf');
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        return;
      } catch (err) {
        console.warn("Base64 blob view fallback:", err);
      }
    }

    if (
      isValidResumeUrl(resolvedActiveResume?.fileUrl) &&
      !resolvedActiveResume?.fileUrl?.startsWith('/api/resume') &&
      !resolvedActiveResume?.fileUrl?.startsWith('data:') &&
      resolvedActiveResume?.fileUrl !== CLOUD_RESUME_POINTER
    ) {
      window.open(toDirectResumeViewUrl(resolvedActiveResume.fileUrl), '_blank', 'noopener,noreferrer');
      return;
    }

    // 4. Backend view endpoint with cache-buster
    const targetUrl = resolvedActiveResume?.id
      ? `/api/resume/${resolvedActiveResume.id}/file?t=${Date.now()}`
      : `/api/resume/view?t=${Date.now()}`;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadResume = async (e: React.MouseEvent<HTMLAnchorElement>, trackingKey: string, trackingLabel: string) => {
    e.preventDefault();
    trackClick(trackingKey, trackingLabel);
    trackResumeDownload();

    const syncedResumeUrl = typeof profile?.resumeUrl === 'string' ? profile.resumeUrl.trim() : '';

    let resolvedActiveResume: any = activeResume;
    if (
      syncedResumeUrl === CLOUD_RESUME_POINTER &&
      !(resolvedActiveResume?.__cloudSynced && resolvedActiveResume?.fileUrl)
    ) {
      const freshCloudResume = await fetchActiveResumeFromFirestore().catch(() => null);
      if (freshCloudResume) {
        resolvedActiveResume = freshCloudResume;
        setActiveResume(freshCloudResume as any);
      }
    }

    const candidateName = (profile?.fullName || profile?.displayName || 'Chandru_Mohan').replace(/\s+/g, '_');
    const fileName =
      (resolvedActiveResume?.__cloudSynced && resolvedActiveResume?.fileName) ||
      (typeof profile?.resumeFileName === 'string' && profile.resumeFileName.trim()) ||
      resolvedActiveResume?.fileName ||
      `${candidateName}_Resume.pdf`;

    const triggerBlobDownload = (dataUrl: string, fallbackMime = 'application/pdf') => {
      const blob = openBase64ResumeBlob(dataUrl, fallbackMime);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
      setFeedbackToast('✅ CV Resume downloaded successfully!');
      setTimeout(() => setFeedbackToast(null), 3500);
    };

    const triggerRemoteUrlDownload = async (remoteUrl: string) => {
      const directDownloadUrl = toDirectResumeDownloadUrl(remoteUrl);
      const isGoogleDriveLink = /drive\.google\.com|docs\.google\.com/i.test(directDownloadUrl);

      if (!isGoogleDriveLink) {
        try {
          const directRes = await fetch(directDownloadUrl);
          if (directRes.ok) {
            const blob = await directRes.blob();
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = fileName;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);

            setFeedbackToast('✅ CV Resume downloaded successfully!');
            setTimeout(() => setFeedbackToast(null), 3500);
            return;
          }
        } catch {
          // Cross-origin direct link — fall through to direct anchor download/open below
        }
      }

      const directLink = document.createElement('a');
      directLink.href = directDownloadUrl;
      directLink.download = fileName;
      directLink.target = '_blank';
      directLink.rel = 'noopener noreferrer';
      directLink.style.display = 'none';
      document.body.appendChild(directLink);
      directLink.click();
      document.body.removeChild(directLink);

      setFeedbackToast('✅ CV Resume download started!');
      setTimeout(() => setFeedbackToast(null), 3500);
    };

    // 1. Prioritize live Firestore-synced dedicated resume doc (portfolio_public/resume)
    if (resolvedActiveResume?.__cloudSynced && resolvedActiveResume?.fileUrl) {
      const cloudUrl = String(resolvedActiveResume.fileUrl).trim();
      if (cloudUrl.startsWith('data:')) {
        try {
          triggerBlobDownload(cloudUrl, resolvedActiveResume.fileType || 'application/pdf');
          return;
        } catch (err) {
          console.warn("Cloud resume base64 direct download fallback:", err);
        }
      } else if (isValidResumeUrl(cloudUrl) && !cloudUrl.startsWith('/api/resume')) {
        await triggerRemoteUrlDownload(cloudUrl);
        return;
      }
    }

    // 2. Next check live Firestore-synced profile.resumeUrl (base64 data URL or direct/Google Drive link)
    if (syncedResumeUrl && syncedResumeUrl.startsWith('data:')) {
      try {
        triggerBlobDownload(syncedResumeUrl);
        return;
      } catch (err) {
        console.warn("Synced base64 direct download fallback:", err);
      }
    }

    if (
      syncedResumeUrl !== CLOUD_RESUME_POINTER &&
      isValidResumeUrl(syncedResumeUrl) &&
      !syncedResumeUrl.startsWith('/api/resume') &&
      !syncedResumeUrl.startsWith('data:')
    ) {
      await triggerRemoteUrlDownload(syncedResumeUrl);
      return;
    }

    // 3. Fallback to activeResume direct base64 data URL
    if (resolvedActiveResume?.fileUrl && resolvedActiveResume.fileUrl.startsWith('data:')) {
      try {
        triggerBlobDownload(resolvedActiveResume.fileUrl, resolvedActiveResume.fileType || 'application/pdf');
        return;
      } catch (err) {
        console.warn("Base64 direct download fallback:", err);
      }
    }

    const backendDownloadUrl = resolvedActiveResume?.id
      ? `/api/resume/${resolvedActiveResume.id}/download?fileName=${encodeURIComponent(fileName)}&t=${Date.now()}`
      : `/api/resume/download?fileName=${encodeURIComponent(fileName)}&url=${encodeURIComponent(syncedResumeUrl === CLOUD_RESUME_POINTER ? '' : syncedResumeUrl)}&t=${Date.now()}`;

    try {
      const res = await fetch(backendDownloadUrl);
      if (res.ok) {
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
        
        setFeedbackToast('✅ CV Resume downloaded successfully!');
        setTimeout(() => setFeedbackToast(null), 3500);
        return;
      }
    } catch (err) {
      console.warn("Direct blob fetch fallback:", err);
    }

    // 4. Direct browser navigation to download endpoint
    const fallbackLink = document.createElement('a');
    fallbackLink.href = backendDownloadUrl;
    fallbackLink.download = fileName;
    fallbackLink.style.display = 'none';
    document.body.appendChild(fallbackLink);
    fallbackLink.click();
    document.body.removeChild(fallbackLink);

    setFeedbackToast('✅ CV Resume download started!');
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  // Fetch all resources on mount from backend APIs
  const fetchAllDataWithRetry = async (attempt = 1, showLoading = true) => {
    try {
      if (showLoading && !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      setIsBackendOffline(false);
      if (attempt > 1) {
        setIsRetrying(true);
      }

      const cacheBuster = `t=${Date.now()}`;

      // Fetch authoritative Firestore cloud docs in parallel with optional /api/portfolio-combined fallback
      // so Firestore NEVER gets blocked or overwritten by a cold/failed serverless /api response.
      const [apiResponse, cloudSections, cloudProfile, cloudActiveResume] = await Promise.all([
        fetch(`/api/portfolio-combined?${cacheBuster}`).catch(() => null),
        fetchAllPortfolioSectionsFromFirestore().catch(() => null),
        fetchProfileFromFirestore().catch(() => null),
        fetchActiveResumeFromFirestore().catch(() => null),
      ]);

      const data: any =
        apiResponse && apiResponse.ok
          ? await apiResponse.json().catch(() => ({}))
          : {};

      if (!apiResponse?.ok && !cloudSections && !cloudProfile && !cloudActiveResume) {
        throw new Error('Both combined portfolio API and Firestore fetches were unavailable');
      }

      const cloudLists = cloudSections?.lists;
      const cloudContact = cloudSections?.contact?.exists ? cloudSections.contact.data : null;

      // Sort all portfolio entities strictly by admin displayOrder
      const byOrder = (a: any, b: any) =>
        (a?.displayOrder ?? a?.order ?? 999) - (b?.displayOrder ?? b?.order ?? 999);

      const resolveList = (docId: PortfolioListSectionDocId, apiItems: any[]) => {
        const snap = cloudLists?.[docId];
        if (snap?.exists) {
          cloudHydratedDocsRef.current.add(docId);
          return sortSectionItems(snap.items);
        }
        if (cloudHydratedDocsRef.current.has(docId) || snap?.errorCode) {
          return null; // Already hydrated by live Firestore onSnapshot or transient read error — never revert to bundled defaults
        }
        return [...(apiItems || [])].sort(byOrder);
      };

      const nextProjects = resolveList('projects', data.projects || []);
      if (nextProjects) setProjects(nextProjects);

      const nextSkills = resolveList('skills', data.skills || []);
      if (nextSkills) setSkills(nextSkills);

      const nextCerts = resolveList('certificates', data.certificates || []);
      if (nextCerts) setCertificates(nextCerts);

      const nextAchievements = resolveList('achievements', data.achievements || []);
      if (nextAchievements) setAchievements(nextAchievements);

      const nextExperiences = resolveList('experience', data.experiences || []);
      if (nextExperiences) setExperiences(nextExperiences);

      const nextEducation = resolveList('education', data.education || []);
      if (nextEducation) setEducation(nextEducation);

      setAnalytics(data.analytics);

      const rawProfiles =
        data.codingProfiles && data.codingProfiles.length > 0
          ? data.codingProfiles
          : initialCodingProfiles;
      const nextCodingProfiles = resolveList('coding_profiles', rawProfiles);
      if (nextCodingProfiles) {
        setCodingProfiles(nextCodingProfiles.filter((p: any) => p.visible !== false));
      }

      const nextTools = resolveList('tools', data.tools || []);
      if (nextTools) {
        setTools(nextTools.filter((t: any) => t.isVisible !== false));
      }

      const nextTestimonials = resolveList('testimonials', Array.isArray(data.testimonials) ? data.testimonials : []);
      if (nextTestimonials) {
        setTestimonials(nextTestimonials.filter((t: any) => t.isVisible !== false));
      }

      if (data.technologies && Array.isArray(data.technologies)) {
        const sortedTechnologies = [...data.technologies].sort(
          (a: any, b: any) => ((a.order ?? a.displayOrder) || 0) - ((b.order ?? b.displayOrder) || 0)
        );
        setTechnologies(sortedTechnologies);
      }

      const nextArticles = resolveList('articles', Array.isArray(data.articles) ? data.articles : []);
      if (nextArticles) {
        setArticles(sortPublicArticles(nextArticles));
      }

      // Authoritative Contact / Footer / Social Links / Settings / Theme / Metrics
      if (cloudContact) {
        cloudHydratedDocsRef.current.add('contact');
        applyCloudContactSection({
          settings: cloudContact.settings || data.settings,
          footer: cloudContact.footer || data.footer,
          socialLinks: Array.isArray(cloudContact.socialLinks) ? cloudContact.socialLinks : (data.socialLinks || []),
          footerSocialLinks: Array.isArray(cloudContact.footerSocialLinks)
            ? cloudContact.footerSocialLinks
            : (data.footerSocialLinks || []),
          theme: cloudContact.theme || data.theme,
          portfolioMetrics: Array.isArray(cloudContact.portfolioMetrics)
            ? cloudContact.portfolioMetrics
            : (data.portfolioMetrics || []),
        });
      } else if (!cloudHydratedDocsRef.current.has('contact')) {
        setSettings(data.settings);
        setSocialLinks((data.socialLinks || []).filter((s: any) => s.isVisible !== false).sort(byOrder));
        const visibleFooterLinks = (data.footerSocialLinks || [])
          .filter((s: any) => s.isVisible !== false)
          .sort(byOrder);
        setFooterSocialLinks(visibleFooterLinks);
        if (data.portfolioMetrics && Array.isArray(data.portfolioMetrics)) {
          const visibleMetrics = [...data.portfolioMetrics]
            .filter((m: any) => m.visible !== false)
            .sort(byOrder);
          setPortfolioMetrics(visibleMetrics);
        }
      }

      // Authoritative Firestore active resume ALWAYS wins over bundled/cold /api and stale localStorage
      let finalActiveResume = cloudActiveResume || data.activeResume;
      if (cloudActiveResume) {
        cloudHydratedDocsRef.current.add('resume');
      } else {
        try {
          const localActive = localStorage.getItem('cms_custom_active_resume');
          if (localActive) {
            const parsed = JSON.parse(localActive);
            if (parsed && (parsed.fileUrl?.startsWith('data:') || !finalActiveResume || (parsed.updatedAt && parsed.updatedAt > (finalActiveResume.updatedAt || '')))) {
              finalActiveResume = parsed;
            }
          }
        } catch (e) {}
      }

      // Merge server profile with authoritative Firestore cloud profile and any unsynced local Admin edits
      // (Firestore ALWAYS wins over bundled/cold serverless db.json even if db.json has a future timestamp)
      let finalProfile = data.profile ? { ...data.profile } : { ...initialProfile };
      const hasCloudProfile = Boolean(cloudProfile);
      if (cloudProfile) {
        cloudHydratedDocsRef.current.add('profile');
        finalProfile = mergeProfileRevisions(finalProfile, cloudProfile, true);
      }

      try {
        const localOverrideRaw = localStorage.getItem('cms_profile_overrides');
        if (localOverrideRaw) {
          const localOverride = JSON.parse(localOverrideRaw);
          if (localOverride && typeof localOverride === 'object') {
            const localTs = parseProfileTimestamp(localOverride);
            const currentTs = parseProfileTimestamp(finalProfile);
            const shouldOverlayLocal =
              (!hasCloudProfile && localTs > currentTs) ||
              (Boolean(localOverride.__unsyncedLocalEdit) && localTs > currentTs);

            if (shouldOverlayLocal) {
              finalProfile = mergeProfileRevisions(finalProfile, localOverride, true);
              if (finalProfile.sectionLayouts) {
                finalProfile.sectionLayouts = {
                  ...finalProfile.sectionLayouts,
                  allowVisitorLayoutSwitch: false,
                };
              }
            }
          }
        }
      } catch (e) {}

      // Apply authoritative SEO & Open Graph tags from the cloud-merged finalProfile
      if (finalProfile.seoDescription) {
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.setAttribute('name', 'description');
          document.head.appendChild(metaDesc);
        }
        metaDesc.setAttribute('content', finalProfile.seoDescription);
      }
      if (finalProfile.seoKeywords) {
        let metaKeywords = document.querySelector('meta[name="keywords"]');
        if (!metaKeywords) {
          metaKeywords = document.createElement('meta');
          metaKeywords.setAttribute('name', 'keywords');
          document.head.appendChild(metaKeywords);
        }
        metaKeywords.setAttribute('content', finalProfile.seoKeywords);
      }
      if (finalProfile.ogTitle) {
        let ogTitle = document.querySelector('meta[property="og:title"]');
        if (!ogTitle) {
          ogTitle = document.createElement('meta');
          ogTitle.setAttribute('property', 'og:title');
          document.head.appendChild(ogTitle);
        }
        ogTitle.setAttribute('content', finalProfile.ogTitle);
      }
      if (finalProfile.ogDescription) {
        let ogDesc = document.querySelector('meta[property="og:description"]');
        if (!ogDesc) {
          ogDesc = document.createElement('meta');
          ogDesc.setAttribute('property', 'og:description');
          document.head.appendChild(ogDesc);
        }
        ogDesc.setAttribute('content', finalProfile.ogDescription);
      }
      if (finalProfile.ogImage) {
        let ogImage = document.querySelector('meta[property="og:image"]');
        if (!ogImage) {
          ogImage = document.createElement('meta');
          ogImage.setAttribute('property', 'og:image');
          document.head.appendChild(ogImage);
        }
        ogImage.setAttribute('content', finalProfile.ogImage);
      }

      setActiveResume((prev: any) => {
        if (cloudActiveResume) return cloudActiveResume as any;
        if (prev?.__cloudSynced) return prev;
        return finalActiveResume;
      });
      setProfile((prev: any) => {
        // Never overwrite an already-received live Firestore snapshot with non-cloud API/db.json data
        const prevCloudVersion = Number(prev?.__cloudVersion || 0);
        const nextCloudVersion = Number(finalProfile?.__cloudVersion || 0);
        const prevIsCloud = Boolean(prev?.__cloudSynced) || cloudHydratedDocsRef.current.has('profile');
        const resolved =
          prevIsCloud && (!hasCloudProfile || prevCloudVersion > nextCloudVersion)
            ? mergeProfileRevisions(finalProfile, prev, true)
            : finalProfile;

        try {
          if (resolved) {
            localStorage.setItem('cms_profile_overrides', JSON.stringify(resolved));
            if (resolved.heroPortraitUrl !== '' && resolved.heroAvatar !== '') {
              localStorage.removeItem('cms_deleted_hero_assets');
            }
          }
        } catch (e) {}
        return resolved;
      });

      // Cache full cloud-authoritative dataset for instant 0ms zero-flash subsequent loads
      try {
        const fullCachePayload = {
          ...data,
          ...(nextProjects ? { projects: nextProjects } : {}),
          ...(nextSkills ? { skills: nextSkills } : {}),
          ...(nextCerts ? { certificates: nextCerts } : {}),
          ...(nextAchievements ? { achievements: nextAchievements } : {}),
          ...(nextExperiences ? { experiences: nextExperiences } : {}),
          ...(nextEducation ? { education: nextEducation } : {}),
          ...(nextCodingProfiles ? { codingProfiles: nextCodingProfiles } : {}),
          ...(nextTools ? { tools: nextTools } : {}),
          ...(nextTestimonials ? { testimonials: nextTestimonials } : {}),
          ...(nextArticles ? { articles: nextArticles } : {}),
          ...(cloudContact?.footer ? { footer: cloudContact.footer } : {}),
          ...(Array.isArray(cloudContact?.footerSocialLinks) ? { footerSocialLinks: cloudContact.footerSocialLinks } : {}),
          ...(Array.isArray(cloudContact?.socialLinks) ? { socialLinks: cloudContact.socialLinks } : {}),
          ...(cloudContact?.settings ? { settings: cloudContact.settings } : {}),
          ...(cloudContact?.theme ? { theme: cloudContact.theme } : {}),
          ...(Array.isArray(cloudContact?.portfolioMetrics) ? { portfolioMetrics: cloudContact.portfolioMetrics } : {}),
          profile: finalProfile,
          activeResume: finalActiveResume
        };
        localStorage.setItem('cms_portfolio_combined_cache', JSON.stringify(fullCachePayload));
      } catch (e) {}

      // Preserve static index.html SEO title unless an explicit CMS seoTitle override is configured
      if (finalProfile.seoTitle) {
        document.title = finalProfile.seoTitle;
      }

      const dynamicFavicon = finalProfile.faviconUrl || "/favicon.svg";
      if (dynamicFavicon) {
        updateFavicon(dynamicFavicon);
      }

      // Read URL Query Params for theme mode or section jump
      const searchParams = new URLSearchParams(window.location.search);
      const sectionParam = searchParams.get('section');

      if (!cloudContact && !cloudHydratedDocsRef.current.has('contact')) {
        applyThemeRespectingQuery(data.theme);
        setFooter(data.footer);
      }
      setTechnologies(data.technologies || []);

      // Complete main page loading immediately
      hasLoadedOnceRef.current = true;
      setIsLoading(false);
      setIsRetrying(false);
      setRetryCount(0);

      // Handle section auto-scroll if section parameter is provided (only once on initial load)
      if (sectionParam && !hasInitialAutoScrolledRef.current) {
        hasInitialAutoScrolledRef.current = true;
        setTimeout(() => {
          const el = document.getElementById(sectionParam) || document.getElementById(`section-${sectionParam}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 150);
      }

      // Track standard page view details dynamically in background after initial render settles (non-blocking)
      const trackPageView = () => {
        (async () => {
          try {
            const sessionKey = 'alex_dev_session_active';
            const isNewSession = !sessionStorage.getItem(sessionKey);
            if (isNewSession) {
              sessionStorage.setItem(sessionKey, 'true');
            }

            let referralSource = 'Direct Traffic';
            try {
              const referrer = document.referrer ? new URL(document.referrer).hostname : 'Direct Traffic';
              if (referrer.includes('github.com')) referralSource = 'GitHub';
              else if (referrer.includes('linkedin.com')) referralSource = 'LinkedIn';
              else if (referrer.includes('twitter.com') || referrer.includes('t.co')) referralSource = 'Twitter / X';
              else if (referrer.includes('google.com')) referralSource = 'Google / SEO';
            } catch (e) {}

            let clientCountry = 'United States';
            try {
              const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
              if (tz.includes('Asia/Calcutta') || tz.includes('Asia/Kolkata')) clientCountry = 'India';
              else if (tz.includes('Europe/London') || tz.includes('GB')) clientCountry = 'United Kingdom';
              else if (tz.includes('Europe/Berlin') || tz.includes('DE')) clientCountry = 'Germany';
              else if (tz.includes('America/Toronto') || tz.includes('CA')) clientCountry = 'Canada';
              else if (tz.includes('Asia/Tokyo')) clientCountry = 'Japan';
              else if (tz.includes('Australia')) clientCountry = 'Australia';
              else if (tz.includes('Europe/Paris')) clientCountry = 'France';
            } catch (e) {}

            const visitRes = await fetch('/api/analytics/track', { 
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              keepalive: true,
              body: JSON.stringify({
                type: 'pageview',
                metadata: {
                  isNewSession,
                  referral: referralSource,
                  country: clientCountry
                }
              })
            });
            if (visitRes.ok) {
              const trackData = await visitRes.json();
              if (trackData?.status === 'success') {
                setAnalytics(trackData.analytics);
              }
            }
          } catch (e) {
            // Ignore analytics background tracking errors
          }
        })();
      };

      // Defer non-critical analytics ping until after load settles so it stays off the critical network dependency chain
      const scheduleAnalyticsPing = () => {
        setTimeout(trackPageView, 3500);
      };
      if (typeof window !== 'undefined') {
        if (document.readyState === 'complete') {
          scheduleAnalyticsPing();
        } else {
          window.addEventListener('load', scheduleAnalyticsPing, { once: true });
        }
      }

    } catch (error) {
      console.warn(`Portfolio API fetch notice (attempt ${attempt}):`, error);
      if (attempt < 2) {
        setRetryCount(attempt);
        setTimeout(() => {
          fetchAllDataWithRetry(attempt + 1);
        }, 1000);
      } else {
        // Graceful fallback to initial CMS data ONLY for sections not already hydrated from Firestore
        if (!profile && !cloudHydratedDocsRef.current.has('profile')) setProfile(initialProfile);
        if (projects.length === 0 && !cloudHydratedDocsRef.current.has('projects')) setProjects(initialProjects);
        if (skills.length === 0 && !cloudHydratedDocsRef.current.has('skills')) setSkills(initialSkills);
        if (certificates.length === 0 && !cloudHydratedDocsRef.current.has('certificates')) setCertificates(initialCertificates);
        if (achievements.length === 0 && !cloudHydratedDocsRef.current.has('achievements')) setAchievements(initialAchievements);
        if (experiences.length === 0 && !cloudHydratedDocsRef.current.has('experience')) setExperiences(initialExperiences);
        if (education.length === 0 && !cloudHydratedDocsRef.current.has('education')) setEducation(initialEducation);
        if (!settings && !cloudHydratedDocsRef.current.has('contact')) setSettings(initialSettings);
        if (socialLinks.length === 0 && !cloudHydratedDocsRef.current.has('contact')) setSocialLinks(initialSocialLinks);
        if (!footer && !cloudHydratedDocsRef.current.has('contact')) setFooter(initialFooter);
        if (!theme && !cloudHydratedDocsRef.current.has('contact')) setTheme(initialThemeSettings);
        if (technologies.length === 0) setTechnologies(initialTechStack);
        setIsBackendOffline(false);
        setIsLoading(false);
        setIsRetrying(false);
      }
    }
  };

  useEffect(() => {
    // Sync dynamic CMS updates in the background after load settles (or immediately in preview mode / on first interaction)
    // Initial render already has 100% real bundled + cached data at 0ms, keeping API fetches off the critical dependency chain.
    if (typeof window === 'undefined') return;
    let triggered = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const runSync = () => {
      if (triggered) return;
      triggered = true;
      cleanupListeners();
      fetchAllDataWithRetry(1, false);
    };

    const cleanupListeners = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener('pointerdown', runSync);
      window.removeEventListener('keydown', runSync);
      window.removeEventListener('scroll', runSync);
      window.removeEventListener('load', scheduleAfterLoad);
    };

    const scheduleAfterLoad = () => {
      timerId = setTimeout(runSync, 4500);
    };

    const isPreview = new URLSearchParams(window.location.search).get('preview') === 'true';
    if (isPreview) {
      runSync();
      return cleanupListeners;
    }

    window.addEventListener('pointerdown', runSync, { passive: true, once: true });
    window.addEventListener('keydown', runSync, { passive: true, once: true });
    window.addEventListener('scroll', runSync, { passive: true, once: true });

    if (document.readyState === 'complete') {
      scheduleAfterLoad();
    } else {
      window.addEventListener('load', scheduleAfterLoad, { once: true });
    }

    return cleanupListeners;
  }, []);

  useEffect(() => {

    // Active synchronization listener for CMS updates (instant local override apply + live re-fetch)
    const applyLocalProfileImmediately = () => {
      try {
        const raw = localStorage.getItem('cms_profile_overrides');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            setProfile((prev: any) => ({
              ...(prev || {}),
              ...parsed,
              ...(parsed.sectionLayouts
                ? {
                    sectionLayouts: {
                      ...((prev && prev.sectionLayouts) || {}),
                      ...parsed.sectionLayouts,
                      allowVisitorLayoutSwitch: false,
                    },
                  }
                : {}),
            }));
          }
        }
      } catch (e) {}
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'cms_update_timestamp' || e.key === 'cms_profile_overrides') {
        applyLocalProfileImmediately();
        fetchAllDataWithRetry(1, false);
      }
    };
    const handleCustomCmsUpdate = () => {
      applyLocalProfileImmediately();
      fetchAllDataWithRetry(1, false);
    };
    const handleMessageUpdate = (e: MessageEvent) => {
      if (e.data?.type === 'CMS_DATA_UPDATED') {
        applyLocalProfileImmediately();
        fetchAllDataWithRetry(1, false);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('cms-data-updated', handleCustomCmsUpdate);
    window.addEventListener('message', handleMessageUpdate);

    // Real-time Firestore listener: live cross-laptop sync for Profile, About, Hero, Headings & Layouts
    const unsubscribeCloudProfile = subscribePublicProfile((cloudProfile) => {
      cloudHydratedDocsRef.current.add('profile');
      setProfile((prev: any) => {
        const merged = mergeProfileRevisions(prev || initialProfile, cloudProfile, true);
        if (merged.sectionLayouts) {
          merged.sectionLayouts = {
            ...merged.sectionLayouts,
            allowVisitorLayoutSwitch: false,
          };
        }
        try {
          localStorage.setItem('cms_profile_overrides', JSON.stringify(merged));
          patchCombinedCache({ profile: merged });
        } catch (e) {}
        if (merged.seoTitle) {
          document.title = merged.seoTitle;
        }
        return merged;
      });
    });

    // Real-time Firestore listener for dedicated Resume PDF / URL (instant Chrome -> Edge sync!)
    const unsubscribeCloudResume = subscribeActiveResumeFromFirestore((cloudResume) => {
      cloudHydratedDocsRef.current.add('resume');
      setActiveResume(cloudResume as any);
      try {
        // Avoid blowing localStorage quota for multi-MB PDFs; store lightweight or <= 400KB inline copy
        if (!cloudResume.fileUrl.startsWith('data:') || cloudResume.fileUrl.length <= 550000) {
          localStorage.setItem('cms_custom_active_resume', JSON.stringify(cloudResume));
        } else {
          localStorage.removeItem('cms_custom_active_resume');
        }
      } catch (e) {}
    });

    // Real-time Firestore listeners for ALL remaining portfolio_public/* sections
    const unsubscribeCloudSections = subscribeAllPortfolioSections({
      onListSection: (docId, items) => {
        cloudHydratedDocsRef.current.add(docId);
        applyCloudListSection(docId, items);
      },
      onContactSection: (contactData) => {
        cloudHydratedDocsRef.current.add('contact');
        applyCloudContactSection(contactData);
      },
    });

    // Real-time Firestore listener for dynamic Contact Email Routing & Allowed Origins config
    const unsubscribeContactConfig = subscribeContactConfig((nextConfig) => {
      setContactConfig(nextConfig);
    });

    // Real-time polling when iframe live preview mode is active
    let pollInterval: any = null;
    try {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('preview') === 'true') {
        pollInterval = setInterval(() => {
          fetchAllDataWithRetry(1, false);
        }, 3000);
      }
    } catch (e) {}

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('cms-data-updated', handleCustomCmsUpdate);
      window.removeEventListener('message', handleMessageUpdate);
      unsubscribeCloudProfile();
      unsubscribeCloudResume();
      unsubscribeCloudSections();
      unsubscribeContactConfig();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, []);

  // Fast, non-blocking Contact Form Submission (instant Firestore + optimistic UI + 6s FormSubmit timeout)
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim() || !formSubject.trim() || !formMessage.trim()) {
      setFormError('All fields are required.');
      return;
    }

    setFormLoading(true);
    setFormError('');
    setFormSuccess(false);

    try {
      const result = await dispatchPortfolioInquiry(
        {
          name: formName.trim(),
          email: formEmail.trim(),
          subject: formSubject.trim(),
          message: formMessage.trim(),
          source: 'contact',
        },
        {
          ...contactConfig,
          recipientEmail: activeContactEmail,
        }
      );

      setLastDispatchedEmail(result.dispatchedTo);
      setFormSuccess(true);
      setFormName('');
      setFormEmail('');
      setFormSubject('');
      setFormMessage('');

      // Notify admin panel & open tabs immediately
      notifyCmsUpdate();
      soundFx.playSuccess();

      // Best-effort non-blocking analytics refresh
      fetch('/api/analytics')
        .then((res) => (res.ok ? res.json() : null))
        .then((analyticsData) => {
          if (analyticsData) setAnalytics(analyticsData);
        })
        .catch(() => {});

      setFeedbackToast(`✓ Dispatched to ${result.dispatchedTo}`);
      setTimeout(() => setFeedbackToast(null), 5000);
    } catch (err) {
      setFormError('Unable to dispatch message right now. Use Direct Email above or try again.');
    } finally {
      setFormLoading(false);
    }
  };

  // Dynamic Skill groups extraction and sorting
  const skillCategories = React.useMemo(() => {
    const visibleSkills = skills.filter(s => s.visibility !== false);
    const cats = new Set(visibleSkills.map(s => s.category));
    return ['All', ...Array.from(cats)];
  }, [skills]);

  const filteredSkills = React.useMemo(() => {
    const visibleSkills = skills.filter(s => s.visibility !== false);
    let list = selectedSkillCategory === 'All' 
      ? visibleSkills 
      : visibleSkills.filter(s => s.category === selectedSkillCategory);
    
    if (skillSearchQuery.trim()) {
      const q = skillSearchQuery.toLowerCase().trim();
      list = list.filter(s => 
        s.name.toLowerCase().includes(q) || 
        (s.category && s.category.toLowerCase().includes(q)) ||
        (s.description && s.description.toLowerCase().includes(q))
      );
    }

    if (skillSortMode === 'proficiency') {
      return [...list].sort((a, b) => ((b as any).proficiency || (b as any).level || 0) - ((a as any).proficiency || (a as any).level || 0));
    } else if (skillSortMode === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    // Default: Sort by displayOrder ascending, then by name
    return [...list].sort((a, b) => {
      const orderA = a.displayOrder !== undefined ? a.displayOrder : 999;
      const orderB = b.displayOrder !== undefined ? b.displayOrder : 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name);
    });
  }, [skills, selectedSkillCategory, skillSearchQuery, skillSortMode]);

  // Dynamic Coding Profile categories & filter
  const codingPlatformCategories = React.useMemo(() => {
    const platforms = Array.from(new Set(codingProfiles.map(p => p.platformType || p.displayName).filter(Boolean)));
    return ['All', ...platforms];
  }, [codingProfiles]);

  const filteredCodingProfiles = React.useMemo(() => {
    return codingProfiles.filter(p => {
      if (showFeaturedCodingProfilesOnly && !p.featured) return false;
      const matchesPlatform =
        selectedCodingPlatformFilter === 'All' ||
        (p.platformType || p.displayName) === selectedCodingPlatformFilter;
      if (!matchesPlatform) return false;
      const q = codingProfileSearchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        (p.displayName || '').toLowerCase().includes(q) ||
        (p.platformType || '').toLowerCase().includes(q) ||
        (p.username || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.primaryLanguage || '').toLowerCase().includes(q) ||
        (p.ratingOrRank || '').toLowerCase().includes(q) ||
        (Array.isArray(p.highlights) && p.highlights.some(h => (h || '').toLowerCase().includes(q)))
      );
    });
  }, [codingProfiles, selectedCodingPlatformFilter, codingProfileSearchQuery, showFeaturedCodingProfilesOnly]);

  // Dynamic achievements filtering & sorting
  const visibleAchievements = React.useMemo(() => {
    return achievements.filter(a => a.visibility !== false);
  }, [achievements]);

  const achievementCategories = React.useMemo(() => {
    const cats = new Set(visibleAchievements.map(a => a.category).filter(Boolean));
    return ['All', ...Array.from(cats)];
  }, [visibleAchievements]);

  const filteredAchievements = React.useMemo(() => {
    const list = selectedAchievementCategory === 'All' 
      ? [...visibleAchievements] 
      : visibleAchievements.filter(a => a.category === selectedAchievementCategory);
    return list.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  }, [visibleAchievements, selectedAchievementCategory]);

  // Dynamic Skill icon renderer supporting custom brand colors and standard presets
  const renderSkillIcon = (iconName: string, customColor?: string) => {
    const finalColor = customColor || '#10b981';
    switch (iconName) {
      case 'Layout': return <Layers className="w-5 h-5 animate-pulse" style={{ color: finalColor }} />;
      case 'Code2': return <Code2 className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Palette': return <Palette className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Cpu': return <Cpu className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Database': return <Database className="w-5 h-5" style={{ color: finalColor }} />;
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Terminal': return <Terminal className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Sliders': return <Sliders className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Layers': return <Layers className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Globe': return <Globe className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Smartphone': return <Smartphone className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Network': return <Network className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Braces': return <Braces className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Cloud': return <Cloud className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Lock': return <Lock className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Settings': return <Settings className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Activity': return <Activity className="w-5 h-5" style={{ color: finalColor }} />;
      case 'Sparkles': return <Sparkles className="w-5 h-5" style={{ color: finalColor }} />;
      default: return <Cpu className="w-5 h-5" style={{ color: finalColor }} />;
    }
  };

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#10b981');
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '16, 185, 129';
  };

  if (isBackendOffline) {
    return (
      <div className="min-h-screen bg-[#030712] text-slate-100 font-sans flex flex-col items-center justify-center relative p-6 overflow-hidden">
        {/* Decorative background gradients */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-red-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[160px] pointer-events-none" />

        <div className="max-w-md w-full bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl p-8 text-center space-y-6 shadow-2xl relative z-10">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center mx-auto shadow-inner shadow-amber-500/5">
            <Cpu className="w-8 h-8 text-amber-400 animate-pulse" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-200 tracking-tight">System Under Maintenance</h1>
            <p className="text-sm text-slate-400 leading-relaxed font-sans">
              Our API services are currently optimizing or offline. The database sync thread is temporarily disconnected.
            </p>
          </div>

          <div className="border-t border-slate-800/60 pt-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span>Host connection</span>
              <span className="text-red-400 font-bold uppercase tracking-wide">Offline</span>
            </div>
          </div>

          <button
            onClick={() => {
              setIsBackendOffline(false);
              setIsLoading(true);
              // Force reload page to restart the sequence with fresh caches
              window.location.reload();
            }}
            className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-xl text-xs tracking-wide transition-all shadow-lg shadow-amber-500/10 active:scale-[0.98] cursor-pointer"
          >
            Reconnect to Server Pool
          </button>
        </div>
      </div>
    );
  }

  if (isInitialBootSkeleton || (isLoading && !profile)) {
    return (
      <FullPagePortfolioSkeleton
        statusMessage={
          isRetrying
            ? `Reconnecting to portfolio API (attempt ${retryCount}/3)...`
            : undefined
        }
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 font-sans relative overflow-x-hidden portfolio-root">
      
      {/* Dynamic Style Injection representing customized theme & colors */}
      {theme && (
        <style dangerouslySetInnerHTML={{ __html: `
          :root {
            --primary: ${theme.primaryColor};
            --primary-rgb: ${hexToRgb(theme.primaryColor)};
            --secondary: ${theme.secondaryColor};
            --accent: ${theme.accentColor};
            --text-color: ${theme.textColor};
            --bg-color: ${theme.backgroundColor};
            --card-bg: ${theme.cardColor};
            --border-color: ${theme.borderColor};
            --btn-color: ${theme.buttonColor};
            --hover-color: ${theme.hoverColor};
            --gradient-start: ${theme.gradientStart};
            --gradient-end: ${theme.gradientEnd};
            --border-radius: ${
              theme.layoutBorderRadius === 'none' ? '0px' : 
              theme.layoutBorderRadius === 'sm' ? '4px' :
              theme.layoutBorderRadius === 'md' ? '8px' :
              theme.layoutBorderRadius === 'lg' ? '12px' :
              theme.layoutBorderRadius === 'xl' ? '16px' : '24px'
            };
          }

          html:not([data-theme="light"]) .portfolio-root {
            background-color: var(--bg-color) !important;
            color: var(--text-color) !important;
            font-family: '${theme.bodyFont}', sans-serif !important;
            letter-spacing: ${
              theme.letterSpacing === 'tighter' ? '-0.05em' :
              theme.letterSpacing === 'tight' ? '-0.025em' :
              theme.letterSpacing === 'normal' ? '0em' :
              theme.letterSpacing === 'wide' ? '0.025em' : '0.05em'
            } !important;
            line-height: ${
              theme.lineHeight === 'none' ? '1' :
              theme.lineHeight === 'tight' ? '1.25' :
              theme.lineHeight === 'snug' ? '1.375' :
              theme.lineHeight === 'normal' ? '1.5' :
              theme.lineHeight === 'relaxed' ? '1.625' : '2'
            } !important;
          }

          html[data-theme="light"] .portfolio-root {
            font-family: '${theme.bodyFont}', sans-serif !important;
            letter-spacing: ${
              theme.letterSpacing === 'tighter' ? '-0.05em' :
              theme.letterSpacing === 'tight' ? '-0.025em' :
              theme.letterSpacing === 'normal' ? '0em' :
              theme.letterSpacing === 'wide' ? '0.025em' : '0.05em'
            } !important;
            line-height: ${
              theme.lineHeight === 'none' ? '1' :
              theme.lineHeight === 'tight' ? '1.25' :
              theme.lineHeight === 'snug' ? '1.375' :
              theme.lineHeight === 'normal' ? '1.5' :
              theme.lineHeight === 'relaxed' ? '1.625' : '2'
            } !important;
          }

          .portfolio-root h1:not(.hero-editorial-serif), .portfolio-root h2:not(.hero-editorial-serif), .portfolio-root h3, .portfolio-root h4, .portfolio-root h5, .portfolio-root h6, .display-font {
            font-family: '${theme.headingFont}', sans-serif !important;
          }

          .portfolio-root button:not(.btn-unstyled), .portfolio-root a.btn, .portfolio-root .action-btn {
            border-radius: ${theme.buttonBorderRadius} !important;
          }

          ${theme.buttonGlow ? `html:not([data-theme="light"]) .portfolio-root button:not(.btn-unstyled), html:not([data-theme="light"]) .portfolio-root a.btn, html:not([data-theme="light"]) .portfolio-root .action-btn {
            box-shadow: 0 0 12px ${theme.primaryColor}33 !important;
          }` : ''}

          html:not([data-theme="light"]) .text-emerald-400 {
            color: var(--primary) !important;
          }
          html:not([data-theme="light"]) .bg-emerald-500 {
            background-color: var(--btn-color) !important;
          }
          html:not([data-theme="light"]) .hover\\:bg-emerald-600:hover {
            background-color: var(--hover-color) !important;
          }
          html:not([data-theme="light"]) .border-emerald-500\\/20,
          html:not([data-theme="light"]) .border-emerald-500\\/30,
          html:not([data-theme="light"]) .border-emerald-500\\/10,
          html:not([data-theme="light"]) .border-emerald-500\\/15 {
            border-color: var(--border-color) !important;
          }
          html:not([data-theme="light"]) .bg-emerald-500\\/10,
          html:not([data-theme="light"]) .bg-emerald-500\\/5,
          html:not([data-theme="light"]) .bg-emerald-500\\/20,
          html:not([data-theme="light"]) .bg-emerald-500\\/15,
          html:not([data-theme="light"]) .bg-emerald-500\\/3 {
            background-color: rgba(var(--primary-rgb), 0.1) !important;
          }
          html:not([data-theme="light"]) .glass-card {
            background:
              radial-gradient(120% 100% at 15% 0%, rgba(var(--primary-rgb), 0.085) 0%, rgba(6, 182, 212, 0.035) 45%, transparent 80%),
              linear-gradient(145deg, rgba(22, 31, 52, 0.94) 0%, rgba(11, 18, 34, 0.96) 42%, rgba(4, 8, 20, 0.98) 100%) !important;
            border-color: var(--border-color) !important;
            border-radius: var(--border-radius) !important;
            box-shadow:
              inset 0 1px 0 0 rgba(255, 255, 255, 0.14),
              inset 0 0 18px 0 rgba(var(--primary-rgb), 0.055),
              0 14px 32px -14px rgba(0, 0, 0, 0.72),
              0 0 0 1px rgba(var(--primary-rgb), 0.05) !important;
          }
        `}} />
      )}

      {/* Clean Gallery-Grade Deep Obsidian Canvas (Respects Admin Custom Wallpaper in Night Mode; Pure Daylight Canvas in Day Mode) */}
      {theme?.customWallpaper?.enabled && themeMode === 'dark' && (
        <DynamicBackground
          bg={theme.customWallpaper}
          gradientStart={theme?.gradientStart}
          gradientEnd={theme?.gradientEnd}
          alwaysRenderAmbient={false}
        />
      )}

      {/* Lightweight GPU-Composited Interactive Welcome Overlay (Lazy-loaded on demand) */}
      {showWelcomeOverlay && (
        <React.Suspense fallback={null}>
          <WelcomeOverlay
            key={welcomeReplayNonce}
            visible={showWelcomeOverlay}
            title={settings?.welcomeTitle || initialSettings.welcomeTitle || 'Welcome to the world of Chandru'}
            subtitle={settings?.welcomeSubtitle ?? initialSettings.welcomeSubtitle ?? ''}
            durationMs={settings?.welcomeDurationMs ?? initialSettings.welcomeDurationMs ?? 1000}
            onDismiss={() => {
              setShowWelcomeOverlay(false);
              try {
                sessionStorage.setItem('portfolio_welcome_seen', 'true');
              } catch {}
            }}
            onNavigateSection={(sectionId) => {
              scrollToSection(sectionId);
            }}
          />
        </React.Suspense>
      )}

      {/* Floating System-Wide Alerts/Toasts */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm glass-card border border-emerald-500/30 p-4 rounded-xl shadow-2xl flex items-start gap-3 glow-border animate-bounce">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Check className="w-4.5 h-4.5 text-emerald-400" />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-wider uppercase text-emerald-400 block font-bold">API Sync Successful</span>
            <p className="text-xs text-slate-300 mt-1">{feedbackToast}</p>
          </div>
        </div>
      )}

      {/* Permanent Sticky Glassmorphic Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-white/[0.06] bg-[#030712]/94 backdrop-blur-sm translate-y-0 shadow-lg shadow-black/20">

        <div className="flex items-center justify-between gap-2 lg:gap-4 px-3 sm:px-5 lg:px-6 py-2.5 w-full max-w-[1680px] mx-auto">
          
          {/* Logo / Personal Branding (Fixed Left, Single Row) */}
          <a 
            href="#hero"
            onClick={(e) => handleNavLinkClick(e, 'hero')}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap min-w-0 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg"
          >
            <div className="w-9 h-9 md:w-10 md:h-10 shrink-0 rounded-xl overflow-hidden border border-slate-800 bg-[#0B0F19] flex items-center justify-center group-hover:border-emerald-500/60 transition-colors">
              {brandLogoSrc && !brandLogoFailed ? (
                <img
                  src={brandLogoSrc}
                  alt={navbarBrandName}
                  width={40}
                  height={40}
                  decoding="async"
                  onError={() => setBrandLogoFailed(true)}
                  className="w-full h-full object-cover object-top"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="font-luxury font-bold text-emerald-400 text-lg">
                  {navbarBrandName.charAt(0).toUpperCase() || 'C'}
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center min-w-0 truncate">
              <h2 className="font-bold text-sm md:text-[15px] leading-tight tracking-wide text-slate-100 uppercase font-display truncate max-w-[130px] xs:max-w-[165px] lg:max-w-[155px] xl:max-w-none group-hover:text-emerald-400 transition-colors">
                {navbarBrandName}
              </h2>
              <span className="hidden xs:block text-[10px] md:text-[11px] leading-tight text-emerald-400 font-medium tracking-normal truncate mt-0.5 max-w-[130px] xs:max-w-[165px] lg:max-w-[155px] xl:max-w-[190px]">
                {(profile?.title || '').trim() || "Full Stack Developer"}
              </span>
            </div>
          </a>

          {/* Single-Row Full Desktop Navigation Links (All Sections Visible in Line Order, Zero Horizontal Scroll) */}
          <nav className="hidden lg:flex items-center justify-center flex-nowrap gap-0.5 xl:gap-1 2xl:gap-1.5 text-[11.5px] xl:text-[12.5px] font-medium text-slate-400 min-w-0" aria-label="Desktop Navigation">
            {desktopNavItems.map((item) => {
              const isActive = isNavItemActive(item.id, activeSection);
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleNavLinkClick(e, item.id)}
                  className={`relative py-1.5 px-1.5 xl:px-2.5 rounded-lg transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 whitespace-nowrap shrink-0 ${
                    isActive 
                      ? "text-emerald-400 font-bold drop-shadow-[0_0_8px_rgba(52,211,153,0.3)] bg-emerald-500/5 border border-emerald-500/20" 
                      : "text-slate-400 hover:text-emerald-300 hover:bg-white/[0.02]"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-1.5 right-1.5 h-0.5 bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.8)] transition-all duration-300"
                    />
                  )}
                </a>
              );
            })}

            {/* Prominent Compact "Hire Me" CTA Pill right next to Contact */}
            <a
              href="#hire-me"
              data-nav-cta="hire-me"
              onClick={(e) => handleNavLinkClick(e, 'hire-me')}
              className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] xl:text-xs px-3 py-1.5 shadow-sm shadow-emerald-600/25 transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" aria-hidden="true" />
              <span>Hire Me</span>
            </a>
          </nav>

          {/* Action Buttons Area (Compact Icon-Only Controls, Fixed Right) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Header Navigation Social Links */}
            {socialLinks.filter(l => l.showInNavigation === true && l.isVisible !== false).map((link) => (
              <SocialLinkAnchor
                key={link.id}
                link={link}
                onClick={() => trackClick('social_nav_' + link.platform.toLowerCase(), link.platform)}
                className="hidden xl:flex w-9 h-9 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.01] text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all duration-300 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                childrenClassName="w-4 h-4 object-contain"
              />
            ))}

            {/* Icon-Only Day / Night Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleThemeMode}
              aria-pressed={themeMode === 'light'}
              title={themeMode === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              aria-label={themeMode === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              id="btn-theme-toggle-header"
              data-theme-toggle="true"
              className={`btn-unstyled group relative w-9 h-9 rounded-lg border transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0 inline-flex items-center justify-center ${
                themeMode === 'light'
                  ? 'border-amber-500/40 bg-amber-50 text-amber-700 hover:bg-amber-100/90 hover:border-amber-500/60 shadow-[0_2px_10px_rgba(217,119,6,0.12)]'
                  : 'border-white/[0.1] bg-slate-900/70 text-slate-300 hover:text-amber-300 hover:border-amber-400/40 hover:bg-slate-800/80'
              }`}
            >
              <span
                key={themeMode}
                className="inline-flex items-center justify-center transition-transform duration-200"
              >
                {themeMode === 'light' ? (
                  <Sun className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-300 group-hover:text-amber-300 transition-colors shrink-0" />
                )}
              </span>
            </button>

            {/* Icon-Only Ambient Audio Toggle */}
            <button
              onClick={handleToggleSound}
              aria-pressed={isAmbientPlaying}
              className={`w-9 h-9 rounded-lg border transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0 inline-flex items-center justify-center relative ${
                isAmbientPlaying
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.28)] hover:bg-emerald-500/25 hover:border-emerald-400/70'
                  : 'border-white/[0.08] bg-slate-900/60 text-slate-400 hover:text-emerald-300 hover:border-emerald-500/35'
              }`}
              title={isAmbientPlaying ? 'Ambient Audio Active (Click to Mute)' : 'Play Ambient Audio'}
              aria-label={isAmbientPlaying ? 'Mute Ambient Space Audio' : 'Unmute Ambient Space Audio'}
              id="btn-sound-toggle-header"
            >
              {isAmbientPlaying ? (
                <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 shrink-0" />
              )}
            </button>

            {/* Icon-Only Recruiter Portal Access Button */}
            <button
              onClick={onEnterCMS}
              className="group relative hidden lg:inline-flex w-9 h-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 hover:bg-emerald-500/15 transition-all duration-300 hover:shadow-[0_0_12px_rgba(16,185,129,0.25)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0"
              title="Recruiter Portal"
              aria-label="Recruiter Portal"
              id="btn-access-cms-terminal"
            >
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="absolute top-full right-0 mt-2 scale-0 group-hover:scale-100 transition-all duration-200 bg-slate-900 border border-slate-800 text-slate-200 text-[10px] font-mono py-1 px-2.5 rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none">
                Recruiter Portal
              </span>
            </button>

            {/* Mobile & Tablet Menu Toggle Button (< 1024px) */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-9 h-9 inline-flex items-center justify-center text-slate-400 hover:text-emerald-400 bg-slate-900/60 rounded-lg border border-slate-800 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Animated Mobile & Tablet Navigation Drawer (< 1024px) */}
        <div
          className={`lg:hidden overflow-hidden transition-all duration-300 ease-out border-t bg-[#030712]/96 backdrop-blur-2xl ${
            mobileMenuOpen
              ? 'max-h-[82vh] opacity-100 border-white/[0.06] overflow-y-auto'
              : 'max-h-0 opacity-0 border-transparent pointer-events-none'
          }`}
          aria-hidden={!mobileMenuOpen}
        >
          <div className="px-4 sm:px-6 py-5 space-y-4">
            <div className="xs:hidden pb-2 border-b border-white/[0.06]">
              <p className="text-[11px] font-medium text-emerald-400 truncate">
                {(profile?.title || '').trim() || "Full Stack Developer"}
              </p>
            </div>
            <nav className="flex flex-col gap-1.5 font-medium text-slate-300" aria-label="Mobile Navigation">
              {mobileNavItems.map((item) => {
                const isActive = isNavItemActive(item.id, activeSection);
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleNavLinkClick(e, item.id);
                    }}
                    className={`relative py-2.5 px-3.5 rounded-xl transition-all duration-200 flex items-center justify-between text-xs font-mono uppercase tracking-wider ${
                      isActive 
                        ? "text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 shadow-lg shadow-emerald-500/5" 
                        : "text-slate-400 hover:text-white hover:bg-white/[0.03] border border-transparent"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                    )}
                  </a>
                );
              })}
              <a
                href="#hire-me"
                data-nav-cta="hire-me"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleNavLinkClick(e, 'hire-me');
                }}
                className="mt-1 py-2.5 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs tracking-wide transition-all flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
              >
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
                <span>Hire Me — Direct Interview Desk</span>
              </a>
            </nav>
            <div className="pt-2 border-t border-white/[0.04] flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onEnterCMS();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 hover:bg-emerald-500/15 transition-all flex items-center gap-2 text-xs font-mono font-semibold cursor-pointer"
                title="Recruiter Portal"
                aria-label="Recruiter Portal"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Recruiter Portal</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Landmark Container elevated above end-to-end animated background */}
      <main id="main-content" tabIndex={-1} className="relative z-10 focus:outline-none">

      {/* Unified First Page: Editorial About & Portrait (100% Admin-Controlled) -> Directly into Projects */}
      {profile?.heroVisibility !== false && (
        <AboutHeroSection
          profile={effectiveProfile}
          activeResume={activeResume}
          socialLinks={socialLinks}
          codingProfiles={codingProfiles}
          isValidResumeUrl={isValidResumeUrl}
          sectionLayout={sectionLayouts.aboutHero}
          allowVisitorLayoutSwitch={false}
          liveCounts={{
            projects: projects.length,
            skills: skills.length,
            experiences: experiences.length,
            certificates: certificates.length,
            achievements: achievements.length,
          }}
          topSkills={skills.slice(0, 10).map((s) => s.name).filter(Boolean)}
          onNavigateSection={(sectionId, e) => scrollToSection(sectionId, e)}
          onViewResume={handleViewResume}
          onDownloadResume={handleDownloadResume}
          onTrackClick={trackClick}
          renderSocialLink={(link) => (
            <SocialLinkAnchor
              link={link}
              onClick={() => trackClick('social_hero_' + link.platform.toLowerCase(), link.platform)}
              className="w-10 h-10 rounded-xl border border-white/[0.1] hover:border-emerald-400/60 bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              childrenClassName="w-4 h-4 object-contain"
            />
          )}
        />
      )}

      <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 pt-14 sm:pt-16 pb-12 space-y-16 sm:space-y-20">

          {/* Selected Engineering Case Studies & Developer Portfolio Projects Section */}
          <section
            id="projects"
            className="space-y-8 scroll-mt-24 relative"
          >
            {/* Section Header, Interactive Filters & View Switcher */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.08] pb-6">
              <div className="space-y-3 max-w-2xl">
                {(profile.projectsBadge ?? "Featured Engineering Work") && (
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                    <span className="font-semibold tracking-wider uppercase">
                      {profile.projectsBadge ?? "Featured Engineering Work"}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-300 font-medium tabular-nums">
                      {filteredProjects.length}{" "}
                      {filteredProjects.length === 1 ? "Case Study" : "Case Studies"}
                    </span>
                  </div>
                )}

                {(profile.projectsHeading ??
                  "Selected Case Studies & Production Systems") && (
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-luxury text-white tracking-tight text-balance">
                    {profile.projectsHeading ??
                      "Selected Case Studies & Production Systems"}
                  </h2>
                )}

                {(profile.projectsSubtitle ??
                  "End-to-end cloud architectures, distributed microservices, and interactive full-stack applications.") && (
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {profile.projectsSubtitle ??
                      "End-to-end cloud architectures, distributed microservices, and interactive full-stack applications."}
                  </p>
                )}
              </div>

              {/* Search, Featured Filter & Layout Mode Switcher */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Search Input */}
                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={projectSearchQuery}
                    onChange={(e) => {
                      setProjectSearchQuery(e.target.value);
                      setActiveProjectIndex(0);
                    }}
                    placeholder="Filter by title, stack, role..."
                    className="w-full bg-slate-900/90 border border-white/[0.08] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2.5 focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-400"
                  />
                  {projectSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setProjectSearchQuery("");
                        setActiveProjectIndex(0);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Featured Only Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playToggle(!showFeaturedProjectsOnly);
                    setShowFeaturedProjectsOnly((prev) => !prev);
                    setActiveProjectIndex(0);
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    showFeaturedProjectsOnly
                      ? "bg-amber-500/15 border-amber-400/50 text-amber-300 shadow-lg shadow-amber-500/10"
                      : "bg-slate-900/90 border-white/[0.08] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Featured Only</span>
                </button>
              </div>
            </div>

            {/* Interactive Category Filter Bar */}
            {projectCategories.length > 1 && (
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {projectCategories.map((cat) => {
                    const isActive = selectedProjectCategory === cat;
                    const count =
                      cat === "All"
                        ? displayProjects.length
                        : displayProjects.filter((p) => p.category === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          soundFx.playTab(780);
                          setSelectedProjectCategory(cat);
                          setActiveProjectIndex(0);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-mono transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                          isActive
                            ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20"
                            : "bg-slate-900/70 text-slate-300 hover:bg-slate-800/90 hover:text-white border border-white/[0.06]"
                        }`}
                      >
                        <span>{cat}</span>
                        <span
                          className={`text-[10px] tabular-nums ${
                            isActive ? "text-slate-950/80" : "text-slate-400"
                          }`}
                        >
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">

                  {(selectedProjectCategory !== "All" ||
                    showFeaturedProjectsOnly ||
                    projectSearchQuery.trim() !== "") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProjectCategory("All");
                        setShowFeaturedProjectsOnly(false);
                        setProjectSearchQuery("");
                        setActiveProjectIndex(0);
                      }}
                      className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reset active filters</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Top 1% Projects Showcase Engine (Lazy-hydrated when scrolled near) */}
            {filteredProjects.length > 0 && (
              <LazySectionBoundary
                minHeight="480px"
                label="Projects"
                variant="cards"
                forceHydrate={forceHydrateAllSections}
              >
                <ProjectsShowcaseEngine
                  projects={filteredProjects}
                  showcaseConfig={{
                    ...(profile.projectsShowcaseConfig || {}),
                    allowVisitorStyleSwitch: false,
                  }}
                  carouselConfig={profile.projectsCarouselConfig}
                  highlightedProjectId={highlightedProjectId}
                  prefersReducedMotion={prefersReduced}
                  onOpenProjectModal={(proj) => {
                    setSelectedProjectForModal(proj);
                    setActiveSlideIndex(0);
                  }}
                  onSelectTechTag={(tag) => {
                    setProjectSearchQuery(tag);
                    setActiveProjectIndex(0);
                  }}
                  trackProjectView={trackProjectView}
                />
              </LazySectionBoundary>
            )}

            {/* Empty State when filter query yields zero projects */}
            {filteredProjects.length === 0 && (
              <div className="text-center py-16 px-4 bg-slate-900/40 rounded-3xl border border-white/[0.06]">
                <Layers className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-200">
                  No matching projects found
                </h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  No projects match your current search query or category filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectCategory("All");
                    setShowFeaturedProjectsOnly(false);
                    setProjectSearchQuery("");
                    setActiveProjectIndex(0);
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-medium hover:bg-emerald-500/20 transition-colors cursor-pointer"
                >
                  Reset Project Filters
                </button>
              </div>
            )}
          </section>

          {/* Live Coding Profiles Section */}
          <section 
            id="coding-profiles" 
            className="space-y-8 scroll-mt-24 relative"
          >
            {/* Header, Search & Filter Controls */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-5 border-b border-white/[0.08]">
              <div className="space-y-2.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400">
                  <Code2 className="w-4 h-4 text-emerald-400" />
                  <span className="uppercase tracking-[0.16em] font-semibold">
                    {profile?.codingProfilesBadge || "LIVE CODING PROFILES"}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400 tabular-nums">
                    {filteredCodingProfiles.length}{" "}
                    {filteredCodingProfiles.length === 1 ? "Platform" : "Platforms"}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
                  {profile?.codingProfilesHeading || "Competitive Programming & Open-Source Activity"}
                </h2>
                <p className="text-sm text-slate-400 font-sans leading-relaxed">
                  {profile?.codingProfilesSubtitle ||
                    "Real-time problem counts, contest ratings, and open-source contributions synced directly from live platform profiles."}
                </p>
              </div>

              {/* Search & Featured Filter Bar */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={codingProfileSearchQuery}
                    onChange={(e) => setCodingProfileSearchQuery(e.target.value)}
                    placeholder="Search handle, platform, language..."
                    className="w-full bg-slate-900/90 border border-white/[0.08] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2.5 focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-400"
                  />
                  {codingProfileSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setCodingProfileSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playToggle(!showFeaturedCodingProfilesOnly);
                    setShowFeaturedCodingProfilesOnly((prev) => !prev);
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    showFeaturedCodingProfilesOnly
                      ? "bg-amber-500/15 border-amber-400/50 text-amber-300 shadow-lg shadow-amber-500/10"
                      : "bg-slate-900/90 border-white/[0.08] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Featured Arenas</span>
                </button>
              </div>
            </div>

            {/* Interactive Platform Filter Pills & Collapse Control */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              {codingPlatformCategories.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap p-1.5 rounded-2xl bg-slate-950/85 border border-white/[0.08] backdrop-blur-xl shadow-xl w-full sm:w-auto">
                  {codingPlatformCategories.map((cat) => {
                    const isActive = selectedCodingPlatformFilter === cat;
                    const count =
                      cat === "All"
                        ? codingProfiles.length
                        : codingProfiles.filter(
                            (p) => (p.platformType || p.displayName) === cat
                          ).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCodingPlatformFilter(cat);
                          soundFx.playTab(820);
                        }}
                        className={`px-3 sm:px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          isActive
                            ? "bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/25"
                            : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                        }`}
                      >
                        <span>{cat}</span>
                        <span
                          className={`text-[10px] tabular-nums ${
                            isActive ? "text-slate-950/80" : "text-slate-400"
                          }`}
                        >
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-3">
                {expandedCodingProfileId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick(740);
                      setExpandedCodingProfileId(null);
                    }}
                    className="text-xs font-mono text-slate-300 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Collapse Active Dossier</span>
                  </button>
                )}

                {(selectedCodingPlatformFilter !== "All" ||
                  showFeaturedCodingProfilesOnly ||
                  codingProfileSearchQuery.trim() !== "") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCodingPlatformFilter("All");
                      setShowFeaturedCodingProfilesOnly(false);
                      setCodingProfileSearchQuery("");
                    }}
                    className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset filters</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Auto-Updating Coding Profiles Grid */}
            {filteredCodingProfiles.length > 0 ? (
              <LazySectionBoundary
                minHeight="440px"
                label="Coding Profiles"
                variant="cards"
                forceHydrate={forceHydrateAllSections}
              >
                <LiveCodingProfilesSection
                  profiles={filteredCodingProfiles}
                  prefersReduced={prefersReduced}
                  defaultLayout={sectionLayouts.codingProfiles}
                  allowVisitorLayoutSwitch={false}
                  soundFx={soundFx}
                />
              </LazySectionBoundary>
            ) : (
              <div className="text-center py-14 px-4 bg-slate-900/40 rounded-2xl border border-white/[0.06] space-y-3">
                <Code2 className="w-10 h-10 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-300">
                  No matching coding profiles found
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  No coding platforms match your current search or filter criteria.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCodingPlatformFilter("All");
                    setShowFeaturedCodingProfilesOnly(false);
                    setCodingProfileSearchQuery("");
                  }}
                  className="px-4 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold hover:bg-emerald-500/20 transition-colors cursor-pointer"
                >
                  Reset Coding Profile Filters
                </button>
              </div>
            )}
          </section>

          {/* Skill Matrix Section (Mobile = 2D Architecture Map; Laptop/Desktop = Pic 2 Complete Engineering Stack Layout) */}
          <section 
            id="skills" 
            className="space-y-8 scroll-mt-24 relative"
          >
            <div id="techstack" className="absolute -top-24" />

            {/* MOBILE (< md): Default 2D Architecture Map ('layers') Layout */}
            <div className="block md:hidden">
              <LazySectionBoundary
                minHeight="380px"
                label="Loading 2D Skills Architecture Map..."
                variant="skills"
                forceHydrate={forceHydrateAllSections}
              >
                <SkillsArchitectureShowcase
                  key="skills-mobile-2d-layers"
                  skills={skills}
                  projects={projects}
                  sectionCopy={{
                    badge: profile?.skillsBadge,
                    heading: profile?.skillsHeading,
                    subtitle: profile?.skillsSubtitle,
                  }}
                  categoryOrder={profile?.skillCategoryOrder}
                  defaultLayout="layers"
                  allowVisitorLayoutSwitch={false}
                  prefersReduced={prefersReduced}
                  onSelectSkillForModal={(skill) => setSelectedSkillForModal(skill)}
                  soundFx={soundFx}
                />
              </LazySectionBoundary>
            </div>

            {/* LAPTOP / DESKTOP (>= md): Pic 2 Complete Engineering Stack & Computer Science Foundations Layout */}
            {(() => {
              const stackConfig = resolveEngineeringStackConfig(profile);
              const visibleGroups = stackConfig.groups.filter(
                (g) => g.isVisible !== false && g.title.trim() !== ''
              );
              const showPic2DesktopStack = stackConfig.visible && visibleGroups.length > 0;

              if (!showPic2DesktopStack) {
                return (
                  <div className="hidden md:block">
                    <LazySectionBoundary
                      minHeight="380px"
                      label="Loading Skills Architecture Matrix..."
                      variant="skills"
                      forceHydrate={forceHydrateAllSections}
                    >
                      <SkillsArchitectureShowcase
                        key={`skills-layout-${sectionLayouts.skills}`}
                        skills={skills}
                        projects={projects}
                        sectionCopy={{
                          badge: profile?.skillsBadge,
                          heading: profile?.skillsHeading,
                          subtitle: profile?.skillsSubtitle,
                        }}
                        categoryOrder={profile?.skillCategoryOrder}
                        defaultLayout={sectionLayouts.skills}
                        allowVisitorLayoutSwitch={false}
                        prefersReduced={prefersReduced}
                        onSelectSkillForModal={(skill) => setSelectedSkillForModal(skill)}
                        soundFx={soundFx}
                      />
                    </LazySectionBoundary>
                  </div>
                );
              }

              const findMatchingSkill = (techLabel: string) => {
                const norm = techLabel.toLowerCase().trim();
                return skills.find((s) => {
                  const sNorm = (s.name || '').toLowerCase().trim();
                  return (
                    sNorm === norm ||
                    norm.includes(sNorm) ||
                    (sNorm.length >= 3 && sNorm.includes(norm))
                  );
                });
              };

              return (
                <div className="hidden md:block space-y-6">
                  {/* Editorial Section Header */}
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
                    <div className="space-y-2 max-w-2xl">
                      <span className="inline-block text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400 font-semibold">
                        {profile?.skillsBadge || 'Technical Stack & Foundations'}
                      </span>
                      <h2 className="text-3xl lg:text-4xl font-bold text-white tracking-tight font-display">
                        {profile?.skillsHeading || 'Engineering Skills & Capabilities'}
                      </h2>
                      {profile?.skillsSubtitle && (
                        <p className="text-sm text-slate-400 leading-relaxed">
                          {profile.skillsSubtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Pic-2 Complete Engineering Stack & CS Foundations Boxed Grid (Fully CMS-Editable) */}
                  <div
                    role="region"
                    aria-label="Chandru full engineering technology stack"
                    className="rounded-2xl bg-[#070b14] border border-white/[0.08] p-6 lg:p-7 space-y-5 shadow-[0_18px_48px_-22px_rgba(0,0,0,0.65)]"
                  >
                    {(stackConfig.heading || stackConfig.subtitle) && (
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.08] pb-4">
                        {stackConfig.heading && (
                          <h3 className="text-base font-bold text-white tracking-tight">
                            {stackConfig.heading}
                          </h3>
                        )}
                        {stackConfig.subtitle && (
                          <span className="text-xs font-mono text-slate-400">
                            {stackConfig.subtitle}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {visibleGroups.map((tier) => (
                        <div
                          key={tier.id}
                          className="rounded-xl bg-[#0b1120]/85 border border-white/[0.07] p-5 space-y-3.5 hover:border-emerald-500/25 transition-colors"
                        >
                          <h4 className="text-xs font-mono font-semibold text-emerald-400 uppercase tracking-[0.09em]">
                            {tier.title}
                          </h4>
                          <ul className="flex flex-wrap gap-2">
                            {tier.items.map((tech, idx) => {
                              const matchedSkill = findMatchingSkill(tech);
                              return (
                                <li key={`${tier.id}-${tech}-${idx}`}>
                                  {matchedSkill ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedSkillForModal(matchedSkill);
                                        soundFx.playModalOpen();
                                      }}
                                      onMouseEnter={() => soundFx.playHover()}
                                      className="btn-unstyled px-3 py-1.5 rounded-md bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-400/40 text-xs font-mono text-slate-200 hover:text-emerald-200 transition-colors cursor-pointer"
                                    >
                                      {tech}
                                    </button>
                                  ) : (
                                    <span className="inline-block px-3 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-slate-200">
                                      {tech}
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Tools & Technologies Section */}
          {(tools.length > 0 || initialTools.length > 0) && (
            <section 
              id="tools" 
              className="space-y-8 scroll-mt-24 relative"
            >
              <LazySectionBoundary
                minHeight="360px"
                label="Loading Engineering Workbench..."
                variant="tools"
                forceHydrate={forceHydrateAllSections}
              >
                <ToolsEcosystemWorkbench
                  tools={tools.length > 0 ? tools : initialTools}
                  sectionCopy={{
                    badge: profile?.toolsBadge,
                    heading: profile?.toolsHeading,
                    subtitle: profile?.toolsSubtitle,
                  }}
                  categoryOrder={profile?.toolCategoryOrder}
                  defaultLayout={sectionLayouts.tools}
                  allowVisitorLayoutSwitch={false}
                  prefersReduced={prefersReduced}
                  onSelectToolForModal={(tool) => setSelectedToolForModal(tool)}
                  soundFx={soundFx}
                />
              </LazySectionBoundary>
            </section>
          )}

          {/* Timeline (Experience + Education) Section */}
          <section 
            id="experience" 
            className="space-y-10 scroll-mt-24 relative"
          >
            <div id="timeline" className="absolute -top-24" />
            <div id="education" className="absolute -top-24" />
            
            <LazySectionBoundary
              minHeight="420px"
              label="Loading Career & Academic Timeline..."
              variant="timeline"
              forceHydrate={forceHydrateAllSections}
            >
              <ExperienceEducationShowcase
                experiences={experiences}
                education={education}
                projects={projects}
                sectionCopy={{
                  badge: profile?.experienceBadge,
                  heading: profile?.experienceHeading,
                  subtitle: profile?.experienceSubtitle,
                }}
                defaultLayout={sectionLayouts.experienceEducation}
                allowVisitorLayoutSwitch={false}
                prefersReduced={prefersReduced}
                soundFx={soundFx}
              />
            </LazySectionBoundary>
          </section>

          {/* Top 1% Industry Certifications & Proven Milestones Showcase */}
          <LazySectionBoundary
            minHeight="420px"
            label="Loading Verified Credentials & Milestones..."
            variant="credentials"
            forceHydrate={forceHydrateAllSections}
            fallbackAnchors={["credentials", "certificates", "achievements"]}
          >
            <CertificationsAchievementsShowcase
              certificates={certificates}
              achievements={achievements}
              certSectionCopy={{
                badge: profile?.certificatesBadge,
                heading: profile?.certificatesHeading,
                subtitle: profile?.certificatesSubtitle,
              }}
              achSectionCopy={{
                badge: profile?.achievementsBadge,
                heading: profile?.achievementsHeading,
                subtitle: profile?.achievementsSubtitle,
              }}
              defaultCertLayout={sectionLayouts.certificates}
              defaultAchLayout={sectionLayouts.achievements}
              allowVisitorLayoutSwitch={false}
              prefersReduced={prefersReduced}
              onSelectCertificate={(cert) => setSelectedCertForModal(cert)}
              onSelectAchievement={(ach) => setSelectedAchievementForModal(ach)}
              soundFx={soundFx}
            />
          </LazySectionBoundary>

          {/* Engineering Monographs & Technical Publications Section — Ordered After Achievements & Before Testimonials */}
          {displayArticles.length > 0 && (
            <section
              id="articles"
              className="space-y-8 scroll-mt-24 relative"
            >
              {/* Clean Editorial Masthead Header */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.08] pb-6">
                <div className="space-y-3 max-w-2xl">
                  {(profile.articlesBadge ??
                    "Architectural Journal & Monographs") && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber-300">
                      <BookOpenCheck className="w-3.5 h-3.5 text-amber-300" />
                      <span className="font-semibold tracking-[0.16em] uppercase">
                        {profile.articlesBadge ??
                          "Architectural Journal & Monographs"}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {filteredArticles.length}{" "}
                        {filteredArticles.length === 1
                          ? "Monograph"
                          : "Monographs"}
                      </span>
                    </div>
                  )}

                  {(profile.articlesHeading ??
                    "Engineering Monographs & System Design Papers") && (
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif text-white tracking-tight text-balance">
                      {profile.articlesHeading ??
                        "Engineering Monographs & System Design Papers"}
                    </h2>
                  )}

                  {(profile.articlesSubtitle ??
                    "Peer-grade technical essays on high-throughput distributed systems, Java 21 Virtual Threads, Kafka event streams, zero-downtime 3NF database migrations, and cloud resilience.") && (
                    <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                      {profile.articlesSubtitle ??
                        "Peer-grade technical essays on high-throughput distributed systems, Java 21 Virtual Threads, Kafka event streams, zero-downtime 3NF database migrations, and cloud resilience."}
                    </p>
                  )}
                </div>

                {/* Search & Featured Filter */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-full sm:w-64 shrink-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={articleSearchQuery}
                      onChange={(e) => {
                        setArticleSearchQuery(e.target.value);
                        setActiveArticleIndex(0);
                      }}
                      placeholder="Search essays, topics, tags..."
                      className="w-full bg-slate-950/80 border border-white/[0.1] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2.5 focus:outline-none focus:border-amber-400/60 transition-colors placeholder:text-slate-400"
                    />
                    {articleSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setArticleSearchQuery("");
                          setActiveArticleIndex(0);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playToggle(!showFeaturedArticlesOnly);
                      setShowFeaturedArticlesOnly((prev) => !prev);
                      setActiveArticleIndex(0);
                    }}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      showFeaturedArticlesOnly
                        ? "bg-amber-400/15 border-amber-400/50 text-amber-200"
                        : "bg-slate-950/80 border-white/[0.1] text-slate-400 hover:text-amber-200 hover:border-amber-400/30"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Featured</span>
                  </button>
                </div>
              </div>

              {/* Interactive Category Filter Bar */}
              {articleCategories.length > 1 && (
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {articleCategories.map((cat) => {
                      const isActive = selectedArticleCategory === cat;
                      const count =
                        cat === "All"
                          ? displayArticles.length
                          : displayArticles.filter((a) => a.category === cat)
                              .length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            soundFx.playTab(780);
                            setSelectedArticleCategory(cat);
                            setActiveArticleIndex(0);
                          }}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-mono transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                            isActive
                              ? "bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-bold shadow-md shadow-amber-500/20"
                              : "bg-[#090814]/85 text-slate-300 hover:bg-slate-900 hover:text-amber-200 border border-white/[0.07]"
                          }`}
                        >
                          <span>{cat}</span>
                          <span
                            className={`text-[10px] tabular-nums ${
                              isActive ? "text-slate-950/80" : "text-slate-400"
                            }`}
                          >
                            ({count})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-3">
                    {expandedArticleId !== null &&
                      articleDisplayMode === "grid" && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick(760);
                            setExpandedArticleId(null);
                          }}
                          className="text-xs font-mono text-slate-300 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
                          <span>Collapse Dossier</span>
                        </button>
                      )}

                    {(selectedArticleCategory !== "All" ||
                      showFeaturedArticlesOnly ||
                      articleSearchQuery.trim() !== "") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedArticleCategory("All");
                          setShowFeaturedArticlesOnly(false);
                          setArticleSearchQuery("");
                          setActiveArticleIndex(0);
                        }}
                        className="text-xs font-mono text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reset journal filters</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Top 1% Admin-Controlled Editorial Articles Showcase Engine */}
              {filteredArticles.length > 0 && (
                <LazySectionBoundary
                  minHeight="420px"
                  label="Articles"
                  variant="cards"
                  forceHydrate={forceHydrateAllSections}
                >
                  <ArticlesShowcaseEngine
                    articles={filteredArticles}
                    showcaseConfig={{
                      ...(profile?.articlesShowcaseConfig || {}),
                      allowVisitorStyleSwitch: false,
                    }}
                    prefersReducedMotion={prefersReduced}
                    onOpenArticleModal={(article) => {
                      setArticleReaderProgress(0);
                      setSelectedArticleForModal(article);
                    }}
                    onSelectTag={(tag) => {
                      setArticleSearchQuery(tag);
                      setActiveArticleIndex(0);
                    }}
                  />
                </LazySectionBoundary>
              )}

              {/* Empty State when filter query yields zero articles */}
              {filteredArticles.length === 0 && (
                <div className="text-center py-14 px-4 bg-slate-900/40 rounded-2xl border border-amber-500/20">
                  <BookOpen className="w-10 h-10 text-amber-400/60 mx-auto mb-3" />
                  <h3 className="text-sm font-semibold text-slate-200">
                    No matching monographs found
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    No publications match your filter query. Try searching for different keywords or reset the journal filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedArticleCategory("All");
                      setShowFeaturedArticlesOnly(false);
                      setArticleSearchQuery("");
                      setActiveArticleIndex(0);
                    }}
                    className="mt-4 px-4 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-medium hover:bg-amber-500/25 transition-colors cursor-pointer"
                  >
                    Reset Journal Filters
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Client & Peer Testimonials Section */}
          {displayTestimonials.length > 0 && (
            <section 
              id="testimonials" 
              className="space-y-8 scroll-mt-24 relative"
            >
              <LazySectionBoundary
                minHeight="360px"
                label="Testimonials"
                variant="cards"
                forceHydrate={forceHydrateAllSections}
              >
                <TestimonialsShowcase
                  testimonials={displayTestimonials}
                  sectionCopy={{
                    badge: profile?.testimonialsBadge,
                    heading: profile?.testimonialsHeading,
                    subtitle: profile?.testimonialsSubtitle,
                  }}
                  defaultLayout={sectionLayouts.testimonials}
                  allowVisitorLayoutSwitch={false}
                  prefersReduced={prefersReduced}
                  isSectionActive={true}
                />
              </LazySectionBoundary>
            </section>
          )}

          {/* Dedicated "Hire Me — Direct Recruiter & Interview Desk" Section */}
          <HireMeSection
            contactConfig={contactConfig}
            activeContactEmail={activeContactEmail}
            onSuccessToast={(msg) => {
              soundFx.playSuccess();
              setFeedbackToast(`✓ ${msg}`);
              setTimeout(() => setFeedbackToast(null), 5000);
            }}
            onInquirySubmitted={() => {
              notifyCmsUpdate();
            }}
          />

          <section 
            id="contact" 
            className="space-y-8 sm:space-y-12 scroll-mt-24"
          >
            <div className="space-y-2.5">
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest font-bold">{profile?.contactSubheading || "Establish Connection"}</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-luxury text-white tracking-wide">{profile?.contactHeading || "Write to Node Core"}</h2>
              <div className="h-0.5 w-12 bg-emerald-500/60 rounded" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
              
              {/* Info panel */}
              <div className="lg:col-span-5 glass-card rounded-2xl p-5 sm:p-8 border border-white/[0.04] space-y-6">
                <h3 className="text-lg font-bold font-display text-white">{profile?.contactFormTitle || "Let's coordinate on new paradigms"}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {profile?.contactDescription || "Have an open enterprise role, a microservices system challenge, or want to collaborate on clean-architecture solutions? Send an inquiry."}
                </p>

                <div className="space-y-4 pt-4 border-t border-white/[0.05] text-xs font-mono">
                  <div className="flex items-center gap-3 text-slate-300">
                    <Mail className="w-4 h-4 text-emerald-400" />
                    <a
                      href={buildMailtoUrl(activeContactEmail, 'Portfolio Inquiry for Chandru M')}
                      className="hover:text-emerald-400 transition-colors"
                    >
                      {activeContactEmail}
                    </a>
                  </div>
                  {profile?.phone && (
                    <div className="flex items-center gap-3 text-slate-300">
                      <Phone className="w-4 h-4 text-emerald-400" />
                      <span>{profile.phone}</span>
                    </div>
                  )}
                  {profile?.whatsapp && (
                    <div className="flex items-center gap-3 text-slate-300">
                      <MessageSquare className="w-4 h-4 text-emerald-400" />
                      <span>WhatsApp: {profile.whatsapp}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-slate-300">
                    <Globe className="w-4 h-4 text-emerald-400" />
                    <span>{profile?.location ? `${profile.location}, ${profile.country || 'India'}` : "Bengaluru, Karnataka, India"}</span>
                  </div>
                  {profile?.availability && (
                    <div className="flex items-center gap-3 text-slate-300">
                      <span className={`w-2 h-2 rounded-full ${
                        profile.availability === 'Open to Work' || profile.availability === 'Available' ? 'bg-emerald-400 animate-pulse' :
                        profile.availability === 'Busy' ? 'bg-amber-400' : 'bg-rose-400'
                      }`} />
                      <span className="text-slate-400 font-mono text-[10px] uppercase font-bold tracking-wider">
                        Availability: <span className="text-slate-200">{profile.availability}</span>
                      </span>
                    </div>
                  )}
                  {profile?.onlineStatus && (
                    <div className="flex items-center gap-3 text-slate-300">
                      <span className={`w-2 h-2 rounded-full ${
                        profile.onlineStatus === 'Offline' ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse'
                      }`} />
                      <span className="text-slate-400 font-mono text-[10px] uppercase font-bold tracking-wider">
                        Status: <span className="text-slate-200">{profile.onlineStatus}</span>
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-slate-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Active Security Auditable</span>
                  </div>
                </div>

                {/* Dynamic Social Links in Contact Section */}
                {socialLinks.filter(l => l.showInContact !== false).length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-white/[0.05] relative z-30">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold">Dynamic Channels</span>
                    <div className="flex flex-wrap gap-2">
                      {socialLinks.filter(l => l.showInContact !== false).map((link) => (
                        <SocialLinkAnchor
                          key={link.id}
                          link={link}
                          onClick={() => trackClick('social_contact_' + link.platform.toLowerCase(), link.platform)}
                          className="w-8.5 h-8.5 rounded-lg border border-slate-700/60 hover:border-emerald-500/60 bg-slate-900/90 hover:bg-slate-950/95 text-slate-200 hover:text-emerald-400 flex items-center justify-center transition-all duration-300 hover:scale-110 cursor-pointer group relative shadow-md"
                          childrenClassName="w-4.5 h-4.5 object-contain"
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-slate-950/90 p-4 sm:p-5 rounded-2xl border border-white/[0.04] space-y-3 text-[10px] font-mono shadow-inner backdrop-blur-md">
                  {/* One Click Direct Email Copy */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-slate-300 truncate">
                      <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{activeContactEmail}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(activeContactEmail);
                        setCopiedEmailSuccess(true);
                        soundFx.playSuccess();
                        setTimeout(() => setCopiedEmailSuccess(false), 2500);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 border border-white/[0.06] font-mono text-[9px] font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      title="Copy Direct Email Address"
                    >
                      {copiedEmailSuccess ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {socialLinks.filter(l => l.showInSystemConsole === true).length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/[0.05]">
                      <span className="text-[9px] text-slate-400 font-mono uppercase font-bold tracking-wider">Console Channels:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {socialLinks.filter(l => l.showInSystemConsole === true).map((link) => (
                          <SocialLinkAnchor
                            key={link.id}
                            link={link}
                            onClick={() => trackClick('social_console_' + link.platform.toLowerCase(), link.platform)}
                            className="px-2 py-1 bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-400 font-mono text-[10px] rounded flex items-center gap-1.5 transition-colors"
                            childrenClassName="w-3.5 h-3.5 object-contain"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Form itself */}
              <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 border border-white/[0.08] shadow-2xl relative overflow-hidden bg-gradient-to-br from-slate-900/90 via-slate-950/95 to-slate-900/90">
                {/* Top Ambient Glow */}
                <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

                <form onSubmit={handleContactSubmit} className="space-y-5 relative z-10">
                  {/* Direct Executive & Hiring Instant Connect Bar */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 block">
                        Instant Executive & Hiring Connect
                      </span>
                      <span className="text-xs text-slate-300 block">
                        Prefer a direct conversation? Connect via WhatsApp or book a 15-min architecture call.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`https://wa.me/919655384140?text=${encodeURIComponent(
                          'Hi Chandru, I reviewed your portfolio and would like to connect regarding a Principal / Senior Engineering opportunity.'
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold transition flex items-center gap-1.5 shadow-md shadow-emerald-500/15"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp Direct</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSubject('15-Min Architecture / Hiring Call');
                          setContactSubjectPreset('15-Min Architecture / Hiring Call');
                          if (!formMessage.trim()) {
                            setFormMessage(
                              'Hi Chandru, I would like to schedule a 15-minute call this week to discuss a Principal / Full-Stack Java role and system architecture.'
                            );
                          }
                          soundFx.playClick();
                        }}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Book 15-Min Call</span>
                      </button>
                      <div className="inline-flex items-center gap-1">
                        <a
                          href={buildMailtoUrl(activeContactEmail, 'Portfolio Inquiry for Chandru M')}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold transition flex items-center gap-1.5"
                          title={`Send direct email to ${activeContactEmail}`}
                        >
                          <Mail className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Direct Email</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(activeContactEmail);
                            setCopiedEmailSuccess(true);
                            soundFx.playSuccess();
                            setTimeout(() => setCopiedEmailSuccess(false), 2500);
                          }}
                          className="min-h-[44px] w-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.12] hover:border-emerald-500/45 text-slate-300 hover:text-emerald-400 transition inline-flex items-center justify-center cursor-pointer"
                          title={`Copy ${activeContactEmail}`}
                          aria-label={`Copy ${activeContactEmail}`}
                        >
                          {copiedEmailSuccess ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Topic Quick Selection Chips */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold">
                      Fast Topic Selector
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '💼 Enterprise Architecture', topic: 'Enterprise Architecture Consulting' },
                        { label: '⚡ High-Scale Backend / Java', topic: 'High-Scale Backend & Java Microservices' },
                        { label: '☁️ Cloud & Kubernetes', topic: 'Cloud Native & Kubernetes Deployment' },
                        { label: '🚀 System Scale Review', topic: 'System Scalability & Performance Audit' },
                        { label: '🤝 Advisory / Role', topic: 'Principal Engineering Role / Technical Advisory' }
                      ].map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setFormSubject(item.topic);
                            setContactSubjectPreset(item.topic);
                            soundFx.playClick();
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-semibold transition-all border cursor-pointer ${
                            formSubject === item.topic
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold shadow-md shadow-emerald-500/20 scale-[1.02]'
                              : 'bg-slate-950/70 border-white/[0.06] text-slate-400 hover:text-white hover:border-emerald-500/40'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Name and Email */}
                  <div className="grid grid-cols-1 w-full md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                        Your Name <span className="text-emerald-400">*</span>
                      </label>
                      <input 
                        type="text" 
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="e.g. Sarah Jenkins"
                        className="w-full bg-slate-950/80 border border-white/[0.08] rounded-xl px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-inner"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                        Your Email <span className="text-emerald-400">*</span>
                      </label>
                      <input 
                        type="email" 
                        required
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="e.g. sarah@enterprise.io"
                        className="w-full bg-slate-950/80 border border-white/[0.08] rounded-xl px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-inner"
                      />
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                      Subject <span className="text-emerald-400">*</span>
                    </label>
                    <input 
                      type="text" 
                      required
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      placeholder="e.g. Distributed System Architecture Consultation"
                      className="w-full bg-slate-950/80 border border-white/[0.08] rounded-xl px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-inner"
                    />
                  </div>

                  {/* Message Content with Live Counter */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                        Message Payload <span className="text-emerald-400">*</span>
                      </label>
                      <span className="text-[9px] font-mono text-slate-400">
                        {formMessage.length} characters
                      </span>
                    </div>
                    <textarea 
                      required
                      rows={4}
                      value={formMessage}
                      onChange={(e) => setFormMessage(e.target.value)}
                      placeholder="Describe your project, engineering stack requirements, timeline, or collaboration details..."
                      className="w-full bg-slate-950/80 border border-white/[0.08] rounded-xl px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none shadow-inner"
                    />
                  </div>

                  {formError && (
                    <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {formSuccess && (
                    <div className="p-4 bg-emerald-950/50 border border-emerald-500/40 rounded-2xl text-emerald-300 text-xs flex items-start gap-3 shadow-xl shadow-emerald-500/10">
                      <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
                      <div className="space-y-1">
                        <span className="font-bold block text-sm text-white">
                          Dispatched to {lastDispatchedEmail || activeContactEmail}
                        </span>
                        <p className="text-slate-300 leading-relaxed font-sans">
                          Your message has been logged immediately and routed to Chandru&apos;s inbox. A reply will follow shortly.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Interactive Submit Button with Flight Physics */}
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="w-full py-3.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:hover:scale-100 text-slate-950 font-extrabold text-xs font-mono rounded-xl transition-all shadow-xl shadow-emerald-500/20 hover:shadow-emerald-500/30 flex items-center justify-center gap-2.5 cursor-pointer group"
                  >
                    {formLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Transmitting Inbound Payload...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                        <span>Dispatch Inbound Message</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

            </div>
          </section>

        </div>
      </main>

      {/* Editorial Portfolio Footer */}
      {(!footer || footer.isVisible !== false) && (() => {
        const themeCls = getFooterThemeClasses(footer?.theme);
        const currentYear = new Date().getFullYear();
        const ownerName = profile?.fullName?.trim() || 'Chandru Mohan';
        const ownerLocation = profile?.location
          ? `${profile.location}${
              profile?.country && !String(profile.location).includes(profile.country)
                ? `, ${profile.country}`
                : ''
            }`
          : 'Bengaluru, India';

        const formatDynamicCopyright = (raw?: string): string => {
          const trimmed = (raw || '').trim();
          const isLegacySlop =
            !trimmed ||
            /3nf standards|database relations mapped/i.test(trimmed);
          if (isLegacySlop) {
            return `© ${currentYear} ${ownerName}. All rights reserved.`;
          }
          let formatted = trimmed.replace(/\{\{?\s*year\s*\}?\}/gi, String(currentYear));
          // Automatically keep copyright year up to date every calendar year
          if (/(?:©|\(c\)|copyright)\s*\d{4}/i.test(formatted)) {
            formatted = formatted.replace(
              /((?:©|\(c\)|copyright)\s*)\d{4}(?:\s*[-–]\s*\d{4})?/i,
              `$1${currentYear}`
            );
          } else if (!formatted.includes(String(currentYear))) {
            formatted = `© ${currentYear} ${formatted.replace(/^©\s*/, '')}`;
          }
          return formatted;
        };

        const formatFooterTagline = (raw?: string): string => {
          const trimmed = (raw || '').trim();
          if (
            !trimmed ||
            /local sandbox cache|express backend|enterprise database|synchronized with/i.test(trimmed)
          ) {
            return `Crafted with precision in ${ownerLocation}.`;
          }
          return trimmed.replace(/\{\{?\s*year\s*\}?\}/gi, String(currentYear));
        };

        const copyrightLine = formatDynamicCopyright(footer?.copyrightText);
        const taglineLine = formatFooterTagline(footer?.builtWithText);

        const linksToRender = footerSocialLinks.length > 0
          ? footerSocialLinks.map(l => ({ id: l.id, platform: l.platform, url: l.url, logoUrl: l.logoUrl }))
          : socialLinks.filter(l => l.showInFooter !== false).map(l => ({ id: l.id, platform: l.platform, url: l.profileUrl, logoUrl: l.logoUrl }));

        return (
          <footer
            className={`border-t border-white/[0.08] pt-14 sm:pt-18 pb-24 sm:pb-28 lg:pb-32 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 text-slate-400 relative overflow-hidden transition-all duration-500 ${
              footer?.backgroundType === 'gradient'
                ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950'
                : 'bg-slate-950'
            }`}
            style={themeMode === 'dark' && footer?.backgroundType === 'image' && footer?.customBackgroundUrl ? {
              backgroundImage: `linear-gradient(to bottom, rgba(2, 6, 23, 0.95), rgba(2, 6, 23, 0.9)), url(${footer.customBackgroundUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            } : undefined}
          >
            {/* Subtle top hairline shimmer */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 max-w-4xl h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

            {theme?.footerBackground?.enabled && themeMode === 'dark' && (
              <DynamicBackground bg={theme.footerBackground} gradientStart={theme.gradientStart} gradientEnd={theme.gradientEnd} />
            )}

            <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative z-10 space-y-12 sm:space-y-14">
              {/* Top Section - 3 balanced professional columns */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-12 xl:gap-14 text-left items-start">

                {/* Column 1 - Profile & Engineering Identity (5 Cols) */}
                <div className="md:col-span-12 lg:col-span-5 flex flex-col items-start space-y-5">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/[0.1] flex items-center justify-center font-luxury font-black text-emerald-400 text-lg shrink-0 overflow-hidden">
                      {footerLogoSrc && !footerLogoFailed ? (
                        <img
                          src={footerLogoSrc}
                          alt={ownerName}
                          width={48}
                          height={48}
                          loading="lazy"
                          decoding="async"
                          onError={() => setFooterLogoFailed(true)}
                          className="w-full h-full object-cover object-top"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span>{ownerName.charAt(0).toUpperCase()}</span>
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <h4 className="text-base sm:text-lg font-display font-extrabold text-white tracking-tight">
                        {ownerName}
                      </h4>
                      <span className="text-xs text-slate-400 font-medium block">
                        {profile?.title || 'Principal Systems Architect'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-sans max-w-md">
                    {profile?.shortIntroduction || footer?.description || 'Architecting high-throughput distributed systems, real-time event pipelines, and resilient cloud architectures that scale gracefully.'}
                  </p>

                  <div className="space-y-2 pt-1 text-xs text-slate-300 w-full">
                    <div className="flex items-center gap-2.5 text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{ownerLocation}</span>
                    </div>
                    <a
                      href={buildMailtoUrl(activeContactEmail, 'Portfolio Inquiry for Chandru M')}
                      className="inline-flex items-center gap-2.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{activeContactEmail}</span>
                    </a>
                  </div>
                </div>

                {/* Column 2 - Quick Navigation (4 Cols) */}
                <div className="md:col-span-6 lg:col-span-4 flex flex-col items-start space-y-4">
                  <h5 className="text-xs font-semibold text-slate-200 tracking-wide">
                    Explore
                  </h5>
                  <nav className="grid grid-cols-2 w-full gap-x-4 gap-y-2.5 text-xs font-medium text-slate-400">
                    <a href="#about" onClick={(e) => handleNavLinkClick(e, 'about')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      About
                    </a>
                    <a href="#projects" onClick={(e) => handleNavLinkClick(e, 'projects')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Projects
                    </a>
                    <a href="#articles" onClick={(e) => handleNavLinkClick(e, 'articles')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Articles & Blog
                    </a>
                    <a href="#coding-profiles" onClick={(e) => handleNavLinkClick(e, 'coding-profiles')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Coding Profiles
                    </a>
                    <a href="#skills" onClick={(e) => handleNavLinkClick(e, 'skills')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Skills
                    </a>
                    <a href="#tools" onClick={(e) => handleNavLinkClick(e, 'tools')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Tools
                    </a>
                    <a href="#timeline" onClick={(e) => handleNavLinkClick(e, 'timeline')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Experience
                    </a>
                    <a href="#education" onClick={(e) => handleNavLinkClick(e, 'education')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Education
                    </a>
                    <a href="#credentials" onClick={(e) => handleNavLinkClick(e, 'credentials')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Certificates
                    </a>
                    <a href="#achievements" onClick={(e) => handleNavLinkClick(e, 'achievements')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Achievements
                    </a>
                    <a href="#testimonials" onClick={(e) => handleNavLinkClick(e, 'testimonials')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Testimonials
                    </a>
                    <a href="#hire-me" onClick={(e) => handleNavLinkClick(e, 'hire-me')} className="hover:text-emerald-400 text-emerald-400/90 font-semibold transition-colors cursor-pointer py-0.5">
                      Hire Me
                    </a>
                    <a href="#contact" onClick={(e) => handleNavLinkClick(e, 'contact')} className="hover:text-white transition-colors cursor-pointer py-0.5">
                      Contact
                    </a>
                    <button
                      type="button"
                      onClick={handleReplayWelcomeOverlay}
                      className="hover:text-white transition-colors cursor-pointer py-0.5 text-left"
                    >
                      Replay Intro
                    </button>
                  </nav>
                </div>

                {/* Column 3 - Connect & Resume (3 Cols) */}
                <div className="md:col-span-6 lg:col-span-3 flex flex-col items-start space-y-4">
                  <h5 className="text-xs font-semibold text-slate-200 tracking-wide">
                    Connect
                  </h5>

                  <div className="w-full space-y-4">
                    {linksToRender.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 relative z-30">
                        {linksToRender.map((link) => (
                          <SocialLinkAnchor
                            key={link.id}
                            link={link}
                            isFooter={true}
                            onClick={() => trackClick('social_footer_' + link.platform.toLowerCase(), link.platform)}
                            className={`w-9 h-9 rounded-xl border border-white/[0.1] bg-white/[0.03] text-slate-300 flex items-center justify-center transition-all hover:scale-105 duration-200 ${themeCls.bgHover} hover:text-white hover:border-white/25 cursor-pointer`}
                            childrenClassName="w-4 h-4 object-contain"
                          />
                        ))}
                      </div>
                    )}

                    {footer?.showResume !== false && (
                      <div className="pt-1">
                        {!isValidResumeUrl(profile?.resumeUrl) ? (
                          <button
                            disabled
                            className="w-full justify-center inline-flex px-4 py-2.5 border border-white/[0.06] bg-white/[0.02] text-slate-400 font-sans text-xs rounded-xl items-center gap-2 cursor-not-allowed opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Resume unavailable</span>
                          </button>
                        ) : (
                          <a
                            href={
                              profile?.resumeUrl && !String(profile.resumeUrl).startsWith('firestore://')
                                ? profile.resumeUrl
                                : '#resume'
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => handleViewResume(e, 'resume_view_footer', 'View Resume Footer')}
                            className="w-full justify-center inline-flex px-4 py-2.5 border border-white/[0.14] bg-white/[0.04] hover:bg-white hover:text-slate-950 text-white font-semibold text-xs rounded-xl transition-all items-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{footer?.resumeText || 'View Resume'}</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Editorial Bottom Bar — Entity Copyright & Verified Developer Profiles */}
              <div className="border-t border-white/[0.08] pt-7 flex flex-col lg:flex-row items-center justify-between gap-4 text-center lg:text-left">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 text-xs">
                  <p className="text-slate-200 font-medium tabular-nums">
                    © {currentYear} Chandru (Chandru M) • Full-Stack, MERN &amp; AI Software Engineer
                  </p>
                  {taglineLine && (
                    <>
                      <span className="hidden sm:inline text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <p className="text-slate-400">
                        {taglineLine}
                      </p>
                    </>
                  )}
                </div>

                <nav aria-label="Verified developer profiles" className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 text-xs text-slate-300 shrink-0">
                  <a
                    href="https://github.com/Chandru9842"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-400 transition-colors whitespace-nowrap"
                  >
                    GitHub (Chandru9842)
                  </a>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <a
                    href="https://www.linkedin.com/in/chandru9842/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-400 transition-colors whitespace-nowrap"
                  >
                    LinkedIn (chandru9842)
                  </a>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <a
                    href="https://leetcode.com/u/Chandrum06/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-400 transition-colors whitespace-nowrap"
                  >
                    LeetCode (Chandrum06)
                  </a>
                  <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
                  <a
                    href="#contact"
                    onClick={(e) => handleNavLinkClick(e, 'contact')}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Get in touch
                  </a>
                </nav>
              </div>
            </div>
          </footer>
        );
      })()}

      {/* Full Case Study Architectural Modal (Lazy-loaded on demand) */}
      {selectedProjectForModal && (
        <React.Suspense fallback={null}>
          <ProjectFullCaseStudyModal
            project={selectedProjectForModal}
            onClose={() => setSelectedProjectForModal(null)}
            onTrackClick={(slugKey, label) => trackClick(slugKey, label)}
            onSelectTech={(tech) => {
              setProjectSearchQuery(tech);
              scrollToSection('projects');
            }}
          />
        </React.Suspense>
      )}

      {/* Premium Glassmorphic Achievements Details Modal */}
      {selectedAchievementForModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-slate-950/85 backdrop-blur-xl overflow-y-auto"
          onClick={() => setSelectedAchievementForModal(null)}
        >
          <div 
            className="relative w-full max-w-3xl bg-slate-900/95 border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl shadow-emerald-500/5 my-auto max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.04] bg-slate-950/40">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold uppercase tracking-wider">
                    {selectedAchievementForModal.category}
                  </span>
                  {selectedAchievementForModal.badge && (
                    <span className="text-[10px] font-mono bg-emerald-500 text-slate-950 px-2 py-0.5 rounded uppercase font-bold">
                      {selectedAchievementForModal.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-white mt-1.5 font-display tracking-tight">
                  {selectedAchievementForModal.title}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedAchievementForModal(null)}
                className="p-2 hover:bg-white/[0.04] border border-white/[0.04] rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
                aria-label="Close details modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 md:p-8 overflow-y-auto flex-grow space-y-6">
              
              {/* Image banner or showcase */}
              {selectedAchievementForModal.imageUrl && (
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-slate-950">
                  <img
                    src={selectedAchievementForModal.imageUrl}
                    alt={selectedAchievementForModal.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030712]/80 to-transparent" />
                </div>
              )}

              {/* Core Layout split */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Left side: Detailed descriptions */}
                <div className="md:col-span-8 space-y-5">
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold font-semibold">Short Summary</span>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans font-medium">
                      {selectedAchievementForModal.shortDescription}
                    </p>
                  </div>

                  {selectedAchievementForModal.description && (
                    <div className="space-y-2 pt-2 border-t border-white/[0.02]">
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold font-semibold">Full Milestones Details & Scope</span>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans whitespace-pre-wrap">
                        {selectedAchievementForModal.description}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right side: Parameters */}
                <div className="md:col-span-4 space-y-5">
                  
                  {/* Metadata block */}
                  <div className="bg-slate-950/50 border border-white/[0.04] rounded-2xl p-4 space-y-3 font-mono text-xs text-slate-300">
                    <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold font-semibold">Attributes</span>
                    
                    <div className="flex flex-col py-1 border-b border-white/[0.02]">
                      <span className="text-slate-400 text-[9px] uppercase">Organization:</span>
                      <span className="font-semibold text-slate-200 mt-0.5">{selectedAchievementForModal.organization}</span>
                    </div>

                    <div className="flex flex-col py-1 border-b border-white/[0.02]">
                      <span className="text-slate-400 text-[9px] uppercase">Date:</span>
                      <span className="font-semibold text-emerald-400 mt-0.5">
                        {new Date(selectedAchievementForModal.achievementDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric', day: 'numeric' })}
                      </span>
                    </div>

                    {selectedAchievementForModal.position && (
                      <div className="flex flex-col py-1 border-b border-white/[0.02]">
                        <span className="text-slate-400 text-[9px] uppercase">Position/Standing:</span>
                        <span className="font-semibold text-slate-200 mt-0.5">{selectedAchievementForModal.position}</span>
                      </div>
                    )}

                    {selectedAchievementForModal.awardType && (
                      <div className="flex flex-col py-1">
                        <span className="text-slate-400 text-[9px] uppercase">Award Type:</span>
                        <span className="font-semibold text-slate-200 mt-0.5">{selectedAchievementForModal.awardType}</span>
                      </div>
                    )}
                  </div>

                  {/* Skills tags */}
                  {selectedAchievementForModal.skills && selectedAchievementForModal.skills.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold font-semibold">Acquired Talents</span>
                      <div className="flex flex-wrap gap-1">
                        {selectedAchievementForModal.skills.map((sk, i) => (
                          <span key={i} className="text-[9px] font-mono text-slate-300 bg-slate-900 px-2 py-0.5 rounded border border-white/[0.04]">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tech stack */}
                  {selectedAchievementForModal.technologies && selectedAchievementForModal.technologies.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold font-semibold">Utilized Stack</span>
                      <div className="flex flex-wrap gap-1">
                        {selectedAchievementForModal.technologies.map((tc, i) => (
                          <span key={i} className="text-[9px] font-mono text-emerald-400 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10">
                            {tc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* Certificate PDF Preview Frame */}
              {selectedAchievementForModal.certificateUrl && (
                <div className="space-y-2.5 pt-4 border-t border-white/[0.04]">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold font-semibold">Embedded Certification Blueprint</span>
                  <div className="w-full aspect-video rounded-2xl border border-white/[0.08] bg-slate-950 overflow-hidden relative">
                    <iframe 
                      src={`${selectedAchievementForModal.certificateUrl}#toolbar=0&navpanes=0`}
                      className="w-full h-full"
                      title="Certification PDF Preview"
                    />
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-white/[0.04] bg-slate-950/40 flex flex-wrap items-center justify-between gap-4">
              <span className="text-[10px] font-mono text-slate-400">
                Secure transaction from server file memory repository
              </span>

              <div className="flex items-center gap-2.5">
                {selectedAchievementForModal.certificateUrl && (
                  <a
                    href={selectedAchievementForModal.certificateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 border border-white/[0.08] hover:border-white/[0.2] bg-white/[0.02] text-white hover:bg-white/[0.04] text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Download PDF Certificate</span>
                  </a>
                )}
                
                {selectedAchievementForModal.githubUrl && (
                  <a
                    href={selectedAchievementForModal.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 border border-white/[0.08] hover:border-white/[0.2] bg-white/[0.02] text-white hover:bg-white/[0.04] text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Github className="w-3.5 h-3.5 text-slate-400" />
                    <span>Codebase</span>
                  </a>
                )}

                {selectedAchievementForModal.projectUrl && (
                  <a
                    href={selectedAchievementForModal.projectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-xl shadow-emerald-500/10 hover:shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Visit Case Study</span>
                  </a>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Full-Screen Interactive Monograph Reader Modal */}
      {selectedArticleForModal && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl overflow-y-auto"
          onClick={() => setSelectedArticleForModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[92vh] bg-[#040917] border border-emerald-500/25 rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto relative"
          >
              {/* Live Reading Progress Bar inside Modal */}
              <div className="h-1 w-full bg-slate-900 shrink-0 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-cyan-400 transition-all duration-150"
                  style={{ width: `${articleReaderProgress}%` }}
                />
              </div>

              {/* Reader Top Toolbar */}
              <div className="px-5 py-3 bg-slate-950/95 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-emerald-400 font-bold">
                    {selectedArticleForModal.category || "System Design"}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-300">
                    {selectedArticleForModal.readTimeMinutes || 5} min read
                  </span>
                  {selectedArticleForModal.readingDifficulty && (
                    <>
                      <span className="text-slate-600 hidden sm:inline">·</span>
                      <span className="text-cyan-300 hidden sm:inline">
                        {selectedArticleForModal.readingDifficulty}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Font Size Comfort Controls */}
                  <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-white/[0.08] text-[10px] font-mono">
                    {(
                      [
                        { id: "sm", label: "A-" },
                        { id: "base", label: "A" },
                        { id: "lg", label: "A+" },
                      ] as const
                    ).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => setArticleReaderFontSize(sz.id)}
                        className={`px-2 py-1 rounded transition cursor-pointer ${
                          articleReaderFontSize === sz.id
                            ? "bg-emerald-500 text-slate-950 font-bold"
                            : "text-slate-400 hover:text-white"
                        }`}
                        title={`Reading font size: ${sz.id}`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedArticleForModal(null)}
                    className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.1] text-slate-300 hover:text-white transition-all cursor-pointer"
                    aria-label="Close Article Reader"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Monograph Body */}
              <div
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const maxScroll = el.scrollHeight - el.clientHeight;
                  if (maxScroll > 0) {
                    setArticleReaderProgress(
                      Math.min(100, Math.round((el.scrollTop / maxScroll) * 100))
                    );
                  }
                }}
                className="overflow-y-auto flex-1 custom-scrollbar"
              >
                {/* Cover Masthead */}
                <div className="relative h-52 sm:h-64 bg-slate-950 overflow-hidden border-b border-white/[0.06]">
                  {selectedArticleForModal.coverImageUrl ||
                  (selectedArticleForModal as any).coverImage ? (
                    <img
                      src={
                        selectedArticleForModal.coverImageUrl ||
                        (selectedArticleForModal as any).coverImage
                      }
                      alt={selectedArticleForModal.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-85"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950">
                      <BookOpenCheck className="w-16 h-16 text-emerald-400/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#040917] via-[#040917]/65 to-transparent" />

                  <div className="absolute bottom-5 left-6 right-6 space-y-2">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-tight">
                      {selectedArticleForModal.title}
                    </h1>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  {/* Author Byline Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/80 border border-white/[0.06]">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl overflow-hidden border border-emerald-500/40 bg-slate-900 shrink-0">
                        {selectedArticleForModal.authorAvatar ||
                        profile?.profileImage ? (
                          <img
                            src={
                              (selectedArticleForModal.authorAvatar || profile.profileImage) === '/assets/aistudio/chandru_portrait_cutout.png'
                                ? '/assets/aistudio/chandru_portrait_avatar.webp'
                                : (selectedArticleForModal.authorAvatar || profile.profileImage)
                            }
                            alt={selectedArticleForModal.author || "Chandru Mohan"}
                            width={44}
                            height={44}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-bold text-emerald-400 flex items-center justify-center h-full">
                            C
                          </span>
                        )}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {selectedArticleForModal.author || "Chandru Mohan"}
                        </h4>
                        <p className="text-[11px] font-mono text-emerald-400">
                          {selectedArticleForModal.authorRole ||
                            "Principal Systems Architect & Full Stack Java Developer"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right text-[11px] font-mono text-slate-400">
                      <p>
                        Published:{" "}
                        {new Date(
                          selectedArticleForModal.publishedAt
                        ).toLocaleDateString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Executive Abstract & Key Architectural Takeaways Callout */}
                  {(selectedArticleForModal.executiveSummary ||
                    (Array.isArray(selectedArticleForModal.keyTakeaways) &&
                      selectedArticleForModal.keyTakeaways.filter(Boolean)
                        .length > 0)) && (
                    <div className="p-5 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-3">
                      <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                        Executive Abstract &amp; Key Architectural Takeaways
                      </div>
                      {selectedArticleForModal.executiveSummary && (
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {selectedArticleForModal.executiveSummary}
                        </p>
                      )}
                      {Array.isArray(selectedArticleForModal.keyTakeaways) &&
                        selectedArticleForModal.keyTakeaways.filter(Boolean)
                          .length > 0 && (
                          <ul className="space-y-1.5 pt-1">
                            {selectedArticleForModal.keyTakeaways
                              .filter(Boolean)
                              .map((tk, tIdx) => (
                                <li
                                  key={tIdx}
                                  className="text-xs sm:text-sm text-slate-200 flex items-start gap-2.5"
                                >
                                  <span className="text-emerald-400 font-mono font-bold shrink-0">
                                    0{tIdx + 1}.
                                  </span>
                                  <span>{tk}</span>
                                </li>
                              ))}
                          </ul>
                        )}
                    </div>
                  )}

                  {/* Article Markdown Renderer */}
                  <div
                    className={`max-w-none space-y-4 text-slate-300 leading-relaxed font-sans ${
                      articleReaderFontSize === "lg"
                        ? "text-base"
                        : articleReaderFontSize === "sm"
                        ? "text-xs"
                        : "text-sm"
                    }`}
                  >
                    {selectedArticleForModal.content
                      .split("\n\n")
                      .map((block, idx) => {
                        if (block.startsWith("### ")) {
                          return (
                            <h3
                              key={idx}
                              className="text-lg font-bold text-emerald-400 mt-6 mb-2 font-display"
                            >
                              {block.replace("### ", "")}
                            </h3>
                          );
                        }
                        if (block.startsWith("## ")) {
                          return (
                            <h2
                              key={idx}
                              className="text-xl font-extrabold text-white mt-8 mb-3 font-display border-b border-white/[0.06] pb-2"
                            >
                              {block.replace("## ", "")}
                            </h2>
                          );
                        }
                        if (block.startsWith("# ")) {
                          return (
                            <h1
                              key={idx}
                              className="text-2xl font-black text-white mt-6 mb-4 font-display"
                            >
                              {block.replace("# ", "")}
                            </h1>
                          );
                        }
                        if (block.startsWith("```")) {
                          const lines = block.split("\n");
                          const lang = lines[0].replace("```", "").trim() || "code";
                          const codeContent = lines
                            .slice(1, lines.length - 1)
                            .join("\n");
                          return (
                            <div
                              key={idx}
                              className="my-4 rounded-xl overflow-hidden border border-slate-800 bg-slate-950"
                            >
                              <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center justify-between">
                                <span>{lang} implementation</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (navigator?.clipboard?.writeText) {
                                      navigator.clipboard
                                        .writeText(codeContent)
                                        .catch(() => {});
                                    }
                                    setCopiedCodeBlockIdx(idx);
                                    soundFx.playClick(1040);
                                    window.setTimeout(
                                      () => setCopiedCodeBlockIdx(null),
                                      2000
                                    );
                                  }}
                                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 flex items-center gap-1 transition cursor-pointer"
                                >
                                  {copiedCodeBlockIdx === idx ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-400" />
                                      <span className="text-emerald-400">
                                        Copied
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy Code</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                                <code>{codeContent}</code>
                              </pre>
                            </div>
                          );
                        }
                        if (block.startsWith("- ") || block.startsWith("* ")) {
                          const items = block.split("\n").filter(Boolean);
                          return (
                            <ul
                              key={idx}
                              className="list-disc list-inside space-y-1.5 pl-2 text-slate-300"
                            >
                              {items.map((item, itemIdx) => (
                                <li key={itemIdx} className="leading-relaxed">
                                  {item.replace(/^[-*]\s+/, "")}
                                </li>
                              ))}
                            </ul>
                          );
                        }
                        return (
                          <p key={idx} className="leading-relaxed">
                            {block}
                          </p>
                        );
                      })}
                  </div>

                  {/* Article Footer Tags */}
                  {selectedArticleForModal.tags &&
                    selectedArticleForModal.tags.length > 0 && (
                      <div className="pt-6 border-t border-white/[0.06] space-y-2">
                        <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block font-bold">
                          Related Research Topics &amp; Skills
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {selectedArticleForModal.tags.map((tag, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                setArticleSearchQuery(tag);
                                setSelectedArticleForModal(null);
                              }}
                              className="px-3 py-1 rounded-lg text-xs font-mono bg-slate-950 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 cursor-pointer"
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 sm:p-5 bg-slate-950/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedArticleForModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  ← Close Reader
                </button>
                <div className="flex items-center gap-2.5">
                  {selectedArticleForModal.externalUrl && (
                    <a
                      href={selectedArticleForModal.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.1] text-slate-200 hover:text-emerald-300 text-xs font-mono font-semibold flex items-center gap-1.5 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                      <span>External Canonical Link</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(window.location.href);
                        setFeedbackToast("Article link copied to clipboard!");
                        setTimeout(() => setFeedbackToast(null), 3000);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Publication</span>
                  </button>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* Skill Intelligence Deep-Dive Modal */}
      {selectedSkillForModal && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl overflow-y-auto">
          <div
            className="w-full max-w-2xl bg-slate-900 border border-white/[0.08] rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto relative"
            style={{
              boxShadow: `0 0 40px ${selectedSkillForModal.color || '#10b981'}25`
            }}
          >
              {/* Header */}
              <div className="p-6 bg-slate-950/90 border-b border-white/[0.06] flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div 
                    className="w-14 h-14 rounded-2xl border flex items-center justify-center p-2.5 bg-slate-900 shadow-inner shrink-0"
                    style={{
                      borderColor: `${selectedSkillForModal.color || '#10b981'}50`,
                      boxShadow: `0 0 20px ${selectedSkillForModal.color || '#10b981'}20`
                    }}
                  >
                    <SkillMediaRenderer
                      src={selectedSkillForModal.iconUrl}
                      fallbackIcon={selectedSkillForModal.iconName || 'Code2'}
                      fallbackColor={selectedSkillForModal.color || '#10b981'}
                      alt={selectedSkillForModal.name}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                        {selectedSkillForModal.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">Technical Capability</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white font-luxury tracking-wide mt-1">
                      {selectedSkillForModal.name}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedSkillForModal(null);
                    soundFx.playModalClose();
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white border border-white/[0.06] transition-colors cursor-pointer"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                {/* Enterprise Competency & Production Architecture Tier */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/[0.04] space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400 uppercase tracking-widest font-bold">Deployment & Production Tier</span>
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span className="text-emerald-400 font-extrabold text-xs uppercase tracking-wider">
                        Active In Production
                      </span>
                    </div>
                  </div>
                  
                  {/* Status Badges Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
                    <div className="p-2 rounded-xl bg-slate-900/80 border border-white/[0.04] text-slate-300 flex items-center gap-1.5">
                      <span className="text-emerald-400">⚡</span>
                      <span className="font-semibold">Core Stack</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/80 border border-white/[0.04] text-slate-300 flex items-center gap-1.5">
                      <span className="text-cyan-400">🛡️</span>
                      <span className="font-semibold">Architect Grade</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/80 border border-white/[0.04] text-slate-300 flex items-center gap-1.5 col-span-2 sm:col-span-1">
                      <span className="text-teal-400">🚀</span>
                      <span className="font-semibold">High Scale SLA</span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {selectedSkillForModal.description && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold block">
                      Architectural Overview & Core Competency
                    </span>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans bg-slate-950/40 p-4 rounded-2xl border border-white/[0.04]">
                      {selectedSkillForModal.description}
                    </p>
                  </div>
                )}

                {/* Subsystem Competency Highlights */}
                <div className="space-y-2.5">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold block">
                    Enterprise Engineering Highlights:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300 font-mono">
                    <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Production Deployments & SLA</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Scalable Microservice Design</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Low Latency Event Pipelines</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Automated Test Coverage & CI</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 sm:p-5 bg-slate-950/90 border-t border-white/[0.06] flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">
                  Verified Technical Skill Portfolio
                </span>
                <button
                  onClick={() => {
                    setSelectedSkillForModal(null);
                    soundFx.playModalClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  Close Intelligence View
                </button>
              </div>
          </div>
        </div>
      )}

      {/* Tool Intelligence Deep-Dive Modal */}
      {selectedToolForModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
          <div
            className="relative w-full max-w-xl bg-slate-900 border border-white/[0.1] rounded-3xl shadow-2xl overflow-hidden"
            style={{
              boxShadow: `0 0 50px -10px ${selectedToolForModal.brandColor || '#10b981'}30`
            }}
          >
              {/* Header */}
              <div className="p-6 bg-slate-950/90 border-b border-white/[0.06] flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div 
                    className="w-14 h-14 rounded-2xl border flex items-center justify-center p-2.5 bg-slate-900 shadow-inner shrink-0"
                    style={{
                      borderColor: `${selectedToolForModal.brandColor || '#10b981'}50`,
                      boxShadow: `0 0 20px ${selectedToolForModal.brandColor || '#10b981'}20`
                    }}
                  >
                    <ToolIconRenderer tool={selectedToolForModal} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                        {selectedToolForModal.category}
                      </span>
                      {selectedToolForModal.isFeatured && (
                        <span className="text-[10px] font-mono text-amber-400 font-bold flex items-center gap-1">
                          ★ Core Ecosystem
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white font-luxury tracking-wide mt-1">
                      {selectedToolForModal.name}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedToolForModal(null);
                    soundFx.playModalClose();
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white border border-white/[0.06] transition-colors cursor-pointer"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar font-sans">
                {/* Engineering Tier & Proficiency */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/[0.04] flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold">
                      Experience & Tooling Proficiency
                    </span>
                    <span className="text-sm font-extrabold text-emerald-400 font-mono mt-0.5 block">
                      {selectedToolForModal.experienceLevel || 'Advanced Tooling'}
                      {selectedToolForModal.yearsOfExperience ? ` • ${selectedToolForModal.yearsOfExperience}+ Years Production Experience` : ''}
                    </span>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Production Active
                  </span>
                </div>

                {/* Description */}
                {selectedToolForModal.description && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold block">
                      Engineering Role & System Utility
                    </span>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-950/40 p-4 rounded-2xl border border-white/[0.04]">
                      {selectedToolForModal.description}
                    </p>
                  </div>
                )}

                {/* Capability Badges */}
                <div className="grid grid-cols-2 gap-2.5 font-mono text-xs text-slate-300">
                  <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Active Workflow Integration</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>High Productivity Standard</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 bg-slate-950/90 border-t border-white/[0.06] flex items-center justify-between gap-3">
                {selectedToolForModal.officialWebsite ? (
                  <a
                    href={selectedToolForModal.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundFx.playClick()}
                    className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500/10 hover:text-emerald-400 text-slate-300 border border-white/[0.08] hover:border-emerald-500/30 text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Visit Official Platform</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : <div />}

                <button
                  onClick={() => {
                    setSelectedToolForModal(null);
                    soundFx.playModalClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  Close Specs View
                </button>
              </div>
          </div>
        </div>
      )}

      {/* Certificate Intelligence Deep-Dive Modal */}
      {selectedCertForModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
          <div
            className="relative w-full max-w-xl bg-slate-900 border border-white/[0.1] rounded-3xl shadow-2xl overflow-hidden"
            style={{
              boxShadow: `0 0 50px -10px rgba(16, 185, 129, 0.3)`
            }}
          >
              {/* Header */}
              <div className="p-6 bg-slate-950/90 border-b border-white/[0.06] flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl border border-emerald-500/40 bg-slate-900 flex items-center justify-center p-3 shadow-inner text-emerald-400 shrink-0">
                    <Award className="w-8 h-8 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                        {selectedCertForModal.issuingOrganization}
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1">
                        ● Verified Accreditation
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white font-luxury tracking-wide mt-1">
                      {selectedCertForModal.name}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedCertForModal(null);
                    soundFx.playModalClose();
                  }}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white border border-white/[0.06] transition-colors cursor-pointer"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar font-sans">
                {/* Dates & Validity */}
                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/[0.04] space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Issue Date</span>
                    <span className="text-slate-200 font-bold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      {selectedCertForModal.issueDate}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/[0.04] space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Expiration</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {selectedCertForModal.expirationDate || 'Lifetime Active'}
                    </span>
                  </div>
                </div>

                {/* Credential ID with Copy */}
                {selectedCertForModal.credentialId && (
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/20 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block font-bold">
                        Official Credential Identifier
                      </span>
                      <span className="text-xs sm:text-sm font-mono font-extrabold text-emerald-400 truncate block">
                        {selectedCertForModal.credentialId}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (selectedCertForModal.credentialId) {
                          navigator.clipboard.writeText(selectedCertForModal.credentialId);
                          setCopiedCertId(selectedCertForModal.credentialId);
                          soundFx.playSuccess();
                          setTimeout(() => setCopiedCertId(null), 2500);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 border border-white/[0.06] font-mono text-[10px] font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      {copiedCertId === selectedCertForModal.credentialId ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy ID</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Audit & Compliance Badges */}
                <div className="grid grid-cols-2 gap-2.5 font-mono text-xs text-slate-300">
                  <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Cryptographically Verified</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/50 border border-white/[0.04] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Industry Recognized Authority</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 bg-slate-950/90 border-t border-white/[0.06] flex items-center justify-between gap-3">
                {selectedCertForModal.credentialUrl ? (
                  <a
                    href={selectedCertForModal.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundFx.playClick()}
                    className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500/10 hover:text-emerald-400 text-slate-300 border border-white/[0.08] hover:border-emerald-500/30 text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Launch Verification Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : <div />}

                <button
                  onClick={() => {
                    setSelectedCertForModal(null);
                    soundFx.playModalClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  Close Credential View
                </button>
              </div>
          </div>
        </div>
      )}

      {/* Floating Scroll To Top Control */}
      {showScrollTop && (
        <button
          type="button"
          data-floating-control="scroll-top"
          onClick={(e) => scrollToSection('hero', e)}
          className="fixed bottom-4 right-4 z-[100] p-2.5 sm:p-3 rounded-full bg-slate-900/90 border border-emerald-500/30 text-emerald-400 hover:text-white hover:bg-emerald-500 hover:border-emerald-400 hover:scale-105 active:scale-95 shadow-xl shadow-emerald-500/10 backdrop-blur-md transition-all duration-200 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          aria-label="Scroll back to top"
          title="Scroll to top"
        >
          <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      )}

      {/* Interactive AI Career & Portfolio Assistant (Click-to-load keeps vendor-motion off initial load) */}
      {!shouldMountChat && (
        <div className="fixed bottom-4 right-14 sm:right-16 md:right-20 z-[90] flex items-center">
          <button
            type="button"
            data-floating-control="ai"
            onClick={() => setShouldMountChat(true)}
            className="flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-full border shadow-2xl backdrop-blur-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer bg-gradient-to-r from-slate-950/90 via-slate-900/95 to-slate-950/90 hover:from-emerald-950/60 hover:to-slate-900/95 border-emerald-500/30 hover:border-emerald-400/60 text-slate-100 shadow-emerald-500/10"
            aria-label={`Ask ${(profile?.fullName || profile?.heroName || 'Chandru').split(' ')[0]}'s AI Career Assistant`}
          >
            <span className="flex h-2 w-2 sm:h-2.5 sm:w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 bg-emerald-500"></span>
            </span>
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 animate-pulse shrink-0" />
            <span className="text-[11px] sm:text-xs font-mono font-bold tracking-wide whitespace-nowrap">
              <span className="hidden sm:inline">Ask {(profile?.fullName || profile?.heroName || 'Chandru').split(' ')[0]}&apos;s </span>AI
            </span>
          </button>
        </div>
      )}

      <React.Suspense fallback={null}>
        {shouldMountChat && (
          <AIPortfolioChat
            profile={profile}
            projects={projects}
            experiences={experiences}
            skills={skills}
            tools={tools}
            education={education}
            certificates={certificates}
            achievements={achievements}
            codingProfiles={codingProfiles}
            articles={articles}
            contact={{
              email: activeContactEmail || profile?.email,
              phone: profile?.phone || (profile as any)?.phoneNumber,
              whatsapp: (profile as any)?.whatsapp,
              location: profile?.location,
              availability: (profile as any)?.availability || (profile as any)?.availabilityStatus,
              siteTitle: (settings as any)?.siteTitle,
              footerContactInfo: (footer as any)?.contactInfo,
            }}
            testimonials={testimonials}
            socialLinks={socialLinks}
            activeResume={activeResume}
            metrics={portfolioMetrics}
            onSelectProject={openProjectById}
            initialOpen
          />
        )}

        {/* Floating Developer Command Console Launcher (Ctrl+K) */}
        <div className="fixed bottom-4 left-4 z-[90] flex items-center">
          <button
            type="button"
            data-floating-control="console"
            onClick={() => setIsTerminalOpen(!isTerminalOpen)}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2.5 sm:px-3.5 sm:py-2.5 rounded-full hover:scale-105 active:scale-95 ${
              isTerminalOpen
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.35)]'
                : 'bg-slate-900/90 hover:bg-slate-800/95 border-slate-700/80 hover:border-emerald-500/50 text-slate-300 hover:text-emerald-400'
            } border text-xs font-mono font-bold shadow-2xl backdrop-blur-xl transition-all duration-200 cursor-pointer group`}
            title="Toggle Developer Command Console (Ctrl+K)"
          >
            <span className={`w-2 h-2 rounded-full ${isTerminalOpen ? 'bg-emerald-400 animate-ping' : 'bg-emerald-400/80'}`} />
            <Terminal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 group-hover:rotate-6 transition-transform" />
            <span className="text-[11px] sm:text-xs font-mono font-bold hidden sm:inline">Command Console</span>
            <span
              data-floating-kbd="true"
              className="text-[9px] font-mono bg-slate-950 px-1.5 py-0.5 rounded text-slate-400 border border-slate-800 hidden md:inline"
            >
              Ctrl+K
            </span>
          </button>
        </div>

        {/* Floating Developer Command Console Window */}
        {isTerminalOpen && (
          <DeveloperTerminalModal
            isOpen={isTerminalOpen}
            onClose={() => setIsTerminalOpen(false)}
            projects={projects}
            skills={skills}
            tools={tools}
            articles={articles}
            experiences={experiences}
            education={education}
            certificates={certificates}
            achievements={achievements}
            codingProfiles={codingProfiles}
            testimonials={testimonials}
            socialLinks={socialLinks}
            activeResume={activeResume}
            metrics={portfolioMetrics}
            profile={profile}
            currentRoute="/"
            onSelectProject={openProjectById}
          />
        )}

      </React.Suspense>

    </div>
  );
}
