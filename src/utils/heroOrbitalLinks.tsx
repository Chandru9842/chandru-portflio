import React from 'react';
import { Code2, Globe, Mail } from 'lucide-react';
import { CodingProfileItem, SocialLinkItem } from '../data/cmsMockData';

export type OrbitalPresetIconKey =
  | 'linkedin'
  | 'github'
  | 'leetcode'
  | 'gfg'
  | 'instagram'
  | 'facebook'
  | 'twitter'
  | 'youtube'
  | 'dribbble'
  | 'behance'
  | 'hackerrank'
  | 'codeforces'
  | 'codechef'
  | 'whatsapp'
  | 'medium'
  | 'email'
  | 'globe'
  | 'code';

export interface HeroOrbitalLinkItem {
  id: string;
  label: string;
  url: string;
  iconType: 'preset' | 'svg' | 'image';
  presetIcon?: OrbitalPresetIconKey;
  customSvg?: string;
  iconImageUrl?: string;
  accentColor?: string;
  isVisible?: boolean;
  displayOrder?: number;
}

export interface OrbitalPresetOption {
  key: OrbitalPresetIconKey;
  label: string;
  defaultColor: string;
  placeholderUrl: string;
}

export const ORBITAL_PRESET_OPTIONS: OrbitalPresetOption[] = [
  { key: 'linkedin', label: 'LinkedIn', defaultColor: '#0a66c2', placeholderUrl: 'https://www.linkedin.com/in/your-handle/' },
  { key: 'github', label: 'GitHub', defaultColor: '#ffffff', placeholderUrl: 'https://github.com/your-handle' },
  { key: 'leetcode', label: 'LeetCode', defaultColor: '#ffa116', placeholderUrl: 'https://leetcode.com/u/your-handle/' },
  { key: 'gfg', label: 'GeeksforGeeks', defaultColor: '#2f8d46', placeholderUrl: 'https://www.geeksforgeeks.org/user/your-handle/' },
  { key: 'instagram', label: 'Instagram', defaultColor: '#e1306c', placeholderUrl: 'https://instagram.com/your-handle' },
  { key: 'facebook', label: 'Facebook', defaultColor: '#1877f2', placeholderUrl: 'https://facebook.com/your-handle' },
  { key: 'twitter', label: 'X / Twitter', defaultColor: '#38bdf8', placeholderUrl: 'https://x.com/your-handle' },
  { key: 'youtube', label: 'YouTube', defaultColor: '#ff0000', placeholderUrl: 'https://youtube.com/@your-channel' },
  { key: 'dribbble', label: 'Dribbble', defaultColor: '#ea4c89', placeholderUrl: 'https://dribbble.com/your-handle' },
  { key: 'behance', label: 'Behance', defaultColor: '#1769ff', placeholderUrl: 'https://behance.net/your-handle' },
  { key: 'hackerrank', label: 'HackerRank', defaultColor: '#00ea64', placeholderUrl: 'https://hackerrank.com/your-handle' },
  { key: 'codeforces', label: 'Codeforces', defaultColor: '#3b82f6', placeholderUrl: 'https://codeforces.com/profile/your-handle' },
  { key: 'codechef', label: 'CodeChef', defaultColor: '#d97706', placeholderUrl: 'https://codechef.com/users/your-handle' },
  { key: 'whatsapp', label: 'WhatsApp', defaultColor: '#25d366', placeholderUrl: 'https://wa.me/919655384140' },
  { key: 'medium', label: 'Medium', defaultColor: '#ffffff', placeholderUrl: 'https://medium.com/@your-handle' },
  { key: 'email', label: 'Email', defaultColor: '#38bdf8', placeholderUrl: 'mailto:chandrumohan550@gmail.com' },
  { key: 'globe', label: 'Website', defaultColor: '#10b981', placeholderUrl: 'https://chandru-dev-lime.vercel.app/' },
  { key: 'code', label: 'Coding', defaultColor: '#34d399', placeholderUrl: '#coding-profiles' },
];

/**
 * Safely strips script tags, event handlers, and javascript: URIs from user-supplied SVG strings.
 */
export function sanitizeOrbitalSvg(rawSvg?: string): string {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  let cleaned = rawSvg.trim();
  if (!cleaned.toLowerCase().includes('<svg')) return '';
  cleaned = cleaned
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
  return cleaned;
}

export function renderPresetOrbitalSvg(key?: OrbitalPresetIconKey): React.ReactNode {
  switch (key) {
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="w-[19px] h-[19px] fill-current" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.26C2 16.8 4.87 20.64 8.84 22C9.34 22.09 9.52 21.78 9.52 21.51C9.52 21.27 9.51 20.47 9.51 19.62C7 20.09 6.35 18.99 6.15 18.41C6.04 18.12 5.55 17.22 5.12 16.98C4.77 16.79 4.27 16.32 5.11 16.31C5.9 16.3 6.46 17.05 6.65 17.36C7.55 18.91 8.99 18.47 9.56 18.2C9.65 17.53 9.91 17.08 10.2 16.82C7.98 16.56 5.66 15.69 5.66 11.79C5.66 10.68 6.05 9.77 6.69 9.06C6.59 8.8 6.24 7.74 6.79 6.31C6.79 6.31 7.63 6.04 9.54 7.36C10.34 7.13 11.19 7.02 12.04 7.02C12.89 7.02 13.74 7.13 14.54 7.36C16.45 6.03 17.29 6.31 17.29 6.31C17.84 7.74 17.49 8.8 17.39 9.06C18.03 9.77 18.42 10.67 18.42 11.79C18.42 15.7 16.09 16.56 13.86 16.82C14.23 17.14 14.55 17.76 14.55 18.73C14.55 20.11 14.54 21.22 14.54 21.51C14.54 21.78 14.72 22.1 15.23 22C19.19 20.64 22.05 16.79 22.05 12.26C22.05 6.58 17.55 2 12 2Z" />
        </svg>
      );
    case 'leetcode':
      return (
        <svg viewBox="0 0 24 24" className="w-[19px] h-[19px] fill-current" aria-hidden="true">
          <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
        </svg>
      );
    case 'gfg':
      return (
        <span aria-hidden="true" className="font-mono font-extrabold text-[11px] tracking-tighter leading-none">
          GFG
        </span>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-[19px] h-[19px] fill-current" aria-hidden="true">
          <path d="M21.582 6.186a2.506 2.506 0 0 0-1.768-1.768C18.254 4 12 4 12 4s-6.254 0-7.814.418c-.86.23-1.538.908-1.768 1.768C2 7.746 2 12 2 12s0 4.254.418 5.814c.23.86.908 1.538 1.768 1.768C5.746 20 12 20 12 20s6.254 0 7.814-.418a2.505 2.505 0 0 0 1.768-1.768C22 16.254 22 12 22 12s0-4.254-.418-5.814zM10 15.464V8.536L16 12l-6 3.464z" />
        </svg>
      );
    case 'dribbble':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M8.56 2.75c4.37 6.03 6.02 9.42 8.03 17.72m2.54-15.38c-3.72 4.35-8.94 5.66-16.88 5.85m19.5 1.9c-3.5-.93-6.63-.82-8.94 0-2.58.92-5.01 2.86-7.44 6.32" />
        </svg>
      );
    case 'behance':
      return (
        <span className="font-sans font-extrabold text-[12px] tracking-tight leading-none">
          Bē
        </span>
      );
    case 'hackerrank':
      return (
        <span className="font-mono font-extrabold text-[12px] tracking-tighter leading-none">
          HR
        </span>
      );
    case 'codeforces':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
          <rect x="3" y="9" width="4.5" height="12" rx="1.2" />
          <rect x="9.75" y="4" width="4.5" height="17" rx="1.2" />
          <rect x="16.5" y="12" width="4.5" height="9" rx="1.2" />
        </svg>
      );
    case 'codechef':
      return (
        <span className="font-mono font-extrabold text-[12px] tracking-tighter leading-none">
          CC
        </span>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.13 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.08.13.08.73-.17 1.41z" />
        </svg>
      );
    case 'medium':
      return (
        <span className="font-serif font-extrabold text-[15px] leading-none">
          M
        </span>
      );
    case 'email':
      return <Mail className="w-[18px] h-[18px]" />;
    case 'globe':
      return <Globe className="w-[18px] h-[18px]" />;
    default:
      return <Code2 className="w-[18px] h-[18px]" />;
  }
}

export function renderOrbitalBadgeGlyph(item: HeroOrbitalLinkItem): React.ReactNode {
  if (item.iconType === 'image' && item.iconImageUrl?.trim()) {
    return (
      <img
        src={item.iconImageUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="w-5 h-5 object-contain rounded-sm pointer-events-none"
      />
    );
  }
  if (item.iconType === 'svg' && item.customSvg?.trim()) {
    const safeSvg = sanitizeOrbitalSvg(item.customSvg);
    if (safeSvg) {
      return (
        <span
          className="w-[19px] h-[19px] flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full pointer-events-none"
          dangerouslySetInnerHTML={{ __html: safeSvg }}
        />
      );
    }
  }
  return renderPresetOrbitalSvg(item.presetIcon);
}

/**
 * Generates initial orbital links from existing live profile/social/coding data when
 * profile.heroOrbitalLinks has not yet been customized in Admin.
 */
export function buildDefaultHeroOrbitalLinks(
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

  const email = profile?.email || 'chandrumohan550@gmail.com';
  const linkedinUrl =
    findSocialUrl(['linkedin']) ||
    profile?.linkedinUrl ||
    'https://www.linkedin.com/in/chandru9842/';
  const githubUrl =
    findCodingUrl(['github']) ||
    findSocialUrl(['github']) ||
    profile?.githubUrl ||
    'https://github.com/Chandru9842';
  const leetcodeUrl =
    findCodingUrl(['leetcode']) ||
    findSocialUrl(['leetcode']) ||
    '#coding-profiles';
  const gfgUrl =
    findCodingUrl(['geeksforgeeks', 'gfg']) ||
    findSocialUrl(['geeksforgeeks', 'gfg']) ||
    '#coding-profiles';
  const instagramUrl =
    findSocialUrl(['instagram']) ||
    profile?.instagramUrl ||
    '';

  const defaults: HeroOrbitalLinkItem[] = [
    {
      id: 'orb-linkedin',
      label: 'LinkedIn',
      url: linkedinUrl,
      iconType: 'preset',
      presetIcon: 'linkedin',
      accentColor: '#0a66c2',
      isVisible: true,
      displayOrder: 0,
    },
    {
      id: 'orb-github',
      label: 'GitHub',
      url: githubUrl,
      iconType: 'preset',
      presetIcon: 'github',
      accentColor: '#ffffff',
      isVisible: true,
      displayOrder: 1,
    },
    {
      id: 'orb-leetcode',
      label: 'LeetCode',
      url: leetcodeUrl,
      iconType: 'preset',
      presetIcon: 'leetcode',
      accentColor: '#ffa116',
      isVisible: true,
      displayOrder: 2,
    },
    {
      id: 'orb-gfg',
      label: 'GeeksforGeeks',
      url: gfgUrl,
      iconType: 'preset',
      presetIcon: 'gfg',
      accentColor: '#2f8d46',
      isVisible: true,
      displayOrder: 3,
    },
  ];

  if (instagramUrl) {
    defaults.push({
      id: 'orb-instagram',
      label: 'Instagram',
      url: instagramUrl,
      iconType: 'preset',
      presetIcon: 'instagram',
      accentColor: '#e1306c',
      isVisible: true,
      displayOrder: 4,
    });
  }

  defaults.push({
    id: 'orb-email',
    label: 'Email',
    url: `mailto:${email}`,
    iconType: 'preset',
    presetIcon: 'email',
    accentColor: '#38bdf8',
    isVisible: true,
    displayOrder: defaults.length,
  });

  return defaults;
}

/**
 * Returns an evenly-spaced ring sequence so the angular distance between EVERY two
 * adjacent icons around the 360-degree rotating track is 100% identical (360 / slots.length).
 * When `minSlots` is specified (e.g. 8 on Half-Arc so the visible right semicircle always
 * has balanced icons), repeats the full list cleanly in exact sequence.
 */
export function buildEqualSpacedOrbitSlots(
  items: HeroOrbitalLinkItem[],
  minSlots = 0
): HeroOrbitalLinkItem[] {
  const visible = items
    .filter((it) => it && it.isVisible !== false && (it.label || it.url))
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  if (visible.length === 0) return [];
  if (minSlots <= 0 || visible.length >= minSlots) return visible;

  const repeatCount = Math.ceil(minSlots / visible.length);
  const repeated: HeroOrbitalLinkItem[] = [];
  for (let r = 0; r < repeatCount; r++) {
    for (const item of visible) {
      repeated.push(item);
    }
  }
  return repeated;
}
