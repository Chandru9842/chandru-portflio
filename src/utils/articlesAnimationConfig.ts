export type ArticleShowcaseStyle =
  | 'editorial-broadsheet'
  | 'reading-folio'
  | 'cover-spreads'
  | 'stacked-essays'
  | 'minimal-archive';

export type ArticleEntranceMotion = 'reveal-up' | 'ink-fade' | 'curtain-wipe' | 'none';
export type ArticleMotionSpeed = 'snappy' | 'balanced' | 'editorial';

export interface ArticlesShowcaseConfig {
  activeStyle: ArticleShowcaseStyle;
  entranceMotion: ArticleEntranceMotion;
  motionSpeed: ArticleMotionSpeed;
  allowVisitorStyleSwitch: boolean;
}

export interface ArticleStyleMeta {
  id: ArticleShowcaseStyle;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
}

export const ARTICLES_SHOWCASE_STYLES: ArticleStyleMeta[] = [
  {
    id: 'editorial-broadsheet',
    label: 'Broadsheet Magazine',
    shortLabel: 'Broadsheet',
    tagline: 'Stripe Press / Monocle Layout',
    description: 'Asymmetric lead cover story paired with a crisp, hairline-divided column of featured dispatches.',
  },
  {
    id: 'reading-folio',
    label: 'Interactive Folio Index',
    shortLabel: 'Folio Index',
    tagline: 'Numbered Monograph Directory',
    description: 'Clean typographic essay index that glides an editorial abstract, cover artwork, and takeaways alongside.',
  },
  {
    id: 'cover-spreads',
    label: 'Cinema Cover Spreads',
    shortLabel: 'Spreads',
    tagline: 'Alternating Two-Page Print',
    description: 'Full-width alternating editorial spreads pairing dramatic cover frames with structured key takeaways.',
  },
  {
    id: 'stacked-essays',
    label: 'Layered Essay Deck',
    shortLabel: 'Essay Deck',
    tagline: 'Scroll-Pinned Reading Cards',
    description: 'Full-width monograph sheets that stack smoothly with subtle depth as you read down the journal.',
  },
  {
    id: 'minimal-archive',
    label: 'Minimalist Archive',
    shortLabel: 'Archive Grid',
    tagline: 'Curated Gallery Journal',
    description: 'Generous whitespace, crisp 16:10 photography, and quiet typographic metadata across a balanced grid.',
  },
];

export const ARTICLE_ENTRANCE_OPTIONS: Array<{
  value: ArticleEntranceMotion;
  label: string;
  hint: string;
}> = [
  { value: 'reveal-up', label: 'Reveal Up', hint: 'Smooth vertical float + fade' },
  { value: 'ink-fade', label: 'Ink Fade', hint: 'Soft optical focus settle' },
  { value: 'curtain-wipe', label: 'Curtain Wipe', hint: 'Editorial page unveil' },
  { value: 'none', label: 'Instant (None)', hint: 'Zero entrance delay' },
];

export const ARTICLE_SPEED_OPTIONS: Array<{
  value: ArticleMotionSpeed;
  label: string;
  durationSec: number;
}> = [
  { value: 'snappy', label: 'Snappy', durationSec: 0.3 },
  { value: 'balanced', label: 'Balanced', durationSec: 0.5 },
  { value: 'editorial', label: 'Editorial', durationSec: 0.72 },
];

export const DEFAULT_ARTICLES_SHOWCASE_CONFIG: ArticlesShowcaseConfig = {
  activeStyle: 'editorial-broadsheet',
  entranceMotion: 'curtain-wipe',
  motionSpeed: 'balanced',
  allowVisitorStyleSwitch: false,
};

const VALID_STYLES = new Set<ArticleShowcaseStyle>(ARTICLES_SHOWCASE_STYLES.map((s) => s.id));
const VALID_ENTRANCES = new Set<ArticleEntranceMotion>(ARTICLE_ENTRANCE_OPTIONS.map((o) => o.value));
const VALID_SPEEDS = new Set<ArticleMotionSpeed>(ARTICLE_SPEED_OPTIONS.map((o) => o.value));

export function sanitizeArticlesShowcaseConfig(
  raw?: Partial<ArticlesShowcaseConfig> | null
): ArticlesShowcaseConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ARTICLES_SHOWCASE_CONFIG };
  }
  return {
    activeStyle:
      raw.activeStyle && VALID_STYLES.has(raw.activeStyle)
        ? raw.activeStyle
        : DEFAULT_ARTICLES_SHOWCASE_CONFIG.activeStyle,
    entranceMotion:
      raw.entranceMotion && VALID_ENTRANCES.has(raw.entranceMotion)
        ? raw.entranceMotion
        : DEFAULT_ARTICLES_SHOWCASE_CONFIG.entranceMotion,
    motionSpeed:
      raw.motionSpeed && VALID_SPEEDS.has(raw.motionSpeed)
        ? raw.motionSpeed
        : DEFAULT_ARTICLES_SHOWCASE_CONFIG.motionSpeed,
    allowVisitorStyleSwitch:
      typeof raw.allowVisitorStyleSwitch === 'boolean'
        ? raw.allowVisitorStyleSwitch
        : DEFAULT_ARTICLES_SHOWCASE_CONFIG.allowVisitorStyleSwitch,
  };
}

export function getArticleMotionDuration(speed: ArticleMotionSpeed): number {
  return ARTICLE_SPEED_OPTIONS.find((s) => s.value === speed)?.durationSec ?? 0.5;
}
