import React, { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  RotateCcw,
  Save,
  Type,
  Layers,
  BookOpen,
  Code2,
  Cpu,
  Wrench,
  Briefcase,
  Award,
  Trophy,
  MessageSquareQuote,
  Mail,
  LayoutGrid,
  Lock,
  Eye,
} from 'lucide-react';
import AdminSectionLayoutPreviewModal, {
  PreviewableLayoutSection,
} from './AdminSectionLayoutPreviewModal';
import { ProfileItem } from '../../data/cmsMockData';
import {
  mergeProfileObjects,
  readLocalProfileOverrides,
  saveProfilePatch,
} from '../../utils/profileSync';
import { fetchProfileFromFirestore } from '../../services/firestoreProfileSync';
import {
  PROJECTS_ANIMATION_STYLES,
  ProjectShowcaseStyle,
  sanitizeProjectsShowcaseConfig,
} from '../../utils/projectsAnimationConfig';
import {
  ARTICLES_SHOWCASE_STYLES,
  ArticleShowcaseStyle,
  sanitizeArticlesShowcaseConfig,
} from '../../utils/articlesAnimationConfig';
import {
  ABOUT_HERO_LAYOUTS,
  ACHIEVEMENTS_LAYOUTS,
  CERTIFICATES_LAYOUTS,
  CODING_PROFILES_LAYOUTS,
  EXPERIENCE_EDUCATION_LAYOUTS,
  LayoutOptionMeta,
  SKILLS_LAYOUTS,
  SectionLayoutsConfig,
  TESTIMONIALS_LAYOUTS,
  TOOLS_LAYOUTS,
  sanitizeSectionLayoutsConfig,
} from '../../utils/sectionLayoutsConfig';

interface SectionHeadingsPageProps {
  profile: ProfileItem;
  onProfileUpdated: (updated: ProfileItem) => void;
  onTriggerToast?: (message: string, type?: 'success' | 'error') => void;
  onCloudSynced?: (updatedAtIso: string, label: string) => void;
  onCloudError?: (err: { code: string; message: string; section?: string }) => void;
}

type ManagedLayoutSectionId =
  | 'aboutHero'
  | 'projects'
  | 'articles'
  | 'coding'
  | 'skills'
  | 'tools'
  | 'experience'
  | 'certificates'
  | 'achievements'
  | 'testimonials';

interface SectionCopyDefinition {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: keyof ProfileItem;
  headingKey: keyof ProfileItem;
  subtitleKey: keyof ProfileItem;
  extraHeadingKey?: keyof ProfileItem;
  extraHeadingLabel?: string;
  layoutSectionId?: ManagedLayoutSectionId;
  defaults: {
    badge?: string;
    heading: string;
    subtitle: string;
    extraHeading?: string;
  };
}

const SECTION_DEFINITIONS: SectionCopyDefinition[] = [
  {
    id: 'aboutHero',
    label: 'Hero & About Section',
    icon: LayoutGrid,
    badgeKey: 'heroBadge',
    headingKey: 'aboutHeading',
    subtitleKey: 'heroDescription',
    layoutSectionId: 'aboutHero',
    defaults: {
      badge: 'PRINCIPAL SYSTEMS ARCHITECT',
      heading: 'A Journey of Technical Rigor & Aesthetic Execution',
      subtitle:
        'I design and build resilient cloud systems, real-time analytics engines, and gorgeous web-based developer interfaces that scale dynamically.',
    },
  },
  {
    id: 'projects',
    label: 'Projects Section',
    icon: Layers,
    badgeKey: 'projectsBadge',
    headingKey: 'projectsHeading',
    subtitleKey: 'projectsSubtitle',
    layoutSectionId: 'projects',
    defaults: {
      badge: 'Featured Engineering Work',
      heading: 'Selected Case Studies & Production Systems',
      subtitle:
        'End-to-end cloud architectures, distributed microservices, and interactive full-stack applications.',
    },
  },
  {
    id: 'articles',
    label: 'Articles & Publications',
    icon: BookOpen,
    badgeKey: 'articlesBadge',
    headingKey: 'articlesHeading',
    subtitleKey: 'articlesSubtitle',
    layoutSectionId: 'articles',
    defaults: {
      badge: 'Engineering Journal',
      heading: 'Technical Articles & Deep Dives',
      subtitle:
        'Architecture essays, performance engineering notes, and distributed systems case studies.',
    },
  },
  {
    id: 'coding',
    label: 'Coding Profiles',
    icon: Code2,
    badgeKey: 'codingProfilesBadge',
    headingKey: 'codingProfilesHeading',
    subtitleKey: 'codingProfilesSubtitle',
    layoutSectionId: 'coding',
    defaults: {
      badge: 'Live Competitive Engineering',
      heading: 'Algorithmic Profiles & Open-Source Activity',
      subtitle:
        'Real-time verified ratings, solved problems, and commit momentum synced directly from public developer profiles.',
    },
  },
  {
    id: 'skills',
    label: 'Skills & Technologies',
    icon: Cpu,
    badgeKey: 'skillsBadge',
    headingKey: 'skillsHeading',
    subtitleKey: 'skillsSubtitle',
    layoutSectionId: 'skills',
    defaults: {
      badge: 'Technical Stack & Depth',
      heading: 'Skills & Core Technologies',
      subtitle:
        'Production-tested languages, frameworks, data engines, and cloud architecture domains.',
    },
  },
  {
    id: 'tools',
    label: 'Tools & Ecosystem',
    icon: Wrench,
    badgeKey: 'toolsBadge',
    headingKey: 'toolsHeading',
    subtitleKey: 'toolsSubtitle',
    layoutSectionId: 'tools',
    defaults: {
      badge: 'Daily Engineering Workbench',
      heading: 'Tools, Platforms & Infrastructure',
      subtitle:
        'The developer platforms, observability suites, IDEs, and deployment workflows behind every release.',
    },
  },
  {
    id: 'experience',
    label: 'Experience & Education',
    icon: Briefcase,
    badgeKey: 'experienceBadge',
    headingKey: 'experienceHeading',
    subtitleKey: 'experienceSubtitle',
    layoutSectionId: 'experience',
    defaults: {
      badge: 'Career Trajectory & Academics',
      heading: 'Engineering Experience & Education',
      subtitle:
        'Hands-on production leadership, architectural ownership, and computer science foundations.',
    },
  },
  {
    id: 'certificates',
    label: 'Certifications',
    icon: Award,
    badgeKey: 'certificatesBadge',
    headingKey: 'certificatesHeading',
    subtitleKey: 'certificatesSubtitle',
    layoutSectionId: 'certificates',
    defaults: {
      badge: 'Verified Credentials',
      heading: 'Industry Certifications & Licenses',
      subtitle:
        'Accredited cloud, backend, and security certifications backed by verifiable credentials.',
    },
  },
  {
    id: 'achievements',
    label: 'Achievements & Awards',
    icon: Trophy,
    badgeKey: 'achievementsBadge',
    headingKey: 'achievementsHeading',
    subtitleKey: 'achievementsSubtitle',
    layoutSectionId: 'achievements',
    defaults: {
      badge: 'Recognition & Milestones',
      heading: 'Key Achievements & Honors',
      subtitle:
        'Competitive programming rankings, hackathon victories, and measurable engineering impact.',
    },
  },
  {
    id: 'testimonials',
    label: 'Testimonials',
    icon: MessageSquareQuote,
    badgeKey: 'testimonialsBadge',
    headingKey: 'testimonialsHeading',
    subtitleKey: 'testimonialsSubtitle',
    layoutSectionId: 'testimonials',
    defaults: {
      badge: 'Peer Endorsements',
      heading: 'What Engineering Leaders Say',
      subtitle:
        'Feedback from colleagues, mentors, and stakeholders on production delivery and system reliability.',
    },
  },
  {
    id: 'contact',
    label: 'Contact Section',
    icon: Mail,
    badgeKey: 'contactSubheading',
    headingKey: 'contactHeading',
    subtitleKey: 'contactDescription',
    extraHeadingKey: 'contactFormTitle',
    extraHeadingLabel: 'Contact Form Title',
    defaults: {
      badge: 'Initiate Contact',
      heading: "Let's build resilient systems together.",
      subtitle:
        'Available for Principal Engineering roles, distributed systems consulting, and technical advisory.',
      extraHeading: 'Send Direct Message',
    },
  },
];

function getLayoutOptionsForSection(sectionId: ManagedLayoutSectionId): LayoutOptionMeta[] {
  switch (sectionId) {
    case 'aboutHero':
      return ABOUT_HERO_LAYOUTS;
    case 'projects':
      return PROJECTS_ANIMATION_STYLES.map((s) => ({
        id: s.id,
        label: s.label,
        shortLabel: s.shortLabel,
        description: s.description,
      }));
    case 'articles':
      return ARTICLES_SHOWCASE_STYLES.map((s) => ({
        id: s.id,
        label: s.label,
        shortLabel: s.shortLabel,
        description: s.description,
      }));
    case 'coding':
      return CODING_PROFILES_LAYOUTS;
    case 'skills':
      return SKILLS_LAYOUTS;
    case 'tools':
      return TOOLS_LAYOUTS;
    case 'experience':
      return EXPERIENCE_EDUCATION_LAYOUTS;
    case 'certificates':
      return CERTIFICATES_LAYOUTS;
    case 'achievements':
      return ACHIEVEMENTS_LAYOUTS;
    case 'testimonials':
      return TESTIMONIALS_LAYOUTS;
  }
}

export default function SectionHeadingsPage({
  profile,
  onProfileUpdated,
  onTriggerToast,
  onCloudSynced,
  onCloudError,
}: SectionHeadingsPageProps) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [savingAll, setSavingAll] = useState(false);
  const [savingSectionId, setSavingSectionId] = useState<string | null>(null);
  const [savedSectionId, setSavedSectionId] = useState<string | null>(null);
  const [savedAllSuccess, setSavedAllSuccess] = useState(false);

  const [sectionLayouts, setSectionLayouts] = useState<SectionLayoutsConfig>(() =>
    sanitizeSectionLayoutsConfig(profile?.sectionLayouts)
  );
  const [projectsStyle, setProjectsStyle] = useState<ProjectShowcaseStyle>(
    () => sanitizeProjectsShowcaseConfig(profile?.projectsShowcaseConfig).activeStyle
  );
  const [articlesStyle, setArticlesStyle] = useState<ArticleShowcaseStyle>(
    () => sanitizeArticlesShowcaseConfig(profile?.articlesShowcaseConfig).activeStyle
  );
  const [savingLayoutFor, setSavingLayoutFor] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    managedId: ManagedLayoutSectionId;
    previewKey: PreviewableLayoutSection;
    label: string;
    initialLayoutId: string;
  } | null>(null);

  const toPreviewKey = (id: ManagedLayoutSectionId): PreviewableLayoutSection => {
    switch (id) {
      case 'coding':
        return 'codingProfiles';
      case 'experience':
        return 'experienceEducation';
      default:
        return id;
    }
  };

  const hydrateFromProfile = (src: Record<string, any>) => {
    const next: Record<string, string> = {};
    for (const def of SECTION_DEFINITIONS) {
      if (def.badgeKey) {
        next[def.badgeKey] =
          typeof src[def.badgeKey] === 'string' && src[def.badgeKey] !== ''
            ? src[def.badgeKey]
            : def.defaults.badge || '';
      }
      next[def.headingKey] =
        typeof src[def.headingKey] === 'string' && src[def.headingKey] !== ''
          ? src[def.headingKey]
          : def.defaults.heading;
      next[def.subtitleKey] =
        typeof src[def.subtitleKey] === 'string' && src[def.subtitleKey] !== ''
          ? src[def.subtitleKey]
          : def.defaults.subtitle;
      if (def.extraHeadingKey) {
        next[def.extraHeadingKey] =
          typeof src[def.extraHeadingKey] === 'string' && src[def.extraHeadingKey] !== ''
            ? src[def.extraHeadingKey]
            : def.defaults.extraHeading || '';
      }
    }
    setDraft(next);
    setSectionLayouts(sanitizeSectionLayoutsConfig(src?.sectionLayouts));
    setProjectsStyle(sanitizeProjectsShowcaseConfig(src?.projectsShowcaseConfig).activeStyle);
    setArticlesStyle(sanitizeArticlesShowcaseConfig(src?.articlesShowcaseConfig).activeStyle);
  };

  const parseTs = (value: unknown): number => {
    if (typeof value !== 'string' || !value) return 0;
    const t = Date.parse(value);
    return Number.isFinite(t) ? t : 0;
  };

  const userChangedLayoutRef = React.useRef(false);
  const savingLayoutRef = React.useRef(false);
  const lastCloudVersionRef = React.useRef<number>(0);

  useEffect(() => {
    // Do not overwrite in-progress optimistic layout selection while saving
    if (savingLayoutRef.current) return;

    const incomingVersion = Number((profile as any)?.__cloudVersion || 0);
    if (incomingVersion > 0 && incomingVersion < lastCloudVersionRef.current) {
      return;
    }

    const localOverrides = readLocalProfileOverrides();
    const localTs = Math.max(
      parseTs(localOverrides?.sectionLayoutsUpdatedAt),
      parseTs(localOverrides?.updatedAt)
    );
    const propTs = Math.max(
      parseTs((profile as any)?.sectionLayoutsUpdatedAt),
      parseTs((profile as any)?.updatedAt)
    );
    const localVersion = Number(localOverrides?.__cloudVersion || 0);

    // If the user just changed a layout locally before signing in to Google,
    // preserve that unsynced local edit against an unchanged cloud snapshot.
    if (
      Boolean(localOverrides?.__unsyncedLocalEdit) &&
      localOverrides?.sectionLayouts &&
      incomingVersion <= localVersion &&
      localTs >= propTs
    ) {
      hydrateFromProfile(mergeProfileObjects(profile || {}, localOverrides));
      return;
    }

    if ((profile as any)?.__cloudSynced) {
      if (incomingVersion > 0) {
        lastCloudVersionRef.current = Math.max(lastCloudVersionRef.current, incomingVersion);
      }
      hydrateFromProfile(profile || {});
      return;
    }

    const merged =
      localOverrides?.sectionLayouts && localTs > propTs
        ? mergeProfileObjects(profile || {}, localOverrides)
        : profile || {};
    hydrateFromProfile(merged);
  }, [profile]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cloudProfile, serverProfile] = await Promise.all([
          fetchProfileFromFirestore().catch(() => null),
          fetch(`/api/profile?t=${Date.now()}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);
        if (!active || userChangedLayoutRef.current || savingLayoutRef.current) return;
        let merged: Record<string, any> = { ...(profile || {}), ...(serverProfile || {}) };
        if (cloudProfile) {
          const cloudVersion = Number(cloudProfile.__cloudVersion || 0);
          if (cloudVersion > 0) {
            lastCloudVersionRef.current = Math.max(lastCloudVersionRef.current, cloudVersion);
          }
          merged = mergeProfileObjects(merged, cloudProfile);
          const localOverrides = readLocalProfileOverrides();
          if (
            Boolean(localOverrides?.__unsyncedLocalEdit) &&
            cloudVersion <= Number(localOverrides?.__cloudVersion || 0) &&
            Math.max(
              parseTs(localOverrides?.sectionLayoutsUpdatedAt),
              parseTs(localOverrides?.updatedAt)
            ) >=
              Math.max(
                parseTs(merged.sectionLayoutsUpdatedAt),
                parseTs(merged.updatedAt)
              )
          ) {
            merged = mergeProfileObjects(merged, localOverrides);
          }
        } else {
          const localOverrides = readLocalProfileOverrides();
          const localTs = Math.max(
            parseTs(localOverrides?.sectionLayoutsUpdatedAt),
            parseTs(localOverrides?.updatedAt)
          );
          const serverTs = Math.max(
            parseTs(merged.sectionLayoutsUpdatedAt),
            parseTs(merged.updatedAt)
          );
          if (localOverrides && localTs > serverTs) {
            merged = mergeProfileObjects(merged, localOverrides);
          }
        }
        hydrateFromProfile(merged);
      } catch {}
    })();

    return () => {
      active = false;
    };
  }, []);

  const setField = (key: string, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const getActiveLayoutId = (sectionId: ManagedLayoutSectionId): string => {
    switch (sectionId) {
      case 'aboutHero':
        return sectionLayouts.aboutHero;
      case 'projects':
        return projectsStyle;
      case 'articles':
        return articlesStyle;
      case 'coding':
        return sectionLayouts.codingProfiles;
      case 'skills':
        return sectionLayouts.skills;
      case 'tools':
        return sectionLayouts.tools;
      case 'experience':
        return sectionLayouts.experienceEducation;
      case 'certificates':
        return sectionLayouts.certificates;
      case 'achievements':
        return sectionLayouts.achievements;
      case 'testimonials':
        return sectionLayouts.testimonials;
    }
  };

  const handlePublishLayout = async (
    sectionId: ManagedLayoutSectionId,
    nextLayoutId: string,
    label: string
  ) => {
    userChangedLayoutRef.current = true;
    savingLayoutRef.current = true;
    setSavingLayoutFor(sectionId);
    try {
      let patch: Record<string, any> = {};

      if (sectionId === 'projects') {
        setProjectsStyle(nextLayoutId as ProjectShowcaseStyle);
        patch = {
          projectsShowcaseConfig: {
            activeStyle: nextLayoutId as ProjectShowcaseStyle,
            allowVisitorStyleSwitch: false,
          },
        };
      } else if (sectionId === 'articles') {
        setArticlesStyle(nextLayoutId as ArticleShowcaseStyle);
        patch = {
          articlesShowcaseConfig: {
            activeStyle: nextLayoutId as ArticleShowcaseStyle,
            allowVisitorStyleSwitch: false,
          },
        };
      } else {
        const keyMap: Record<
          Exclude<ManagedLayoutSectionId, 'projects' | 'articles'>,
          keyof Omit<SectionLayoutsConfig, 'allowVisitorLayoutSwitch'>
        > = {
          aboutHero: 'aboutHero',
          coding: 'codingProfiles',
          skills: 'skills',
          tools: 'tools',
          experience: 'experienceEducation',
          certificates: 'certificates',
          achievements: 'achievements',
          testimonials: 'testimonials',
        };
        const fieldKey = keyMap[sectionId];
        setSectionLayouts((prev) => ({
          ...prev,
          [fieldKey]: nextLayoutId,
          allowVisitorLayoutSwitch: false,
        }));
        // Send ONLY the changed key so saveProfilePatch deep-merges it onto the authoritative Firestore document
        patch = {
          sectionLayouts: {
            [fieldKey]: nextLayoutId,
            allowVisitorLayoutSwitch: false,
          },
        };
      }

      const res = await saveProfilePatch(patch);
      if (res.ok) {
        const returnedVersion = Number(res.profile?.__cloudVersion || 0);
        if (returnedVersion > 0) {
          lastCloudVersionRef.current = Math.max(lastCloudVersionRef.current, returnedVersion);
        }
        const updatedProfile = mergeProfileObjects(
          profile || {},
          mergeProfileObjects(res.profile || {}, patch)
        ) as ProfileItem;
        hydrateFromProfile(updatedProfile);
        onProfileUpdated(updatedProfile);
        if (res.cloudSynced) {
          onCloudSynced?.(res.updatedAtIso || new Date().toISOString(), `${label} Layout`);
          onTriggerToast?.(`${label} default layout synced live to Cloud!`, 'success');
        } else {
          if (res.errorCode && res.errorMessage && res.errorCode !== 'auth/not-signed-in') {
            onCloudError?.({ code: res.errorCode, message: res.errorMessage, section: `${label} Layout` });
          }
          onTriggerToast?.(`${label} layout saved locally. Sign in with Google above to sync live to Cloud.`, 'success');
        }
      } else {
        if (res.errorCode && res.errorMessage) {
          onCloudError?.({ code: res.errorCode, message: res.errorMessage, section: `${label} Layout` });
        }
        onTriggerToast?.(res.errorMessage || `Failed to update ${label} layout.`, 'error');
      }
    } catch {
      onTriggerToast?.(`Error updating ${label} layout.`, 'error');
    } finally {
      savingLayoutRef.current = false;
      setSavingLayoutFor(null);
    }
  };

  const handleSaveSection = async (def: SectionCopyDefinition) => {
    setSavingSectionId(def.id);
    try {
      const patch: Record<string, string> = {
        [def.headingKey]: (draft[def.headingKey] || '').trim(),
        [def.subtitleKey]: (draft[def.subtitleKey] || '').trim(),
      };
      if (def.badgeKey) {
        patch[def.badgeKey] = (draft[def.badgeKey] || '').trim();
      }
      if (def.extraHeadingKey) {
        patch[def.extraHeadingKey] = (draft[def.extraHeadingKey] || '').trim();
      }

      const res = await saveProfilePatch(patch);
      if (res.ok) {
        onProfileUpdated({ ...profile, ...(res.profile || patch) } as ProfileItem);
        setSavedSectionId(def.id);
        setTimeout(() => setSavedSectionId((curr) => (curr === def.id ? null : curr)), 2200);
        if (res.cloudSynced) {
          onCloudSynced?.(res.updatedAtIso || new Date().toISOString(), def.label);
          onTriggerToast?.(`${def.label} copy synced live to Cloud!`, 'success');
        } else {
          if (res.errorCode && res.errorMessage) {
            onCloudError?.({ code: res.errorCode, message: res.errorMessage, section: def.label });
          }
          onTriggerToast?.(`${def.label} saved locally. Sign in with Google above to sync to Cloud.`, 'success');
        }
      } else {
        if (res.errorCode && res.errorMessage) {
          onCloudError?.({ code: res.errorCode, message: res.errorMessage, section: def.label });
        }
        onTriggerToast?.(res.errorMessage || `Failed to save ${def.label} copy.`, 'error');
      }
    } catch {
      onTriggerToast?.(`Error saving ${def.label} copy.`, 'error');
    } finally {
      setSavingSectionId(null);
    }
  };

  const handleResetSection = (def: SectionCopyDefinition) => {
    setDraft((prev) => ({
      ...prev,
      ...(def.badgeKey ? { [def.badgeKey]: def.defaults.badge || '' } : {}),
      [def.headingKey]: def.defaults.heading,
      [def.subtitleKey]: def.defaults.subtitle,
      ...(def.extraHeadingKey ? { [def.extraHeadingKey]: def.defaults.extraHeading || '' } : {}),
    }));
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    setSavedAllSuccess(false);
    try {
      const patch: Record<string, string> = {};
      for (const [key, val] of Object.entries(draft)) {
        patch[key] = (val || '').trim();
      }
      const res = await saveProfilePatch(patch);
      if (res.ok) {
        onProfileUpdated({ ...profile, ...(res.profile || patch) } as ProfileItem);
        setSavedAllSuccess(true);
        setTimeout(() => setSavedAllSuccess(false), 2500);
        if (res.cloudSynced) {
          onCloudSynced?.(res.updatedAtIso || new Date().toISOString(), 'Section Headings');
          onTriggerToast?.('All website section headings synced live to Cloud!', 'success');
        } else {
          if (res.errorCode && res.errorMessage) {
            onCloudError?.({ code: res.errorCode, message: res.errorMessage, section: 'Section Headings' });
          }
          onTriggerToast?.('Section headings saved locally. Sign in with Google above to sync to Cloud.', 'success');
        }
      } else {
        if (res.errorCode && res.errorMessage) {
          onCloudError?.({ code: res.errorCode, message: res.errorMessage, section: 'Section Headings' });
        }
        onTriggerToast?.(res.errorMessage || 'Failed to save section headings.', 'error');
      }
    } catch {
      onTriggerToast?.('Error saving section headings.', 'error');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/70 border border-white/[0.08] rounded-2xl p-5 sm:p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Type className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Section Headings &amp; Live Layouts
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Control the default visual layout, eyebrow label, heading, and subtitle for every single section of your portfolio. Layout clicks publish live immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="min-h-[42px] px-4 py-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap">
            <Lock className="w-3.5 h-3.5" />
            <span>Admin-Only Layouts Active</span>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={savingAll}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {savingAll ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : savedAllSuccess ? (
              <Check className="w-4 h-4" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{savedAllSuccess ? 'All Published Live!' : 'Save All Copy'}</span>
          </button>
        </div>
      </div>

      {/* Section Cards Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {SECTION_DEFINITIONS.map((def) => {
          const Icon = def.icon;
          const isSavingThis = savingSectionId === def.id;
          const isSavedThis = savedSectionId === def.id;
          const layoutOptions = def.layoutSectionId
            ? getLayoutOptionsForSection(def.layoutSectionId)
            : [];
          const activeLayoutId = def.layoutSectionId
            ? getActiveLayoutId(def.layoutSectionId)
            : '';

          return (
            <div
              key={def.id}
              className="rounded-2xl bg-slate-900/65 border border-white/[0.08] p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 border border-white/[0.08] flex items-center justify-center text-emerald-400 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-white truncate">{def.label}</h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleResetSection(def)}
                      title="Restore default copy"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-white/[0.07] text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Default</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveSection(def)}
                      disabled={isSavingThis}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isSavingThis ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isSavedThis ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Save className="w-3 h-3" />
                      )}
                      <span>{isSavedThis ? 'Saved' : 'Save Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Default Layout Selector Bar (Instant Publish + Interactive Demo Preview) */}
                {def.layoutSectionId && layoutOptions.length > 0 && (
                  <div className="rounded-xl bg-slate-950/75 border border-white/[0.07] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-400 inline-flex items-center gap-1.5">
                        <LayoutGrid className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Live Website Layout ({layoutOptions.length} styles)</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {savingLayoutFor === def.layoutSectionId && (
                          <span className="text-emerald-400 inline-flex items-center gap-1">
                            <Loader2 className="w-3 h-3 animate-spin" /> Publishing...
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewTarget({
                              managedId: def.layoutSectionId!,
                              previewKey: toPreviewKey(def.layoutSectionId!),
                              label: def.label,
                              initialLayoutId: activeLayoutId,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-sans font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview Demo</span>
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {layoutOptions.map((opt) => {
                        const isSelected = activeLayoutId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              handlePublishLayout(def.layoutSectionId!, opt.id, def.label)
                            }
                            title={opt.description}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'bg-emerald-500 text-slate-950 font-semibold'
                                : 'bg-slate-900 border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/[0.2]'
                            }`}
                          >
                            {opt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {def.badgeKey && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono text-slate-400 block">
                      Eyebrow / Top Label
                    </label>
                    <input
                      type="text"
                      value={draft[def.badgeKey] ?? ''}
                      onChange={(e) => setField(def.badgeKey as string, e.target.value)}
                      placeholder={def.defaults.badge}
                      className="w-full h-10 rounded-lg bg-slate-950/90 border border-white/[0.09] px-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-400/60"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-slate-400 block">
                    Main Heading
                  </label>
                  <input
                    type="text"
                    value={draft[def.headingKey] ?? ''}
                    onChange={(e) => setField(def.headingKey as string, e.target.value)}
                    placeholder={def.defaults.heading}
                    className="w-full h-10 rounded-lg bg-slate-950/90 border border-white/[0.09] px-3 text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-400/60"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-slate-400 block">
                    Subtitle / Description
                  </label>
                  <textarea
                    rows={2}
                    value={draft[def.subtitleKey] ?? ''}
                    onChange={(e) => setField(def.subtitleKey as string, e.target.value)}
                    placeholder={def.defaults.subtitle}
                    className="w-full rounded-lg bg-slate-950/90 border border-white/[0.09] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-400/60 resize-none"
                  />
                </div>

                {def.extraHeadingKey && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono text-slate-400 block">
                      {def.extraHeadingLabel || 'Secondary Heading'}
                    </label>
                    <input
                      type="text"
                      value={draft[def.extraHeadingKey] ?? ''}
                      onChange={(e) => setField(def.extraHeadingKey as string, e.target.value)}
                      placeholder={def.defaults.extraHeading}
                      className="w-full h-10 rounded-lg bg-slate-950/90 border border-white/[0.09] px-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-400/60"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {previewTarget && (
        <AdminSectionLayoutPreviewModal
          isOpen={true}
          sectionKey={previewTarget.previewKey}
          sectionTitle={previewTarget.label}
          liveLayoutId={getActiveLayoutId(previewTarget.managedId)}
          initialPreviewLayoutId={previewTarget.initialLayoutId}
          onPublishLayout={async (layoutId) => {
            setPreviewTarget((prev) => (prev ? { ...prev, initialLayoutId: layoutId } : prev));
            await handlePublishLayout(
              previewTarget.managedId,
              layoutId,
              previewTarget.label
            );
          }}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
