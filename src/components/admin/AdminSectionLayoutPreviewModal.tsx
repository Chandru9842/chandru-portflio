import React, { useEffect, useMemo, useState } from 'react';
import { Check, Eye, LayoutGrid, Loader2, Sparkles, X } from 'lucide-react';
import AboutHeroSection from '../AboutHeroSection';
import ProjectsShowcaseEngine from '../ProjectsShowcaseEngine';
import ArticlesShowcaseEngine from '../ArticlesShowcaseEngine';
import LiveCodingProfilesSection from '../LiveCodingProfilesSection';
import SkillsArchitectureShowcase from '../SkillsArchitectureShowcase';
import ToolsEcosystemWorkbench from '../ToolsEcosystemWorkbench';
import ExperienceEducationShowcase from '../ExperienceEducationShowcase';
import CertificationsAchievementsShowcase from '../CertificationsAchievementsShowcase';
import TestimonialsShowcase from '../TestimonialsShowcase';
import {
  ABOUT_HERO_LAYOUTS,
  ACHIEVEMENTS_LAYOUTS,
  AboutHeroLayoutStyle,
  AchievementsLayoutStyle,
  CERTIFICATES_LAYOUTS,
  CODING_PROFILES_LAYOUTS,
  CertificatesLayoutStyle,
  CodingProfilesLayoutStyle,
  EXPERIENCE_EDUCATION_LAYOUTS,
  ExperienceEducationLayoutStyle,
  LayoutOptionMeta,
  SKILLS_LAYOUTS,
  SkillsLayoutStyle,
  TESTIMONIALS_LAYOUTS,
  TOOLS_LAYOUTS,
  TestimonialsLayoutStyle,
  ToolsLayoutStyle,
} from '../../utils/sectionLayoutsConfig';
import {
  PROJECTS_ANIMATION_STYLES,
  ProjectShowcaseStyle,
  sanitizeProjectsShowcaseConfig,
} from '../../utils/projectsAnimationConfig';
import {
  fetchProfileFromFirestore,
  mergeProfileRevisions,
} from '../../services/firestoreProfileSync';
import {
  ARTICLES_SHOWCASE_STYLES,
  ArticleShowcaseStyle,
  sanitizeArticlesShowcaseConfig,
} from '../../utils/articlesAnimationConfig';
import {
  initialAchievements,
  initialArticles,
  initialCertificates,
  initialCodingProfiles,
  initialEducation,
  initialExperiences,
  initialProfile,
  initialProjects,
  initialSkills,
  initialSocialLinks,
  initialTestimonials,
  initialTools,
  ProfileItem,
} from '../../data/cmsMockData';

export type PreviewableLayoutSection =
  | 'aboutHero'
  | 'projects'
  | 'articles'
  | 'codingProfiles'
  | 'skills'
  | 'tools'
  | 'experienceEducation'
  | 'certificates'
  | 'achievements'
  | 'testimonials';

interface AdminSectionLayoutPreviewModalProps {
  isOpen: boolean;
  sectionKey: PreviewableLayoutSection;
  sectionTitle: string;
  /** Currently published live layout ID */
  liveLayoutId: string;
  /** Optional initial layout to preview (defaults to liveLayoutId) */
  initialPreviewLayoutId?: string;
  /** Called when admin clicks "Set as Live Layout" */
  onPublishLayout: (layoutId: string) => Promise<void> | void;
  onClose: () => void;
}

const NOOP_SOUND_FX = {
  playHover: () => {},
  playClick: () => {},
  playModalOpen: () => {},
  playSuccess: () => {},
  playTab: () => {},
};

function getOptionsForSection(sectionKey: PreviewableLayoutSection): LayoutOptionMeta[] {
  switch (sectionKey) {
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
    case 'codingProfiles':
      return CODING_PROFILES_LAYOUTS;
    case 'skills':
      return SKILLS_LAYOUTS;
    case 'tools':
      return TOOLS_LAYOUTS;
    case 'experienceEducation':
      return EXPERIENCE_EDUCATION_LAYOUTS;
    case 'certificates':
      return CERTIFICATES_LAYOUTS;
    case 'achievements':
      return ACHIEVEMENTS_LAYOUTS;
    case 'testimonials':
      return TESTIMONIALS_LAYOUTS;
  }
}

async function fetchJsonSafe<T>(url: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(url);
    if (!res.ok) return fallback;
    const data = await res.json();
    return data ?? fallback;
  } catch {
    return fallback;
  }
}

const AdminSectionLayoutPreviewModal: React.FC<AdminSectionLayoutPreviewModalProps> = ({
  isOpen,
  sectionKey,
  sectionTitle,
  liveLayoutId,
  initialPreviewLayoutId,
  onPublishLayout,
  onClose,
}) => {
  const options = useMemo(() => getOptionsForSection(sectionKey), [sectionKey]);
  const [previewLayoutId, setPreviewLayoutId] = useState<string>(
    initialPreviewLayoutId || liveLayoutId || options[0]?.id || ''
  );
  const [publishing, setPublishing] = useState(false);
  const [publishedSuccess, setPublishedSuccess] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Live portfolio data snapshots for authentic previews
  const [profile, setProfile] = useState<ProfileItem>(initialProfile);
  const [projects, setProjects] = useState(initialProjects);
  const [articles, setArticles] = useState(initialArticles);
  const [skills, setSkills] = useState(initialSkills);
  const [tools, setTools] = useState(initialTools);
  const [codingProfiles, setCodingProfiles] = useState(initialCodingProfiles);
  const [experiences, setExperiences] = useState(initialExperiences);
  const [education, setEducation] = useState(initialEducation);
  const [certificates, setCertificates] = useState(initialCertificates);
  const [achievements, setAchievements] = useState(initialAchievements);
  const [testimonials, setTestimonials] = useState(initialTestimonials);
  const [socialLinks, setSocialLinks] = useState(initialSocialLinks);

  const prevOpenRef = React.useRef(false);
  const prevSectionKeyRef = React.useRef<PreviewableLayoutSection | null>(null);

  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    const sectionChanged = isOpen && prevSectionKeyRef.current !== sectionKey;
    prevOpenRef.current = isOpen;
    prevSectionKeyRef.current = isOpen ? sectionKey : null;

    if (justOpened || sectionChanged) {
      setPreviewLayoutId(initialPreviewLayoutId || liveLayoutId || options[0]?.id || '');
      setPublishedSuccess(false);
    }
  }, [isOpen, sectionKey, liveLayoutId, initialPreviewLayoutId, options]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingData(true);

    const ts = Date.now();
    const loadSectionData = async () => {
      const [pData, cloudProfile] = await Promise.all([
        fetchJsonSafe<ProfileItem>(`/api/profile?t=${ts}`, initialProfile),
        fetchProfileFromFirestore().catch(() => null),
      ]);
      const resolvedProfile = cloudProfile
        ? (mergeProfileRevisions(pData || initialProfile, cloudProfile, true) as ProfileItem)
        : pData;
      if (!cancelled && resolvedProfile) setProfile(resolvedProfile);

      switch (sectionKey) {
        case 'aboutHero': {
          const [sLinks, cProfs, projs, sks, exps, certs, achs] = await Promise.all([
            fetchJsonSafe(`/api/social-links?t=${ts}`, initialSocialLinks),
            fetchJsonSafe(`/api/coding-profiles?t=${ts}`, initialCodingProfiles),
            fetchJsonSafe(`/api/projects?t=${ts}`, initialProjects),
            fetchJsonSafe(`/api/skills?t=${ts}`, initialSkills),
            fetchJsonSafe(`/api/experiences?t=${ts}`, initialExperiences),
            fetchJsonSafe(`/api/certificates?t=${ts}`, initialCertificates),
            fetchJsonSafe(`/api/achievements?t=${ts}`, initialAchievements),
          ]);
          if (!cancelled) {
            if (Array.isArray(sLinks)) setSocialLinks(sLinks);
            if (Array.isArray(cProfs)) setCodingProfiles(cProfs);
            if (Array.isArray(projs)) setProjects(projs);
            if (Array.isArray(sks)) setSkills(sks);
            if (Array.isArray(exps)) setExperiences(exps);
            if (Array.isArray(certs)) setCertificates(certs);
            if (Array.isArray(achs)) setAchievements(achs);
          }
          break;
        }
        case 'projects': {
          const projs = await fetchJsonSafe(`/api/projects?t=${ts}`, initialProjects);
          if (!cancelled && Array.isArray(projs)) setProjects(projs);
          break;
        }
        case 'articles': {
          const arts = await fetchJsonSafe(`/api/articles?t=${ts}`, initialArticles);
          if (!cancelled && Array.isArray(arts)) setArticles(arts);
          break;
        }
        case 'codingProfiles': {
          const cProfs = await fetchJsonSafe(`/api/coding-profiles?t=${ts}`, initialCodingProfiles);
          if (!cancelled && Array.isArray(cProfs)) setCodingProfiles(cProfs);
          break;
        }
        case 'skills': {
          const [sks, projs] = await Promise.all([
            fetchJsonSafe(`/api/skills?t=${ts}`, initialSkills),
            fetchJsonSafe(`/api/projects?t=${ts}`, initialProjects),
          ]);
          if (!cancelled) {
            if (Array.isArray(sks)) setSkills(sks);
            if (Array.isArray(projs)) setProjects(projs);
          }
          break;
        }
        case 'tools': {
          const tls = await fetchJsonSafe(`/api/tools?t=${ts}`, initialTools);
          if (!cancelled && Array.isArray(tls)) setTools(tls);
          break;
        }
        case 'experienceEducation': {
          const [exps, edu, projs] = await Promise.all([
            fetchJsonSafe(`/api/experiences?t=${ts}`, initialExperiences),
            fetchJsonSafe(`/api/education?t=${ts}`, initialEducation),
            fetchJsonSafe(`/api/projects?t=${ts}`, initialProjects),
          ]);
          if (!cancelled) {
            if (Array.isArray(exps)) setExperiences(exps);
            if (Array.isArray(edu)) setEducation(edu);
            if (Array.isArray(projs)) setProjects(projs);
          }
          break;
        }
        case 'certificates':
        case 'achievements': {
          const [certs, achs] = await Promise.all([
            fetchJsonSafe(`/api/certificates?t=${ts}`, initialCertificates),
            fetchJsonSafe(`/api/achievements?t=${ts}`, initialAchievements),
          ]);
          if (!cancelled) {
            if (Array.isArray(certs)) setCertificates(certs);
            if (Array.isArray(achs)) setAchievements(achs);
          }
          break;
        }
        case 'testimonials': {
          const tests = await fetchJsonSafe(`/api/testimonials?t=${ts}`, initialTestimonials);
          if (!cancelled && Array.isArray(tests)) setTestimonials(tests);
          break;
        }
      }
      if (!cancelled) setLoadingData(false);
    };

    loadSectionData();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sectionKey]);

  if (!isOpen) return null;

  const activeMeta = options.find((o) => o.id === previewLayoutId) || options[0];
  const isAlreadyLive = previewLayoutId === liveLayoutId;

  const handleConfirmPublish = async () => {
    setPublishing(true);
    setPublishedSuccess(false);
    try {
      await onPublishLayout(previewLayoutId);
      setPublishedSuccess(true);
      setTimeout(() => setPublishedSuccess(false), 2000);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${sectionTitle} live layout demo`}
      className="fixed inset-0 z-[140] bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1360px] max-h-[92vh] flex flex-col rounded-2xl bg-[#070b14] border border-white/[0.12] shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        {/* Top Admin Studio Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0b101d] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  {sectionTitle} — Live Layout Demo
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider ${
                    isAlreadyLive
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-200 border border-amber-500/35'
                  }`}
                >
                  {isAlreadyLive ? 'Active on Website' : 'Demo Preview'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {activeMeta?.description || 'Compare every available layout live, then set your favorite for the public website.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConfirmPublish}
              disabled={publishing || isAlreadyLive}
              className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isAlreadyLive
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
              }`}
            >
              {publishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : publishedSuccess || isAlreadyLive ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {publishedSuccess
                  ? 'Published Live!'
                  : isAlreadyLive
                    ? 'Current Live Layout'
                    : `Set "${activeMeta?.shortLabel}" Live`}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close layout preview"
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Layout Switcher Strip (Admin-Only Preview Picker) */}
        <div className="px-4 sm:px-6 py-3 bg-[#080d19] border-b border-white/[0.07] flex items-center gap-2 overflow-x-auto shrink-0">
          <span className="text-[11px] font-mono text-slate-400 inline-flex items-center gap-1.5 shrink-0 mr-1">
            <LayoutGrid className="w-3.5 h-3.5 text-emerald-400" />
            <span>Try Layouts ({options.length}):</span>
          </span>
          {options.map((opt) => {
            const isPreviewing = opt.id === previewLayoutId;
            const isLive = opt.id === liveLayoutId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreviewLayoutId(opt.id)}
                className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isPreviewing
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-slate-900 border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/[0.2]'
                }`}
              >
                <span>{opt.label}</span>
                {isLive && (
                  <span
                    className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                      isPreviewing
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    Live
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live Rendered Section Demo Stage */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#050811]">
          {loadingData ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
              <span className="text-xs font-mono">Loading live portfolio preview...</span>
            </div>
          ) : (
            <div className="max-w-7xl mx-auto">
              {sectionKey === 'aboutHero' && (
                <AboutHeroSection
                  profile={profile}
                  activeResume={null}
                  socialLinks={socialLinks}
                  codingProfiles={codingProfiles}
                  isValidResumeUrl={(url) => Boolean(url && url.trim())}
                  sectionLayout={previewLayoutId as AboutHeroLayoutStyle}
                  allowVisitorLayoutSwitch={false}
                  liveCounts={{
                    projects: projects.length,
                    skills: skills.length,
                    experiences: experiences.length,
                    certificates: certificates.length,
                    achievements: achievements.length,
                  }}
                  topSkills={skills.slice(0, 10).map((s) => s.name).filter(Boolean)}
                  onNavigateSection={(_, e) => e?.preventDefault()}
                  onViewResume={(e) => e.preventDefault()}
                  onDownloadResume={(e) => e.preventDefault()}
                  onTrackClick={() => {}}
                  renderSocialLink={(link) => (
                    <span
                      key={link.id}
                      className="text-xs font-mono text-slate-300 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08]"
                    >
                      {link.platform}
                    </span>
                  )}
                />
              )}

              {sectionKey === 'projects' && (
                <ProjectsShowcaseEngine
                  projects={projects.filter((p) => p.isVisible !== false)}
                  showcaseConfig={{
                    ...sanitizeProjectsShowcaseConfig(profile.projectsShowcaseConfig),
                    activeStyle: previewLayoutId as ProjectShowcaseStyle,
                    allowVisitorStyleSwitch: false,
                  }}
                  carouselConfig={profile.projectsCarouselConfig}
                  onOpenProjectModal={() => {}}
                  onSelectTechTag={() => {}}
                  compactPreview={false}
                />
              )}

              {sectionKey === 'articles' && (
                <ArticlesShowcaseEngine
                  articles={articles}
                  showcaseConfig={{
                    ...sanitizeArticlesShowcaseConfig(profile.articlesShowcaseConfig),
                    activeStyle: previewLayoutId as ArticleShowcaseStyle,
                    allowVisitorStyleSwitch: false,
                  }}
                  onOpenArticleModal={() => {}}
                  onSelectTag={() => {}}
                />
              )}

              {sectionKey === 'codingProfiles' && (
                <LiveCodingProfilesSection
                  profiles={codingProfiles}
                  defaultLayout={previewLayoutId as CodingProfilesLayoutStyle}
                  allowVisitorLayoutSwitch={false}
                  soundFx={NOOP_SOUND_FX}
                />
              )}

              {sectionKey === 'skills' && (
                <SkillsArchitectureShowcase
                  skills={skills}
                  projects={projects}
                  sectionCopy={{
                    badge: profile.skillsBadge,
                    heading: profile.skillsHeading,
                    subtitle: profile.skillsSubtitle,
                  }}
                  categoryOrder={profile.skillCategoryOrder}
                  defaultLayout={previewLayoutId as SkillsLayoutStyle}
                  allowVisitorLayoutSwitch={false}
                  onSelectSkillForModal={() => {}}
                  soundFx={NOOP_SOUND_FX}
                />
              )}

              {sectionKey === 'tools' && (
                <ToolsEcosystemWorkbench
                  tools={tools}
                  sectionCopy={{
                    badge: profile.toolsBadge,
                    heading: profile.toolsHeading,
                    subtitle: profile.toolsSubtitle,
                  }}
                  categoryOrder={profile.toolCategoryOrder}
                  defaultLayout={previewLayoutId as ToolsLayoutStyle}
                  allowVisitorLayoutSwitch={false}
                  onSelectToolForModal={() => {}}
                  soundFx={NOOP_SOUND_FX}
                />
              )}

              {sectionKey === 'experienceEducation' && (
                <ExperienceEducationShowcase
                  experiences={experiences}
                  education={education}
                  projects={projects}
                  sectionCopy={{
                    badge: profile.experienceBadge,
                    heading: profile.experienceHeading,
                    subtitle: profile.experienceSubtitle,
                  }}
                  defaultLayout={previewLayoutId as ExperienceEducationLayoutStyle}
                  allowVisitorLayoutSwitch={false}
                  soundFx={NOOP_SOUND_FX}
                />
              )}

              {(sectionKey === 'certificates' || sectionKey === 'achievements') && (
                <CertificationsAchievementsShowcase
                  certificates={sectionKey === 'certificates' ? certificates : []}
                  achievements={sectionKey === 'achievements' ? achievements : []}
                  certSectionCopy={{
                    badge: profile.certificatesBadge,
                    heading: profile.certificatesHeading,
                    subtitle: profile.certificatesSubtitle,
                  }}
                  achSectionCopy={{
                    badge: profile.achievementsBadge,
                    heading: profile.achievementsHeading,
                    subtitle: profile.achievementsSubtitle,
                  }}
                  defaultCertLayout={
                    sectionKey === 'certificates'
                      ? (previewLayoutId as CertificatesLayoutStyle)
                      : undefined
                  }
                  defaultAchLayout={
                    sectionKey === 'achievements'
                      ? (previewLayoutId as AchievementsLayoutStyle)
                      : undefined
                  }
                  allowVisitorLayoutSwitch={false}
                  onSelectCertificate={() => {}}
                  onSelectAchievement={() => {}}
                  soundFx={NOOP_SOUND_FX}
                />
              )}

              {sectionKey === 'testimonials' && (
                <TestimonialsShowcase
                  testimonials={testimonials}
                  sectionCopy={{
                    badge: profile.testimonialsBadge,
                    heading: profile.testimonialsHeading,
                    subtitle: profile.testimonialsSubtitle,
                  }}
                  defaultLayout={previewLayoutId as TestimonialsLayoutStyle}
                  allowVisitorLayoutSwitch={false}
                  isSectionActive={true}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSectionLayoutPreviewModal;
