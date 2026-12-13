import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Mail,
  Play,
} from 'lucide-react';
import { CodingProfileItem, SocialLinkItem } from '../data/cmsMockData';
import { HeroOrbitalLinkItem } from './heroOrbitalLinks';

export type HeroActionIconKey =
  | 'download'
  | 'chevrons-right'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'mail'
  | 'eye'
  | 'play'
  | 'external'
  | 'globe'
  | 'code'
  | 'none';

export type HeroCtaActionType =
  | 'resume-download'
  | 'resume-view'
  | 'anchor'
  | 'link';

export interface HeroCtaButtonItem {
  id: string;
  label: string;
  url: string;
  actionType: HeroCtaActionType;
  style: 'solid-dark' | 'outlined';
  icon: HeroActionIconKey;
  isVisible?: boolean;
}

export interface HeroBottomLinkItem {
  id: string;
  label: string;
  url: string;
  actionType: HeroCtaActionType;
  variant: 'play-circle' | 'text-link';
  icon: HeroActionIconKey;
  isVisible?: boolean;
}

export interface HeroSectionConfig {
  heroEyebrow: string;
  heroEyebrowVisible: boolean;
  heroGreeting: string;
  heroGreetingVisible: boolean;
  heroName: string;
  heroRoleTitle: string;
  heroRoleTitleVisible: boolean;
  heroDescription: string;
  heroDescriptionVisible: boolean;
  heroRingText: string;
  heroRingTextVisible: boolean;
  heroPortraitUrl: string;
  heroPortraitPositionX: number;
  heroPortraitPositionY: number;
  heroPortraitScale: number;
  heroCtaButtons: HeroCtaButtonItem[];
  heroBottomLinks: HeroBottomLinkItem[];
  heroSocialLinks: HeroOrbitalLinkItem[];
}

export const HERO_CTA_ICON_OPTIONS: Array<{ key: HeroActionIconKey; label: string }> = [
  { key: 'download', label: 'Download' },
  { key: 'chevrons-right', label: 'Double Angle »' },
  { key: 'arrow-right', label: 'Arrow Right' },
  { key: 'arrow-up-right', label: 'Arrow Diagonal' },
  { key: 'mail', label: 'Email' },
  { key: 'eye', label: 'Eye / View' },
  { key: 'play', label: 'Play' },
  { key: 'external', label: 'External Link' },
  { key: 'globe', label: 'Globe' },
  { key: 'code', label: 'Code' },
  { key: 'none', label: 'No Icon' },
];

export const DEFAULT_HERO_EYEBROW = 'PORTFOLIO';
export const DEFAULT_HERO_GREETING = 'Hello! I\u2019m';
export const DEFAULT_HERO_NAME = 'CHANDRU M';
export const DEFAULT_HERO_ROLE_TITLE = 'PRINCIPAL SYSTEMS ARCHITECT';
export const DEFAULT_HERO_DESCRIPTION =
  'I design and build resilient cloud systems, real-time analytics engines, and gorgeous web-based developer interfaces that scale dynamically.';
export const DEFAULT_HERO_RING_TEXT = 'SYSTEMS \u2022 ARCHITECTURE';
export const DEFAULT_HERO_PORTRAIT_URL = '/assets/aistudio/chandru_portrait_cutout.png';

export function buildDefaultHeroCtaButtons(profile?: any): HeroCtaButtonItem[] {
  const downloadLabel =
    (typeof profile?.resumeDownloadText === 'string' && profile.resumeDownloadText.trim()) ||
    (typeof profile?.downloadCtaText === 'string' && profile.downloadCtaText.trim()) ||
    'Download CV';
  const contactLabel =
    (typeof profile?.secondaryCtaText === 'string' && profile.secondaryCtaText.trim()) ||
    'Get in Touch';
  const contactUrl =
    (typeof profile?.secondaryCtaUrl === 'string' && profile.secondaryCtaUrl.trim()) ||
    '#contact';

  return [
    {
      id: 'cta-download-cv',
      label: downloadLabel,
      url: (typeof profile?.resumeUrl === 'string' && profile.resumeUrl.trim()) || '/api/resume/download',
      actionType: 'resume-download',
      style: 'solid-dark',
      icon: 'download',
      isVisible: true,
    },
    {
      id: 'cta-get-in-touch',
      label: contactLabel,
      url: contactUrl,
      actionType: contactUrl.startsWith('#') ? 'anchor' : 'link',
      style: 'outlined',
      icon: 'chevrons-right',
      isVisible: true,
    },
  ];
}

export function buildDefaultHeroBottomLinks(profile?: any): HeroBottomLinkItem[] {
  const exploreLabel =
    (typeof profile?.primaryCtaText === 'string' && profile.primaryCtaText.trim()) ||
    'Explore Engineering';
  const exploreUrl =
    (typeof profile?.primaryCtaUrl === 'string' && profile.primaryCtaUrl.trim()) ||
    '#projects';
  const resumeLabel =
    (typeof profile?.resumeCtaText === 'string' && profile.resumeCtaText.trim()) ||
    'View Resume';

  return [
    {
      id: 'bottom-explore-engineering',
      label: exploreLabel,
      url: exploreUrl,
      actionType: exploreUrl.startsWith('#') ? 'anchor' : 'link',
      variant: 'play-circle',
      icon: 'play',
      isVisible: true,
    },
    {
      id: 'bottom-view-resume',
      label: resumeLabel,
      url: (typeof profile?.resumeUrl === 'string' && profile.resumeUrl.trim()) || '/api/resume/download',
      actionType: 'resume-view',
      variant: 'text-link',
      icon: 'eye',
      isVisible: true,
    },
  ];
}

export function buildDefaultHeroSocialLinks(
  profile?: any,
  socialLinks: SocialLinkItem[] = [],
  codingProfiles: CodingProfileItem[] = []
): HeroOrbitalLinkItem[] {
  const findSocialUrl = (keywords: string[]) => {
    const match = socialLinks.find((l) => {
      const hay = `${l.platform || ''} ${l.profileUrl || ''}`.toLowerCase();
      return keywords.some((k) => hay.includes(k));
    });
    return match?.profileUrl?.trim() || '';
  };

  const findCodingUrl = (keywords: string[]) => {
    const match = codingProfiles.find((p) => {
      if (p.visible === false) return false;
      const hay = `${p.platformType || ''} ${p.displayName || ''} ${p.profileUrl || ''}`.toLowerCase();
      return keywords.some((k) => hay.includes(k));
    });
    return match?.profileUrl?.trim() || '';
  };

  const email = (profile?.email || 'chandrumohan550@gmail.com').trim();
  const linkedinUrl =
    findSocialUrl(['linkedin']) ||
    profile?.linkedinUrl ||
    'https://www.linkedin.com/in/chandru9842/';
  const githubUrl =
    findCodingUrl(['github']) ||
    findSocialUrl(['github']) ||
    profile?.githubUrl ||
    'https://github.com/Chandru9842';
  const rawLeetcode =
    findCodingUrl(['leetcode']) ||
    findSocialUrl(['leetcode']) ||
    profile?.leetcodeUrl ||
    'https://leetcode.com/u/Chandrum06/';
  const leetcodeUrl = rawLeetcode.includes('/username')
    ? 'https://leetcode.com/u/Chandrum06/'
    : rawLeetcode;

  return [
    {
      id: 'hero-social-email',
      label: 'Email',
      url: email.startsWith('mailto:') ? email : `mailto:${email}`,
      iconType: 'preset',
      presetIcon: 'email',
      accentColor: '#38bdf8',
      isVisible: true,
      displayOrder: 0,
    },
    {
      id: 'hero-social-linkedin',
      label: 'LinkedIn',
      url: linkedinUrl,
      iconType: 'preset',
      presetIcon: 'linkedin',
      accentColor: '#0a66c2',
      isVisible: true,
      displayOrder: 1,
    },
    {
      id: 'hero-social-github',
      label: 'GitHub',
      url: githubUrl,
      iconType: 'preset',
      presetIcon: 'github',
      accentColor: '#ffffff',
      isVisible: true,
      displayOrder: 2,
    },
    {
      id: 'hero-social-leetcode',
      label: 'LeetCode',
      url: leetcodeUrl,
      iconType: 'preset',
      presetIcon: 'leetcode',
      accentColor: '#ffa116',
      isVisible: true,
      displayOrder: 3,
    },
  ];
}

export function buildDefaultHeroPatch(
  profile?: any,
  socialLinks: SocialLinkItem[] = [],
  codingProfiles: CodingProfileItem[] = []
): HeroSectionConfig & {
  fullName: string;
  heroTitle: string;
  title: string;
  shortIntroduction: string;
  heroAvatar: string;
  heroOrbitalLinks: HeroOrbitalLinkItem[];
} {
  const socialDefaults = buildDefaultHeroSocialLinks(profile, socialLinks, codingProfiles);
  return {
    heroEyebrow: DEFAULT_HERO_EYEBROW,
    heroEyebrowVisible: true,
    heroGreeting: DEFAULT_HERO_GREETING,
    heroGreetingVisible: true,
    heroName: DEFAULT_HERO_NAME,
    fullName: DEFAULT_HERO_NAME,
    heroRoleTitle: DEFAULT_HERO_ROLE_TITLE,
    heroRoleTitleVisible: true,
    heroTitle: DEFAULT_HERO_ROLE_TITLE,
    title: DEFAULT_HERO_ROLE_TITLE,
    heroDescription: DEFAULT_HERO_DESCRIPTION,
    heroDescriptionVisible: true,
    shortIntroduction: DEFAULT_HERO_DESCRIPTION,
    heroRingText: DEFAULT_HERO_RING_TEXT,
    heroRingTextVisible: true,
    heroPortraitUrl: DEFAULT_HERO_PORTRAIT_URL,
    heroAvatar: DEFAULT_HERO_PORTRAIT_URL,
    heroPortraitPositionX: 50,
    heroPortraitPositionY: 16,
    heroPortraitScale: 1,
    heroCtaButtons: buildDefaultHeroCtaButtons({}),
    heroBottomLinks: buildDefaultHeroBottomLinks({}),
    heroSocialLinks: socialDefaults,
    heroOrbitalLinks: socialDefaults,
  };
}

export function resolveHeroSectionConfig(
  profile?: any,
  socialLinks: SocialLinkItem[] = [],
  codingProfiles: CodingProfileItem[] = []
): HeroSectionConfig {
  const clamp = (val: unknown, min: number, max: number, fallback: number): number => {
    const num = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  };

  const heroEyebrow =
    profile?.heroEyebrow !== undefined ? String(profile.heroEyebrow) : DEFAULT_HERO_EYEBROW;
  const heroEyebrowVisible =
    profile?.heroEyebrowVisible !== undefined ? Boolean(profile.heroEyebrowVisible) : true;

  const heroGreeting =
    profile?.heroGreeting !== undefined ? String(profile.heroGreeting) : DEFAULT_HERO_GREETING;
  const heroGreetingVisible =
    profile?.heroGreetingVisible !== undefined ? Boolean(profile.heroGreetingVisible) : true;

  const heroName =
    profile?.heroName !== undefined
      ? String(profile.heroName)
      : profile?.fullName !== undefined
        ? String(profile.fullName)
        : DEFAULT_HERO_NAME;

  const heroRoleTitle =
    profile?.heroRoleTitle !== undefined
      ? String(profile.heroRoleTitle)
      : profile?.heroTitle !== undefined
        ? String(profile.heroTitle)
        : profile?.title !== undefined
          ? String(profile.title)
          : DEFAULT_HERO_ROLE_TITLE;
  const heroRoleTitleVisible =
    profile?.heroRoleTitleVisible !== undefined ? Boolean(profile.heroRoleTitleVisible) : true;

  const heroDescription =
    profile?.heroDescription !== undefined
      ? String(profile.heroDescription)
      : profile?.shortIntroduction !== undefined
        ? String(profile.shortIntroduction)
        : DEFAULT_HERO_DESCRIPTION;
  const heroDescriptionVisible =
    profile?.heroDescriptionVisible !== undefined
      ? Boolean(profile.heroDescriptionVisible)
      : true;

  const heroRingText =
    profile?.heroRingText !== undefined ? String(profile.heroRingText) : DEFAULT_HERO_RING_TEXT;
  const heroRingTextVisible =
    profile?.heroRingTextVisible !== undefined ? Boolean(profile.heroRingTextVisible) : true;

  // Prioritize the unified Hero Section Image (heroAvatar / heroPortraitUrl) while respecting intentional deletion
  const explicitHeroAvatar =
    typeof profile?.heroAvatar === 'string' ? profile.heroAvatar.trim() : '';
  const explicitHeroPortrait =
    typeof profile?.heroPortraitUrl === 'string' ? profile.heroPortraitUrl.trim() : '';
  const intentionallyCleared =
    profile?.heroAvatar === '' &&
    (profile?.heroPortraitUrl === '' || profile?.heroPortraitUrl === undefined);

  const heroPortraitUrl = intentionallyCleared
    ? ''
    : explicitHeroAvatar ||
      explicitHeroPortrait ||
      (typeof profile?.profileImage === 'string' && profile.profileImage.trim()) ||
      (typeof profile?.aboutImage === 'string' && profile.aboutImage.trim()) ||
      DEFAULT_HERO_PORTRAIT_URL;

  const heroPortraitPositionX = clamp(profile?.heroPortraitPositionX, 0, 100, 50);
  const heroPortraitPositionY = clamp(profile?.heroPortraitPositionY, 0, 100, 16);
  const heroPortraitScale = clamp(profile?.heroPortraitScale, 0.7, 1.6, 1);

  const heroCtaButtons: HeroCtaButtonItem[] = Array.isArray(profile?.heroCtaButtons)
    ? profile.heroCtaButtons.map((btn: any, idx: number) => ({
        id: String(btn?.id || `cta-${idx}`),
        label: String(btn?.label ?? ''),
        url: String(btn?.url ?? '#'),
        actionType:
          btn?.actionType === 'resume-download' ||
          btn?.actionType === 'resume-view' ||
          btn?.actionType === 'anchor' ||
          btn?.actionType === 'link'
            ? btn.actionType
            : String(btn?.url || '').startsWith('#')
              ? 'anchor'
              : 'link',
        style: btn?.style === 'outlined' ? 'outlined' : 'solid-dark',
        icon: (btn?.icon || 'none') as HeroActionIconKey,
        isVisible: btn?.isVisible !== false,
      }))
    : buildDefaultHeroCtaButtons(profile);

  const heroBottomLinks: HeroBottomLinkItem[] = Array.isArray(profile?.heroBottomLinks)
    ? profile.heroBottomLinks.map((lnk: any, idx: number) => ({
        id: String(lnk?.id || `bottom-${idx}`),
        label: String(lnk?.label ?? ''),
        url: String(lnk?.url ?? '#'),
        actionType:
          lnk?.actionType === 'resume-download' ||
          lnk?.actionType === 'resume-view' ||
          lnk?.actionType === 'anchor' ||
          lnk?.actionType === 'link'
            ? lnk.actionType
            : String(lnk?.url || '').startsWith('#')
              ? 'anchor'
              : 'link',
        variant: lnk?.variant === 'play-circle' ? 'play-circle' : 'text-link',
        icon: (lnk?.icon || (lnk?.variant === 'play-circle' ? 'play' : 'eye')) as HeroActionIconKey,
        isVisible: lnk?.isVisible !== false,
      }))
    : buildDefaultHeroBottomLinks(profile);

  const rawSocialList = Array.isArray(profile?.heroSocialLinks)
    ? profile.heroSocialLinks
    : Array.isArray(profile?.heroOrbitalLinks)
      ? profile.heroOrbitalLinks
      : null;

  const heroSocialLinks: HeroOrbitalLinkItem[] = rawSocialList
    ? [...rawSocialList]
        .map((item: any, idx: number) => ({
          id: String(item?.id || `hero-social-${idx}`),
          label: String(item?.label || 'Link'),
          url: String(item?.url || '#'),
          iconType:
            item?.iconType === 'svg' || item?.iconType === 'image' ? item.iconType : 'preset',
          presetIcon: item?.presetIcon || 'globe',
          customSvg: item?.customSvg || '',
          iconImageUrl: item?.iconImageUrl || '',
          accentColor: item?.accentColor || '#18181B',
          isVisible: item?.isVisible !== false,
          displayOrder: typeof item?.displayOrder === 'number' ? item.displayOrder : idx,
        }))
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    : buildDefaultHeroSocialLinks(profile, socialLinks, codingProfiles);

  return {
    heroEyebrow,
    heroEyebrowVisible,
    heroGreeting,
    heroGreetingVisible,
    heroName,
    heroRoleTitle,
    heroRoleTitleVisible,
    heroDescription,
    heroDescriptionVisible,
    heroRingText,
    heroRingTextVisible,
    heroPortraitUrl,
    heroPortraitPositionX,
    heroPortraitPositionY,
    heroPortraitScale,
    heroCtaButtons,
    heroBottomLinks,
    heroSocialLinks,
  };
}

/**
 * Evenly distributes N active social icons along the right orbital arc
 * matching the mockup's right-hand sweep around the circular portrait stage.
 * Angles are in standard degrees (0° = 3 o'clock, negative = upper-right, positive = lower-right).
 */
export function computeRightArcAngles(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [0];
  if (count === 2) return [-26, 28];
  if (count === 3) return [-42, 4, 48];
  if (count === 4) return [-50, -16, 18, 52];

  const startDeg = count >= 6 ? -60 : -56;
  const endDeg = count >= 6 ? 62 : 58;
  const step = (endDeg - startDeg) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round((startDeg + i * step) * 10) / 10);
}

export function renderHeroActionIcon(
  icon: HeroActionIconKey,
  className = 'w-4 h-4'
): React.ReactNode {
  switch (icon) {
    case 'download':
      return React.createElement(Download, { className, 'aria-hidden': true });
    case 'chevrons-right':
      return React.createElement(
        'span',
        { 'aria-hidden': true, className: 'text-[15px] leading-none font-semibold' },
        '\u00BB'
      );
    case 'arrow-right':
      return React.createElement(ArrowRight, { className, 'aria-hidden': true });
    case 'arrow-up-right':
      return React.createElement(ArrowUpRight, { className, 'aria-hidden': true });
    case 'mail':
      return React.createElement(Mail, { className, 'aria-hidden': true });
    case 'eye':
      return React.createElement(Eye, { className, 'aria-hidden': true });
    case 'play':
      return React.createElement(Play, {
        className: `${className} fill-current ml-0.5`,
        'aria-hidden': true,
      });
    case 'external':
      return React.createElement(ExternalLink, { className, 'aria-hidden': true });
    case 'globe':
      return React.createElement(Globe, { className, 'aria-hidden': true });
    case 'code':
      return React.createElement(Code2, { className, 'aria-hidden': true });
    case 'none':
    default:
      return null;
  }
}
