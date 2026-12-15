import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  GitBranch,
  Pause,
  Play,
} from 'lucide-react';
import { ProjectItem } from '../data/cmsMockData';
import ProjectsCircularCarouselSection from './ProjectsCircularCarouselSection';
import { CircularCarouselConfig } from './CircularCarouselCustomizer';
import { SkeletonImage } from './SkeletonUI';
import {
  InteractiveLiveDemoModal,
  OutcomeFirstCasesView,
  SplitScreenStickyShowcaseView,
} from './ProjectsEditorialViews';
import {
  getMotionDuration,
  ProjectEntranceMotion,
  ProjectHoverPhysics,
  PROJECTS_ANIMATION_STYLES,
  ProjectShowcaseStyle,
  ProjectsShowcaseConfig,
  sanitizeProjectsShowcaseConfig,
} from '../utils/projectsAnimationConfig';

interface ProjectsShowcaseEngineProps {
  projects: ProjectItem[];
  showcaseConfig?: Partial<ProjectsShowcaseConfig> | null;
  carouselConfig?: Partial<CircularCarouselConfig> | null;
  highlightedProjectId?: string | number | null;
  onOpenProjectModal: (project: ProjectItem) => void;
  onSelectTechTag: (tag: string) => void;
  trackProjectView?: (slug: string, title: string) => void | Promise<void>;
  prefersReducedMotion?: boolean;
  compactPreview?: boolean;
  replaySeed?: number;
}

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function getProjectSkills(project: ProjectItem): string[] {
  const list =
    project.skills ||
    (project as unknown as { tags?: string[] }).tags ||
    [];
  return Array.isArray(list) ? list.filter(Boolean) : [];
}

function getEntranceVariants(
  entrance: ProjectEntranceMotion,
  reduced: boolean
) {
  if (reduced || entrance === 'none') {
    return {
      initial: { opacity: 1, y: 0 },
      animate: { opacity: 1, y: 0 },
    };
  }
  switch (entrance) {
    case 'blur-focus':
      return {
        initial: { opacity: 0.94, y: 10 },
        animate: { opacity: 1, y: 0 },
      };
    case 'curtain-wipe':
      return {
        initial: { opacity: 0.94, y: 10 },
        animate: { opacity: 1, y: 0 },
      };
    case 'scale-spring':
      return {
        initial: { opacity: 0.94, scale: 0.985, y: 8 },
        animate: { opacity: 1, scale: 1, y: 0 },
      };
    case 'reveal-up':
    default:
      return {
        initial: { opacity: 0.94, y: 12 },
        animate: { opacity: 1, y: 0 },
      };
  }
}

/* Resilient Project Media Frame with GPU Skeleton Shimmer & Zero-Broken-Image Policy */
const ProjectCoverMedia: React.FC<{
  src?: string;
  alt: string;
  category?: string;
  className?: string;
  zoomOnHover?: boolean;
}> = ({ src, alt, category, className = '', zoomOnHover = false }) => {
  const initials = alt
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const fallback = (
    <div
      className={`w-full h-full bg-gradient-to-br from-[#101829] via-[#0b101d] to-[#060911] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
    >
      <span className="text-3xl sm:text-4xl font-luxury font-bold tracking-wider text-slate-200/80">
        {initials || 'PR'}
      </span>
      {category && (
        <span className="mt-2 text-[11px] font-mono text-slate-500">
          {category}
        </span>
      )}
    </div>
  );

  return (
    <SkeletonImage
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      containerClassName="w-full h-full"
      className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
        zoomOnHover ? 'group-hover:scale-[1.05]' : ''
      } ${className}`}
      fallback={fallback}
    />
  );
};

/* Interactive Pointer-Tracked 3D Magnetic Tilt Wrapper (Ref-driven, zero React re-renders) */
const MagneticTiltSurface: React.FC<{
  enabled: boolean;
  hoverPhysics: ProjectHoverPhysics;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}> = ({ enabled, hoverPhysics, className = '', onClick, children }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled || hoverPhysics !== 'magnetic-tilt' || !cardRef.current) return;
    const el = cardRef.current;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const rect = el.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const rx = ((0.5 - py) * 5).toFixed(2);
      const ry = ((px - 0.5) * 6).toFixed(2);
      el.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (cardRef.current && enabled && hoverPhysics === 'magnetic-tilt') {
      cardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0)';
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const liftClass =
    hoverPhysics === 'editorial-lift'
      ? 'hover:-translate-y-1.5 hover:border-white/[0.18]'
      : hoverPhysics === 'magnetic-tilt'
      ? 'hover:border-white/[0.16]'
      : 'hover:border-white/[0.14]';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`relative overflow-hidden transition-[border-color,transform] duration-200 ${liftClass} ${className}`}
    >
      {children}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 1: STICKY DEPTH DECK (Apple / Awwwards Layered Scroll Stack)           */
/* ============================================================================ */
const StickyDepthDeckView: React.FC<{
  projects: ProjectItem[];
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  highlightedProjectId?: string | number | null;
  onOpen: (p: ProjectItem) => void;
  onSelectTech: (t: string) => void;
}> = ({ projects, config, reduced, compactPreview, highlightedProjectId = null, onOpen, onSelectTech }) => {
  const duration = getMotionDuration(config.motionSpeed);
  const entrance = getEntranceVariants(config.entranceMotion, reduced);
  const list = compactPreview ? projects.slice(0, 3) : projects;

  return (
    <div className="space-y-6 sm:space-y-8 relative">
      {list.map((proj, idx) => {
        const skills = getProjectSkills(proj);
        const topOffset = compactPreview ? 12 + idx * 14 : 96 + Math.min(idx, 4) * 20;
        const isHighlighted =
          highlightedProjectId !== null &&
          highlightedProjectId !== undefined &&
          String(proj.id) === String(highlightedProjectId);

        return (
          <motion.article
            key={proj.id || idx}
            id={`project-${proj.id}`}
            data-project-slug={proj.slug || ''}
            initial={entrance.initial}
            whileInView={entrance.animate}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration,
              delay: reduced ? 0 : Math.min(idx * (config.staggerMs / 1000), 0.32),
              ease: SMOOTH_EASE,
            }}
            className="scroll-mt-28"
            style={
              !compactPreview
                ? {
                    position: 'sticky',
                    top: `${topOffset}px`,
                    zIndex: idx + 1,
                  }
                : undefined
            }
          >
            <MagneticTiltSurface
              enabled={!reduced}
              hoverPhysics={config.hoverPhysics}
              className={`group rounded-2xl bg-[#0a0e18] border shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${
                isHighlighted
                  ? 'border-emerald-400/90 ring-2 ring-emerald-400/75 shadow-[0_0_36px_rgba(16,185,129,0.28)]'
                  : 'border-white/[0.09]'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Visual Artwork Side */}
                <div
                  onClick={() => onOpen(proj)}
                  className="lg:col-span-6 relative min-h-[240px] sm:min-h-[300px] lg:min-h-[360px] overflow-hidden cursor-pointer bg-[#070a12]"
                >
                  <ProjectCoverMedia
                    src={proj.imageUrl}
                    alt={proj.title}
                    category={proj.category}
                    zoomOnHover={
                      !reduced &&
                      (config.hoverPhysics === 'cinema-zoom' ||
                        config.hoverPhysics === 'magnetic-tilt')
                    }
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0e18]/75 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#0a0e18]/70" />
                  <span className="absolute top-4 left-4 text-xs font-mono font-semibold text-white/85 tabular-nums bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-md">
                    {String(idx + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}
                  </span>
                </div>

                {/* Editorial Case Study Narrative Side */}
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    {/* Clean unboxed metadata (Zero Pills) */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-400">
                      <span className="text-emerald-400 font-medium">
                        {proj.category || 'Engineering'}
                      </span>
                      {proj.role && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span>{proj.role}</span>
                        </>
                      )}
                      {proj.metricsBadge && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-slate-200 tabular-nums">{proj.metricsBadge}</span>
                        </>
                      )}
                    </div>

                    <h3
                      onClick={() => onOpen(proj)}
                      className="text-2xl sm:text-3xl font-bold font-luxury text-white tracking-tight leading-tight cursor-pointer group-hover:text-emerald-300 transition-colors text-balance"
                    >
                      {proj.title}
                    </h3>

                    <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                      {proj.description}
                    </p>

                    {skills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {skills.slice(0, 6).map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTech(skill);
                            }}
                            className="px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.07] hover:border-emerald-500/35 text-[11px] font-mono text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {skill}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => onOpen(proj)}
                      className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Inspect Case Study</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Live Demo</span>
                      </a>
                    )}

                    {proj.githubUrl && (
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                        <span>Source</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </MagneticTiltSurface>
          </motion.article>
        );
      })}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 2: EDITORIAL HOVER INDEX (Top Studio Monograph + Spring Preview Frame) */
/* ============================================================================ */
const EditorialHoverIndexView: React.FC<{
  projects: ProjectItem[];
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  highlightedProjectId?: string | number | null;
  onOpen: (p: ProjectItem) => void;
  onSelectTech: (t: string) => void;
}> = ({ projects, config, reduced, compactPreview, highlightedProjectId = null, onOpen, onSelectTech }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0 });
  const duration = getMotionDuration(config.motionSpeed);
  const entrance = getEntranceVariants(config.entranceMotion, reduced);

  useEffect(() => {
    if (highlightedProjectId === null || highlightedProjectId === undefined) return;
    const matchIdx = projects.findIndex((p) => String(p.id) === String(highlightedProjectId));
    if (matchIdx >= 0) setActiveIdx(matchIdx);
  }, [highlightedProjectId, projects]);

  const safeIdx = Math.min(activeIdx, Math.max(0, projects.length - 1));
  const activeProj = projects[safeIdx] || projects[0];
  const activeSkills = activeProj ? getProjectSkills(activeProj) : [];

  const handleRowPointer = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || config.hoverPhysics === 'subtle') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setPointerShift({ x: nx, y: ny });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* Left: Typographic Monograph Index */}
      <div className="lg:col-span-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {projects.map((proj, idx) => {
          const isActive = idx === safeIdx;
          const isHighlighted =
            highlightedProjectId !== null &&
            highlightedProjectId !== undefined &&
            String(proj.id) === String(highlightedProjectId);
          return (
            <motion.div
              key={proj.id || idx}
              id={`project-${proj.id}`}
              data-project-slug={proj.slug || ''}
              initial={entrance.initial}
              whileInView={entrance.animate}
              viewport={{ once: true, amount: 0.1 }}
              transition={{
                duration,
                delay: reduced ? 0 : Math.min(idx * (config.staggerMs / 1000), 0.35),
                ease: SMOOTH_EASE,
              }}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseMove={handleRowPointer}
              onFocus={() => setActiveIdx(idx)}
              onClick={() => onOpen(proj)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen(proj);
                }
              }}
              className={`group scroll-mt-28 py-5 sm:py-6 px-3 sm:px-4 flex items-center justify-between gap-4 cursor-pointer transition-all duration-200 outline-none focus-visible:bg-white/[0.04] ${
                isHighlighted
                  ? 'bg-emerald-500/10 ring-1 ring-emerald-400/75 rounded-xl'
                  : isActive
                  ? 'bg-white/[0.03]'
                  : 'hover:bg-white/[0.02]'
              }`}
            >
              <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 transition-colors ${
                    isActive ? 'text-emerald-400 font-semibold' : 'text-slate-500'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <div className="min-w-0">
                  <h3
                    className={`text-lg sm:text-2xl font-luxury font-bold tracking-tight truncate transition-transform duration-300 ${
                      isActive
                        ? 'text-white translate-x-1.5'
                        : 'text-slate-300 group-hover:text-white'
                    }`}
                  >
                    {proj.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                    <span>{proj.category || 'Engineering'}</span>
                    {proj.role && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="truncate">{proj.role}</span>
                      </>
                    )}
                    {proj.metricsBadge && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-emerald-400/90 tabular-nums">{proj.metricsBadge}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <span
                className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 ${
                  isActive
                    ? 'bg-emerald-500 border-emerald-500 text-slate-950 translate-x-0.5 -translate-y-0.5'
                    : 'border-white/[0.1] text-slate-400 group-hover:border-white/[0.25] group-hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Right: Spring-Animated Floating Showcase Frame */}
      {activeProj && (
        <div className={`lg:col-span-5 ${compactPreview ? '' : 'lg:sticky lg:top-28'}`}>
          <div className="rounded-2xl bg-[#0a0e18] border border-white/[0.09] overflow-hidden shadow-[0_24px_55px_rgba(0,0,0,0.6)]">
            <div
              className="relative aspect-[16/11] overflow-hidden bg-[#070a12] cursor-pointer"
              onClick={() => onOpen(activeProj)}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeProj.id || safeIdx}
                  initial={
                    reduced
                      ? { opacity: 1 }
                      : { opacity: 0, scale: 1.06, clipPath: 'inset(6% 0% 0% 0%)' }
                  }
                  animate={
                    reduced
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          scale: 1,
                          clipPath: 'inset(0% 0% 0% 0%)',
                          x: pointerShift.x * 0.45,
                          y: pointerShift.y * 0.45,
                        }
                  }
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: Math.min(duration, 0.42), ease: SMOOTH_EASE }}
                  className="w-full h-full"
                >
                  <ProjectCoverMedia
                    src={activeProj.imageUrl}
                    alt={activeProj.title}
                    category={activeProj.category}
                  />
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a0e18] via-[#0a0e18]/40 to-transparent" />
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                {activeProj.description}
              </p>

              {activeSkills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeSkills.slice(0, 5).map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => onSelectTech(skill)}
                      className="px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.07] text-[11px] font-mono text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onOpen(activeProj)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Inspect Case Study</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                {activeProj.liveUrl && (
                  <a
                    href={activeProj.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Live</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 3: KINETIC ACCORDION PANELS (Fluid Spring-Expanding Slices)            */
/* ============================================================================ */
const KineticAccordionView: React.FC<{
  projects: ProjectItem[];
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  highlightedProjectId?: string | number | null;
  onOpen: (p: ProjectItem) => void;
  onSelectTech: (t: string) => void;
}> = ({ projects, config, reduced, compactPreview, highlightedProjectId = null, onOpen, onSelectTech }) => {
  const visibleSlice = useMemo(
    () => projects.slice(0, compactPreview ? 5 : 7),
    [projects, compactPreview]
  );
  const [expandedIdx, setExpandedIdx] = useState(0);

  useEffect(() => {
    if (highlightedProjectId === null || highlightedProjectId === undefined) return;
    const matchIdx = visibleSlice.findIndex((p) => String(p.id) === String(highlightedProjectId));
    if (matchIdx >= 0) setExpandedIdx(matchIdx);
  }, [highlightedProjectId, visibleSlice]);

  const safeIdx = Math.min(expandedIdx, Math.max(0, visibleSlice.length - 1));
  const duration = getMotionDuration(config.motionSpeed);

  return (
    <div className="space-y-4">
      <div
        className={`flex flex-col lg:flex-row gap-3 ${
          compactPreview ? 'lg:h-[380px]' : 'lg:h-[520px]'
        }`}
      >
        {visibleSlice.map((proj, idx) => {
          const isExpanded = idx === safeIdx;
          const isHighlighted =
            highlightedProjectId !== null &&
            highlightedProjectId !== undefined &&
            String(proj.id) === String(highlightedProjectId);
          const skills = getProjectSkills(proj);

          return (
            <motion.div
              key={proj.id || idx}
              id={`project-${proj.id}`}
              data-project-slug={proj.slug || ''}
              layout={!reduced}
              onMouseEnter={() => setExpandedIdx(idx)}
              onClick={() => {
                if (isExpanded) {
                  onOpen(proj);
                } else {
                  setExpandedIdx(idx);
                }
              }}
              transition={{
                duration: reduced ? 0 : Math.min(duration, 0.55),
                ease: SMOOTH_EASE,
              }}
              style={{
                flexGrow: isExpanded ? 4.2 : 1,
                flexBasis: '0%',
              }}
              className={`group scroll-mt-28 relative rounded-2xl overflow-hidden border cursor-pointer transition-all duration-300 min-h-[110px] lg:min-h-0 ${
                isHighlighted
                  ? 'border-emerald-400/90 ring-2 ring-emerald-400/75 bg-[#0b101c] min-h-[340px]'
                  : isExpanded
                  ? 'border-white/[0.2] bg-[#0b101c] min-h-[340px]'
                  : 'border-white/[0.08] bg-[#080b13] hover:border-white/[0.15]'
              }`}
            >
              {/* Full-bleed background project artwork */}
              <div className="absolute inset-0">
                <ProjectCoverMedia
                  src={proj.imageUrl}
                  alt={proj.title}
                  category={proj.category}
                  className={
                    isExpanded
                      ? 'opacity-80 scale-100'
                      : 'opacity-45 grayscale-[35%] scale-105'
                  }
                />
                <div
                  className={`absolute inset-0 transition-opacity duration-300 ${
                    isExpanded
                      ? 'bg-gradient-to-t from-[#050810] via-[#050810]/65 to-black/20'
                      : 'bg-gradient-to-t from-[#050810]/95 via-[#050810]/55 to-[#050810]/40'
                  }`}
                />
              </div>

              {/* Index number */}
              <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isExpanded ? 'text-emerald-400 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {isExpanded && proj.category && (
                    <span className="text-xs font-mono text-slate-300 truncate">
                      {proj.category}
                    </span>
                  )}
                </div>

                {/* Collapsed Vertical Title on Desktop vs Full Expanded Detail */}
                {isExpanded ? (
                  <motion.div
                    initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                    className="space-y-3 max-w-xl"
                  >
                    <h3 className="text-xl sm:text-2xl font-bold font-luxury text-white leading-tight text-balance">
                      {proj.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                      {proj.description}
                    </p>

                    {skills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {skills.slice(0, 4).map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTech(skill);
                            }}
                            className="px-2 py-0.5 rounded bg-black/50 backdrop-blur-sm border border-white/[0.12] text-[11px] font-mono text-slate-200 hover:text-emerald-300 cursor-pointer"
                          >
                            {skill}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(proj);
                        }}
                        className="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Inspect Case Study</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-black/55 backdrop-blur-sm border border-white/[0.14] hover:border-white/[0.28] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Live</span>
                        </a>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <div className="flex items-end justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-200 lg:[writing-mode:vertical-rl] lg:rotate-180 lg:max-h-[260px] truncate">
                      {proj.title}
                    </h3>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {projects.length > visibleSlice.length && (
        <p className="text-xs font-mono text-slate-500 text-right">
          Showing {visibleSlice.length} of {projects.length} filtered case studies
        </p>
      )}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 4: MAGNETIC 3D BENTO GRID (Asymmetric Top 1% Editorial Grid)           */
/* ============================================================================ */
const MagneticBentoView: React.FC<{
  projects: ProjectItem[];
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  highlightedProjectId?: string | number | null;
  onOpen: (p: ProjectItem) => void;
  onSelectTech: (t: string) => void;
}> = ({ projects, config, reduced, compactPreview, highlightedProjectId = null, onOpen, onSelectTech }) => {
  const duration = getMotionDuration(config.motionSpeed);
  const entrance = getEntranceVariants(config.entranceMotion, reduced);
  const list = compactPreview ? projects.slice(0, 4) : projects;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
      {list.map((proj, idx) => {
        const isHeroTile = idx === 0 && list.length >= 3;
        const spanClass = isHeroTile
          ? 'md:col-span-2 lg:col-span-8'
          : idx === 1 && list.length >= 3
          ? 'md:col-span-2 lg:col-span-4'
          : 'md:col-span-1 lg:col-span-4';
        const skills = getProjectSkills(proj);
        const isHighlighted =
          highlightedProjectId !== null &&
          highlightedProjectId !== undefined &&
          String(proj.id) === String(highlightedProjectId);

        return (
          <motion.article
            key={proj.id || idx}
            id={`project-${proj.id}`}
            data-project-slug={proj.slug || ''}
            initial={entrance.initial}
            whileInView={entrance.animate}
            viewport={{ once: true, amount: 0.12 }}
            transition={{
              duration,
              delay: reduced ? 0 : Math.min(idx * (config.staggerMs / 1000), 0.36),
              ease: SMOOTH_EASE,
            }}
            className={`${spanClass} flex scroll-mt-28`}
          >
            <MagneticTiltSurface
              enabled={!reduced}
              hoverPhysics={config.hoverPhysics}
              onClick={() => onOpen(proj)}
              className={`group w-full rounded-2xl bg-[#0a0e18] border flex flex-col justify-between cursor-pointer ${
                isHighlighted
                  ? 'border-emerald-400/90 ring-2 ring-emerald-400/75 shadow-[0_0_36px_rgba(16,185,129,0.28)]'
                  : 'border-white/[0.08]'
              }`}
            >
              {/* Artwork */}
              <div
                className={`relative w-full overflow-hidden bg-[#070a12] ${
                  isHeroTile ? 'h-60 sm:h-72' : 'h-48 sm:h-52'
                }`}
              >
                <ProjectCoverMedia
                  src={proj.imageUrl}
                  alt={proj.title}
                  category={proj.category}
                  zoomOnHover={
                    !reduced &&
                    (config.hoverPhysics === 'cinema-zoom' ||
                      config.hoverPhysics === 'magnetic-tilt')
                  }
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0a0e18] to-transparent" />
              </div>

              {/* Content */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                    <span className="text-emerald-400">{proj.category || 'Engineering'}</span>
                    {proj.metricsBadge && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-300 tabular-nums">{proj.metricsBadge}</span>
                      </>
                    )}
                  </div>

                  <h3
                    className={`font-bold font-luxury text-white tracking-tight group-hover:text-emerald-300 transition-colors text-balance ${
                      isHeroTile ? 'text-xl sm:text-2xl' : 'text-lg'
                    }`}
                  >
                    {proj.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2">
                    {proj.description}
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  {skills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {skills.slice(0, isHeroTile ? 6 : 3).map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTech(skill);
                          }}
                          className="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.07] text-[11px] font-mono text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          {skill}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                    <span className="font-medium text-emerald-400 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Inspect Case Study</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                    <div className="flex items-center gap-3 text-slate-400">
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-white transition-colors"
                          title="Live Demo"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {proj.githubUrl && (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-white transition-colors"
                          title="Source Code"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </MagneticTiltSurface>
          </motion.article>
        );
      })}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 5: CINEMA SPLIT STAGE (Directional Showreel + Filmstrip Selector)      */
/* ============================================================================ */
const CinemaSplitStageView: React.FC<{
  projects: ProjectItem[];
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  highlightedProjectId?: string | number | null;
  onOpen: (p: ProjectItem) => void;
  onSelectTech: (t: string) => void;
}> = ({ projects, config, reduced, compactPreview, highlightedProjectId = null, onOpen, onSelectTech }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const duration = getMotionDuration(config.motionSpeed);

  useEffect(() => {
    if (highlightedProjectId === null || highlightedProjectId === undefined) return;
    const matchIdx = projects.findIndex((p) => String(p.id) === String(highlightedProjectId));
    if (matchIdx >= 0) {
      setIsPlaying(false);
      setActiveIdx(matchIdx);
    }
  }, [highlightedProjectId, projects]);

  const safeIdx = Math.min(activeIdx, Math.max(0, projects.length - 1));
  const activeProj = projects[safeIdx] || projects[0];
  const skills = activeProj ? getProjectSkills(activeProj) : [];

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + projects.length) % projects.length;
    setDirection(nextIdx >= safeIdx ? 1 : -1);
    setActiveIdx(wrapped);
  };

  useEffect(() => {
    if (!isPlaying || projects.length <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIdx((prev) => (prev + 1) % projects.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPlaying, projects.length]);

  if (!activeProj) return null;

  return (
    <div id={`project-${activeProj.id}`} className="space-y-4 scroll-mt-28">
      <div className={`rounded-2xl bg-[#0a0e18] border overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.6)] transition-all ${
        highlightedProjectId !== null && highlightedProjectId !== undefined && String(activeProj.id) === String(highlightedProjectId)
          ? 'border-emerald-400/90 ring-2 ring-emerald-400/75'
          : 'border-white/[0.09]'
      }`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left: Cinema Media Frame with Directional Clip-Slide */}
          <div
            onClick={() => onOpen(activeProj)}
            className={`lg:col-span-7 relative overflow-hidden bg-[#060911] cursor-pointer ${
              compactPreview ? 'min-h-[250px]' : 'min-h-[300px] sm:min-h-[420px]'
            }`}
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeProj.id || safeIdx}
                custom={direction}
                initial={
                  reduced
                    ? { opacity: 1 }
                    : {
                        opacity: 0,
                        x: direction > 0 ? 40 : -40,
                        scale: 1.04,
                      }
                }
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={
                  reduced
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction > 0 ? -40 : 40,
                        scale: 0.98,
                      }
                }
                transition={{ duration, ease: SMOOTH_EASE }}
                className="absolute inset-0"
              >
                <ProjectCoverMedia
                  src={activeProj.imageUrl}
                  alt={activeProj.title}
                  category={activeProj.category}
                />
              </motion.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0e18]/80 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-mono text-white/80">
              <span className="tabular-nums">
                Reel {String(safeIdx + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
              </span>
              {activeProj.metricsBadge && (
                <span className="text-emerald-300 tabular-nums">{activeProj.metricsBadge}</span>
              )}
            </div>
          </div>

          {/* Right: Synchronized Narrative & Controls */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProj.id || safeIdx}
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: Math.min(duration, 0.36), ease: SMOOTH_EASE }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                  <span className="text-emerald-400 font-medium">
                    {activeProj.category || 'Engineering'}
                  </span>
                  {activeProj.role && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span>{activeProj.role}</span>
                    </>
                  )}
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold font-luxury text-white tracking-tight leading-tight text-balance">
                  {activeProj.title}
                </h3>

                <p className="text-sm text-slate-400 leading-relaxed line-clamp-4">
                  {activeProj.description}
                </p>

                {skills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {skills.slice(0, 6).map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => onSelectTech(skill)}
                        className="px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.07] text-[11px] font-mono text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="space-y-4 pt-4 border-t border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpen(activeProj)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Inspect Case Study</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                {activeProj.liveUrl && (
                  <a
                    href={activeProj.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Live</span>
                  </a>
                )}
                {activeProj.githubUrl && (
                  <a
                    href={activeProj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                    <span>Code</span>
                  </a>
                )}
              </div>

              {/* Transport Controls */}
              {projects.length > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goTo(safeIdx - 1)}
                      aria-label="Previous project"
                      className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.09] text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo(safeIdx + 1)}
                      aria-label="Next project"
                      className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.09] text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-mono text-slate-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5 text-emerald-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
                    <span>{isPlaying ? 'Pause Reel' : 'Autoplay'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filmstrip Selector */}
      {projects.length > 1 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {projects.slice(0, 6).map((proj, idx) => {
            const isSelected = idx === safeIdx;
            return (
              <button
                key={proj.id || idx}
                type="button"
                onClick={() => goTo(idx)}
                className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white/[0.07] border-emerald-400/50 text-white'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:border-white/[0.14]'
                }`}
              >
                <span className="block text-[10px] font-mono text-emerald-400/80 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="block text-xs font-medium truncate mt-0.5">
                  {proj.title}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================ */
/* MAIN ENGINE ORCHESTRATOR                                                     */
/* ============================================================================ */
const ProjectsShowcaseEngine: React.FC<ProjectsShowcaseEngineProps> = ({
  projects,
  showcaseConfig,
  carouselConfig,
  highlightedProjectId = null,
  onOpenProjectModal,
  onSelectTechTag,
  trackProjectView,
  prefersReducedMotion = false,
  compactPreview = false,
  replaySeed = 0,
}) => {
  const sanitized = useMemo(
    () => sanitizeProjectsShowcaseConfig(showcaseConfig),
    [showcaseConfig]
  );

  // Visitor local override when allowVisitorStyleSwitch is enabled; re-syncs when Admin updates default style
  const [selectedStyle, setSelectedStyle] = useState<ProjectShowcaseStyle>(
    sanitized.activeStyle
  );
  const [liveDemoProject, setLiveDemoProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    setSelectedStyle(sanitized.activeStyle);
  }, [sanitized.activeStyle]);

  const activeStyle: ProjectShowcaseStyle =
    !compactPreview && sanitized.allowVisitorStyleSwitch
      ? selectedStyle
      : sanitized.activeStyle;

  const handleOpenProject = (proj: ProjectItem) => {
    trackProjectView?.(proj.slug || String(proj.id), proj.title);
    onOpenProjectModal(proj);
  };

  const handleLaunchDemo = (proj: ProjectItem) => {
    trackProjectView?.(proj.slug || String(proj.id), proj.title);
    setLiveDemoProject(proj);
  };

  if (!projects.length) return null;

  return (
    <div className="space-y-6">
      {/* Optional Visitor Animation Style Switcher (Controlled by Admin) */}
      {!compactPreview && sanitized.allowVisitorStyleSwitch && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Project showcase animation style"
            className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] overflow-x-auto max-w-full"
          >
            {PROJECTS_ANIMATION_STYLES.map((style) => {
              const isActive = activeStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedStyle(style.id)}
                  className={`btn-unstyled min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {style.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Top 1% Showcase Renderer */}
      <div key={`${activeStyle}-${sanitized.entranceMotion}-${sanitized.motionSpeed}-${replaySeed}`}>
        {activeStyle === 'outcome-cases' && (
          <OutcomeFirstCasesView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onLaunchDemo={handleLaunchDemo}
            onSelectTech={onSelectTechTag}
          />
        )}

        {activeStyle === 'split-sticky' && (
          <SplitScreenStickyShowcaseView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onLaunchDemo={handleLaunchDemo}
            onSelectTech={onSelectTechTag}
          />
        )}

        {activeStyle === '3d-carousel' && (
          <ProjectsCircularCarouselSection
            projects={projects}
            savedConfig={carouselConfig}
            defaultShowCustomizer={sanitized.showCarouselCustomizerOnLive}
            onOpenProjectModal={onOpenProjectModal}
            onSelectTechTag={onSelectTechTag}
            trackProjectView={trackProjectView}
          />
        )}

        {activeStyle === 'sticky-stack' && (
          <StickyDepthDeckView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onSelectTech={onSelectTechTag}
          />
        )}

        {activeStyle === 'editorial-index' && (
          <EditorialHoverIndexView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onSelectTech={onSelectTechTag}
          />
        )}

        {activeStyle === 'kinetic-accordion' && (
          <KineticAccordionView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onSelectTech={onSelectTechTag}
          />
        )}

        {activeStyle === 'magnetic-bento' && (
          <MagneticBentoView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onSelectTech={onSelectTechTag}
          />
        )}

        {activeStyle === 'spotlight-stage' && (
          <CinemaSplitStageView
            projects={projects}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            highlightedProjectId={highlightedProjectId}
            onOpen={handleOpenProject}
            onSelectTech={onSelectTechTag}
          />
        )}
      </div>

      {/* Interactive Live Demo / Sandbox Preview Modal */}
      <InteractiveLiveDemoModal
        project={liveDemoProject}
        onClose={() => setLiveDemoProject(null)}
        onInspectCaseStudy={handleOpenProject}
      />
    </div>
  );
};

export default ProjectsShowcaseEngine;
