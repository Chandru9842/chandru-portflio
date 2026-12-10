export type AboutHeroLayoutStyle =
  | 'half-arc-portrait'
  | 'dark-half-arc'
  | 'orbital-editorial'
  | 'studio-obsidian'
  | 'monochrome-spotlight'
  | 'midnight-cyan'
  | 'aurora-violet'
  | 'orbit-halo'
  | 'bento-flagship'
  | 'editorial-monograph'
  | 'cinematic-split'
  | 'minimal-executive';

export type CodingProfilesLayoutStyle =
  | 'arena-cards'
  | 'telemetry-grid'
  | 'dossier-rows'
  | 'spotlight-deck'
  | 'compact-matrix';

export type SkillsLayoutStyle =
  | 'enterprise-stack'
  | 'ledger'
  | 'layers'
  | 'proficiency-matrix'
  | 'compact-directory';

export type ToolsLayoutStyle =
  | 'desk'
  | 'workflow'
  | 'compact-dock'
  | 'stack-directory';

export type ExperienceEducationLayoutStyle =
  | 'linkedin-profile'
  | 'split-dossier'
  | 'chronological-timeline'
  | 'editorial-cards'
  | 'resume-sheet';

export type CertificatesLayoutStyle =
  | 'linkedin-licenses'
  | 'credential-ledger'
  | 'gallery-cards'
  | 'compact-registry';

export type AchievementsLayoutStyle =
  | 'editorial-honors'
  | 'trophy-grid'
  | 'timeline-list';

export type TestimonialsLayoutStyle =
  | 'spotlight-stage'
  | 'editorial-quotes'
  | 'card-grid'
  | 'compact-wall';

export interface SectionLayoutsConfig {
  allowVisitorLayoutSwitch: boolean;
  aboutHero: AboutHeroLayoutStyle;
  codingProfiles: CodingProfilesLayoutStyle;
  skills: SkillsLayoutStyle;
  tools: ToolsLayoutStyle;
  experienceEducation: ExperienceEducationLayoutStyle;
  certificates: CertificatesLayoutStyle;
  achievements: AchievementsLayoutStyle;
  testimonials: TestimonialsLayoutStyle;
}

export interface LayoutOptionMeta<T extends string = string> {
  id: T;
  label: string;
  shortLabel: string;
  description: string;
}

export const ABOUT_HERO_LAYOUTS: LayoutOptionMeta<AboutHeroLayoutStyle>[] = [
  {
    id: 'half-arc-portrait',
    label: 'Cream Half-Arc',
    shortLabel: 'Cream Arc',
    description: 'Warm cream editorial hero with serif greeting, bold uppercase name, outlined role title, crisp cutout portrait, and right-side rotating half-arc social icons.',
  },
  {
    id: 'dark-half-arc',
    label: 'Dark Half-Arc (Classic)',
    shortLabel: 'Dark Arc',
    description: 'Classic dark slate hero with serif display typography, subtle hand-drawn underline, matte dark pill CTAs, crisp cutout portrait, and right-side rotating half-arc social icons.',
  },
  {
    id: 'orbital-editorial',
    label: 'Orbital Editorial',
    shortLabel: 'Orbital',
    description: 'Editorial dark slate hero with serif display typography, circular portrait medallion, and full 360-degree rotating orbital rings.',
  },
  {
    id: 'studio-obsidian',
    label: 'Obsidian Studio',
    shortLabel: 'Obsidian',
    description: 'Matte obsidian hero with vibrant amber-orange role display, circular studio portrait halo, dual CTAs, and 3-column metrics strip.',
  },
  {
    id: 'monochrome-spotlight',
    label: 'Monochrome Spotlight',
    shortLabel: 'Spotlight',
    description: 'Dramatic black-and-white centered studio portrait with bold overlaid display typography and interactive scroll affordance.',
  },
  {
    id: 'midnight-cyan',
    label: 'Midnight Cyan',
    shortLabel: 'Midnight',
    description: 'Deep marine-navy split hero with electric cyan accents, crisp action pair, and seamlessly blended right-side portrait.',
  },
  {
    id: 'aurora-violet',
    label: 'Aurora Violet',
    shortLabel: 'Aurora',
    description: 'Radiant violet-indigo studio frame with cyan-to-purple gradient role typography, pill CTA, and soft-blended portrait.',
  },
  {
    id: 'orbit-halo',
    label: 'Orbit Halo',
    shortLabel: 'Orbit',
    description: 'Stacked bold intro with glowing coral CTA, concentric orange orbit portrait ring, and floating frosted-glass KPI badges.',
  },
  {
    id: 'bento-flagship',
    label: 'Bento Flagship',
    shortLabel: 'Flagship',
    description: 'Signature architectural hero split, 4-column quantitative proof bar, interactive Story/Mission bento, and domain marquee.',
  },
  {
    id: 'editorial-monograph',
    label: 'Editorial Monograph',
    shortLabel: 'Monograph',
    description: 'High-contrast magazine opener with oversized architectural headline, tall studio portrait, and 3-column hairline dossier.',
  },
  {
    id: 'cinematic-split',
    label: 'Studio Stage',
    shortLabel: 'Studio',
    description: 'Portrait-first studio showcase with kinetic role spotlight, direct quick-facts rail, and full-width metrics strip.',
  },
  {
    id: 'minimal-executive',
    label: 'Executive Minimal',
    shortLabel: 'Executive',
    description: 'Linear-inspired ultra-clean typographic opener with inline avatar lockup and scannable career brief.',
  },
];

export const CODING_PROFILES_LAYOUTS: LayoutOptionMeta<CodingProfilesLayoutStyle>[] = [
  {
    id: 'arena-cards',
    label: 'Arena Cards',
    shortLabel: 'Arena',
    description: 'Signature coding arena cards with rating velocity sparkline, consistency matrix, and dossier drawer.',
  },
  {
    id: 'telemetry-grid',
    label: 'Telemetry Grid',
    shortLabel: 'Grid',
    description: '3-column live platform cards with difficulty breakdown and recent activity.',
  },
  {
    id: 'dossier-rows',
    label: 'Dossier Ledger',
    shortLabel: 'Ledger',
    description: 'Full-width editorial rows with live stats, breakdown bars, and expandable notes.',
  },
  {
    id: 'spotlight-deck',
    label: 'Spotlight Stage',
    shortLabel: 'Spotlight',
    description: 'Interactive platform selector paired with a deep live telemetry stage.',
  },
  {
    id: 'compact-matrix',
    label: 'Compact Matrix',
    shortLabel: 'Matrix',
    description: 'Flush 1px architectural matrix showing every coding handle and rank at a glance.',
  },
];

export const SKILLS_LAYOUTS: LayoutOptionMeta<SkillsLayoutStyle>[] = [
  {
    id: 'enterprise-stack',
    label: 'Stack & Systems',
    shortLabel: 'Enterprise',
    description: 'High-contrast enterprise light Bento matrix with grayscale-to-color icons, proof tags, and interactive production architecture flow.',
  },
  {
    id: 'ledger',
    label: 'Index & Inspector',
    shortLabel: 'Index',
    description: 'Asymmetric domain ledger paired with a sticky architectural dossier inspector.',
  },
  {
    id: 'layers',
    label: 'Architecture Map',
    shortLabel: 'Layers',
    description: 'Horizontal full-stack system bands organized by engineering domain.',
  },
  {
    id: 'proficiency-matrix',
    label: 'Capability Matrix',
    shortLabel: 'Matrix',
    description: 'Structured 3-column capability cards with years, applied skills, and project count.',
  },
  {
    id: 'compact-directory',
    label: 'Compact Directory',
    shortLabel: 'Directory',
    description: 'Dense typographic stack index for fast recruiter and peer scanning.',
  },
];

export const TOOLS_LAYOUTS: LayoutOptionMeta<ToolsLayoutStyle>[] = [
  {
    id: 'desk',
    label: 'Engineering Desk',
    shortLabel: 'Desk',
    description: 'Focused CLI command spotlight above a 1px precision bento dock.',
  },
  {
    id: 'workflow',
    label: 'Delivery Workflow',
    shortLabel: 'Workflow',
    description: 'Ordered by authoring, persistence, interface, cloud, and QA pipeline stages.',
  },
  {
    id: 'compact-dock',
    label: 'Minimal Dock',
    shortLabel: 'Dock',
    description: 'Clean studio grid highlighting icons, domains, experience, and descriptions.',
  },
  {
    id: 'stack-directory',
    label: 'CLI Registry',
    shortLabel: 'CLI Index',
    description: 'Hairline command-line directory with instant one-click copy for every tool.',
  },
];

export const EXPERIENCE_EDUCATION_LAYOUTS: LayoutOptionMeta<ExperienceEducationLayoutStyle>[] = [
  {
    id: 'linkedin-profile',
    label: 'LinkedIn Profile',
    shortLabel: 'LinkedIn',
    description: 'Signature LinkedIn-style Experience & Education cards with company/college logos, grouped role progression rails, and inline skills.',
  },
  {
    id: 'split-dossier',
    label: 'Split Dossier',
    shortLabel: 'Dossier',
    description: 'Swiss editorial 2-column date rail with expandable deliverables and stack.',
  },
  {
    id: 'chronological-timeline',
    label: 'Vertical Timeline',
    shortLabel: 'Timeline',
    description: 'Connected chronological progression spine across roles and academic degrees.',
  },
  {
    id: 'editorial-cards',
    label: 'Editorial Cards',
    shortLabel: 'Cards',
    description: 'Balanced 2-column career and academic cards with inline technology summaries.',
  },
  {
    id: 'resume-sheet',
    label: 'Executive CV Sheet',
    shortLabel: 'CV Sheet',
    description: 'Structured, scannable executive curriculum vitae layout in one clean sheet.',
  },
];

export const CERTIFICATES_LAYOUTS: LayoutOptionMeta<CertificatesLayoutStyle>[] = [
  {
    id: 'linkedin-licenses',
    label: 'LinkedIn Licenses',
    shortLabel: 'LinkedIn',
    description: 'Signature LinkedIn Licenses & certifications card with issuer logo, issued date, credential ID, Show credential button, and inline skills.',
  },
  {
    id: 'credential-ledger',
    label: 'Credential Ledger',
    shortLabel: 'Ledger',
    description: 'Numbered hairline registry with expandable syllabus scope and ID copy.',
  },
  {
    id: 'gallery-cards',
    label: 'Gallery Cards',
    shortLabel: 'Cards',
    description: 'Flush 3-column architectural credential cards with verify and inspect actions.',
  },
  {
    id: 'compact-registry',
    label: 'Compact Registry',
    shortLabel: 'Compact',
    description: 'Dense single-line accreditation table for instant verification.',
  },
];

export const ACHIEVEMENTS_LAYOUTS: LayoutOptionMeta<AchievementsLayoutStyle>[] = [
  {
    id: 'editorial-honors',
    label: 'Editorial Spotlight',
    shortLabel: 'Spotlight',
    description: 'Asymmetric lead honor paired with a flush 2-column editorial honors grid.',
  },
  {
    id: 'trophy-grid',
    label: 'Honors Grid',
    shortLabel: 'Grid',
    description: 'Balanced 3-column visual honor cards with media frames and proof links.',
  },
  {
    id: 'timeline-list',
    label: 'Milestones Ledger',
    shortLabel: 'Ledger',
    description: 'Clean hairline chronological honors list with dates, organizations, and story links.',
  },
];

export const TESTIMONIALS_LAYOUTS: LayoutOptionMeta<TestimonialsLayoutStyle>[] = [
  {
    id: 'spotlight-stage',
    label: 'Spotlight Stage',
    shortLabel: 'Spotlight',
    description: 'Focused single-endorsement showcase with navigation and autoplay.',
  },
  {
    id: 'editorial-quotes',
    label: 'Editorial Quotes',
    shortLabel: 'Editorial',
    description: '2-column magazine pull-quote layout with crisp typographic hierarchy.',
  },
  {
    id: 'card-grid',
    label: 'Endorsement Grid',
    shortLabel: 'Grid',
    description: 'Balanced multi-column endorsement cards displaying all recommendations together.',
  },
  {
    id: 'compact-wall',
    label: 'Endorsement Ledger',
    shortLabel: 'Ledger',
    description: 'Hairline full-width rows pairing recommender credentials with their full quote.',
  },
];

export const DEFAULT_SECTION_LAYOUTS_CONFIG: SectionLayoutsConfig = {
  allowVisitorLayoutSwitch: false,
  aboutHero: 'half-arc-portrait',
  codingProfiles: 'arena-cards',
  skills: 'enterprise-stack',
  tools: 'desk',
  experienceEducation: 'linkedin-profile',
  certificates: 'linkedin-licenses',
  achievements: 'editorial-honors',
  testimonials: 'spotlight-stage',
};

const VALID_ABOUT_HERO = new Set<AboutHeroLayoutStyle>(ABOUT_HERO_LAYOUTS.map((l) => l.id));
const VALID_CODING = new Set<CodingProfilesLayoutStyle>(CODING_PROFILES_LAYOUTS.map((l) => l.id));
const VALID_SKILLS = new Set<SkillsLayoutStyle>(SKILLS_LAYOUTS.map((l) => l.id));
const VALID_TOOLS = new Set<ToolsLayoutStyle>(TOOLS_LAYOUTS.map((l) => l.id));
const VALID_EXP = new Set<ExperienceEducationLayoutStyle>(EXPERIENCE_EDUCATION_LAYOUTS.map((l) => l.id));
const VALID_CERTS = new Set<CertificatesLayoutStyle>(CERTIFICATES_LAYOUTS.map((l) => l.id));
const VALID_ACH = new Set<AchievementsLayoutStyle>(ACHIEVEMENTS_LAYOUTS.map((l) => l.id));
const VALID_TESTIMONIALS = new Set<TestimonialsLayoutStyle>(TESTIMONIALS_LAYOUTS.map((l) => l.id));

export function sanitizeSectionLayoutsConfig(
  raw?: Partial<SectionLayoutsConfig> | null
): SectionLayoutsConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SECTION_LAYOUTS_CONFIG };
  }
  return {
    allowVisitorLayoutSwitch:
      typeof raw.allowVisitorLayoutSwitch === 'boolean'
        ? raw.allowVisitorLayoutSwitch
        : DEFAULT_SECTION_LAYOUTS_CONFIG.allowVisitorLayoutSwitch,
    aboutHero:
      raw.aboutHero && VALID_ABOUT_HERO.has(raw.aboutHero)
        ? raw.aboutHero
        : DEFAULT_SECTION_LAYOUTS_CONFIG.aboutHero,
    codingProfiles:
      raw.codingProfiles && VALID_CODING.has(raw.codingProfiles)
        ? raw.codingProfiles
        : DEFAULT_SECTION_LAYOUTS_CONFIG.codingProfiles,
    skills:
      raw.skills && VALID_SKILLS.has(raw.skills)
        ? raw.skills
        : DEFAULT_SECTION_LAYOUTS_CONFIG.skills,
    tools:
      raw.tools && VALID_TOOLS.has(raw.tools)
        ? raw.tools
        : DEFAULT_SECTION_LAYOUTS_CONFIG.tools,
    experienceEducation:
      raw.experienceEducation && VALID_EXP.has(raw.experienceEducation)
        ? raw.experienceEducation
        : DEFAULT_SECTION_LAYOUTS_CONFIG.experienceEducation,
    certificates:
      raw.certificates && VALID_CERTS.has(raw.certificates)
        ? raw.certificates
        : DEFAULT_SECTION_LAYOUTS_CONFIG.certificates,
    achievements:
      raw.achievements && VALID_ACH.has(raw.achievements)
        ? raw.achievements
        : DEFAULT_SECTION_LAYOUTS_CONFIG.achievements,
    testimonials:
      raw.testimonials && VALID_TESTIMONIALS.has(raw.testimonials)
        ? raw.testimonials
        : DEFAULT_SECTION_LAYOUTS_CONFIG.testimonials,
  };
}
