import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  GitBranch,
  SlidersHorizontal,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { ProjectItem } from '../data/cmsMockData';
import CircularCarousel, { CircularCarouselItem } from './CircularCarousel';
import CircularCarouselCustomizer, {
  ASPECT_RATIO_MAP,
  CircularCarouselConfig,
  DEFAULT_CAROUSEL_CONFIG,
  sanitizeCarouselConfig,
} from './CircularCarouselCustomizer';
import { notifyCmsUpdate } from '../utils/notifyCmsSync';

interface ProjectsCircularCarouselSectionProps {
  projects: ProjectItem[];
  savedConfig?: Partial<CircularCarouselConfig> | null;
  defaultShowCustomizer?: boolean;
  onOpenProjectModal: (project: ProjectItem) => void;
  onSelectTechTag: (tag: string) => void;
  trackProjectView?: (slug: string, title: string) => void | Promise<void>;
}

const ProjectsCircularCarouselSection: React.FC<ProjectsCircularCarouselSectionProps> = ({
  projects,
  savedConfig,
  defaultShowCustomizer = false,
  onOpenProjectModal,
  onSelectTechTag,
  trackProjectView,
}) => {
  const [config, setConfig] = useState<CircularCarouselConfig>(() =>
    sanitizeCarouselConfig(savedConfig)
  );
  const [introKey, setIntroKey] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [showCustomizer, setShowCustomizer] = useState(defaultShowCustomizer);
  const [isSavingDefault, setIsSavingDefault] = useState(false);
  const [savedDefaultSuccess, setSavedDefaultSuccess] = useState(false);
  const [isAdminSession, setIsAdminSession] = useState(false);

  // Sync incoming CMS defaults if updated from Admin
  const savedConfigKey = useMemo(() => JSON.stringify(savedConfig || null), [savedConfig]);
  useEffect(() => {
    if (savedConfig) {
      setConfig(sanitizeCarouselConfig(savedConfig));
    }
  }, [savedConfigKey]);

  useEffect(() => {
    setShowCustomizer(defaultShowCustomizer);
  }, [defaultShowCustomizer]);

  useEffect(() => {
    const token =
      localStorage.getItem('admin_token') ||
      localStorage.getItem('admin_jwt_token') ||
      sessionStorage.getItem('admin_token') ||
      sessionStorage.getItem('admin_jwt_token');
    setIsAdminSession(Boolean(token));
  }, []);

  // Build lush 3D ring items (>= 8 panels so cylinder/orbit/wheel/panorama rings stay full and smooth)
  const carouselItems = useMemo<CircularCarouselItem[]>(() => {
    if (!projects.length) return [];

    const makeItem = (proj: ProjectItem, cycleIdx: number): CircularCarouselItem => {
      const frames: string[] = [];
      if (proj.imageUrl) frames.push(proj.imageUrl);
      if (Array.isArray(proj.gallery)) {
        proj.gallery.forEach((g) => {
          if (g && !frames.includes(g)) frames.push(g);
        });
      }
      const src = frames.length > 0 ? frames[cycleIdx % frames.length] : '';
      return {
        src,
        alt: proj.title,
        title: proj.title,
        subtitle: proj.category || proj.role || 'Engineering Case Study',
        projectId: proj.id,
        category: proj.category,
      };
    };

    if (projects.length >= 8) {
      return projects.map((p) => makeItem(p, 0));
    }

    const repeats = Math.max(1, Math.ceil(9 / projects.length));
    const expanded: CircularCarouselItem[] = [];
    for (let r = 0; r < repeats; r++) {
      for (const proj of projects) {
        expanded.push(makeItem(proj, r));
      }
    }
    return expanded;
  }, [projects]);

  const activeItem = carouselItems[activeSlideIndex] || carouselItems[0];
  const activeProject = useMemo(() => {
    if (!projects.length) return null;
    if (activeItem?.projectId !== undefined) {
      return projects.find((p) => p.id === activeItem.projectId) || projects[0];
    }
    return projects[activeSlideIndex % projects.length] || projects[0];
  }, [projects, activeItem, activeSlideIndex]);

  const activeProjectSkills = useMemo(() => {
    if (!activeProject) return [];
    return (activeProject.skills || (activeProject as unknown as { tags?: string[] }).tags || []) as string[];
  }, [activeProject]);

  const handleItemClick = (item: CircularCarouselItem) => {
    const clickedProj =
      projects.find((p) => p.id === item.projectId) || activeProject;
    if (!clickedProj) return;
    // Open the full case study modal if user clicks the already-centered project (or if focusOnClick is off)
    if (!config.focusOnClick || activeProject?.id === clickedProj.id) {
      trackProjectView?.(clickedProj.slug || String(clickedProj.id), clickedProj.title);
      onOpenProjectModal(clickedProj);
    }
  };

  const handleSaveDefaultToCms = async () => {
    setIsSavingDefault(true);
    setSavedDefaultSuccess(false);
    try {
      const token =
        localStorage.getItem('admin_token') ||
        localStorage.getItem('admin_jwt_token') ||
        sessionStorage.getItem('admin_token') ||
        sessionStorage.getItem('admin_jwt_token') ||
        '';
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          projectsCarouselConfig: config,
        }),
      });
      if (res.ok) {
        notifyCmsUpdate();
        setSavedDefaultSuccess(true);
        setTimeout(() => setSavedDefaultSuccess(false), 2500);
      }
    } catch (err) {
      console.error('Failed to persist carousel configuration:', err);
    } finally {
      setIsSavingDefault(false);
    }
  };

  const aspectRatio = ASPECT_RATIO_MAP[config.aspect]?.ratio ?? 0.78;

  if (!projects.length) return null;

  return (
    <div className="space-y-5">
      {/* 3D Circular Carousel Stage */}
      <div
        className="relative rounded-2xl border border-white/[0.08] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)] transition-colors duration-300"
        style={{ backgroundColor: config.fadeColor }}
      >
        {/* Minimal Stage Top Toolbar */}
        <div className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-1">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="font-medium text-zinc-200 capitalize">{config.preset}</span>
            <span aria-hidden="true">·</span>
            <span className="hidden sm:inline">Drag or scroll horizontally to spin</span>
            <span className="sm:hidden">Drag to spin</span>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomizer((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-xs font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
            <span>{showCustomizer ? 'Hide Customize' : 'Customize'}</span>
            {showCustomizer ? (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>
        </div>

        {/* Interactive 3D Ring Canvas */}
        <div className="w-full h-[440px] sm:h-[510px] lg:h-[550px] relative text-zinc-100">
          <CircularCarousel
            key={introKey}
            items={carouselItems}
            preset={config.preset}
            intro={config.intro}
            cardWidth={config.cardWidth}
            aspectRatio={aspectRatio}
            gap={config.gap}
            curve={config.curve}
            tilt={config.tilt}
            perspective={config.perspective}
            autoplay={config.autoplay}
            speed={config.speed}
            interval={config.interval}
            direction={config.direction}
            draggable={config.draggable}
            momentum={config.momentum}
            snap={config.snap}
            pauseOnHover={config.pauseOnHover}
            focusOnClick={config.focusOnClick}
            parallax={config.parallax}
            stretch={config.stretch}
            depthFade={config.depthFade}
            fadeColor={config.fadeColor}
            innerShade={config.innerShade}
            cornerRadius={config.cornerRadius}
            captions={config.captions}
            onChange={(idx) => setActiveSlideIndex(idx)}
            onItemClick={(item) => handleItemClick(item)}
          />
        </div>
      </div>

      {/* Active Centered Project Details Strip */}
      {activeProject && (
        <div className="rounded-2xl bg-[#0d111d]/90 border border-white/[0.08] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-emerald-400">
                {activeProject.category || 'Engineering'}
              </span>
              {activeProject.status && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeProject.status}</span>
                </>
              )}
              {activeProject.role && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-300">{activeProject.role}</span>
                </>
              )}
              {activeProject.metricsBadge && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-cyan-300 font-mono">{activeProject.metricsBadge}</span>
                </>
              )}
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {activeProject.title}
            </h3>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2">
              {activeProject.description}
            </p>

            {activeProjectSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeProjectSkills.slice(0, 6).map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => onSelectTechTag(skill)}
                    className="px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/35 text-[11px] font-mono text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {skill}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                trackProjectView?.(activeProject.slug || String(activeProject.id), activeProject.title);
                onOpenProjectModal(activeProject);
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Inspect Case Study</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            {activeProject.liveUrl && (
              <a
                href={activeProject.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                <span>Live</span>
              </a>
            )}

            {activeProject.githubUrl && (
              <a
                href={activeProject.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
                <span>Code</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* Pic-1 Full Interactive Customizer UI */}
      {showCustomizer && (
        <CircularCarouselCustomizer
          config={config}
          onChange={setConfig}
          onReset={() => setConfig({ ...DEFAULT_CAROUSEL_CONFIG })}
          onReplayIntro={() => setIntroKey((k) => k + 1)}
          onSaveDefault={isAdminSession ? handleSaveDefaultToCms : undefined}
          isSavingDefault={isSavingDefault}
          savedDefaultSuccess={savedDefaultSuccess}
        />
      )}
    </div>
  );
};

export default ProjectsCircularCarouselSection;
