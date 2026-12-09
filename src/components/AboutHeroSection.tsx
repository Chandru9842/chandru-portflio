import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  Mail,
  MapPin,
  Clock,
  Play,
  Star,
} from 'lucide-react';
import { CodingProfileItem, SocialLinkItem } from '../data/cmsMockData';
import { SkeletonImage } from './SkeletonUI';
import {
  ABOUT_HERO_LAYOUTS,
  AboutHeroLayoutStyle,
} from '../utils/sectionLayoutsConfig';
import {
  HeroOrbitalLinkItem,
  buildDefaultHeroOrbitalLinks,
  buildEqualSpacedOrbitSlots,
  renderOrbitalBadgeGlyph,
} from '../utils/heroOrbitalLinks';

interface LivePortfolioCounts {
  projects: number;
  skills: number;
  experiences: number;
  certificates: number;
  achievements: number;
}

interface AboutHeroSectionProps {
  profile: any;
  activeResume: any;
  socialLinks: SocialLinkItem[];
  codingProfiles?: CodingProfileItem[];
  isValidResumeUrl: (url?: string) => boolean;
  onNavigateSection: (sectionId: string, e?: React.MouseEvent<any>) => void;
  onViewResume: (
    e: React.MouseEvent<HTMLAnchorElement>,
    trackKey: string,
    label: string
  ) => void;
  onDownloadResume: (
    e: React.MouseEvent<HTMLAnchorElement>,
    trackKey: string,
    label: string
  ) => void;
  onTrackClick: (key: string, label: string) => void;
  renderSocialLink: (link: SocialLinkItem) => React.ReactNode;
  sectionLayout?: AboutHeroLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  liveCounts?: LivePortfolioCounts;
  topSkills?: string[];
}

function isLightHexColor(hex?: string): boolean {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 3 && clean.length !== 6) return false;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

const OrbitalBadgeAnchor: React.FC<{
  node: HeroOrbitalLinkItem;
  sizeClass: string;
  tooltipPosition?: 'top' | 'bottom';
  borderToneClass?: string;
  trackPrefix: string;
  onTrackClick: (key: string, label: string) => void;
  onNavigateSection: (sectionId: string, e?: React.MouseEvent<any>) => void;
}> = ({
  node,
  sizeClass,
  tooltipPosition = 'top',
  borderToneClass = 'border-white/55',
  trackPrefix,
  onTrackClick,
  onNavigateSection,
}) => {
  const [hovered, setHovered] = useState(false);
  const href = (node.url || '#').trim();
  const isInternal = href.startsWith('#') && href.length > 1;
  const internalSectionId = isInternal ? href.slice(1) : undefined;
  const isMailOrTel = href.startsWith('mailto:') || href.startsWith('tel:');
  const accent = node.accentColor || '#10b981';
  const isImageIcon = node.iconType === 'image' && !!node.iconImageUrl;
  const lightAccent = isLightHexColor(accent);

  const hoverStyle: React.CSSProperties | undefined = hovered
    ? isImageIcon
      ? {
          borderColor: accent,
          boxShadow: `0 0 24px ${accent}70`,
          transform: 'scale(1.08)',
        }
      : {
          borderColor: accent,
          backgroundColor: accent,
          color: lightAccent ? '#141722' : '#ffffff',
          boxShadow: `0 0 24px ${accent}75`,
          transform: 'scale(1.08)',
        }
    : undefined;

  return (
    <a
      href={href}
      target={isInternal || isMailOrTel ? undefined : '_blank'}
      rel={isInternal || isMailOrTel ? undefined : 'noopener noreferrer'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onClick={(e) => {
        onTrackClick(
          `${trackPrefix}_${node.presetIcon || node.iconType}`,
          `${trackPrefix} ${node.label}`
        );
        if (internalSectionId) {
          onNavigateSection(internalSectionId, e);
        }
      }}
      aria-label={node.label}
      title={node.label}
      style={hoverStyle}
      className={`group/node relative ${sizeClass} rounded-full bg-[#222533] border ${borderToneClass} text-white flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-all duration-200 cursor-pointer`}
    >
      {renderOrbitalBadgeGlyph(node)}
      <span
        className={`pointer-events-none absolute ${
          tooltipPosition === 'top' ? '-top-8' : '-bottom-7'
        } left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#141722] border border-white/15 text-[10px] font-mono text-white whitespace-nowrap opacity-0 group-hover/node:opacity-100 transition-opacity duration-150 shadow-lg`}
      >
        {node.label}
      </span>
    </a>
  );
};

interface ParsedMetric {
  figure: string;
  label: string;
  detail?: string;
}

function parseQuickStats(
  rawStats?: string,
  profile?: any,
  liveCounts?: LivePortfolioCounts
): ParsedMetric[] {
  const parsed: ParsedMetric[] = [];
  if (rawStats && rawStats.trim()) {
    const segments = rawStats
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const seg of segments.slice(0, 4)) {
      const match = seg.match(/^([0-9][0-9.,+%kKmM]*\+?)\s+(.+)$/);
      if (match) {
        parsed.push({
          figure: match[1].trim(),
          label: match[2].trim(),
        });
      } else {
        const parts = seg.split(/[:\-–]/);
        if (parts.length >= 2) {
          parsed.push({
            figure: parts[0].trim(),
            label: parts.slice(1).join(' ').trim(),
          });
        } else {
          parsed.push({ figure: seg, label: 'Engineering Metric' });
        }
      }
    }
  }

  if (parsed.length > 0) return parsed;

  const fallback: ParsedMetric[] = [];
  if (profile?.yearsExperience !== undefined && profile?.yearsExperience !== null) {
    fallback.push({
      figure: `${profile.yearsExperience}+`,
      label: 'Years Engineering',
      detail: 'Production architecture & delivery',
    });
  }
  if (liveCounts && liveCounts.projects > 0) {
    fallback.push({
      figure: `${String(liveCounts.projects).padStart(2, '0')}`,
      label: 'Featured Systems',
      detail: 'End-to-end production case studies',
    });
  }
  if (liveCounts && liveCounts.skills > 0) {
    fallback.push({
      figure: `${liveCounts.skills}+`,
      label: 'Core Technologies',
      detail: 'Backend, frontend & cloud stack',
    });
  }
  if (liveCounts && liveCounts.certificates > 0) {
    fallback.push({
      figure: `${String(liveCounts.certificates).padStart(2, '0')}`,
      label: 'Verified Credentials',
      detail: 'Cloud, architecture & engineering',
    });
  }
  return fallback.slice(0, 4);
}

function formatBengaluruClock(now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(now);
  } catch {
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

const AboutHeroSection: React.FC<AboutHeroSectionProps> = ({
  profile,
  activeResume,
  socialLinks,
  codingProfiles = [],
  isValidResumeUrl,
  onNavigateSection,
  onViewResume,
  onDownloadResume,
  onTrackClick,
  renderSocialLink,
  sectionLayout = 'half-arc-portrait',
  allowVisitorLayoutSwitch = true,
  liveCounts,
  topSkills = [],
}) => {
  const rawPortraitSrc =
    (profile?.heroAvatar && profile.heroAvatar.trim()) ||
    (profile?.aboutImage && profile.aboutImage.trim()) ||
    (profile?.profileImage && profile.profileImage.trim()) ||
    '';
  const isLocalCutoutPortrait =
    rawPortraitSrc === '/assets/aistudio/chandru_portrait_cutout.png' ||
    rawPortraitSrc === '/assets/aistudio/chandru_portrait_cutout.webp';
  const portraitSrc = isLocalCutoutPortrait
    ? '/assets/aistudio/chandru_portrait_cutout.webp'
    : rawPortraitSrc;
  const portraitSrcSet = isLocalCutoutPortrait
    ? '/assets/aistudio/chandru_portrait_cutout_sm.webp 400w, /assets/aistudio/chandru_portrait_cutout.webp 560w'
    : undefined;

  const [imgFailed, setImgFailed] = useState(false);
  const [isLandscapeImg, setIsLandscapeImg] = useState(false);
  const [activeLayout, setActiveLayout] =
    useState<AboutHeroLayoutStyle>(sectionLayout);
  const [activeStoryTab, setActiveStoryTab] = useState<
    'story' | 'mission' | 'highlights'
  >('story');
  const [showExpandedBio, setShowExpandedBio] = useState(false);
  const [roleCycleIdx, setRoleCycleIdx] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [localTimeLabel, setLocalTimeLabel] = useState(() =>
    formatBengaluruClock(new Date())
  );
  const [pointerGlow, setPointerGlow] = useState<{
    x: number;
    y: number;
    active: boolean;
  }>({ x: 50, y: 35, active: false });

  useEffect(() => {
    setActiveLayout(sectionLayout);
  }, [sectionLayout]);

  useEffect(() => {
    setImgFailed(false);
    setIsLandscapeImg(false);
  }, [portraitSrc]);

  // Live IST clock (updates once per 30s — zero overhead)
  useEffect(() => {
    const tick = () => setLocalTimeLabel(formatBengaluruClock(new Date()));
    const timer = window.setInterval(tick, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const rolePhrases = useMemo(() => {
    const raw = (profile?.typingText || '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    if (raw.length > 0) return raw;
    return [
      profile?.heroTitle || profile?.title || 'Principal Systems Architect',
      'Distributed Systems Engineer',
      'Full Stack Java & Cloud Builder',
    ];
  }, [profile?.typingText, profile?.heroTitle, profile?.title]);

  useEffect(() => {
    if (rolePhrases.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const interval = window.setInterval(() => {
      setRoleCycleIdx((prev) => (prev + 1) % rolePhrases.length);
    }, 3400);
    return () => window.clearInterval(interval);
  }, [rolePhrases.length]);

  const displayName =
    profile?.heroName || profile?.fullName || 'Chandru Mohan';
  const roleTitle =
    profile?.heroTitle || profile?.title || 'Principal Systems Architect';
  const subtitleLine =
    profile?.aboutHeading ||
    profile?.heroSubtitle ||
    profile?.shortTagline ||
    'Distributed Systems & Full Stack Java Engineering';
  const leadIntro =
    profile?.heroDescription ||
    profile?.shortIntroduction ||
    profile?.shortBio ||
    '';
  const fullBiography =
    profile?.biography || profile?.aboutDescription || '';
  const secondaryBio =
    profile?.aboutDescription &&
    profile.aboutDescription.trim() !== '' &&
    profile.aboutDescription.trim() !== (profile?.biography || '').trim()
      ? profile.aboutDescription
      : '';
  const missionCopy =
    profile?.careerObjective ||
    profile?.shortBio ||
    'Architecting dependable distributed systems and clean, responsive engineering platforms.';

  const specialtyItems = useMemo(() => {
    const parsed = (profile?.skillsSummary || '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    if (parsed.length > 0) return parsed;
    return [
      'Distributed Systems Architecture',
      'Java 21 & Spring Boot Microservices',
      'Real-Time Event Streams & WebSockets',
      'PostgreSQL & High-Throughput Data',
      'High-Performance React & TypeScript',
      'Cloud Infrastructure & DevOps Automation',
    ];
  }, [profile?.skillsSummary]);

  const marqueeItems = useMemo(() => {
    const merged = [...specialtyItems, ...topSkills.slice(0, 8)].filter(Boolean);
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const item of merged) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }
    return unique;
  }, [specialtyItems, topSkills]);

  const proofMetrics = useMemo(
    () => parseQuickStats(profile?.quickStats, profile, liveCounts),
    [profile, liveCounts]
  );

  // Guaranteed 3 crisp real-data metrics for Studio Obsidian & Orbit Halo reference cards
  const spotlightTriMetrics = useMemo<ParsedMetric[]>(() => {
    if (proofMetrics.length >= 3) return proofMetrics.slice(0, 3);
    const yrs =
      profile?.yearsExperience !== undefined && profile?.yearsExperience !== null
        ? `${profile.yearsExperience}+`
        : '5+';
    const projCount = liveCounts?.projects ? `${liveCounts.projects}+` : '12+';
    const skillCount = liveCounts?.skills ? `${liveCounts.skills}+` : '20+';
    const base: ParsedMetric[] = [
      { figure: yrs, label: 'Years Experience' },
      { figure: projCount, label: 'Projects Done' },
      { figure: skillCount, label: 'Core Skills' },
    ];
    return [...proofMetrics, ...base].slice(0, 3);
  }, [proofMetrics, profile?.yearsExperience, liveCounts]);

  const yearsExpBadge = useMemo(() => {
    if (profile?.yearsExperience !== undefined && profile?.yearsExperience !== null) {
      return `${profile.yearsExperience}+ Years`;
    }
    return spotlightTriMetrics[0]?.figure
      ? `${spotlightTriMetrics[0].figure} Years`
      : '5+ Years';
  }, [profile?.yearsExperience, spotlightTriMetrics]);

  const visibleSocialLinks = useMemo(
    () =>
      socialLinks.filter(
        (l) =>
          l.showInCoordinates !== false ||
          l.showInDynamicProfile !== false ||
          l.showInHero === true
      ),
    [socialLinks]
  );

  const customHighlights = useMemo(
    () =>
      Array.isArray(profile?.aboutHighlights)
        ? profile.aboutHighlights.filter((h: any) => h && (h.title || h.description))
        : [],
    [profile?.aboutHighlights]
  );

  const hasResume = isValidResumeUrl(profile?.resumeUrl);
  const emailAddress = profile?.email || 'chandrumohan550@gmail.com';
  const locationText = profile?.location
    ? `${profile.location}${
        profile?.country && !String(profile.location).includes(profile.country)
          ? `, ${profile.country}`
          : ''
      }`
    : 'Bengaluru, India';

  // Dynamic Orbital Ring Links (Admin-managed via profile.heroOrbitalLinks or smart defaults)
  const activeOrbitalLinks = useMemo<HeroOrbitalLinkItem[]>(() => {
    if (Array.isArray(profile?.heroOrbitalLinks)) {
      return profile.heroOrbitalLinks;
    }
    return buildDefaultHeroOrbitalLinks(profile, socialLinks, codingProfiles);
  }, [profile, socialLinks, codingProfiles]);

  // Guaranteed exact equal angular distance (360° / slots.length) between every two adjacent links
  // 12 slots = 30° equal spacing so 4 icons sweep cleanly from upper head around shoulder to bottom-right
  const halfArcOrbitSlots = useMemo(
    () => buildEqualSpacedOrbitSlots(activeOrbitalLinks, 12),
    [activeOrbitalLinks]
  );

  const fullOrbitSlots = useMemo(
    () => buildEqualSpacedOrbitSlots(activeOrbitalLinks, 0),
    [activeOrbitalLinks]
  );

  const halfArcDurationSec = Math.max(42, halfArcOrbitSlots.length * 4);
  const fullOrbitDurationSec = Math.max(28, fullOrbitSlots.length * 5);

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase() || '')
    .join('');

  const handleCopyEmail = () => {
    if (!emailAddress) return;
    navigator.clipboard?.writeText(emailAddress).catch(() => {});
    onTrackClick('copy_email_hero', 'Copy Email from About Hero');
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handlePortraitPointerMove = (
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointerGlow({ x, y, active: true });
  };

  // Reusable Action Buttons Bar (single primary focal CTA + clean secondary & utility actions)
  const renderActionRow = (compact = false) => (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
      {profile?.primaryCtaVisible !== false && (
        <a
          href={profile?.primaryCtaUrl || '#projects'}
          onClick={(e) => {
            onTrackClick('explore_btn_hero', 'Explore Projects Click');
            const target = profile?.primaryCtaUrl || '#projects';
            if (target.startsWith('#')) {
              onNavigateSection(target.replace('#', ''), e);
            }
          }}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.55)]"
        >
          <span>{profile?.primaryCtaText || 'Explore Engineering'}</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      )}

      {profile?.secondaryCtaVisible !== false && (
        <a
          href={profile?.secondaryCtaUrl || '#contact'}
          onClick={(e) => {
            onTrackClick('contact_btn_hero', 'Contact Click');
            const target = profile?.secondaryCtaUrl || '#contact';
            if (target.startsWith('#')) {
              onNavigateSection(target.replace('#', ''), e);
            }
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.11] hover:border-white/[0.2] text-slate-100 font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Mail className="w-4 h-4 text-emerald-400" />
          <span>{profile?.secondaryCtaText || 'Get in Touch'}</span>
        </a>
      )}

      {hasResume && profile?.resumeCtaVisible !== false && (
        <a
          href={profile?.resumeUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => onViewResume(e, 'resume_view_hero', 'View Resume')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.05] text-sm font-medium inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Eye className="w-4 h-4 text-slate-400" />
          <span>{profile?.resumeCtaText || 'View Resume'}</span>
        </a>
      )}

      {!compact &&
        hasResume &&
        profile?.downloadCtaVisible !== false &&
        (activeResume ? activeResume.isDownloadEnabled !== false : true) && (
          <a
            href={profile?.resumeUrl || '#'}
            download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
            onClick={(e) =>
              onDownloadResume(e, 'resume_download_hero', 'Download Resume')
            }
            className="min-h-[44px] px-4 py-2.5 rounded-xl text-slate-300 hover:text-emerald-300 hover:bg-white/[0.05] text-sm font-medium inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>
              {profile?.resumeDownloadText ||
                profile?.downloadCtaText ||
                'Download CV'}
            </span>
          </a>
        )}
    </div>
  );

  // Reusable Architectural Studio Portrait Frame
  const renderPortraitFrame = (minHeightClass = 'min-h-[380px] sm:min-h-[450px] lg:min-h-[510px]') => (
    <div
      onMouseMove={handlePortraitPointerMove}
      onMouseLeave={() => setPointerGlow((p) => ({ ...p, active: false }))}
      className={`group relative w-full h-full ${minHeightClass} rounded-2xl overflow-hidden border border-white/[0.09] bg-[#080d18] transition-colors duration-300 hover:border-emerald-400/30`}
    >
      {/* Subtle architectural corner registration marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3.5 left-3.5 z-20 w-3.5 h-3.5 border-t border-l border-white/30 group-hover:border-emerald-400/70 transition-colors"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3.5 right-3.5 z-20 w-3.5 h-3.5 border-t border-r border-white/30 group-hover:border-emerald-400/70 transition-colors"
      />

      {portraitSrc && !imgFailed ? (
        <SkeletonImage
          src={portraitSrc}
          alt={displayName}
          priority
          referrerPolicy="no-referrer"
          containerClassName={`w-full h-full ${minHeightClass}`}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth && img.naturalHeight) {
              setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
            }
          }}
          onError={() => setImgFailed(true)}
          className={
            isLandscapeImg
              ? 'w-full h-full object-contain bg-[#060912] p-2.5 transition-transform duration-500 ease-out group-hover:scale-[1.015]'
              : 'w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.025]'
          }
        />
      ) : (
        <div className="w-full h-full min-h-[380px] flex flex-col items-center justify-center bg-gradient-to-br from-[#0e1525] via-[#090d18] to-[#05070c] p-8 text-center">
          <span className="text-6xl sm:text-7xl font-editorial font-bold tracking-tight text-slate-200">
            {initials || 'CM'}
          </span>
          <span className="mt-3 text-xs font-mono text-slate-400">
            Upload portrait in Admin → Profile
          </span>
        </div>
      )}

      {/* Interactive pointer-tracked subtle sheen overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: pointerGlow.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pointerGlow.x}% ${pointerGlow.y}%, rgba(52, 211, 153, 0.14), transparent 62%)`,
        }}
      />

      {/* Measured contrast scrim for crisp caption legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-[#030712]/95 via-[#030712]/60 to-transparent" />

      {/* Editorial Footer Strip inside Portrait */}
      <div className="absolute inset-x-0 bottom-0 z-20 p-5 sm:p-6 flex items-end justify-between gap-4">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm sm:text-[15px] font-semibold text-white truncate">
            {displayName}
          </p>
          <p className="text-xs text-slate-300 truncate">
            {profile?.currentPosition || roleTitle}
            {profile?.currentCompany ? ` · ${profile.currentCompany}` : ''}
          </p>
        </div>

        {profile?.yearsExperience !== undefined &&
          profile?.yearsExperience !== null && (
            <div className="text-right shrink-0">
              <p className="text-sm font-mono font-semibold text-emerald-300 tabular-nums leading-none">
                {profile.yearsExperience}+ yrs
              </p>
              <p className="text-[11px] text-slate-400 mt-1 whitespace-nowrap">
                Engineering
              </p>
            </div>
          )}
      </div>
    </div>
  );

  // Reusable Full-Width Quantitative Proof Strip (Flush 1px Hairline Architecture)
  const renderProofStrip = () => {
    if (proofMetrics.length === 0) return null;
    return (
      <div className="mt-10 sm:mt-12 rounded-2xl border border-white/[0.08] bg-[#060b16]/90 overflow-hidden">
        <div
          className={`grid grid-cols-2 ${
            proofMetrics.length >= 4
              ? 'lg:grid-cols-4'
              : proofMetrics.length === 3
              ? 'lg:grid-cols-3'
              : 'lg:grid-cols-2'
          } divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]`}
        >
          {proofMetrics.map((metric, idx) => (
            <div
              key={`${metric.figure}-${idx}`}
              className="px-5 py-5 sm:px-7 sm:py-6 flex flex-col justify-between gap-1.5 hover:bg-white/[0.02] transition-colors duration-200"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl lg:text-[34px] font-editorial font-bold tracking-tight text-white tabular-nums leading-none">
                  {metric.figure}
                </span>
                <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] font-medium text-slate-300 leading-snug">
                {metric.label}
              </p>
              {metric.detail && (
                <p className="text-[11px] text-slate-500 leading-snug">
                  {metric.detail}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Reusable Top Utility Row (Unboxed Metadata + Optional Visitor Layout Switcher)
  const renderTopMetaRow = () => (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-6 sm:pb-8 border-b border-white/[0.07]">
      {/* Unboxed Typographic Coordinates (Zero Pills, Zero Pulsing Dots) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-400">
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{locationText}</span>
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums text-slate-400">
          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>{localTimeLabel} IST</span>
        </span>
        {profile?.availability && (
          <>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-emerald-400 font-medium">
              {profile.availability}
            </span>
          </>
        )}
      </div>

      {/* Optional Quiet Segmented Layout Switcher (Controlled from Admin) */}
      {allowVisitorLayoutSwitch && (
        <div
          role="tablist"
          aria-label="About section layout style"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] overflow-x-auto max-w-full"
        >
          {ABOUT_HERO_LAYOUTS.map((opt) => {
            const selected = activeLayout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={selected}
                title={opt.description}
                onClick={() => setActiveLayout(opt.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  // Reusable Architectural Marquee Divider (Section rhythm transition into Projects)
  const renderMarqueeDivider = () => {
    if (marqueeItems.length === 0) return null;
    const repeated = [...marqueeItems, ...marqueeItems];
    return (
      <div
        aria-label="Core engineering focus areas"
        className="mt-12 sm:mt-14 pt-6 border-t border-white/[0.07] overflow-hidden select-none"
      >
        <div className="animate-marquee flex items-center gap-8 text-xs sm:text-[13px] font-mono text-slate-500">
          {repeated.map((item, idx) => (
            <React.Fragment key={`${item}-${idx}`}>
              <span className="whitespace-nowrap hover:text-slate-200 transition-colors">
                {item}
              </span>
              <span className="text-emerald-500/45" aria-hidden="true">
                ·
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  };

  // Interactive Editorial About Bento Module (Story/Mission Tabs + Executive Quick-Facts + Numbered Domains)
  const renderFlagshipAboutBento = () => {
    const showHighlightsTab = customHighlights.length > 0;
    return (
      <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Bento Module A (7 cols): Interactive Narrative Dossier (Story | Mission | Highlights) */}
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#070c18]/90 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
              <div>
                <p className="text-xs font-mono text-emerald-400">
                  About &amp; Perspective
                </p>
                <h2 className="text-lg sm:text-xl font-editorial font-semibold text-white tracking-tight mt-0.5">
                  {profile?.experienceSummary ||
                    'Engineering Principles & Background'}
                </h2>
              </div>

              {/* Interactive Story / Mission / Highlights Tabs */}
              <div
                role="tablist"
                aria-label="About details tabs"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeStoryTab === 'story'}
                  onClick={() => setActiveStoryTab('story')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeStoryTab === 'story'
                      ? 'bg-white/[0.1] text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Background
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeStoryTab === 'mission'}
                  onClick={() => setActiveStoryTab('mission')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeStoryTab === 'mission'
                      ? 'bg-white/[0.1] text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Mission
                </button>
                {showHighlightsTab && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeStoryTab === 'highlights'}
                    onClick={() => setActiveStoryTab('highlights')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      activeStoryTab === 'highlights'
                        ? 'bg-white/[0.1] text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Highlights
                  </button>
                )}
              </div>
            </div>

            {activeStoryTab === 'story' && (
              <div className="space-y-4 text-[15px] text-slate-300 leading-[1.75]">
                {fullBiography && (
                  <p className="whitespace-pre-line">{fullBiography}</p>
                )}
                {secondaryBio && (
                  <p className="text-slate-400 whitespace-pre-line">
                    {secondaryBio}
                  </p>
                )}
                {!fullBiography && !secondaryBio && leadIntro && (
                  <p>{leadIntro}</p>
                )}
              </div>
            )}

            {activeStoryTab === 'mission' && (
              <div className="space-y-4 text-[15px] text-slate-200 leading-[1.75]">
                <p>{missionCopy}</p>
                {profile?.shortBio &&
                  profile.shortBio.trim() !== missionCopy.trim() && (
                    <p className="text-slate-400">{profile.shortBio}</p>
                  )}
              </div>
            )}

            {activeStoryTab === 'highlights' && showHighlightsTab && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {customHighlights.map((hl: any, idx: number) => (
                  <div
                    key={hl.id || idx}
                    className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.07] space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">
                        {hl.title}
                      </h3>
                      {hl.badge && (
                        <span className="text-[11px] font-mono text-emerald-400 shrink-0">
                          {hl.badge}
                        </span>
                      )}
                    </div>
                    {hl.description && (
                      <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                        {hl.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quiet Navigation Footer inside Story Bento */}
          <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4 text-xs font-medium">
            <a
              href="#experience"
              onClick={(e) => onNavigateSection('experience', e)}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              <span>Explore career &amp; education timeline</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <a
              href="#coding-profiles"
              onClick={(e) => onNavigateSection('coding-profiles', e)}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <span>Live coding profiles</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Bento Module B (5 cols): Executive Coordinates & Direct Connect */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#070c18]/90 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="pb-4 border-b border-white/[0.07]">
              <p className="text-xs font-mono text-slate-400">
                Profile Ledger
              </p>
              <h2 className="text-lg sm:text-xl font-editorial font-semibold text-white tracking-tight mt-0.5">
                Current Role &amp; Direct Reach
              </h2>
            </div>

            <dl className="divide-y divide-white/[0.06] text-sm">
              {profile?.currentPosition && (
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-xs text-slate-500 shrink-0">
                    Current Role
                  </dt>
                  <dd className="text-slate-100 font-medium text-right">
                    {profile.currentPosition}
                  </dd>
                </div>
              )}
              {profile?.currentCompany && (
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-xs text-slate-500 shrink-0">
                    Organization
                  </dt>
                  <dd className="text-slate-200 font-medium text-right">
                    {profile.currentCompany}
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs text-slate-500 shrink-0">Base</dt>
                <dd className="text-slate-200 text-right">{locationText}</dd>
              </div>
              {profile?.availability && (
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-xs text-slate-500 shrink-0">Status</dt>
                  <dd className="text-emerald-400 font-medium text-right">
                    {profile.availability}
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-xs text-slate-500 shrink-0">Email</dt>
                <dd className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono text-slate-300 truncate">
                    {emailAddress}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-emerald-500/15 border border-white/[0.09] hover:border-emerald-400/40 text-[11px] font-mono text-slate-200 hover:text-emerald-300 inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    aria-label="Copy email address"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </dd>
              </div>
            </dl>
          </div>

          {/* Live Portfolio Jump Index */}
          {liveCounts && (
            <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-slate-400">
              {liveCounts.projects > 0 && (
                <button
                  type="button"
                  onClick={(e) => onNavigateSection('projects', e)}
                  className="hover:text-emerald-300 transition-colors cursor-pointer tabular-nums"
                >
                  {liveCounts.projects} Case Studies
                </button>
              )}
              {liveCounts.skills > 0 && (
                <>
                  <span className="text-slate-700" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={(e) => onNavigateSection('skills', e)}
                    className="hover:text-emerald-300 transition-colors cursor-pointer tabular-nums"
                  >
                    {liveCounts.skills} Skills
                  </button>
                </>
              )}
              {liveCounts.certificates > 0 && (
                <>
                  <span className="text-slate-700" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={(e) => onNavigateSection('certificates', e)}
                    className="hover:text-emerald-300 transition-colors cursor-pointer tabular-nums"
                  >
                    {liveCounts.certificates} Certifications
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bento Module C (Full 12-col Hairline Architectural Specialties Index) */}
        {specialtyItems.length > 0 && (
          <div className="lg:col-span-12 rounded-2xl border border-white/[0.08] bg-[#060b16]/90 overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-emerald-400 font-semibold">
                  Core Engineering Domains
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400 tabular-nums">
                  {specialtyItems.length} practice areas
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => onNavigateSection('skills', e)}
                className="text-xs font-medium text-slate-400 hover:text-emerald-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>View full stack</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/[0.06]">
              {specialtyItems.slice(0, 6).map((domain: string, idx: number) => (
                <button
                  key={`${domain}-${idx}`}
                  type="button"
                  onClick={(e) => onNavigateSection('skills', e)}
                  className="group bg-[#060b16] hover:bg-[#0a1222] px-6 py-4 text-left flex items-center justify-between gap-4 transition-colors duration-200 cursor-pointer"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="text-xs font-mono text-emerald-400/80 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span className="text-sm font-medium text-slate-200 group-hover:text-white truncate transition-colors">
                      {domain}
                    </span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-emerald-400 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      id="hero"
      aria-label={`About ${displayName}`}
      className="relative w-full pt-24 sm:pt-28 lg:pt-32 pb-12 sm:pb-16 border-b border-white/[0.07] overflow-hidden"
    >
      {/* Unified About anchor so clicking 'About' lands seamlessly on this first section */}
      <div
        id="about"
        className="absolute -top-24 left-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Subtle architectural hairline coordinate grid backdrop (GPU-static, zero blur lag) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hero-arch-grid opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[920px] h-[420px] rounded-full opacity-[0.09]"
        style={{
          background:
            'radial-gradient(closest-side, rgba(16, 185, 129, 0.7), rgba(14, 165, 233, 0.18) 55%, transparent 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        {renderTopMetaRow()}

        {/* ================================================================ */}
        {/* SEPARATE LAYOUT (DEFAULT): HALF-ARC PORTRAIT (Reference Match)   */}
        {/* ================================================================ */}
        {activeLayout === 'half-arc-portrait' && (() => {
          const isAllCapsName =
            displayName === displayName.toUpperCase() && /[A-Z]/.test(displayName);
          const editorialSerifName = isAllCapsName
            ? displayName
                .toLowerCase()
                .replace(/\b\w/g, (ch: string) => ch.toUpperCase())
            : displayName;
          const isAllCapsRole =
            roleTitle === roleTitle.toUpperCase() && /[A-Z]/.test(roleTitle);
          const formattedRole = isAllCapsRole
            ? roleTitle
                .toLowerCase()
                .replace(/\b\w/g, (ch: string) => ch.toUpperCase())
            : roleTitle;

          const roleWords = formattedRole.trim().split(/\s+/).filter(Boolean);
          let mobileRoleLine1 = 'PRINCIPAL';
          let mobileRoleLine2 = 'SYSTEMS ARCHITECT';
          if (formattedRole.includes('&')) {
            const [firstPart, ...restParts] = formattedRole.split('&');
            mobileRoleLine1 = `${firstPart.trim().toUpperCase()} &`;
            mobileRoleLine2 = restParts.join('&').trim().toUpperCase() || 'ARCHITECT';
          } else if (roleWords.length >= 3) {
            mobileRoleLine1 = roleWords[0].toUpperCase();
            mobileRoleLine2 = roleWords.slice(1).join(' ').toUpperCase();
          } else if (roleWords.length === 2) {
            mobileRoleLine1 = roleWords[0].toUpperCase();
            mobileRoleLine2 = roleWords[1].toUpperCase();
          } else if (roleWords.length === 1) {
            mobileRoleLine1 = roleWords[0].toUpperCase();
            mobileRoleLine2 = 'ENGINEER';
          }

          const mobileCity = (locationText.split(',')[0] || 'Bengaluru')
            .trim()
            .toUpperCase();
          const mobileWatermarkInitial =
            (editorialSerifName.trim().charAt(0) || 'C').toUpperCase();
          const mobileSocialNodes = activeOrbitalLinks.slice(0, 5);

          return (
            <>
              {/* ============================================================ */}
              {/* MOBILE / PHONE VIEW (< lg): EDITORIAL IVORY POSTER HERO       */}
              {/* ============================================================ */}
              <div className="block lg:hidden mt-5 relative rounded-[28px] bg-[#FAF6F2] text-[#111318] border border-[#E7DDD3] overflow-hidden shadow-[0_24px_60px_rgba(2,6,23,0.35)]">
                {/* Giant Subtle Monogram Watermark (Bottom-Left) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -bottom-8 -left-4 text-[190px] sm:text-[230px] font-black leading-none text-[#EFE7DF]/85 z-0"
                >
                  {mobileWatermarkInitial}
                </span>

                {/* Subtle Mid-Left Architectural Micro-Dot Matrix */}
                <svg
                  aria-hidden="true"
                  width="36"
                  height="48"
                  viewBox="0 0 36 48"
                  fill="none"
                  className="pointer-events-none absolute left-28 sm:left-40 bottom-36 z-0 text-[#D4C7BA]"
                >
                  {[0, 1, 2].map((col) =>
                    [0, 1, 2, 3].map((row) => (
                      <circle
                        key={`ml-${col}-${row}`}
                        cx={col * 12 + 4}
                        cy={row * 12 + 4}
                        r="1.35"
                        fill="currentColor"
                      />
                    ))
                  )}
                </svg>

                {/* Top Header Strip: PORTFOLIO + Top-Right Micro-Dot Grid */}
                <div className="relative z-20 flex items-start justify-between px-6 sm:px-8 pt-6">
                  <span className="text-[11px] font-extrabold tracking-[0.22em] uppercase text-[#141414]">
                    PORTFOLIO
                  </span>
                  <svg
                    aria-hidden="true"
                    width="34"
                    height="46"
                    viewBox="0 0 34 46"
                    fill="none"
                    className="pointer-events-none text-[#CFC2B5] mt-1"
                  >
                    {[0, 1, 2].map((col) =>
                      [0, 1, 2, 3].map((row) => (
                        <circle
                          key={`tr-${col}-${row}`}
                          cx={col * 11 + 3}
                          cy={row * 11 + 3}
                          r="1.3"
                          fill="currentColor"
                        />
                      ))
                    )}
                  </svg>
                </div>

                {/* Editorial Content Column */}
                <div className="relative z-20 px-6 sm:px-8 pt-5">
                  <p className="text-[13.5px] font-mono font-medium tracking-[0.04em] text-[#7A5035] mb-1.5">
                    Hello, I&rsquo;m
                  </p>

                  <h1 className="text-[36px] sm:text-[48px] font-black uppercase tracking-[-0.025em] leading-[1.03] text-[#111318]">
                    <span className="block">{editorialSerifName}</span>
                    <span
                      className="block mt-1 text-[22px] sm:text-[30px] tracking-[-0.015em]"
                      style={{
                        color: 'transparent',
                        WebkitTextStroke: '1.2px #18181B',
                      }}
                    >
                      {mobileRoleLine1} {mobileRoleLine2}
                    </span>
                  </h1>

                  <p className="mt-4 text-[13px] sm:text-[14px] text-[#4C4946] leading-[1.68] max-w-[33ch]">
                    {leadIntro ||
                      `${formattedRole}${subtitleLine ? ` — ${subtitleLine}` : ''}`}
                  </p>

                  {/* Location & Name Identity Capsule */}
                  <div className="mt-5 inline-flex flex-col gap-0.5 rounded-2xl border border-[#DFD2C5] bg-[#FAF6F2]/92 px-4 py-2.5 max-w-full">
                    <span className="text-[9px] font-mono font-semibold tracking-[0.14em] uppercase text-[#6D665F]">
                      BASED IN {mobileCity}, ENGINEERING WORLDWIDE
                    </span>
                    <span className="text-[14px] font-bold text-[#141414] tracking-tight">
                      {editorialSerifName}
                    </span>
                  </div>

                  {/* Dual Pill CTAs: VIEW WORK + VIEW RESUME */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        onTrackClick('mobile_view_work', 'Mobile View Work CTA');
                        onNavigateSection('projects', e);
                      }}
                      className="btn-unstyled min-h-[42px] px-4 py-2 rounded-full bg-[#111318] hover:bg-[#232733] text-white text-[10.5px] font-bold tracking-[0.12em] uppercase inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>VIEW WORK</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    {hasResume && profile?.downloadCtaVisible !== false ? (
                      <a
                        href={profile?.resumeUrl || '#'}
                        download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                        onClick={(e) =>
                          onDownloadResume(e, 'mobile_view_resume', 'Mobile View Resume')
                        }
                        className="btn-unstyled min-h-[42px] px-4 py-2 rounded-full bg-[#FAF6F2] hover:bg-[#111318] text-[#111318] hover:text-white border border-[#18181B]/75 text-[10.5px] font-bold tracking-[0.12em] uppercase inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>VIEW RESUME</span>
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <a
                        href={profile?.secondaryCtaUrl || '#contact'}
                        onClick={(e) => {
                          onTrackClick('mobile_contact', 'Mobile Contact CTA');
                          onNavigateSection('contact', e);
                        }}
                        className="btn-unstyled min-h-[42px] px-4 py-2 rounded-full bg-[#FAF6F2] hover:bg-[#111318] text-[#111318] hover:text-white border border-[#18181B]/75 text-[10.5px] font-bold tracking-[0.12em] uppercase inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>GET IN TOUCH</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Crisp Row of Circular Dark Social Icons */}
                  {mobileSocialNodes.length > 0 && (
                    <div className="mt-5 flex items-center gap-2.5">
                      {mobileSocialNodes.map((node) => {
                        const href = (node.url || '#').trim();
                        const isInternal = href.startsWith('#') && href.length > 1;
                        const isMailOrTel =
                          href.startsWith('mailto:') || href.startsWith('tel:');
                        return (
                          <a
                            key={`mobile-social-${node.id}`}
                            href={href}
                            target={isInternal || isMailOrTel ? undefined : '_blank'}
                            rel={
                              isInternal || isMailOrTel
                                ? undefined
                                : 'noopener noreferrer'
                            }
                            aria-label={node.label}
                            title={node.label}
                            onClick={(e) => {
                              onTrackClick(
                                `mobile_hero_${node.presetIcon || node.iconType}`,
                                `Mobile Hero ${node.label}`
                              );
                              if (isInternal) {
                                onNavigateSection(href.slice(1), e);
                              }
                            }}
                            className="w-9 h-9 rounded-full bg-[#111318] hover:bg-[#2A2F3D] text-white flex items-center justify-center transition-colors shadow-[0_4px_12px_rgba(17,19,24,0.16)]"
                          >
                            {renderOrbitalBadgeGlyph(node)}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Bottom-Right Portrait Stage: Sand Halo + Concentric Arcs + Curved Text + Soft Cream Bottom Melt */}
                <div className="relative z-10 -mt-5 sm:-mt-24 pt-6 flex justify-end">
                  <div className="relative w-[275px] h-[285px] sm:w-[340px] sm:h-[345px] -mr-5 sm:-mr-3">
                    {/* Concentric Fine Architectural Hairline Rings */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-5 -left-5 right-3 bottom-3 rounded-full border border-[#E5D8CB]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 -left-2 right-5 bottom-5 rounded-full border border-[#E8DDD2]"
                    />

                    {/* Curved SVG Arc Typography: SYSTEMS · ENGINEERING · IMPACT */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 320 320"
                      className="pointer-events-none absolute -top-10 -left-8 w-[330px] h-[330px] sm:w-[390px] sm:h-[390px] z-20"
                    >
                      <defs>
                        <path
                          id="mobileHeroArcTextPath"
                          d="M 48,160 A 118,118 0 0,1 274,116"
                        />
                      </defs>
                      <text
                        fill="#8A7A6C"
                        fontSize="8.5"
                        fontWeight="600"
                        letterSpacing="3.4"
                        className="font-mono uppercase"
                      >
                        <textPath href="#mobileHeroArcTextPath" startOffset="36%">
                          SYSTEMS · ARCHITECTURE · IMPACT
                        </textPath>
                      </text>
                    </svg>

                    {/* Soft Warm Sand Circular Disc Backdrop */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 left-2 right-5 bottom-6 rounded-full bg-[#EADACD]"
                    />

                    {/* Frameless Studio Portrait Cutout */}
                    <div className="relative z-10 w-full h-full flex items-end justify-center pr-4">
                      {portraitSrc && !imgFailed ? (
                        <img
                          src={isLocalCutoutPortrait ? '/assets/aistudio/chandru_portrait_cutout_sm.webp' : portraitSrc}
                          srcSet={portraitSrcSet}
                          sizes="(max-width: 640px) 254px, 315px"
                          width={400}
                          height={446}
                          alt={displayName}
                          loading="eager"
                          decoding="sync"
                          fetchPriority="high"
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed(true)}
                          className="w-[92%] h-[94%] object-contain object-bottom drop-shadow-[0_10px_22px_rgba(30,24,18,0.14)]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl font-black text-[#111318]/25">
                          {initials || 'CM'}
                        </div>
                      )}
                    </div>

                    {/* Soft Archival Cream Bottom Melt Fade */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 z-20 bg-gradient-to-t from-[#FAF6F2] via-[#FAF6F2]/80 to-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* ============================================================ */}
              {/* DESKTOP VIEW (>= lg): DARK HALF-ARC STUDIO PORTRAIT HERO     */}
              {/* ============================================================ */}
              <div className="hidden lg:block mt-6 sm:mt-8 relative rounded-3xl bg-[#222533] border border-white/[0.08] overflow-hidden shadow-2xl min-h-[560px] lg:min-h-[640px]">
                {/* Subtle Architectural Concentric Corner Arcs (Top-Left & Bottom-Left) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-44 -left-44 w-[380px] h-[380px] rounded-full border border-white/[0.055]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-28 -left-28 w-[250px] h-[250px] rounded-full border border-white/[0.055]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-48 -left-40 w-[360px] h-[360px] rounded-full border border-white/[0.055]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-32 -left-24 w-[240px] h-[240px] rounded-full border border-white/[0.055]"
                />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[560px] lg:min-h-[650px]">
                {/* Left 5 Cols: Playfair Editorial Serif Lockup + Crisp Subtitle + High-Contrast CTAs + Clean Play Ring */}
                <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-between gap-8 px-6 sm:px-10 lg:px-14 xl:px-16 py-10 sm:py-14 relative z-30">
                  <div className="space-y-6 my-auto">
                    <div className="space-y-1">
                      <p
                        className="hero-editorial-serif text-4xl sm:text-5xl lg:text-[60px] font-bold text-white tracking-[-0.01em] leading-[1.08]"
                        style={{ fontFamily: 'var(--font-serif-editorial)' }}
                      >
                        Hello! I&rsquo;m
                      </p>
                      <div className="inline-block">
                        <h1
                          className="hero-editorial-serif text-5xl sm:text-6xl lg:text-[72px] font-bold text-white tracking-[-0.015em] leading-[1.05] text-balance"
                          style={{ fontFamily: 'var(--font-serif-editorial)' }}
                        >
                          {editorialSerifName}
                        </h1>
                        {/* Hand-Drawn Double-Wave Underline Tucked Under Right Side of Name */}
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 210 18"
                          fill="none"
                          className="w-36 sm:w-48 h-4 mt-1.5 ml-auto text-white/40"
                        >
                          <path
                            d="M4 13C24 4 45 14 68 8C91 2 114 14 138 7C162 1 184 12 206 6"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </div>

                    {/* Crisp, Legible Editorial Subtitle */}
                    <p className="text-sm sm:text-[15.5px] text-slate-200/90 leading-[1.7] max-w-[40ch] font-normal">
                      {leadIntro || `${formattedRole}${subtitleLine ? ` — ${subtitleLine}` : ''}`}
                    </p>

                    {/* High-Contrast Outlined Pill "Download CV" + Crisp "Get in Touch" Pill */}
                    <div className="pt-2 flex flex-wrap items-center gap-4">
                      {hasResume && profile?.downloadCtaVisible !== false ? (
                        <a
                          href={profile?.resumeUrl || '#'}
                          download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                          onClick={(e) =>
                            onDownloadResume(e, 'resume_download_halfarc', 'Get Resume')
                          }
                          className="min-h-[54px] px-9 py-3.5 rounded-full bg-white/[0.07] hover:bg-white text-white hover:text-[#1c1f2e] border border-white/30 hover:border-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
                        >
                          <span>
                            {profile?.resumeDownloadText ||
                              profile?.downloadCtaText ||
                              'Get Resume'}
                          </span>
                          <Download className="w-4 h-4" />
                        </a>
                      ) : (
                        <a
                          href={profile?.secondaryCtaUrl || '#contact'}
                          onClick={(e) => {
                            onTrackClick('contact_halfarc', 'Hire Me Click (Half-Arc)');
                            onNavigateSection('contact', e);
                          }}
                          className="min-h-[54px] px-9 py-3.5 rounded-full bg-white/[0.07] hover:bg-white text-white hover:text-[#1c1f2e] border border-white/30 hover:border-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
                        >
                          <span>{profile?.secondaryCtaText || 'Hire Me'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      )}

                      <a
                        href={profile?.secondaryCtaUrl || '#contact'}
                        onClick={(e) => {
                          onTrackClick('hire_pill_halfarc', 'Hire Me Click (Half-Arc)');
                          onNavigateSection('contact', e);
                        }}
                        className="min-h-[54px] px-7 py-3.5 rounded-full bg-white/[0.03] hover:bg-white/[0.12] border border-white/25 hover:border-white/55 text-white text-sm font-medium inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{profile?.secondaryCtaText || 'Get in Touch'}</span>
                        <span aria-hidden="true">&raquo;</span>
                      </a>
                    </div>
                  </div>

                  {/* Signature Bottom-Left Clean Concentric Play Circle (btn-unstyled = Zero Green Glow Box) */}
                  <div className="pt-4 flex flex-wrap items-center gap-7">
                    <button
                      type="button"
                      onClick={(e) => {
                        onTrackClick('explore_circle_halfarc', 'Explore Projects Circle');
                        onNavigateSection('projects', e);
                      }}
                      className="btn-unstyled group inline-flex items-center gap-3.5 text-left bg-transparent border-0 p-0 shadow-none focus-visible:outline-none cursor-pointer"
                    >
                      <span className="w-[62px] h-[62px] rounded-full border border-white/25 group-hover:border-white/55 flex items-center justify-center transition-colors shrink-0">
                        <span className="w-[46px] h-[46px] rounded-full bg-[#2b2e3e] group-hover:bg-white text-white group-hover:text-[#1f2230] border border-white/55 flex items-center justify-center transition-all duration-200 shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-slate-100 group-hover:text-white transition-colors whitespace-nowrap">
                        {profile?.primaryCtaText || 'Explore Engineering'}
                      </span>
                    </button>

                    {hasResume && profile?.resumeCtaVisible !== false && (
                      <a
                        href={profile?.resumeUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => onViewResume(e, 'resume_view_halfarc', 'View Resume')}
                        className="text-sm font-medium text-slate-200 hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-4 h-4 text-slate-300" />
                        <span>{profile?.resumeCtaText || 'View Resume'}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Right 7 Cols: PORTRAIT & WIDE SWEEPING CONCENTRIC HALF-ARC (Reference-Matched Proportions) */}
                <div className="lg:col-span-7 xl:col-span-7 relative self-stretch min-h-[470px] sm:min-h-[550px] lg:min-h-[650px] overflow-hidden orbit-stage">
                  {/* LAYER 1 (z-10 — BEHIND PORTRAIT): BIG WIDE CONCENTRIC HALF-ARC SWEEPING FROM UPPER HEAD ALL THE WAY TO BOTTOM EDGE */}
                  <div
                    className="pointer-events-none absolute left-[42%] sm:left-[41%] lg:left-[40%] top-[65%] -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] sm:w-[600px] sm:h-[600px] lg:w-[690px] lg:h-[690px] xl:w-[760px] xl:h-[760px] z-10"
                    style={{
                      WebkitMaskImage:
                        'linear-gradient(to right, transparent 0%, transparent 48%, rgba(0,0,0,0.45) 54%, #000 62%, #000 100%)',
                      maskImage:
                        'linear-gradient(to right, transparent 0%, transparent 48%, rgba(0,0,0,0.45) 54%, #000 62%, #000 100%)',
                    }}
                    aria-label="Half-arc rotating professional links"
                  >
                    {/* Outer Concentric Hairline Ring (Sweeps Wide Beyond Shoulder to Bottom Edge) */}
                    <div
                      aria-hidden="true"
                      className="orbit-ring-cw-outer absolute inset-0 rounded-full border border-white/[0.07]"
                    >
                      <svg viewBox="0 0 760 760" className="w-full h-full" fill="none">
                        <circle
                          cx="380"
                          cy="380"
                          r="378"
                          stroke="rgba(255,255,255,0.16)"
                          strokeWidth="1"
                          strokeDasharray="110 2270"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* Primary Rotating Semicircle Track (Wide Clearance Outside Head & Shoulder) */}
                    <div
                      className="orbit-ring-cw absolute inset-[8.5%] rounded-full border border-white/[0.15]"
                      style={{ animationDuration: `${halfArcDurationSec}s` }}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 630 630"
                        className="pointer-events-none absolute inset-0 w-full h-full"
                        fill="none"
                      >
                        <circle
                          cx="315"
                          cy="315"
                          r="313"
                          stroke="rgba(255,255,255,0.3)"
                          strokeWidth="1.2"
                          strokeDasharray="130 1840"
                          strokeLinecap="round"
                        />
                      </svg>

                      {halfArcOrbitSlots.map((node, idx) => {
                        const angleDeg = (idx * 360) / halfArcOrbitSlots.length - 55;
                        const rad = (angleDeg * Math.PI) / 180;
                        const leftPct = 50 + 50 * Math.cos(rad);
                        const topPct = 50 + 50 * Math.sin(rad);

                        return (
                          <div
                            key={`halfarc-${node.id}-${idx}`}
                            className="absolute z-30 pointer-events-auto"
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPct}%`,
                              transform: 'translate(-50%, -50%)',
                            }}
                          >
                            <div
                              className="orbit-item-counter-cw"
                              style={{ animationDuration: `${halfArcDurationSec}s` }}
                            >
                              <OrbitalBadgeAnchor
                                node={node}
                                sizeClass="w-11 h-11 sm:w-[50px] sm:h-[50px]"
                                tooltipPosition="top"
                                borderToneClass="border-white/65"
                                trackPrefix="halfarc"
                                onTrackClick={onTrackClick}
                                onNavigateSection={onNavigateSection}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Inner Clean Solid Concentric Hairline Arc */}
                    <div
                      aria-hidden="true"
                      className="orbit-ring-ccw-slow absolute inset-[17.5%] rounded-full border border-white/[0.08]"
                    />
                  </div>

                  {/* LAYER 2 (z-20 — FRAMELESS STUDIO PORTRAIT SLIGHTLY LARGER & NUDGED LEFT TO FRAME CLEANLY INSIDE THE ARC) */}
                  <div className="pointer-events-none select-none absolute bottom-0 left-[39%] sm:left-[38%] lg:left-[36%] xl:left-[35%] -translate-x-1/2 z-20 w-[330px] sm:w-[430px] lg:w-[495px] xl:w-[535px] h-[425px] sm:h-[515px] lg:h-[565px] xl:h-[595px] bg-transparent border-0 rounded-none shadow-none flex items-end justify-center">
                    {portraitSrc && !imgFailed ? (
                      <img
                        src={portraitSrc}
                        srcSet={portraitSrcSet}
                        sizes="(max-width: 1280px) 495px, 535px"
                        width={560}
                        height={624}
                        alt={displayName}
                        loading="eager"
                        decoding="sync"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (img.naturalWidth && img.naturalHeight) {
                            setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                          }
                        }}
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-contain object-bottom bg-transparent border-0 rounded-none drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center bg-transparent text-7xl font-bold text-white/35"
                        style={{ fontFamily: 'var(--font-serif-editorial)' }}
                      >
                        {initials || 'CM'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            </>
          );
        })()}

        {/* ================================================================ */}
        {/* REFERENCE LAYOUT 0: ORBITAL EDITORIAL (Full 360 Rotating Rings)  */}
        {/* ================================================================ */}
        {activeLayout === 'orbital-editorial' && (
          <>
            <div className="mt-6 sm:mt-8 relative rounded-3xl bg-gradient-to-br from-[#232635] via-[#1f2230] to-[#191c28] border border-white/[0.09] overflow-hidden shadow-2xl min-h-[560px] lg:min-h-[640px]">
              {/* Subtle Architectural Concentric Corner Arcs (Top-Left & Bottom-Left) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-36 -left-36 w-[320px] h-[320px] rounded-full border border-white/[0.055]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-24 w-[220px] h-[220px] rounded-full border border-white/[0.05]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-44 -left-36 w-[340px] h-[340px] rounded-full border border-white/[0.055]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 -left-24 w-[230px] h-[230px] rounded-full border border-white/[0.05]"
              />

              {/* Subtle Right-Side Studio Rim Illumination */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-[8%] top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full opacity-25"
                style={{
                  background:
                    'radial-gradient(closest-side, rgba(148, 163, 184, 0.32), rgba(52, 211, 153, 0.08) 52%, transparent 100%)',
                }}
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-4 items-center px-6 sm:px-10 lg:px-14 xl:px-16 py-10 sm:py-14 min-h-[560px] lg:min-h-[640px]">
                {/* Left 6 Cols: Classic Editorial Serif Display + Hand-Drawn Underline + Pill Resume CTA + Circular Action */}
                <div className="lg:col-span-6 flex flex-col justify-between gap-9 py-2">
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <p className="text-4xl sm:text-5xl lg:text-[58px] font-serif font-bold text-white tracking-[-0.015em] leading-[1.08]">
                        Hello! I&rsquo;m
                      </p>
                      <div className="inline-block">
                        <h1
                          className="hero-editorial-serif text-4xl sm:text-6xl lg:text-[66px] font-bold text-white tracking-[-0.02em] leading-[1.06] text-balance"
                          style={{ fontFamily: 'var(--font-serif-editorial)' }}
                        >
                          {displayName}
                        </h1>
                        {/* Tasteful Editorial Hand-Drawn Wave Underline */}
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 220 18"
                          fill="none"
                          className="w-44 sm:w-56 h-4 mt-1 ml-auto text-white/30"
                        >
                          <path
                            d="M3 12C24 4 46 15 69 9C92 3 114 14 139 8C164 2 188 13 216 7"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-w-md">
                      <p className="text-base sm:text-lg font-medium text-slate-200 leading-snug">
                        {roleTitle}
                      </p>
                      {(leadIntro || subtitleLine) && (
                        <p className="text-sm sm:text-[15px] text-slate-400 leading-[1.72]">
                          {leadIntro || subtitleLine}
                        </p>
                      )}
                    </div>

                    {/* Signature Rounded-Full Dark Outlined Pill Button ("Get Resume") */}
                    <div className="pt-1 flex flex-wrap items-center gap-4">
                      {hasResume && profile?.downloadCtaVisible !== false ? (
                        <a
                          href={profile?.resumeUrl || '#'}
                          download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                          onClick={(e) =>
                            onDownloadResume(e, 'resume_download_orbital', 'Get Resume')
                          }
                          className="min-h-[54px] px-9 py-3.5 rounded-full bg-white/[0.02] hover:bg-white/[0.08] border border-white/[0.16] hover:border-white/40 text-white text-sm font-medium inline-flex items-center justify-center gap-3 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>
                            {profile?.resumeDownloadText ||
                              profile?.downloadCtaText ||
                              'Get Resume'}
                          </span>
                          <Download className="w-4 h-4 text-slate-300" />
                        </a>
                      ) : (
                        <a
                          href={profile?.secondaryCtaUrl || '#contact'}
                          onClick={(e) => {
                            onTrackClick('contact_orbital', 'Hire Me Click (Orbital)');
                            onNavigateSection('contact', e);
                          }}
                          className="min-h-[54px] px-9 py-3.5 rounded-full bg-white/[0.02] hover:bg-white/[0.08] border border-white/[0.16] hover:border-white/40 text-white text-sm font-medium inline-flex items-center justify-center gap-3 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>{profile?.secondaryCtaText || 'Hire Me'}</span>
                          <ArrowRight className="w-4 h-4 text-slate-300" />
                        </a>
                      )}

                      <a
                        href={profile?.secondaryCtaUrl || '#contact'}
                        onClick={(e) => {
                          onTrackClick('hire_pill_orbital', 'Hire Me Click (Orbital)');
                          onNavigateSection('contact', e);
                        }}
                        className="min-h-[48px] px-6 py-3 rounded-full bg-emerald-500/10 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-400/30 hover:border-emerald-400 text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{profile?.secondaryCtaText || 'Hire Me'}</span>
                        <span aria-hidden="true">&raquo;</span>
                      </a>
                    </div>
                  </div>

                  {/* Signature Bottom-Left Circular Ring Action ("Explore Projects") + View Resume */}
                  <div className="pt-4 flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={(e) => {
                        onTrackClick('explore_circle_orbital', 'Explore Projects Circle');
                        onNavigateSection('projects', e);
                      }}
                      className="btn-unstyled group inline-flex items-center gap-4 text-left bg-transparent border-0 p-0 shadow-none cursor-pointer"
                    >
                      <span className="relative w-14 h-14 rounded-full border border-white/25 group-hover:border-white/60 flex items-center justify-center transition-colors">
                        <span className="w-11 h-11 rounded-full bg-[#2a2d3d] group-hover:bg-white text-white group-hover:text-[#1d202d] border border-white/45 flex items-center justify-center transition-all duration-200 shadow-lg">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-slate-100 group-hover:text-white transition-colors">
                        {profile?.primaryCtaText || 'Explore Engineering'}
                      </span>
                    </button>

                    {hasResume && profile?.resumeCtaVisible !== false && (
                      <a
                        href={profile?.resumeUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => onViewResume(e, 'resume_view_orbital', 'View Resume')}
                        className="text-sm font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{profile?.resumeCtaText || 'View Resume'}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Right 6 Cols: High-Clarity Studio Portrait + Rotating Concentric Circular Lines & Platform Badges */}
                <div className="lg:col-span-6 flex flex-col items-center justify-center py-4 sm:py-6">
                  <div
                    className="orbit-stage relative w-[310px] h-[310px] sm:w-[440px] sm:h-[440px] xl:w-[500px] xl:h-[500px] flex items-center justify-center select-none"
                    aria-label="Rotating professional profile links"
                  >
                    {/* Ring 1 (Outermost Rotating Concentric Line) */}
                    <div
                      aria-hidden="true"
                      className="orbit-ring-cw-outer pointer-events-none absolute inset-0 rounded-full border border-white/[0.08]"
                    >
                      <svg viewBox="0 0 500 500" className="w-full h-full" fill="none">
                        <circle
                          cx="250"
                          cy="250"
                          r="248"
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth="1.25"
                          strokeDasharray="78 1480"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="250"
                          cy="250"
                          r="248"
                          stroke="rgba(52,211,153,0.45)"
                          strokeWidth="1.5"
                          strokeDasharray="42 1516"
                          strokeDashoffset="-780"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* Ring 2 (Primary Rotating Orbit Track + Equal-Spaced Interactive Upright Badges) */}
                    <div
                      className="orbit-ring-cw absolute inset-[8.5%] rounded-full border border-white/[0.15]"
                      style={{ animationDuration: `${fullOrbitDurationSec}s` }}
                    >
                      {/* Luminous Arc Segment Traveling Along The Primary Ring */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 420 420"
                        className="pointer-events-none absolute inset-0 w-full h-full"
                        fill="none"
                      >
                        <circle
                          cx="210"
                          cy="210"
                          r="208"
                          stroke="rgba(255,255,255,0.42)"
                          strokeWidth="1.5"
                          strokeDasharray="110 1200"
                          strokeLinecap="round"
                        />
                      </svg>

                      {/* Evenly Spaced Clickable Platform Badges Orbiting Along The Circle */}
                      {fullOrbitSlots.map((node, idx) => {
                        const angleDeg = (idx * 360) / fullOrbitSlots.length - 45;
                        const rad = (angleDeg * Math.PI) / 180;
                        const leftPct = 50 + 50 * Math.cos(rad);
                        const topPct = 50 + 50 * Math.sin(rad);

                        return (
                          <div
                            key={`fullorbit-${node.id}-${idx}`}
                            className="absolute z-20"
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPct}%`,
                              transform: 'translate(-50%, -50%)',
                            }}
                          >
                            <div
                              className="orbit-item-counter-cw"
                              style={{ animationDuration: `${fullOrbitDurationSec}s` }}
                            >
                              <OrbitalBadgeAnchor
                                node={node}
                                sizeClass="w-10 h-10 sm:w-12 sm:h-12"
                                tooltipPosition="bottom"
                                borderToneClass="border-white/25"
                                trackPrefix="orbital"
                                onTrackClick={onTrackClick}
                                onNavigateSection={onNavigateSection}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Ring 3 (Inner Counter-Rotating Dashed Architectural Ring) */}
                    <div
                      aria-hidden="true"
                      className="orbit-ring-ccw-slow pointer-events-none absolute inset-[18.5%] rounded-full"
                    >
                      <svg viewBox="0 0 340 340" className="w-full h-full" fill="none">
                        <circle
                          cx="170"
                          cy="170"
                          r="168"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="1"
                          strokeDasharray="6 10"
                        />
                        <circle
                          cx="170"
                          cy="170"
                          r="168"
                          stroke="rgba(255,255,255,0.34)"
                          strokeWidth="1.5"
                          strokeDasharray="48 1008"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* Center High-Clarity Studio Portrait Medallion */}
                    <div className="relative z-10 w-[188px] h-[188px] sm:w-[258px] sm:h-[258px] xl:w-[292px] xl:h-[292px] rounded-full overflow-hidden border-2 border-white/15 bg-gradient-to-b from-[#2b2f40] to-[#1a1d2a] shadow-[0_28px_70px_-14px_rgba(0,0,0,0.85)]">
                      {portraitSrc && !imgFailed ? (
                        <SkeletonImage
                          src={portraitSrc}
                          alt={displayName}
                          priority
                          referrerPolicy="no-referrer"
                          containerClassName="w-full h-full"
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            if (img.naturalWidth && img.naturalHeight) {
                              setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                            }
                          }}
                          onError={() => setImgFailed(true)}
                          className={`w-full h-full transition-transform duration-500 hover:scale-[1.03] ${
                            isLandscapeImg
                              ? 'object-cover object-center'
                              : 'object-cover object-top'
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl font-serif font-bold text-white/80">
                          {initials || 'CM'}
                        </div>
                      )}
                      {/* Crisp Subtle Inner Rim Vignette for Editorial Polish */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/15"
                      />
                    </div>
                  </div>

                  {/* Quiet Accessibility Hint & Quick Link Legend */}
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400">
                    {fullOrbitSlots.slice(0, 6).map((node, idx) => {
                      const href = (node.url || '#').trim();
                      const isInternal = href.startsWith('#') && href.length > 1;
                      const isMailOrTel = href.startsWith('mailto:') || href.startsWith('tel:');
                      return (
                        <React.Fragment key={`${node.id}-legend-${idx}`}>
                          {idx > 0 && (
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <a
                            href={href}
                            target={isInternal || isMailOrTel ? undefined : '_blank'}
                            rel={isInternal || isMailOrTel ? undefined : 'noopener noreferrer'}
                            onClick={(e) => {
                              onTrackClick(
                                `orbital_legend_${node.presetIcon || node.iconType}`,
                                `Orbital ${node.label}`
                              );
                              if (isInternal) {
                                onNavigateSection(href.slice(1), e);
                              }
                            }}
                            className="hover:text-white transition-colors cursor-pointer"
                          >
                            {node.label}
                          </a>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* REFERENCE LAYOUT A: OBSIDIAN STUDIO (Pic 1)                      */}
        {/* ================================================================ */}
        {activeLayout === 'studio-obsidian' && (
          <>
            <div className="mt-6 sm:mt-8 relative rounded-3xl bg-[#111111] border border-white/[0.08] overflow-hidden shadow-2xl">
              {/* Warm amber-orange studio glow behind the left headline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full opacity-[0.16]"
                style={{
                  background:
                    'radial-gradient(closest-side, rgba(249, 115, 22, 0.85), rgba(234, 88, 12, 0.25) 55%, transparent 100%)',
                }}
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center px-6 sm:px-10 lg:px-14 xl:px-16 pt-10 sm:pt-14 pb-10 lg:pb-0 min-h-[540px] lg:min-h-[600px]">
                {/* Left 7 Cols: Intro, Orange Role Display, Socials, CTAs, 3-Column Metrics */}
                <div className="lg:col-span-7 flex flex-col justify-center gap-6 sm:gap-7 lg:py-12">
                  <div className="space-y-2.5">
                    <p className="text-base sm:text-lg font-medium text-neutral-400">
                      Hi I am
                    </p>
                    <p className="text-2xl sm:text-[28px] font-editorial font-semibold text-neutral-300 tracking-tight leading-snug">
                      {displayName}
                    </p>
                    <h1 className="text-4xl sm:text-5xl lg:text-[56px] xl:text-[62px] font-editorial font-extrabold tracking-[-0.025em] leading-[1.06] bg-gradient-to-r from-[#ff8a1f] via-[#f97316] to-[#ea580c] bg-clip-text text-transparent text-balance pt-1">
                      {roleTitle}
                    </h1>
                    {leadIntro && (
                      <p className="pt-2 text-sm sm:text-[15px] text-neutral-400 leading-relaxed max-w-[54ch]">
                        {leadIntro}
                      </p>
                    )}
                  </div>

                  {/* Monochrome Circular Social Links */}
                  {visibleSocialLinks.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3">
                      {visibleSocialLinks.map((link) => (
                        <React.Fragment key={link.id}>
                          {renderSocialLink(link)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  {/* Signature Orange Primary CTA + Crisp Outlined Secondary CTA */}
                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    {profile?.secondaryCtaVisible !== false && (
                      <a
                        href={profile?.secondaryCtaUrl || '#contact'}
                        onClick={(e) => {
                          onTrackClick('hire_me_obsidian', 'Hire Me Click (Obsidian)');
                          const target = profile?.secondaryCtaUrl || '#contact';
                          if (target.startsWith('#')) {
                            onNavigateSection(target.replace('#', ''), e);
                          }
                        }}
                        className="min-h-[44px] px-7 py-2.5 rounded-lg bg-[#f97316] hover:bg-[#fb923c] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_-8px_rgba(249,115,22,0.55)]"
                      >
                        <span>{profile?.secondaryCtaText || 'Hire Me'}</span>
                      </a>
                    )}

                    {hasResume && profile?.downloadCtaVisible !== false ? (
                      <a
                        href={profile?.resumeUrl || '#'}
                        download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                        onClick={(e) =>
                          onDownloadResume(e, 'resume_download_obsidian', 'Download CV')
                        }
                        className="min-h-[44px] px-7 py-2.5 rounded-lg border border-neutral-500/70 hover:border-orange-400 text-neutral-200 hover:text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4 text-orange-400" />
                        <span>
                          {profile?.resumeDownloadText ||
                            profile?.downloadCtaText ||
                            'Download CV'}
                        </span>
                      </a>
                    ) : (
                      <a
                        href={profile?.primaryCtaUrl || '#projects'}
                        onClick={(e) => {
                          onTrackClick('explore_obsidian', 'Explore Work Click');
                          onNavigateSection('projects', e);
                        }}
                        className="min-h-[44px] px-7 py-2.5 rounded-lg border border-neutral-500/70 hover:border-orange-400 text-neutral-200 hover:text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{profile?.primaryCtaText || 'Explore Work'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    )}

                    {hasResume && profile?.resumeCtaVisible !== false && (
                      <a
                        href={profile?.resumeUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => onViewResume(e, 'resume_view_obsidian', 'View Resume')}
                        className="min-h-[44px] px-4 py-2.5 rounded-lg text-neutral-400 hover:text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{profile?.resumeCtaText || 'View Resume'}</span>
                      </a>
                    )}
                  </div>

                  {/* Signature 3-Column Dark Charcoal Metrics Strip */}
                  <div className="mt-2 max-w-[540px] rounded-xl bg-[#1a1a1a]/95 border border-white/[0.06] grid grid-cols-3 divide-x divide-white/[0.1] overflow-hidden">
                    {spotlightTriMetrics.map((item, idx) => (
                      <div key={`${item.figure}-${idx}`} className="px-4 sm:px-6 py-4 sm:py-5">
                        <p className="text-xl sm:text-2xl font-editorial font-bold text-[#f97316] tabular-nums leading-none">
                          {item.figure}
                        </p>
                        <p className="mt-2 text-xs sm:text-[13px] font-medium text-neutral-300 leading-snug">
                          {item.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right 5 Cols: Matte Circular Studio Backdrop + Portrait */}
                <div className="lg:col-span-5 relative flex items-end justify-center self-stretch min-h-[360px] sm:min-h-[460px] lg:min-h-[560px]">
                  {/* Large Matte Charcoal Studio Circle */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] xl:w-[460px] xl:h-[460px] rounded-full bg-[#1b1b1b] border border-white/[0.04]"
                  />

                  <div className="relative z-10 w-[290px] h-[340px] sm:w-[390px] sm:h-[440px] xl:w-[440px] xl:h-[510px] rounded-t-full overflow-hidden flex items-end justify-center">
                    {portraitSrc && !imgFailed ? (
                      <SkeletonImage
                        src={portraitSrc}
                        alt={displayName}
                        priority
                        referrerPolicy="no-referrer"
                        containerClassName="w-full h-full"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (img.naturalWidth && img.naturalHeight) {
                            setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                          }
                        }}
                        onError={() => setImgFailed(true)}
                        className={`w-full h-full grayscale-[35%] contrast-[1.06] transition-transform duration-500 hover:scale-[1.02] ${
                          isLandscapeImg ? 'object-contain object-bottom p-2' : 'object-cover object-top'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#181818] text-6xl font-editorial font-bold text-neutral-300">
                        {initials || 'CM'}
                      </div>
                    )}
                    {/* Bottom melt into #111111 stage */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* REFERENCE LAYOUT B: MONOCHROME SPOTLIGHT (Pic 2)                 */}
        {/* ================================================================ */}
        {activeLayout === 'monochrome-spotlight' && (
          <>
            <div className="mt-6 sm:mt-8 relative rounded-3xl bg-[#060606] border border-white/[0.08] overflow-hidden min-h-[540px] sm:min-h-[620px] lg:min-h-[660px] flex flex-col items-center justify-between shadow-2xl">
              {/* Soft Overhead Studio Spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.02) 38%, rgba(6,6,6,0.98) 74%)',
                }}
              />

              {/* Centered Dramatic Monochrome Studio Portrait */}
              <div className="absolute inset-0 flex items-end justify-center pointer-events-none">
                <div className="relative w-full max-w-[540px] h-[92%] flex items-end justify-center overflow-hidden">
                  {portraitSrc && !imgFailed ? (
                    <SkeletonImage
                      src={portraitSrc}
                      alt={displayName}
                      priority
                      referrerPolicy="no-referrer"
                      containerClassName="w-full h-full"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth && img.naturalHeight) {
                          setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                        }
                      }}
                      onError={() => setImgFailed(true)}
                      className={`w-full h-full grayscale contrast-[1.15] brightness-[0.88] ${
                        isLandscapeImg ? 'object-contain object-center' : 'object-cover object-top'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-8xl font-editorial font-bold text-white/15">
                      {initials || 'CM'}
                    </div>
                  )}
                  {/* Edge Vignette Melting Smoothly Into Pure Black */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 68% 72% at 50% 42%, transparent 32%, rgba(6,6,6,0.72) 72%, #060606 100%)',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#060606] via-[#060606]/85 to-transparent"
                  />
                </div>
              </div>

              {/* Subtle Top Role Caption */}
              <div className="relative z-10 w-full px-6 sm:px-10 pt-7 flex items-center justify-between text-xs font-mono text-neutral-400">
                <span>{roleTitle}</span>
                <span className="hidden sm:inline">{locationText}</span>
              </div>

              {/* Centerpiece Monumental Overlaid Typography */}
              <div className="relative z-10 px-6 text-center max-w-4xl mx-auto my-auto py-12">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-10 -inset-y-8 rounded-full opacity-75"
                  style={{
                    background:
                      'radial-gradient(closest-side, rgba(0,0,0,0.68), rgba(0,0,0,0.32) 60%, transparent 100%)',
                  }}
                />
                <div className="relative space-y-2 sm:space-y-3">
                  <p className="text-4xl sm:text-6xl lg:text-[74px] font-editorial font-bold tracking-[-0.025em] text-white leading-[1.06] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
                    Hello,
                  </p>
                  <h1 className="text-4xl sm:text-6xl lg:text-[78px] font-editorial font-bold tracking-[-0.025em] text-white leading-[1.06] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] text-balance">
                    I&rsquo;m {displayName}
                  </h1>
                  {subtitleLine && (
                    <p className="pt-3 text-sm sm:text-base text-neutral-300 max-w-xl mx-auto leading-relaxed">
                      {subtitleLine}
                    </p>
                  )}
                </div>

                {/* Iconic Centered Interactive Scroll-Mouse Affordance */}
                <div className="relative mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      onTrackClick('spotlight_scroll_btn', 'Spotlight Scroll Click');
                      onNavigateSection('projects', e);
                    }}
                    aria-label="Scroll to projects"
                    className="group w-7 h-11 rounded-full border border-white/45 hover:border-white flex items-start justify-center pt-2 transition-colors cursor-pointer bg-black/30"
                  >
                    <span className="w-1 h-2.5 rounded-full bg-white/80 group-hover:translate-y-1 transition-transform duration-200" />
                  </button>
                </div>
              </div>

              {/* Quiet Minimal Action Dock at Bottom Edge */}
              <div className="relative z-10 w-full px-6 sm:px-10 py-5 border-t border-white/[0.08] bg-black/65 backdrop-blur-sm flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={profile?.primaryCtaUrl || '#projects'}
                    onClick={(e) => {
                      onTrackClick('explore_spotlight', 'Explore Projects Click');
                      onNavigateSection('projects', e);
                    }}
                    className="min-h-[40px] px-5 py-2 rounded-full bg-white hover:bg-neutral-200 text-black font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{profile?.primaryCtaText || 'Explore Work'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={profile?.secondaryCtaUrl || '#contact'}
                    onClick={(e) => {
                      onTrackClick('contact_spotlight', 'Contact Click');
                      onNavigateSection('contact', e);
                    }}
                    className="min-h-[40px] px-5 py-2 rounded-full border border-white/25 hover:border-white text-white font-medium text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{profile?.secondaryCtaText || 'Get in Touch'}</span>
                  </a>
                  {hasResume && profile?.downloadCtaVisible !== false && (
                    <a
                      href={profile?.resumeUrl || '#'}
                      download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                      onClick={(e) =>
                        onDownloadResume(e, 'resume_download_spotlight', 'Download CV')
                      }
                      className="min-h-[40px] px-4 py-2 rounded-full text-neutral-300 hover:text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download CV</span>
                    </a>
                  )}
                </div>

                {visibleSocialLinks.length > 0 && (
                  <div className="flex items-center gap-2">
                    {visibleSocialLinks.map((link) => (
                      <React.Fragment key={link.id}>
                        {renderSocialLink(link)}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* REFERENCE LAYOUT C: MIDNIGHT CYAN (Pic 3)                        */}
        {/* ================================================================ */}
        {activeLayout === 'midnight-cyan' && (
          <>
            <div className="mt-6 sm:mt-8 relative rounded-3xl bg-[#081b29] border border-[#00abf0]/20 overflow-hidden shadow-2xl min-h-[540px] lg:min-h-[600px]">
              {/* Subtle Cyan Rim Glow on Right Side */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full opacity-[0.18]"
                style={{
                  background:
                    'radial-gradient(closest-side, rgba(0, 171, 240, 0.7), rgba(0, 171, 240, 0.15) 55%, transparent 100%)',
                }}
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[540px] lg:min-h-[600px]">
                {/* Left 7 Cols: Crisp White Display + Electric Cyan Subtitle + Dual Buttons + Bottom Socials */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-8 px-6 sm:px-10 lg:px-14 xl:px-16 py-10 sm:py-14">
                  <div className="space-y-5 my-auto">
                    <div className="space-y-2.5">
                      <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-editorial font-extrabold tracking-[-0.025em] text-white leading-[1.06] text-balance">
                        Hi, I&rsquo;m {displayName}
                      </h1>
                      <p className="text-2xl sm:text-3xl lg:text-[34px] font-editorial font-bold text-[#00abf0] tracking-tight leading-snug">
                        {roleTitle}
                      </p>
                    </div>

                    {leadIntro && (
                      <p className="text-sm sm:text-base text-[#cbdce8] leading-[1.75] max-w-[54ch]">
                        {leadIntro}
                      </p>
                    )}

                    {/* Signature Dual Cyan Buttons */}
                    <div className="pt-3 flex flex-wrap items-center gap-3.5">
                      <a
                        href={profile?.secondaryCtaUrl || '#contact'}
                        onClick={(e) => {
                          onTrackClick('hire_midnight', 'Hire Me Click (Midnight)');
                          onNavigateSection('contact', e);
                        }}
                        className="min-h-[46px] px-7 py-2.5 rounded-lg bg-[#00abf0] hover:bg-[#22beff] text-[#081b29] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_24px_-6px_rgba(0,171,240,0.55)]"
                      >
                        <span>{profile?.secondaryCtaText || 'Hire Me'}</span>
                      </a>

                      <a
                        href={profile?.primaryCtaUrl || '#projects'}
                        onClick={(e) => {
                          onTrackClick('talk_midnight', 'Explore Projects Click (Midnight)');
                          onNavigateSection('projects', e);
                        }}
                        className="min-h-[46px] px-7 py-2.5 rounded-lg border-2 border-[#00abf0] text-[#00abf0] hover:bg-[#00abf0] hover:text-[#081b29] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{profile?.primaryCtaText || "Let's Talk"}</span>
                      </a>

                      {hasResume && profile?.downloadCtaVisible !== false && (
                        <a
                          href={profile?.resumeUrl || '#'}
                          download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                          onClick={(e) =>
                            onDownloadResume(e, 'resume_download_midnight', 'Download CV')
                          }
                          className="min-h-[46px] px-4 py-2.5 rounded-lg text-[#9ec4dc] hover:text-[#00abf0] font-medium text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download CV</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Bottom-Left Electric Cyan Socials */}
                  {visibleSocialLinks.length > 0 && (
                    <div className="pt-4 flex flex-wrap items-center gap-3">
                      {visibleSocialLinks.map((link) => (
                        <React.Fragment key={link.id}>
                          {renderSocialLink(link)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Seamlessly Feathered Full-Bleed Portrait Merging Into #081b29 */}
                <div className="lg:col-span-5 relative min-h-[360px] sm:min-h-[440px] lg:min-h-full overflow-hidden">
                  {portraitSrc && !imgFailed ? (
                    <SkeletonImage
                      src={portraitSrc}
                      alt={displayName}
                      priority
                      referrerPolicy="no-referrer"
                      containerClassName="w-full h-full min-h-[360px] sm:min-h-[440px] lg:min-h-[600px]"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth && img.naturalHeight) {
                          setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                        }
                      }}
                      onError={() => setImgFailed(true)}
                      className={`w-full h-full transition-transform duration-700 hover:scale-[1.03] ${
                        isLandscapeImg
                          ? 'object-contain object-center p-4 bg-[#081b29]'
                          : 'object-cover object-top'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-7xl font-editorial font-bold text-[#00abf0]/25">
                      {initials || 'CM'}
                    </div>
                  )}
                  {/* Directional Edge Melts Into #081b29 Canvas */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-28 sm:w-36 bg-gradient-to-r from-[#081b29] via-[#081b29]/75 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#081b29] via-[#081b29]/70 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#081b29]/80 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#081b29]/80 to-transparent"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* REFERENCE LAYOUT D: AURORA VIOLET (Pic 4)                        */}
        {/* ================================================================ */}
        {activeLayout === 'aurora-violet' && (
          <>
            <div
              className="mt-6 sm:mt-8 relative rounded-[28px] border border-white/[0.15] overflow-hidden shadow-2xl min-h-[540px] lg:min-h-[600px]"
              style={{
                background:
                  'radial-gradient(ellipse 68% 82% at 58% 48%, #7e22ce 0%, #4c1d95 36%, #242142 74%, #1a1b30 100%)',
              }}
            >
              {/* Subtle Blue-Slate Ambient Corner Accent Matching Reference */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 bottom-0 w-[460px] h-[460px] rounded-full opacity-45"
                style={{
                  background:
                    'radial-gradient(closest-side, rgba(56, 189, 248, 0.35), rgba(37, 99, 235, 0.14) 55%, transparent 100%)',
                }}
              />
              {/* Sleek Top Frame Accent Notch */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-36 h-6 bg-[#070815]/90 rounded-b-2xl border-x border-b border-white/[0.08]"
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end px-6 sm:px-10 lg:px-14 xl:px-16 pt-12 sm:pt-16 pb-0 min-h-[540px] lg:min-h-[600px]">
                {/* Left 7 Cols: Bold Display + Cyan-Violet Gradient Role + Pill Gradient CTA */}
                <div className="lg:col-span-7 flex flex-col justify-center gap-6 pb-10 sm:pb-14 self-center">
                  <div className="space-y-3">
                    <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-editorial font-extrabold tracking-[-0.025em] text-white leading-[1.04] text-balance">
                      Hi, I&rsquo;m {displayName}
                    </h1>
                    <p className="text-2xl sm:text-4xl lg:text-[42px] font-editorial font-bold tracking-tight leading-[1.15] bg-gradient-to-r from-[#38e8ff] via-[#818cf8] to-[#c084fc] bg-clip-text text-transparent">
                      {roleTitle}.
                    </p>
                  </div>

                  {leadIntro && (
                    <p className="text-sm sm:text-base text-white/85 leading-[1.78] max-w-[52ch]">
                      {leadIntro}
                    </p>
                  )}

                  {/* Signature Cyan-to-Magenta Pill CTA + Clean Secondary Links */}
                  <div className="pt-2 flex flex-wrap items-center gap-3.5">
                    <a
                      href={profile?.secondaryCtaUrl || '#contact'}
                      onClick={(e) => {
                        onTrackClick('contact_aurora', 'Contact Click (Aurora)');
                        onNavigateSection('contact', e);
                      }}
                      className="min-h-[46px] px-8 py-2.5 rounded-full bg-gradient-to-r from-[#38e8ff] via-[#6366f1] to-[#c026d3] hover:brightness-110 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_28px_-6px_rgba(192,38,211,0.55)]"
                    >
                      <span>{profile?.secondaryCtaText || 'Contact'}</span>
                    </a>

                    <a
                      href={profile?.primaryCtaUrl || '#projects'}
                      onClick={(e) => {
                        onTrackClick('projects_aurora', 'Projects Click (Aurora)');
                        onNavigateSection('projects', e);
                      }}
                      className="min-h-[46px] px-6 py-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] border border-white/20 text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{profile?.primaryCtaText || 'Explore Work'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>

                    {hasResume && profile?.downloadCtaVisible !== false && (
                      <a
                        href={profile?.resumeUrl || '#'}
                        download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                        onClick={(e) =>
                          onDownloadResume(e, 'resume_download_aurora', 'Download CV')
                        }
                        className="min-h-[46px] px-4 py-2.5 rounded-full text-white/80 hover:text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4 text-cyan-300" />
                        <span>Download CV</span>
                      </a>
                    )}
                  </div>

                  {visibleSocialLinks.length > 0 && (
                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      {visibleSocialLinks.map((link) => (
                        <React.Fragment key={link.id}>
                          {renderSocialLink(link)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Anchored Bottom-Right Studio Portrait */}
                <div className="lg:col-span-5 flex items-end justify-center lg:justify-end">
                  <div className="relative w-full max-w-[430px] h-[360px] sm:h-[450px] lg:h-[520px] rounded-t-[180px] overflow-hidden border-t border-x border-white/[0.14] bg-white/[0.04] shadow-[0_-12px_48px_rgba(124,58,237,0.35)]">
                    {portraitSrc && !imgFailed ? (
                      <SkeletonImage
                        src={portraitSrc}
                        alt={displayName}
                        priority
                        referrerPolicy="no-referrer"
                        containerClassName="w-full h-full"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (img.naturalWidth && img.naturalHeight) {
                            setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                          }
                        }}
                        onError={() => setImgFailed(true)}
                        className={`w-full h-full transition-transform duration-500 hover:scale-[1.03] ${
                          isLandscapeImg ? 'object-contain object-bottom p-2' : 'object-cover object-top'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-7xl font-editorial font-bold text-white/30">
                        {initials || 'CM'}
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#242142]/80 via-transparent to-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* REFERENCE LAYOUT E: ORBIT HALO (Pic 5)                           */}
        {/* ================================================================ */}
        {activeLayout === 'orbit-halo' && (
          <>
            <div className="mt-6 sm:mt-8 relative rounded-3xl bg-[#191b28] border border-white/[0.08] overflow-hidden shadow-2xl min-h-[560px] lg:min-h-[620px]">
              {/* Subtle Geometric Dot Grid Texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.07]"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />

              {/* Subtle Dashed Decorative Arcs (Matching Reference Silhouette) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 260 140"
                fill="none"
                className="pointer-events-none absolute bottom-0 left-0 w-52 sm:w-64 text-white/15"
              >
                <path
                  d="M0 70 C40 30, 110 35, 130 85 C160 75, 200 95, 220 140"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 260 140"
                fill="none"
                className="pointer-events-none absolute top-6 right-0 w-52 sm:w-64 text-white/15"
              >
                <path
                  d="M260 40 C210 10, 145 25, 130 75 C95 75, 65 95, 50 135"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              </svg>

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center px-6 sm:px-10 lg:px-14 xl:px-16 py-10 sm:py-14 min-h-[560px] lg:min-h-[620px]">
                {/* Left 6 Cols: Stacked Bold 3-Line Intro + Glowing Coral Pill CTA + Follow Me */}
                <div className="lg:col-span-6 flex flex-col justify-center gap-6">
                  <div className="space-y-1.5">
                    <p className="text-3xl sm:text-5xl font-editorial font-extrabold text-white tracking-[-0.025em] leading-[1.08]">
                      Hello,
                    </p>
                    <p className="text-3xl sm:text-5xl font-editorial font-extrabold text-[#f9532d] tracking-[-0.025em] leading-[1.08]">
                      I&rsquo;m {displayName}
                    </p>
                    <h1 className="text-3xl sm:text-5xl font-editorial font-extrabold text-white tracking-[-0.025em] leading-[1.1] text-balance pt-0.5">
                      {roleTitle}
                    </h1>
                  </div>

                  {leadIntro && (
                    <p className="text-sm sm:text-[15px] text-slate-300/90 leading-[1.72] max-w-[46ch]">
                      {leadIntro}
                    </p>
                  )}

                  {/* Signature Glowing Coral Pill CTA + Circular Outlined Arrow Button */}
                  <div className="pt-2 flex flex-wrap items-center gap-3.5">
                    <a
                      href={profile?.primaryCtaUrl || '#projects'}
                      onClick={(e) => {
                        onTrackClick('discover_orbit', 'Discover More Click (Orbit)');
                        onNavigateSection('projects', e);
                      }}
                      className="min-h-[48px] px-8 py-3 rounded-full bg-[#f9532d] hover:bg-[#ff6642] text-white font-semibold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_32px_rgba(249,83,45,0.48)]"
                    >
                      <span>{profile?.primaryCtaText || 'Discover More'}</span>
                    </a>

                    <a
                      href={hasResume ? profile?.resumeUrl || '#' : '#contact'}
                      target={hasResume ? '_blank' : undefined}
                      rel={hasResume ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        if (hasResume) {
                          onViewResume(e, 'resume_orbit', 'View Resume (Orbit)');
                        } else {
                          onTrackClick('contact_orbit', 'Contact Arrow Click (Orbit)');
                          onNavigateSection('contact', e);
                        }
                      }}
                      aria-label={hasResume ? 'View Resume' : 'Get in Touch'}
                      title={hasResume ? 'View Resume' : 'Get in Touch'}
                      className="w-12 h-12 rounded-full border border-[#f9532d] text-[#f9532d] hover:bg-[#f9532d] hover:text-white inline-flex items-center justify-center transition-colors duration-200 cursor-pointer shrink-0"
                    >
                      <ArrowUpRight className="w-5 h-5" />
                    </a>

                    {hasResume && profile?.downloadCtaVisible !== false && (
                      <a
                        href={profile?.resumeUrl || '#'}
                        download={activeResume?.fileName || 'Chandru_Mohan_Resume.pdf'}
                        onClick={(e) =>
                          onDownloadResume(e, 'resume_download_orbit', 'Download CV')
                        }
                        className="min-h-[44px] px-4 py-2 rounded-full text-slate-300 hover:text-[#f9532d] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download CV</span>
                      </a>
                    )}
                  </div>

                  {/* Follow Me Social Bar */}
                  {visibleSocialLinks.length > 0 && (
                    <div className="pt-3 flex flex-wrap items-center gap-3.5">
                      <span className="text-xs sm:text-sm font-medium text-slate-400">
                        Follow me:
                      </span>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {visibleSocialLinks.map((link) => (
                          <React.Fragment key={link.id}>
                            {renderSocialLink(link)}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right 6 Cols: Concentric Orange Orbit Ring + Circular Portrait + 3 Floating Frosted KPI Cards */}
                <div className="lg:col-span-6 flex items-center justify-center py-6 sm:py-8">
                  <div className="relative w-[300px] h-[300px] sm:w-[410px] sm:h-[410px] xl:w-[450px] xl:h-[450px] flex items-center justify-center">
                    {/* Outer Crisp Orange Orbit Ring */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full border border-[#f9532d]/85"
                    />
                    {/* Middle Warm Translucent Halo Ring */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-5 sm:inset-7 rounded-full bg-[#f9532d]/22"
                    />
                    {/* Inner Vibrant Solid Orange Core + Portrait */}
                    <div className="relative w-[225px] h-[225px] sm:w-[310px] sm:h-[310px] xl:w-[345px] xl:h-[345px] rounded-full overflow-hidden bg-gradient-to-br from-[#ff6a2b] via-[#f9532d] to-[#d93814] shadow-[0_24px_60px_-15px_rgba(249,83,45,0.5)]">
                      {portraitSrc && !imgFailed ? (
                        <SkeletonImage
                          src={portraitSrc}
                          alt={displayName}
                          priority
                          referrerPolicy="no-referrer"
                          containerClassName="w-full h-full"
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            if (img.naturalWidth && img.naturalHeight) {
                              setIsLandscapeImg(img.naturalWidth / img.naturalHeight > 1.28);
                            }
                          }}
                          onError={() => setImgFailed(true)}
                          className={`w-full h-full transition-transform duration-500 hover:scale-[1.03] ${
                            isLandscapeImg ? 'object-cover object-center' : 'object-cover object-top'
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl font-editorial font-extrabold text-white">
                          {initials || 'CM'}
                        </div>
                      )}
                    </div>

                    {/* Floating Glass KPI Card 1 (Mid-Left) */}
                    {spotlightTriMetrics[2] && (
                      <div className="absolute -left-2 sm:-left-6 top-[44%] -translate-y-1/2 z-20 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-white/85 backdrop-blur-md border border-white/60 shadow-xl text-center min-w-[106px] sm:min-w-[126px]">
                        <p className="text-lg sm:text-2xl font-editorial font-extrabold text-slate-950 tabular-nums leading-none">
                          {spotlightTriMetrics[2].figure}
                        </p>
                        <p className="mt-1 text-[10px] sm:text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                          {spotlightTriMetrics[2].label}
                        </p>
                      </div>
                    )}

                    {/* Floating Glass KPI Card 2 (Top-Right) */}
                    {spotlightTriMetrics[1] && (
                      <div className="absolute -right-2 sm:-right-4 top-[14%] z-20 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-white/85 backdrop-blur-md border border-white/60 shadow-xl text-center min-w-[106px] sm:min-w-[126px]">
                        <p className="text-lg sm:text-2xl font-editorial font-extrabold text-slate-950 tabular-nums leading-none">
                          {spotlightTriMetrics[1].figure}
                        </p>
                        <p className="mt-1 text-[10px] sm:text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                          {spotlightTriMetrics[1].label}
                        </p>
                      </div>
                    )}

                    {/* Floating Glass KPI Card 3 (Bottom-Right with 5-Star Rating) */}
                    <div className="absolute -right-2 sm:-right-5 bottom-[8%] z-20 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-white/85 backdrop-blur-md border border-white/60 shadow-xl text-center min-w-[122px] sm:min-w-[144px]">
                      <div
                        className="flex items-center justify-center gap-0.5 mb-1"
                        aria-hidden="true"
                      >
                        {[0, 1, 2, 3, 4].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className="w-3 h-3 fill-indigo-500 text-indigo-500"
                          />
                        ))}
                      </div>
                      <p className="text-base sm:text-xl font-editorial font-extrabold text-slate-950 tabular-nums leading-none">
                        {yearsExpBadge}
                      </p>
                      <p className="mt-0.5 text-[10px] sm:text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                        of experience
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Quiet Optional Full Biography & Core Domains Drawer for the Focused Hero Layouts */}
        {(activeLayout === 'half-arc-portrait' ||
          activeLayout === 'orbital-editorial' ||
          activeLayout === 'studio-obsidian' ||
          activeLayout === 'monochrome-spotlight' ||
          activeLayout === 'midnight-cyan' ||
          activeLayout === 'aurora-violet' ||
          activeLayout === 'orbit-halo') && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={() => setShowExpandedBio((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <span>
                  {showExpandedBio
                    ? 'Hide full biography & core domains'
                    : 'Read full biography, mission & core engineering domains'}
                </span>
                {showExpandedBio ? (
                  <ChevronUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-emerald-400" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="text-xs font-mono text-slate-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied {emailAddress}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{emailAddress}</span>
                  </>
                )}
              </button>
            </div>

            {showExpandedBio && (
              <div className="pb-2">
                {renderFlagshipAboutBento()}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* LAYOUT 1: BENTO FLAGSHIP                                         */}
        {/* ================================================================ */}
        {activeLayout === 'bento-flagship' && (
          <>
            <div className="pt-8 sm:pt-10 lg:pt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-14 items-stretch">
              {/* Left 7 Cols: Monumental Editorial Identity + Concise Hook + Action Bar */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-8 py-1">
                <div className="space-y-6">
                  {/* Rotating Architectural Role Line (Unboxed, Zero Pills) */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-mono">
                    <span className="text-emerald-400 font-semibold">
                      {profile?.professionalLabel || roleTitle}
                    </span>
                    {rolePhrases.length > 1 && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          /
                        </span>
                        <span
                          key={rolePhrases[roleCycleIdx]}
                          className="text-slate-300 transition-opacity duration-300"
                        >
                          {rolePhrases[roleCycleIdx]}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Commanding Display Name + Value Proposition */}
                  <div className="space-y-4">
                    <h1 className="text-5xl sm:text-6xl lg:text-[66px] xl:text-[74px] font-editorial font-extrabold tracking-[-0.03em] text-white leading-[1.02] text-balance">
                      {displayName}
                    </h1>
                    {subtitleLine && (
                      <p className="text-xl sm:text-2xl lg:text-[26px] font-editorial font-medium text-slate-200 leading-[1.28] max-w-2xl text-balance">
                        {subtitleLine}
                      </p>
                    )}
                  </div>

                  {/* Crisp Above-the-Fold Value Narrative (Full Story lives cleanly in Bento below) */}
                  {leadIntro && (
                    <p className="text-[15px] sm:text-base lg:text-[17px] text-slate-300/95 leading-[1.72] max-w-[60ch]">
                      {leadIntro}
                    </p>
                  )}
                </div>

                {/* Primary & Secondary Actions + Social Coordinates */}
                <div className="space-y-6 pt-2">
                  {renderActionRow()}

                  {visibleSocialLinks.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.06]">
                      <span className="text-[11px] font-mono text-slate-500 mr-1">
                        Connect
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {visibleSocialLinks.map((link) => (
                          <React.Fragment key={link.id}>
                            {renderSocialLink(link)}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right 5 Cols: Precision Studio Portrait Frame */}
              <div className="lg:col-span-5 flex flex-col">
                {renderPortraitFrame()}
              </div>
            </div>

            {/* Full-Width 4-Column Quantitative Proof Strip */}
            {renderProofStrip()}

            {/* Editorial About Bento (Story/Mission Tabs + Profile Ledger + Numbered Domains) */}
            {renderFlagshipAboutBento()}

            {/* Subtle Architectural Marquee Divider */}
            {renderMarqueeDivider()}
          </>
        )}

        {/* ================================================================ */}
        {/* LAYOUT 2: EDITORIAL MONOGRAPH (Magazine Broadsheet Opener)       */}
        {/* ================================================================ */}
        {activeLayout === 'editorial-monograph' && (
          <>
            <div className="pt-10 sm:pt-12 space-y-10">
              {/* Full-Width Magazine Masthead */}
              <div className="space-y-5 max-w-5xl">
                <p className="text-xs sm:text-sm font-mono text-emerald-400">
                  {profile?.professionalLabel || roleTitle}
                  {profile?.currentCompany ? ` · ${profile.currentCompany}` : ''}
                </p>
                <h1 className="text-5xl sm:text-7xl lg:text-[84px] font-editorial font-extrabold tracking-[-0.035em] text-white leading-[0.98] text-balance">
                  {displayName}
                </h1>
                {subtitleLine && (
                  <p className="text-xl sm:text-2xl lg:text-3xl font-editorial font-medium text-slate-300 leading-snug max-w-3xl text-balance">
                    {subtitleLine}
                  </p>
                )}
              </div>

              {/* Asymmetric Magazine Spread (Left: Editorial Columns | Right: Tall Portrait) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch pt-6 border-t border-white/[0.08]">
                <div className="lg:col-span-7 flex flex-col justify-between gap-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 text-[15px] leading-[1.75]">
                    <div className="space-y-4">
                      <p className="text-slate-100 font-medium">{leadIntro}</p>
                      {fullBiography && fullBiography.trim() !== leadIntro.trim() && (
                        <p className="text-slate-400 whitespace-pre-line">
                          {fullBiography}
                        </p>
                      )}
                    </div>
                    <div className="space-y-4">
                      {secondaryBio && (
                        <p className="text-slate-400 whitespace-pre-line">
                          {secondaryBio}
                        </p>
                      )}
                      <div className="pt-4 border-t border-white/[0.07] space-y-2">
                        <h2 className="text-xs font-mono text-emerald-400">
                          Focus &amp; Mission
                        </h2>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {missionCopy}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-5 pt-4 border-t border-white/[0.07]">
                    {renderActionRow()}
                    {visibleSocialLinks.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        {visibleSocialLinks.map((link) => (
                          <React.Fragment key={link.id}>
                            {renderSocialLink(link)}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col">
                  {renderPortraitFrame('min-h-[380px] sm:min-h-[460px] lg:min-h-[520px]')}
                </div>
              </div>
            </div>

            {renderProofStrip()}
            {renderMarqueeDivider()}
          </>
        )}

        {/* ================================================================ */}
        {/* LAYOUT 3: STUDIO STAGE (Portrait-First Left Stage + Kinetic Bio) */}
        {/* ================================================================ */}
        {activeLayout === 'cinematic-split' && (
          <>
            <div className="pt-8 sm:pt-10 lg:pt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              {/* Left 5 Cols: Portrait Studio Showcase */}
              <div className="lg:col-span-5 flex flex-col">
                {renderPortraitFrame('min-h-[380px] sm:min-h-[460px] lg:min-h-[540px]')}
              </div>

              {/* Right 7 Cols: Identity, Kinetic Specialty Switcher & Scannable Dossier */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-8 py-1">
                <div className="space-y-6">
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-emerald-400">
                      {profile?.professionalLabel || roleTitle} ·{' '}
                      {rolePhrases[roleCycleIdx]}
                    </p>
                    <h1 className="text-5xl sm:text-6xl lg:text-[66px] font-editorial font-extrabold tracking-[-0.03em] text-white leading-[1.02] text-balance">
                      {displayName}
                    </h1>
                    {subtitleLine && (
                      <p className="text-lg sm:text-2xl font-editorial font-medium text-slate-200 leading-snug max-w-2xl text-balance">
                        {subtitleLine}
                      </p>
                    )}
                  </div>

                  {leadIntro && (
                    <p className="text-[15px] sm:text-base text-slate-300 leading-[1.72] max-w-[62ch]">
                      {leadIntro}
                    </p>
                  )}

                  {/* Hairline Specialties List */}
                  <div className="pt-5 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                    {specialtyItems.slice(0, 6).map((item: string, idx: number) => (
                      <button
                        key={`${item}-${idx}`}
                        type="button"
                        onClick={(e) => onNavigateSection('skills', e)}
                        className="flex items-baseline gap-2.5 text-left text-sm text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-mono text-emerald-400/80 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="truncate">{item}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-5 pt-4 border-t border-white/[0.07]">
                  {renderActionRow()}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {visibleSocialLinks.map((link) => (
                        <React.Fragment key={link.id}>
                          {renderSocialLink(link)}
                        </React.Fragment>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="text-xs font-mono text-slate-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">
                            Copied {emailAddress}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{emailAddress}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {renderProofStrip()}
            {renderMarqueeDivider()}
          </>
        )}

        {/* ================================================================ */}
        {/* LAYOUT 4: EXECUTIVE MINIMAL (Linear / Staff Engineer Brief)      */}
        {/* ================================================================ */}
        {activeLayout === 'minimal-executive' && (
          <>
            <div className="pt-10 sm:pt-14 max-w-5xl space-y-8">
              {/* Inline Portrait + Identity Lockup */}
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-white/[0.12] bg-[#090f1d] shrink-0">
                  {portraitSrc && !imgFailed ? (
                    <SkeletonImage
                      src={portraitSrc}
                      alt={displayName}
                      priority
                      referrerPolicy="no-referrer"
                      containerClassName="w-full h-full"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-editorial font-bold text-xl text-slate-200">
                      {initials || 'CM'}
                    </div>
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-mono text-emerald-400">
                    {profile?.currentPosition || roleTitle}
                    {profile?.currentCompany
                      ? ` · ${profile.currentCompany}`
                      : ''}
                  </p>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-editorial font-extrabold tracking-[-0.03em] text-white leading-[1.03]">
                    {displayName}
                  </h1>
                </div>
              </div>

              {subtitleLine && (
                <p className="text-xl sm:text-2xl font-editorial font-medium text-slate-200 leading-snug max-w-3xl text-balance">
                  {subtitleLine}
                </p>
              )}

              {leadIntro && (
                <p className="text-base sm:text-lg text-slate-300 leading-[1.75] max-w-[66ch]">
                  {leadIntro}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-6 pt-2">
                {renderActionRow()}
                {visibleSocialLinks.length > 0 && (
                  <div className="flex items-center gap-2">
                    {visibleSocialLinks.map((link) => (
                      <React.Fragment key={link.id}>
                        {renderSocialLink(link)}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {renderProofStrip()}
            {renderFlagshipAboutBento()}
          </>
        )}

        {/* Editorial About & Engineering Profile Summary (Semantic Entity Authority) */}
        <article
          aria-label="About Chandru (Chandru M / Chandru Mohan)"
          className="mt-8 sm:mt-10 rounded-2xl bg-[#090e1a]/90 border border-white/[0.08] px-6 sm:px-8 py-6 sm:py-7 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              About Chandru — Full-Stack, MERN &amp; AI Software Engineer
            </h2>
            <span className="text-[11px] font-mono text-emerald-400">
              Tirupattur &amp; Tiruchirappalli, Tamil Nadu, India
            </span>
          </div>
          <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
            <strong className="text-white font-semibold">Chandru (Chandru M / Chandru Mohan)</strong> is a Full-Stack, MERN &amp; AI Software Engineer pursuing B.E. Computer Science and Engineering at{' '}
            <strong className="text-slate-100 font-medium">SRM TRP Engineering College</strong> in Tiruchirappalli, Tamil Nadu (Batch of 2027), holding a Google Cloud AI Certification and an Honours Diploma in Computer Applications (HDCA). His engineering foundation spans core programming and computer science (C, C++, Java, Python, Data Structures and Algorithms, OOP, Operating Systems, DBMS, and Computer Networks), enterprise and MERN full-stack engineering (Spring Boot, Hibernate/JPA, Maven, MongoDB, Express.js, React.js, Node.js, FastAPI, Tailwind CSS, REST APIs, GraphQL, PostgreSQL, and MySQL), cloud, DevOps, and automated testing (Google Cloud, Docker, CI/CD, Git, GitHub, Playwright, JUnit, and Jest), and applied AI systems (Large Language Models, RAG pipelines, Agentic AI, Model Context Protocol (MCP), Explainable AI with SHAP, and OCR) built across flagship projects including{' '}
            <span className="text-slate-100 font-medium">CodeTrack</span>,{' '}
            <span className="text-slate-100 font-medium">PhishShield</span>,{' '}
            <span className="text-slate-100 font-medium">OrderFlow Sentinel</span>,{' '}
            <span className="text-slate-100 font-medium">Career-Ops</span>, and the{' '}
            <span className="text-slate-100 font-medium">e-Governance Portal</span>.
          </p>
        </article>
      </div>
    </section>
  );
};

export default AboutHeroSection;
