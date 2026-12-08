export type ProjectShowcaseStyle =
  | 'outcome-cases'
  | 'split-sticky'
  | 'sticky-stack'
  | 'editorial-index'
  | 'kinetic-accordion'
  | 'magnetic-bento'
  | 'spotlight-stage'
  | '3d-carousel';

export type ProjectEntranceMotion =
  | 'reveal-up'
  | 'blur-focus'
  | 'curtain-wipe'
  | 'scale-spring'
  | 'none';

export type ProjectHoverPhysics =
  | 'magnetic-tilt'
  | 'editorial-lift'
  | 'cinema-zoom'
  | 'subtle';

export type ProjectMotionSpeed = 'snappy' | 'balanced' | 'cinematic';

export type ProjectCardDefaultTab = 'ui' | 'process';

export interface ProjectsShowcaseConfig {
  activeStyle: ProjectShowcaseStyle;
  defaultCardTab: ProjectCardDefaultTab;
  entranceMotion: ProjectEntranceMotion;
  hoverPhysics: ProjectHoverPhysics;
  motionSpeed: ProjectMotionSpeed;
  staggerMs: number;
  allowVisitorStyleSwitch: boolean;
  showCarouselCustomizerOnLive: boolean;
}

export interface ProjectAnimationStyleMeta {
  id: ProjectShowcaseStyle;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
}

export const PROJECTS_ANIMATION_STYLES: ProjectAnimationStyleMeta[] = [
  {
    id: 'outcome-cases',
    label: 'Outcome-First Cases',
    shortLabel: 'Outcome Cases',
    tagline: 'Problem · Contribution · Result',
    description: 'High-contrast editorial case cards surfacing the problem, your contribution, measurable impact, process notes, and live demo preview.',
  },
  {
    id: 'split-sticky',
    label: 'Split-Screen Sticky',
    shortLabel: 'Split Sticky',
    tagline: 'Pinned Narrative + Visual Boards',
    description: 'Sticky project narrative on the left synced with scrolling UI screens, tactile process notes, and interactive previews on the right.',
  },
  {
    id: 'sticky-stack',
    label: 'Sticky Depth Deck',
    shortLabel: 'Depth Deck',
    tagline: 'Apple / Awwwards Scroll Stack',
    description: 'Layered full-width case study cards that pin and recede smoothly with depth as you scroll.',
  },
  {
    id: 'editorial-index',
    label: 'Editorial Hover Index',
    shortLabel: 'Hover Index',
    tagline: 'Studio Typographic Reveal',
    description: 'Numbered monograph index with a spring-animated floating preview frame that follows your focus.',
  },
  {
    id: 'kinetic-accordion',
    label: 'Kinetic Accordion',
    shortLabel: 'Accordion',
    tagline: 'Spring-Expanding Gallery',
    description: 'Interactive horizontal slices that fluidly expand on hover or click while compressing neighbors.',
  },
  {
    id: 'magnetic-bento',
    label: 'Magnetic 3D Bento',
    shortLabel: '3D Bento',
    tagline: 'Linear-Grade Asymmetric Grid',
    description: 'Editorial bento grid with live cursor-tracking 3D tilt, subtle surface sheen, and staggered motion.',
  },
  {
    id: 'spotlight-stage',
    label: 'Cinema Split Stage',
    shortLabel: 'Cinema Stage',
    tagline: 'Directional Showreel',
    description: 'High-contrast split-screen case study reel with smooth clip-wipe transitions and filmstrip navigation.',
  },
  {
    id: '3d-carousel',
    label: '3D Circular Ring',
    shortLabel: '3D Ring',
    tagline: 'Cylinder / Orbit / Wheel / Panorama',
    description: 'Interactive 3D circular showcase with drag momentum, perspective tilt, and full customizer controls.',
  },
];

export const ENTRANCE_MOTION_OPTIONS: Array<{
  value: ProjectEntranceMotion;
  label: string;
  hint: string;
}> = [
  { value: 'reveal-up', label: 'Reveal Up', hint: 'Crisp vertical slide + fade' },
  { value: 'blur-focus', label: 'Blur Focus', hint: 'Optical lens de-blur reveal' },
  { value: 'curtain-wipe', label: 'Curtain Wipe', hint: 'Editorial clip-path unveil' },
  { value: 'scale-spring', label: 'Scale Spring', hint: 'Tactile spring zoom settle' },
  { value: 'none', label: 'Instant (None)', hint: 'Zero entrance animation' },
];

export const HOVER_PHYSICS_OPTIONS: Array<{
  value: ProjectHoverPhysics;
  label: string;
  hint: string;
}> = [
  { value: 'magnetic-tilt', label: 'Magnetic 3D Tilt', hint: 'Pointer-tracked 3D card lean + sheen' },
  { value: 'editorial-lift', label: 'Editorial Lift', hint: 'Measured elevation & crisp border focus' },
  { value: 'cinema-zoom', label: 'Cinema Zoom', hint: 'Slow optical artwork zoom inside frame' },
  { value: 'subtle', label: 'Subtle', hint: 'Minimal border & contrast transition' },
];

export const MOTION_SPEED_OPTIONS: Array<{
  value: ProjectMotionSpeed;
  label: string;
  durationSec: number;
}> = [
  { value: 'snappy', label: 'Snappy', durationSec: 0.32 },
  { value: 'balanced', label: 'Balanced', durationSec: 0.52 },
  { value: 'cinematic', label: 'Cinematic', durationSec: 0.76 },
];

export const DEFAULT_PROJECTS_SHOWCASE_CONFIG: ProjectsShowcaseConfig = {
  activeStyle: 'outcome-cases',
  defaultCardTab: 'ui',
  entranceMotion: 'reveal-up',
  hoverPhysics: 'magnetic-tilt',
  motionSpeed: 'balanced',
  staggerMs: 80,
  allowVisitorStyleSwitch: false,
  showCarouselCustomizerOnLive: false,
};

const VALID_STYLES = new Set<ProjectShowcaseStyle>(
  PROJECTS_ANIMATION_STYLES.map((s) => s.id)
);
const VALID_ENTRANCES = new Set<ProjectEntranceMotion>(
  ENTRANCE_MOTION_OPTIONS.map((o) => o.value)
);
const VALID_HOVERS = new Set<ProjectHoverPhysics>(
  HOVER_PHYSICS_OPTIONS.map((o) => o.value)
);
const VALID_SPEEDS = new Set<ProjectMotionSpeed>(
  MOTION_SPEED_OPTIONS.map((o) => o.value)
);

export function sanitizeProjectsShowcaseConfig(
  raw?: Partial<ProjectsShowcaseConfig> | null
): ProjectsShowcaseConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROJECTS_SHOWCASE_CONFIG };
  }
  return {
    activeStyle:
      raw.activeStyle && VALID_STYLES.has(raw.activeStyle)
        ? raw.activeStyle
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.activeStyle,
    defaultCardTab:
      raw.defaultCardTab === 'process' || raw.defaultCardTab === 'ui'
        ? raw.defaultCardTab
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.defaultCardTab,
    entranceMotion:
      raw.entranceMotion && VALID_ENTRANCES.has(raw.entranceMotion)
        ? raw.entranceMotion
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.entranceMotion,
    hoverPhysics:
      raw.hoverPhysics && VALID_HOVERS.has(raw.hoverPhysics)
        ? raw.hoverPhysics
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.hoverPhysics,
    motionSpeed:
      raw.motionSpeed && VALID_SPEEDS.has(raw.motionSpeed)
        ? raw.motionSpeed
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.motionSpeed,
    staggerMs:
      typeof raw.staggerMs === 'number' && !Number.isNaN(raw.staggerMs)
        ? Math.min(200, Math.max(0, Math.round(raw.staggerMs)))
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.staggerMs,
    allowVisitorStyleSwitch:
      typeof raw.allowVisitorStyleSwitch === 'boolean'
        ? raw.allowVisitorStyleSwitch
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.allowVisitorStyleSwitch,
    showCarouselCustomizerOnLive:
      typeof raw.showCarouselCustomizerOnLive === 'boolean'
        ? raw.showCarouselCustomizerOnLive
        : DEFAULT_PROJECTS_SHOWCASE_CONFIG.showCarouselCustomizerOnLive,
  };
}

export function getMotionDuration(speed: ProjectMotionSpeed): number {
  const found = MOTION_SPEED_OPTIONS.find((s) => s.value === speed);
  return found ? found.durationSec : 0.52;
}
