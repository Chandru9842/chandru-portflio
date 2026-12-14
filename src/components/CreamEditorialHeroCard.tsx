import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CodingProfileItem, SocialLinkItem } from '../data/cmsMockData';
import {
  HeroBottomLinkItem,
  HeroCtaButtonItem,
  renderHeroActionIcon,
  resolveHeroSectionConfig,
} from '../utils/heroConfig';
import {
  HeroOrbitalLinkItem,
  ORBITAL_PRESET_OPTIONS,
  buildEqualSpacedOrbitSlots,
  renderOrbitalBadgeGlyph,
} from '../utils/heroOrbitalLinks';
import { usePortraitCutout } from '../utils/portraitCutout';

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

const CreamOrbitalBadgeAnchor: React.FC<{
  node: HeroOrbitalLinkItem;
  sizeClass: string;
  isAdminPreview: boolean;
  isDarkSlate?: boolean;
  onTrackClick?: (key: string, label: string) => void;
  onNavigateSection?: (sectionId: string, e?: React.MouseEvent<any>) => void;
}> = ({
  node,
  sizeClass,
  isAdminPreview,
  isDarkSlate = false,
  onTrackClick,
  onNavigateSection,
}) => {
  const [active, setActive] = useState(false);
  const href = (node.url || '#').trim();
  const isInternal = href.startsWith('#') && href.length > 1;
  const isMailOrTel = href.startsWith('mailto:') || href.startsWith('tel:');

  const presetAccent = ORBITAL_PRESET_OPTIONS.find(
    (opt) => opt.key === node.presetIcon
  )?.defaultColor;
  const rawAccent = (node.accentColor || '').trim();
  const accent =
    rawAccent && rawAccent.toLowerCase() !== '#18181b'
      ? rawAccent
      : presetAccent || '#0a66c2';

  const isImageIcon = node.iconType === 'image' && !!node.iconImageUrl;
  const lightAccent = isLightHexColor(accent);

  const activeStyle: React.CSSProperties | undefined = active
    ? isImageIcon
      ? {
          borderColor: accent,
          boxShadow: `0 0 24px ${accent}75`,
          transform: 'scale(1.1)',
        }
      : {
          borderColor: lightAccent && !isDarkSlate ? '#18181B' : accent,
          backgroundColor: accent,
          color: lightAccent ? '#141722' : '#ffffff',
          boxShadow:
            lightAccent && !isDarkSlate
              ? '0 10px 26px rgba(24,24,27,0.28)'
              : `0 0 24px ${accent}78`,
          transform: 'scale(1.1)',
        }
    : undefined;

  return (
    <a
      href={href}
      target={isInternal || isMailOrTel || isAdminPreview ? undefined : '_blank'}
      rel={isInternal || isMailOrTel ? undefined : 'noopener noreferrer'}
      aria-label={node.label}
      title={node.label}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onPointerDown={() => setActive(true)}
      onPointerUp={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      onPointerLeave={() => setActive(false)}
      onClick={(e) => {
        if (isAdminPreview) {
          e.preventDefault();
          return;
        }
        onTrackClick?.(
          `hero_orbit_${node.presetIcon || node.iconType}`,
          `Hero Orbital ${node.label}`
        );
        if (isInternal && onNavigateSection) {
          onNavigateSection(href.slice(1), e);
        }
      }}
      data-compact-btn="true"
      style={activeStyle}
      className={`group/orb relative ${sizeClass} rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
        isDarkSlate
          ? 'bg-[#222533] border border-white/50 text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
          : 'bg-[#18181B] border border-[#18181B] text-white shadow-[0_10px_24px_rgba(24,24,27,0.24)] ring-2 ring-[#F8F6F0]'
      }`}
    >
      <span className="inline-flex items-center justify-center">
        {renderOrbitalBadgeGlyph(node)}
      </span>
      <span
        className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded text-[10px] font-mono text-white whitespace-nowrap opacity-0 group-hover/orb:opacity-100 transition-opacity duration-150 shadow-md ${
          isDarkSlate ? 'bg-[#141722] border border-white/15' : 'bg-[#18181B]'
        }`}
      >
        {node.label}
      </span>
    </a>
  );
};

interface OrbitalBadgeRingProps {
  slots: HeroOrbitalLinkItem[];
  isCompactMobile: boolean;
  orbitDurationSec: number;
  activeClipStyle: React.CSSProperties;
  ringContainerPositionClass: string;
  badgeSizeClass: string;
  isAdminPreview: boolean;
  isDarkSlate: boolean;
  isActiveViewport: boolean;
  onTrackClick?: (key: string, label: string) => void;
  onNavigateSection?: (sectionId: string, e?: React.MouseEvent<any>) => void;
}

const OrbitalBadgeRing: React.FC<OrbitalBadgeRingProps> = ({
  slots,
  isCompactMobile,
  orbitDurationSec,
  activeClipStyle,
  ringContainerPositionClass,
  badgeSizeClass,
  isAdminPreview,
  isDarkSlate,
  isActiveViewport,
  onTrackClick,
  onNavigateSection,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const counterRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (!isActiveViewport || slots.length === 0) return;
    const ringEl = ringRef.current;
    if (!ringEl) return;

    let rafId = 0;
    let isVisible = true;
    let lastTime = performance.now();
    let angleDeg = 0;
    const degPerMs = 360 / Math.max(1000, orbitDurationSec * 1000);

    const applyAngle = (deg: number) => {
      const normalized = deg % 360;
      const cw = `translate3d(0, 0, 0) rotate(${normalized.toFixed(3)}deg)`;
      const ccw = `translate3d(0, 0, 0) rotate(${(-normalized).toFixed(3)}deg)`;
      ringEl.style.transform = cw;
      const nodes = counterRefs.current;
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (el) el.style.transform = ccw;
      }
    };

    const tick = (now: number) => {
      if (!isVisible || document.hidden) {
        lastTime = now;
        rafId = 0;
        return;
      }
      const dt = Math.min(now - lastTime, 100);
      lastTime = now;
      angleDeg = (angleDeg + dt * degPerMs) % 360;
      applyAngle(angleDeg);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId === 0 && isVisible && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    let observer: IntersectionObserver | null = null;
    const observeTarget = stageRef.current?.parentElement || stageRef.current;
    if (typeof IntersectionObserver !== 'undefined' && observeTarget) {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          if (isVisible) {
            start();
          } else {
            stop();
          }
        },
        { rootMargin: '120px' }
      );
      observer.observe(observeTarget);
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    start();

    return () => {
      stop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isActiveViewport, orbitDurationSec, slots.length]);

  const startOffsetDeg = isCompactMobile ? -150 : -54;

  return (
    <div
      ref={stageRef}
      role="group"
      style={activeClipStyle}
      aria-label="Orbital profile links"
      className={`pointer-events-none absolute z-30 ${ringContainerPositionClass}`}
    >
      <div
        ref={ringRef}
        className="absolute inset-[8.5%] rounded-full"
        style={{
          transformOrigin: 'center center',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'translate3d(0, 0, 0) rotate(0deg)',
        }}
      >
        {slots.map((node, idx) => {
          const slotAngleDeg = (idx * 360) / slots.length + startOffsetDeg;
          const rad = (slotAngleDeg * Math.PI) / 180;
          const leftPct = 50 + 50 * Math.cos(rad);
          const topPct = 50 + 50 * Math.sin(rad);

          return (
            <div
              key={`${isCompactMobile ? 'm' : 'd'}-halfarc-${node.id}-${idx}`}
              className="pointer-events-auto absolute"
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: 'translate3d(-50%, -50%, 0)',
              }}
            >
              <div
                ref={(el) => {
                  counterRefs.current[idx] = el;
                }}
                style={{
                  transformOrigin: 'center center',
                  willChange: 'transform',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'translate3d(0, 0, 0) rotate(0deg)',
                }}
              >
                <CreamOrbitalBadgeAnchor
                  node={node}
                  sizeClass={badgeSizeClass}
                  isAdminPreview={isAdminPreview}
                  isDarkSlate={isDarkSlate}
                  onTrackClick={onTrackClick}
                  onNavigateSection={onNavigateSection}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface CreamEditorialHeroCardProps {
  profile: any;
  activeResume?: any;
  socialLinks?: SocialLinkItem[];
  codingProfiles?: CodingProfileItem[];
  isValidResumeUrl?: (url?: string) => boolean;
  onNavigateSection?: (sectionId: string, e?: React.MouseEvent<any>) => void;
  onViewResume?: (
    e: React.MouseEvent<HTMLAnchorElement>,
    trackKey: string,
    label: string
  ) => void;
  onDownloadResume?: (
    e: React.MouseEvent<HTMLAnchorElement>,
    trackKey: string,
    label: string
  ) => void;
  onTrackClick?: (key: string, label: string) => void;
  /**
   * 'auto' renders responsive mobile (< md) + desktop (>= md) layout for the live site.
   * 'desktop' or 'mobile' locks layout inside the Admin Live Preview widget.
   */
  previewMode?: 'auto' | 'desktop' | 'mobile';
  isAdminPreview?: boolean;
  /**
   * 'cream' renders the warm cream editorial hero; 'dark-slate' renders the classic dark half-arc hero (Pic 1).
   */
  themeVariant?: 'cream' | 'dark-slate';
}

const CreamEditorialHeroCard: React.FC<CreamEditorialHeroCardProps> = ({
  profile,
  activeResume,
  socialLinks = [],
  codingProfiles = [],
  isValidResumeUrl,
  onNavigateSection,
  onViewResume,
  onDownloadResume,
  onTrackClick,
  previewMode = 'auto',
  isAdminPreview = false,
  themeVariant = 'cream',
}) => {
  const isDarkSlate = themeVariant === 'dark-slate';
  const uid = useId().replace(/:/g, '');
  const config = useMemo(
    () => resolveHeroSectionConfig(profile, socialLinks, codingProfiles),
    [profile, socialLinks, codingProfiles]
  );

  const rawPortrait = (config.heroPortraitUrl || '').trim();
  const isLocalCutout =
    rawPortrait === '/assets/aistudio/chandru_portrait_cutout.png' ||
    rawPortrait === '/assets/aistudio/chandru_portrait_cutout.webp';
  const baseDesktopPortraitSrc = isLocalCutout
    ? '/assets/aistudio/chandru_portrait_cutout.webp'
    : rawPortrait;
  const baseMobilePortraitSrc = isLocalCutout
    ? '/assets/aistudio/chandru_portrait_cutout_sm.webp'
    : rawPortrait;
  const portraitSrcSet = isLocalCutout
    ? '/assets/aistudio/chandru_portrait_cutout_sm.webp 400w, /assets/aistudio/chandru_portrait_cutout.webp 560w'
    : undefined;

  // Automatically remove uniform studio backgrounds on uploaded portraits so the warm peach circle & rings shine through
  const processedPortrait = usePortraitCutout(baseDesktopPortraitSrc);
  const desktopPortraitSrc = isLocalCutout ? baseDesktopPortraitSrc : processedPortrait.src;
  const mobilePortraitSrc = isLocalCutout ? baseMobilePortraitSrc : processedPortrait.src;
  const isCutoutPortrait = isLocalCutout || processedPortrait.hasTransparency;

  const [imgFailed, setImgFailed] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 767px)').matches
      : false
  );

  useEffect(() => {
    setImgFailed(false);
  }, [rawPortrait]);

  useEffect(() => {
    if (
      previewMode !== 'auto' ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mql = window.matchMedia('(max-width: 767px)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setIsMobileViewport(event.matches);
    };
    setIsMobileViewport(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleMediaChange);
      return () => mql.removeEventListener('change', handleMediaChange);
    }
    mql.addListener(handleMediaChange);
    return () => mql.removeListener(handleMediaChange);
  }, [previewMode]);

  const activeCtaButtons = useMemo(
    () => config.heroCtaButtons.filter((b) => b.isVisible !== false && b.label.trim() !== ''),
    [config.heroCtaButtons]
  );

  const activeBottomLinks = useMemo(
    () => config.heroBottomLinks.filter((b) => b.isVisible !== false && b.label.trim() !== ''),
    [config.heroBottomLinks]
  );

  const activeSocialLinks = useMemo(
    () =>
      config.heroSocialLinks.filter(
        (item) => item && item.isVisible !== false && (item.label?.trim() || item.url?.trim())
      ),
    [config.heroSocialLinks]
  );

  // Balanced 8-slot angular spacing (45° apart for 4 links) prevents duplicate badges on the visible right arc
  const halfArcOrbitSlots = useMemo(
    () => buildEqualSpacedOrbitSlots(activeSocialLinks, 8),
    [activeSocialLinks]
  );
  const desktopOrbitDurationSec = Math.max(36, halfArcOrbitSlots.length * 4.5);
  const mobileOrbitDurationSec = Math.max(22, halfArcOrbitSlots.length * 2.5);

  const initials = useMemo(() => {
    const src = (config.heroName || 'CM').trim();
    return (
      src
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'CM'
    );
  }, [config.heroName]);

  const hasValidResume = isValidResumeUrl ? isValidResumeUrl(profile?.resumeUrl) : true;
  const rawResumeUrl = (profile?.resumeUrl && profile.resumeUrl.trim()) || '';
  const resumeHref =
    rawResumeUrl && !rawResumeUrl.startsWith('firestore://')
      ? rawResumeUrl
      : '#resume';
  const resumeFileName =
    (typeof profile?.resumeFileName === 'string' && profile.resumeFileName.trim()) ||
    activeResume?.fileName ||
    'Chandru_Mohan_Resume.pdf';

  const handleActionClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: HeroCtaButtonItem | HeroBottomLinkItem,
    trackPrefix: string
  ) => {
    if (isAdminPreview) {
      e.preventDefault();
      return;
    }

    const url = (item.url || '').trim();
    const actionType = item.actionType;

    if (actionType === 'resume-download') {
      if (onDownloadResume && hasValidResume) {
        onDownloadResume(e, `${trackPrefix}_${item.id}`, item.label);
      }
      return;
    }

    if (actionType === 'resume-view') {
      if (onViewResume && hasValidResume) {
        onViewResume(e, `${trackPrefix}_${item.id}`, item.label);
      }
      return;
    }

    onTrackClick?.(`${trackPrefix}_${item.id}`, item.label);

    if (actionType === 'anchor' || (url.startsWith('#') && url.length > 1)) {
      const targetId = url.replace(/^#/, '');
      if (targetId && onNavigateSection) {
        onNavigateSection(targetId, e);
      }
    }
  };

  const resolveActionHref = (item: HeroCtaButtonItem | HeroBottomLinkItem): string => {
    if (item.actionType === 'resume-download' || item.actionType === 'resume-view') {
      // Always prefer the live Firestore-synced profile.resumeUrl over stale CTA defaults
      return resumeHref && resumeHref !== '#' ? resumeHref : item.url || '/api/resume/download';
    }
    return item.url || '#';
  };

  const isExternalUrl = (url: string) => /^https?:\/\//i.test(url.trim());

  const renderCtaButton = (btn: HeroCtaButtonItem, compact = false) => {
    const href = resolveActionHref(btn);
    const external = btn.actionType === 'link' && isExternalUrl(href);
    const isSolid = btn.style === 'solid-dark';

    return (
      <a
        key={btn.id}
        href={href}
        download={btn.actionType === 'resume-download' ? resumeFileName : undefined}
        target={external || btn.actionType === 'resume-view' ? '_blank' : undefined}
        rel={
          external || btn.actionType === 'resume-view'
            ? 'noopener noreferrer'
            : undefined
        }
        onClick={(e) => handleActionClick(e, btn, 'hero_cta')}
        className={`btn-unstyled inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'min-h-[42px] px-5 py-2.5 text-[13px]'
            : 'min-h-[48px] px-7 py-3 text-[14px]'
        } ${
          isDarkSlate
            ? isSolid
              ? 'bg-[#2a2d3d]/90 hover:bg-[#363b4f] text-white border border-white/25 shadow-[0_10px_24px_rgba(0,0,0,0.3)]'
              : 'bg-transparent hover:bg-white/[0.08] text-white border border-white/25 hover:border-white/45'
            : isSolid
              ? 'bg-[#18181B] hover:bg-[#2A2A30] text-white border border-[#18181B] shadow-[0_10px_24px_rgba(24,24,27,0.18)]'
              : 'bg-transparent hover:bg-[#18181B] text-[#18181B] hover:text-white border border-[#18181B]/75 hover:border-[#18181B]'
        }`}
      >
        <span>{btn.label}</span>
        {btn.icon && btn.icon !== 'none' && renderHeroActionIcon(btn.icon, 'w-4 h-4')}
      </a>
    );
  };

  const renderBottomLink = (lnk: HeroBottomLinkItem, compact = false) => {
    const href = resolveActionHref(lnk);
    const external = lnk.actionType === 'link' && isExternalUrl(href);

    if (lnk.variant === 'play-circle') {
      return (
        <a
          key={lnk.id}
          href={href}
          download={lnk.actionType === 'resume-download' ? resumeFileName : undefined}
          target={external || lnk.actionType === 'resume-view' ? '_blank' : undefined}
          rel={
            external || lnk.actionType === 'resume-view'
              ? 'noopener noreferrer'
              : undefined
          }
          onClick={(e) => handleActionClick(e, lnk, 'hero_bottom')}
          className="btn-unstyled group inline-flex items-center gap-3 text-left transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span
            className={`${
              compact ? 'w-[44px] h-[44px]' : 'w-[54px] h-[54px]'
            } rounded-full border flex items-center justify-center transition-colors shrink-0 ${
              isDarkSlate
                ? 'border-white/20 group-hover:border-white/45'
                : 'border-[#D8CBBF] group-hover:border-[#18181B]/50'
            }`}
          >
            <span
              className={`${
                compact ? 'w-[32px] h-[32px]' : 'w-[40px] h-[40px]'
              } rounded-full border flex items-center justify-center transition-all duration-200 ${
                isDarkSlate
                  ? 'bg-white/[0.04] group-hover:bg-white text-white group-hover:text-[#191c28] border-white/45'
                  : 'bg-[#F8F6F0] group-hover:bg-[#18181B] text-[#18181B] group-hover:text-white border-[#18181B]/70'
              }`}
            >
              {renderHeroActionIcon(lnk.icon || 'play', 'w-3.5 h-3.5')}
            </span>
          </span>
          <span
            className={`${
              compact ? 'text-[13px]' : 'text-[14px]'
            } font-bold transition-colors ${
              isDarkSlate
                ? 'text-white group-hover:text-emerald-300'
                : 'text-[#18181B] group-hover:text-[#000000]'
            }`}
          >
            {lnk.label}
          </span>
        </a>
      );
    }

    return (
      <a
        key={lnk.id}
        href={href}
        download={lnk.actionType === 'resume-download' ? resumeFileName : undefined}
        target={external || lnk.actionType === 'resume-view' ? '_blank' : undefined}
        rel={
          external || lnk.actionType === 'resume-view'
            ? 'noopener noreferrer'
            : undefined
        }
        onClick={(e) => handleActionClick(e, lnk, 'hero_bottom')}
        className={`btn-unstyled inline-flex items-center gap-2 ${
          compact ? 'text-[13px]' : 'text-[14px]'
        } font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isDarkSlate
            ? 'text-slate-300 hover:text-white'
            : 'text-[#6B665F] hover:text-[#18181B]'
        }`}
      >
        {lnk.icon && lnk.icon !== 'none' && renderHeroActionIcon(lnk.icon, 'w-4 h-4')}
        <span>{lnk.label}</span>
      </a>
    );
  };

  // Portrait framing controls: keep transparent/studio cutouts crisp & anchored flush at bottom (exact Pic-1 clarity)
  const hasCustomOffset =
    config.heroPortraitPositionX !== 50 ||
    config.heroPortraitPositionY !== 16 ||
    config.heroPortraitScale !== 1;

  const portraitImgStyle: React.CSSProperties = isCutoutPortrait
    ? {
        objectPosition: hasCustomOffset
          ? `${config.heroPortraitPositionX}% ${config.heroPortraitPositionY}%`
          : '50% 100%',
        transform:
          config.heroPortraitScale !== 1
            ? `scale(${config.heroPortraitScale})`
            : undefined,
        transformOrigin: '50% 100%',
      }
    : {
        objectPosition: `${config.heroPortraitPositionX}% ${config.heroPortraitPositionY}%`,
        transform: `scale(${config.heroPortraitScale})`,
        transformOrigin: '50% 35%',
      };

  // Clean right-arc mask for orbital social badges ONLY (strictly clear of Chandru's hair, face, shoulders & bottom edge)
  const rightOrbitalBadgeClipStyle: React.CSSProperties = {
    clipPath: 'inset(0px 0px 8% 66%)',
    WebkitMaskImage:
      'linear-gradient(to right, transparent 66%, rgba(0,0,0,0.45) 70%, #000 75%, #000 100%)',
    maskImage:
      'linear-gradient(to right, transparent 66%, rgba(0,0,0,0.45) 70%, #000 75%, #000 100%)',
  };

  // Top-half visibility mask & clip for mobile shoulder-to-shoulder overhead arch above the head
  const topHalfArchClipStyle: React.CSSProperties = {
    clipPath: 'inset(0px 0px 42% 0px)',
    WebkitMaskImage:
      'linear-gradient(to bottom, #000 0%, #000 47%, rgba(0,0,0,0.42) 53%, transparent 58%)',
    maskImage:
      'linear-gradient(to bottom, #000 0%, #000 47%, rgba(0,0,0,0.42) 53%, transparent 58%)',
  };

  const renderPortraitHalfArcStage = (isCompactMobile: boolean) => {
    const arcId = `heroArc_${uid}_${isCompactMobile ? 'm' : 'd'}`;
    const showRingText = config.heroRingTextVisible && config.heroRingText.trim().length > 0;
    const srcToUse = isCompactMobile ? mobilePortraitSrc : desktopPortraitSrc;
    const badgeSizeClass = isCompactMobile
      ? 'w-10 h-10 sm:w-11 sm:h-11'
      : 'w-11 h-11 lg:w-[44px] lg:h-[44px]';

    const activeBadgeClipStyle = isCompactMobile
      ? topHalfArchClipStyle
      : rightOrbitalBadgeClipStyle;

    // Symmetrical concentric editorial ring stage matching Pic-1 (warm peach disc + 3 rings share exact center)
    const ringContainerPositionClass = isCompactMobile
      ? 'left-1/2 top-[65%] sm:top-[64%] -translate-x-1/2 -translate-y-1/2 w-[386px] h-[386px] sm:w-[448px] sm:h-[448px]'
      : 'left-1/2 top-[59%] -translate-x-1/2 -translate-y-1/2 w-[455px] h-[455px] lg:w-[548px] lg:h-[548px] xl:w-[600px] xl:h-[600px]';

    return (
      <div
        className={`relative flex items-end justify-center select-none overflow-hidden ${
          isCompactMobile
            ? 'w-full h-[385px] sm:h-[435px] pt-4'
            : 'w-full h-full min-h-[490px] lg:min-h-[550px] xl:min-h-[580px]'
        }`}
      >
        {/* Full 360° Concentric Hairline Editorial Rings + Centered Warm Peach Disc (Exact Pic-1 Geometry) */}
        <div
          aria-hidden="true"
          style={isCompactMobile ? topHalfArchClipStyle : undefined}
          className={`pointer-events-none absolute z-10 ${ringContainerPositionClass}`}
        >
          {/* Outer Fine Concentric Ring (#3) */}
          <div
            className={`absolute inset-0 rounded-full border ${
              isDarkSlate ? 'border-white/[0.065]' : 'border-[#E6D9CB]'
            }`}
          />

          {/* Middle Primary Orbital Track Ring (#2 — matches OrbitalBadgeRing inset-[8.5%]) */}
          <div
            className={`absolute inset-[8.5%] rounded-full border ${
              isDarkSlate ? 'border-white/[0.11]' : 'border-[#DDD0C1]'
            }`}
          />

          {/* Inner Architectural Ring (#1 — frames the warm peach disc with breathing halo for curved text) */}
          <div
            className={`absolute inset-[17.5%] rounded-full border ${
              isDarkSlate ? 'border-white/[0.08]' : 'border-[#E2D4C5]'
            }`}
          />

          {/* Curved Editorial SVG Arc Text along open left arc strictly clear of hair & shoulders */}
          {showRingText && (
            <svg
              viewBox="0 0 500 500"
              className="absolute inset-0 w-full h-full overflow-visible"
            >
              <defs>
                <path
                  id={arcId}
                  d={
                    isCompactMobile
                      ? 'M 64,250 A 186,186 0 0,1 436,250'
                      : 'M 91,314 A 171,171 0 0,1 140,119'
                  }
                />
              </defs>
              <text
                fill={isDarkSlate ? 'rgba(255,255,255,0.45)' : '#948270'}
                fontSize={isCompactMobile ? '11' : '9.2'}
                fontWeight="600"
                letterSpacing={isCompactMobile ? '4.2' : '2.8'}
                className="font-mono uppercase"
              >
                <textPath
                  href={`#${arcId}`}
                  startOffset={isCompactMobile ? '50%' : '4%'}
                  textAnchor={isCompactMobile ? 'middle' : 'start'}
                >
                  {config.heroRingText}
                </textPath>
              </text>
            </svg>
          )}
        </div>

        {/* Concentric Warm Peach / Sand Circular Backdrop Behind Cutout Portrait (Exact Pic-1 #E8D5C4 tone) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-10 ${ringContainerPositionClass}`}
        >
          <div
            className={`absolute inset-[22%] rounded-full ${
              isDarkSlate
                ? 'bg-gradient-to-br from-amber-300/18 via-orange-300/10 to-slate-800/30 border border-white/[0.08]'
                : 'bg-gradient-to-br from-[#EFE0D2] via-[#E8D4C2] to-[#E1C8B3] shadow-[inset_0_2px_22px_rgba(255,255,255,0.45)]'
            }`}
          />
        </div>

        {/* Centered Cutout Portrait Resting Flush at Bottom Edge Over Signature Warm Peach Disc (Exact Pic-1) */}
        <div
          className={`pointer-events-none relative z-20 flex items-end justify-center mx-auto ${
            isCompactMobile
              ? 'w-[254px] sm:w-[298px] h-[274px] sm:h-[320px]'
              : 'w-[345px] md:w-[385px] lg:w-[448px] xl:w-[488px] h-[452px] lg:h-[512px] xl:h-[548px]'
          }`}
        >
          {srcToUse && !imgFailed ? (
            isCutoutPortrait ? (
              <div className="relative z-10 w-full h-full flex items-end justify-center">
                <img
                  src={srcToUse}
                  srcSet={isLocalCutout ? portraitSrcSet : undefined}
                  sizes={
                    isCompactMobile
                      ? '(max-width: 640px) 260px, 310px'
                      : '(max-width: 1280px) 448px, 488px'
                  }
                  width={isCompactMobile ? 400 : 560}
                  height={isCompactMobile ? 446 : 624}
                  alt={config.heroName || 'Chandru M'}
                  loading={isAdminPreview ? 'lazy' : 'eager'}
                  decoding={isAdminPreview ? 'async' : 'sync'}
                  fetchPriority={isAdminPreview ? undefined : 'high'}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  style={portraitImgStyle}
                  className="w-full h-full object-contain object-bottom transition-transform duration-200 drop-shadow-[0_12px_24px_rgba(24,24,27,0.08)]"
                />
                {/* Soft bottom shoulder melt into the cream/dark hero card (Exact Pic-1 finish) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-24 ${
                    isDarkSlate
                      ? 'bg-gradient-to-t from-[#1a1d2a] via-[#1a1d2a]/70 to-transparent'
                      : 'bg-gradient-to-t from-[#F8F6F0] via-[#F8F6F0]/80 to-transparent'
                  }`}
                />
              </div>
            ) : (
              /* Non-studio / complex-background photo: crisp circular medallion framed by the warm peach halo */
              <div
                className={`relative z-10 rounded-full overflow-hidden p-[7px] shadow-[0_16px_38px_rgba(24,24,27,0.12)] ${
                  isCompactMobile
                    ? 'mb-[26px] w-[214px] h-[214px] sm:w-[250px] sm:h-[250px]'
                    : 'mb-[50px] lg:mb-[56px] xl:mb-[60px] w-[254px] h-[254px] md:w-[276px] md:h-[276px] lg:w-[308px] lg:h-[308px] xl:w-[336px] xl:h-[336px]'
                } ${
                  isDarkSlate
                    ? 'bg-gradient-to-br from-amber-300/25 via-slate-800 to-slate-900'
                    : 'bg-gradient-to-br from-[#EFE0D2] via-[#E8D4C2] to-[#DFC4AE]'
                }`}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[#EFE0D2]">
                  <img
                    src={srcToUse}
                    alt={config.heroName || 'Chandru M'}
                    loading={isAdminPreview ? 'lazy' : 'eager'}
                    decoding={isAdminPreview ? 'async' : 'sync'}
                    fetchPriority={isAdminPreview ? undefined : 'high'}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    style={portraitImgStyle}
                    className="w-full h-full object-cover transition-transform duration-200"
                  />
                </div>
              </div>
            )
          ) : (
            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center pb-10">
              <span
                className={`text-6xl sm:text-7xl font-black tracking-tight ${
                  isDarkSlate ? 'text-white/25' : 'text-[#18181B]/25'
                }`}
                style={{ fontFamily: 'var(--font-serif-editorial)' }}
              >
                {initials}
              </span>
            </div>
          )}
        </div>

        {/* Rotating Equal-Spaced Social Icons: Clean Right Arc (Clear of Hair) on Desktop, Top Arch on Mobile */}
        {halfArcOrbitSlots.length > 0 && (
          <OrbitalBadgeRing
            slots={halfArcOrbitSlots}
            isCompactMobile={isCompactMobile}
            orbitDurationSec={isCompactMobile ? mobileOrbitDurationSec : desktopOrbitDurationSec}
            activeClipStyle={activeBadgeClipStyle}
            ringContainerPositionClass={ringContainerPositionClass}
            badgeSizeClass={badgeSizeClass}
            isAdminPreview={isAdminPreview}
            isDarkSlate={isDarkSlate}
            isActiveViewport={
              previewMode === 'mobile'
                ? isCompactMobile
                : previewMode === 'desktop'
                  ? !isCompactMobile
                  : isCompactMobile === isMobileViewport
            }
            onTrackClick={onTrackClick}
            onNavigateSection={onNavigateSection}
          />
        )}
      </div>
    );
  };

  const renderEditorialCopy = (isCompactMobile: boolean) => {
    const isActiveViewportHeading =
      !isAdminPreview &&
      (previewMode === 'mobile'
        ? isCompactMobile
        : previewMode === 'desktop'
          ? !isCompactMobile
          : isCompactMobile === isMobileViewport);
    const HeadingTag: 'h1' | 'h2' | 'p' = isAdminPreview
      ? 'h2'
      : isActiveViewportHeading
        ? 'h1'
        : 'p';

    return (
    <div
      className={`relative z-20 flex flex-col justify-between ${
        isCompactMobile
          ? 'px-6 sm:px-8 pt-7 pb-3 gap-6'
          : 'px-8 md:px-10 lg:px-14 xl:px-16 py-10 lg:py-12 gap-8'
      }`}
    >
      <div>
        {isDarkSlate ? (
          <>
            {/* Classic Pic-1 Dark Slate Editorial Serif Lockup */}
            {config.heroGreetingVisible && config.heroGreeting.trim() && (
              <p
                className={`${
                  isCompactMobile
                    ? 'text-[34px] sm:text-[42px]'
                    : 'text-[42px] md:text-[48px] lg:text-[56px] xl:text-[62px]'
                } font-bold text-white leading-[1.06] tracking-[-0.02em]`}
                style={{ fontFamily: 'var(--font-serif-editorial)' }}
              >
                {config.heroGreeting}
              </p>
            )}

            <div className="inline-block">
              <HeadingTag
                className={`${
                  isCompactMobile
                    ? 'text-[40px] sm:text-[50px]'
                    : 'text-[48px] md:text-[54px] lg:text-[64px] xl:text-[72px]'
                } font-bold text-white leading-[1.05] tracking-[-0.02em] text-balance`}
                style={{ fontFamily: 'var(--font-serif-editorial)' }}
              >
                {config.heroName || 'Chandru M'}
              </HeadingTag>
              {/* Signature Hand-Drawn Wavy Underline from Pic 1 */}
              <svg
                aria-hidden="true"
                viewBox="0 0 220 14"
                fill="none"
                className="mt-1.5 ml-auto w-[62%] max-w-[210px] h-3.5 text-slate-400/75"
              >
                <path
                  d="M2 8.5C28 4.2 52 10.5 82 7.2C112 3.9 144 9.2 174 6.1C194 4.1 208 6.4 218 5.2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </>
        ) : (
          <>
            {/* Eyebrow Label */}
            {config.heroEyebrowVisible && config.heroEyebrow.trim() && (
              <p className="text-[11px] sm:text-xs font-extrabold tracking-[0.26em] uppercase text-[#18181B]">
                {config.heroEyebrow}
              </p>
            )}

            {/* Editorial Serif Greeting */}
            {config.heroGreetingVisible && config.heroGreeting.trim() && (
              <p
                className={`${
                  config.heroEyebrowVisible && config.heroEyebrow.trim()
                    ? isCompactMobile
                      ? 'mt-4'
                      : 'mt-5 lg:mt-6'
                    : ''
                } ${
                  isCompactMobile
                    ? 'text-[26px] sm:text-[32px]'
                    : 'text-[30px] lg:text-[36px] xl:text-[40px]'
                } font-normal text-[#18181B] leading-[1.12] tracking-[-0.01em]`}
                style={{ fontFamily: 'var(--font-serif-editorial)' }}
              >
                {config.heroGreeting}
              </p>
            )}

            {/* Primary Name Heading */}
            <HeadingTag
              className={`mt-1 ${
                isCompactMobile
                  ? 'text-[38px] sm:text-[48px]'
                  : 'text-[44px] md:text-[50px] lg:text-[58px] xl:text-[66px]'
              } font-black uppercase tracking-[-0.03em] leading-[1.0] text-[#18181B] text-balance`}
            >
              {config.heroName || 'CHANDRU M'}
            </HeadingTag>

            {/* Outlined Role Title */}
            {config.heroRoleTitleVisible && config.heroRoleTitle.trim() && (
              <p
                className={`mt-2 ${
                  isCompactMobile
                    ? 'text-[20px] sm:text-[26px]'
                    : 'text-[22px] md:text-[26px] lg:text-[30px] xl:text-[34px]'
                } font-black uppercase tracking-[-0.015em] leading-[1.12]`}
                style={{
                  color: 'transparent',
                  WebkitTextStroke: isCompactMobile ? '1.25px #18181B' : '1.5px #18181B',
                }}
              >
                {config.heroRoleTitle}
              </p>
            )}
          </>
        )}

        {/* Hero Summary Paragraph */}
        {config.heroDescriptionVisible && config.heroDescription.trim() && (
          <p
            className={`${
              isCompactMobile
                ? 'mt-4 text-[13.5px] sm:text-[14.5px]'
                : 'mt-5 text-[14.5px] lg:text-[15.5px]'
            } ${
              isDarkSlate ? 'text-slate-300/90' : 'text-[#45433E]'
            } leading-[1.68] max-w-[44ch]`}
          >
            {config.heroDescription}
          </p>
        )}

        {/* Dynamic CTA Pill Buttons */}
        {activeCtaButtons.length > 0 && (
          <div
            className={`${
              isCompactMobile ? 'mt-5' : 'mt-7'
            } flex flex-wrap items-center gap-3 sm:gap-3.5`}
          >
            {activeCtaButtons.map((btn) => renderCtaButton(btn, isCompactMobile))}
          </div>
        )}
      </div>

      {/* Dynamic Bottom Action Links Row */}
      {activeBottomLinks.length > 0 && (
        <div
          className={`${
            isCompactMobile ? 'pt-2' : 'pt-5'
          } flex flex-wrap items-center gap-x-6 gap-y-3`}
        >
          {activeBottomLinks.map((lnk) => renderBottomLink(lnk, isCompactMobile))}
        </div>
      )}
    </div>
    );
  };

  const showMobile = previewMode === 'mobile' || previewMode === 'auto';
  const showDesktop = previewMode === 'desktop' || previewMode === 'auto';

  const cardSurfaceClass = isDarkSlate
    ? 'bg-gradient-to-br from-[#232635] via-[#1f2230] to-[#191c28] text-white border border-white/[0.09]'
    : 'bg-[#F8F6F0] text-[#18181B] border border-[#E7DED3]';
  const cornerArcColorClass = isDarkSlate
    ? 'border-white/[0.055]'
    : 'border-[#E6DACB]/75';

  return (
    <>
      {/* MOBILE CARD (< md in auto mode, or forced in mobile preview) */}
      {showMobile && (
        <div
          data-hero-surface={isDarkSlate ? 'dark-slate' : 'cream'}
          className={`${
            previewMode === 'auto' ? 'block md:hidden' : 'block'
          } mt-5 relative rounded-[26px] ${cardSurfaceClass} overflow-hidden shadow-[0_24px_60px_rgba(2,6,23,0.35)]`}
        >
          {/* Decorative Subtle Corner Concentric Arcs */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-24 -left-24 w-[190px] h-[190px] rounded-full border ${cornerArcColorClass}`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-28 -left-24 w-[210px] h-[210px] rounded-full border ${cornerArcColorClass}`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-16 -left-14 w-[130px] h-[130px] rounded-full border ${cornerArcColorClass}`}
          />

          {renderEditorialCopy(true)}
          {renderPortraitHalfArcStage(true)}
        </div>
      )}

      {/* DESKTOP / TABLET CARD (>= md in auto mode, or forced in desktop preview) */}
      {showDesktop && (
        <div
          data-hero-surface={isDarkSlate ? 'dark-slate' : 'cream'}
          className={`${
            previewMode === 'auto' ? 'hidden md:block' : 'block'
          } mt-5 sm:mt-7 relative rounded-[28px] ${cardSurfaceClass} overflow-hidden shadow-[0_28px_70px_rgba(2,6,23,0.38)]`}
        >
          {/* Subtle Top-Left & Bottom-Left Corner Concentric Architectural Arcs */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-36 -left-32 w-[280px] h-[280px] rounded-full border ${cornerArcColorClass}`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-20 -left-20 w-[180px] h-[180px] rounded-full border ${cornerArcColorClass}`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-44 -left-36 w-[320px] h-[320px] rounded-full border ${cornerArcColorClass}`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-28 -left-24 w-[210px] h-[210px] rounded-full border ${cornerArcColorClass}`}
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[500px] lg:min-h-[560px]">
            <div className="md:col-span-6 lg:col-span-6 flex flex-col justify-center">
              {renderEditorialCopy(false)}
            </div>
            <div className="md:col-span-6 lg:col-span-6 flex items-end">
              {renderPortraitHalfArcStage(false)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CreamEditorialHeroCard;
