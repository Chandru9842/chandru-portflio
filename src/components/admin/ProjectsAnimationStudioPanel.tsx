import React, { useMemo, useState } from 'react';
import { Check, Loader2, Play, RotateCcw, Save } from 'lucide-react';
import { ProjectItem } from '../../data/cmsMockData';
import ProjectsShowcaseEngine from '../ProjectsShowcaseEngine';
import CircularCarousel from '../CircularCarousel';
import CircularCarouselCustomizer, {
  ASPECT_RATIO_MAP,
  CircularCarouselConfig,
  DEFAULT_CAROUSEL_CONFIG,
} from '../CircularCarouselCustomizer';
import {
  DEFAULT_PROJECTS_SHOWCASE_CONFIG,
  ENTRANCE_MOTION_OPTIONS,
  HOVER_PHYSICS_OPTIONS,
  MOTION_SPEED_OPTIONS,
  PROJECTS_ANIMATION_STYLES,
  ProjectEntranceMotion,
  ProjectHoverPhysics,
  ProjectMotionSpeed,
  ProjectsShowcaseConfig,
} from '../../utils/projectsAnimationConfig';

interface ProjectsAnimationStudioPanelProps {
  projects: ProjectItem[];
  showcaseConfig: ProjectsShowcaseConfig;
  carouselConfig: CircularCarouselConfig;
  onChangeShowcaseConfig: (next: ProjectsShowcaseConfig) => void;
  onChangeCarouselConfig: (next: CircularCarouselConfig) => void;
  onSaveAll: () => void;
  isSaving: boolean;
  savedSuccess: boolean;
}

const ProjectsAnimationStudioPanel: React.FC<ProjectsAnimationStudioPanelProps> = ({
  projects,
  showcaseConfig,
  carouselConfig,
  onChangeShowcaseConfig,
  onChangeCarouselConfig,
  onSaveAll,
  isSaving,
  savedSuccess,
}) => {
  const [replaySeed, setReplaySeed] = useState(0);
  const [carouselIntroKey, setCarouselIntroKey] = useState(0);

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.isVisible !== false),
    [projects]
  );

  const adminCarouselPreviewItems = useMemo(() => {
    if (!visibleProjects.length) return undefined;
    const makeItem = (p: ProjectItem, cycleIdx: number) => {
      const frames: string[] = [];
      if (p.imageUrl) frames.push(p.imageUrl);
      if (Array.isArray(p.gallery)) {
        p.gallery.forEach((g) => {
          if (g && !frames.includes(g)) frames.push(g);
        });
      }
      return {
        src: frames.length > 0 ? frames[cycleIdx % frames.length] : '',
        alt: p.title,
        title: p.title,
        subtitle: p.category || p.role || 'Engineering',
      };
    };
    if (visibleProjects.length >= 8) {
      return visibleProjects.map((p) => makeItem(p, 0));
    }
    const repeats = Math.max(1, Math.ceil(9 / visibleProjects.length));
    const list: Array<{ src: string; alt: string; title: string; subtitle: string }> = [];
    for (let r = 0; r < repeats; r++) {
      for (const p of visibleProjects) list.push(makeItem(p, r));
    }
    return list;
  }, [visibleProjects]);

  const updateShowcase = <K extends keyof ProjectsShowcaseConfig>(
    key: K,
    value: ProjectsShowcaseConfig[K]
  ) => {
    onChangeShowcaseConfig({ ...showcaseConfig, [key]: value });
  };

  const handleResetAll = () => {
    onChangeShowcaseConfig({ ...DEFAULT_PROJECTS_SHOWCASE_CONFIG });
    onChangeCarouselConfig({ ...DEFAULT_CAROUSEL_CONFIG });
    setReplaySeed((s) => s + 1);
    setCarouselIntroKey((k) => k + 1);
  };

  return (
    <div className="rounded-2xl bg-slate-950/90 border border-white/[0.09] p-5 sm:p-6 space-y-6">
      {/* Studio Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">
            Projects Showcase &amp; Animation Studio
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Choose your live portfolio project animation style, tune entrance and hover physics, preview immediately, and publish live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setReplaySeed((s) => s + 1);
              setCarouselIntroKey((k) => k + 1);
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.09] text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-emerald-400" />
            <span>Replay Motion</span>
          </button>

          <button
            type="button"
            onClick={handleResetAll}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.09] text-xs font-medium text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onSaveAll}
            disabled={isSaving}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedSuccess ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{savedSuccess ? 'Published Live!' : 'Save & Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* Step 1: 8 Showcase Style Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-semibold text-slate-300">
            1. Showcase Animation Style
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            Active on live site: <strong className="text-emerald-400">{PROJECTS_ANIMATION_STYLES.find((s) => s.id === showcaseConfig.activeStyle)?.label}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PROJECTS_ANIMATION_STYLES.map((style) => {
            const isSelected = showcaseConfig.activeStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  updateShowcase('activeStyle', style.id);
                  setReplaySeed((s) => s + 1);
                }}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-emerald-500/[0.1] border-emerald-400/60'
                    : 'bg-slate-900/60 border-white/[0.07] hover:border-white/[0.18] hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-semibold ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                    {style.label}
                  </span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-emerald-400/90">
                  {style.tagline}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {style.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Motion Choreography Controls */}
      <div className="space-y-3 pt-2 border-t border-white/[0.07]">
        <span className="text-xs font-mono font-semibold text-slate-300 block">
          2. Motion Choreography &amp; Visitor Controls
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Entrance Motion */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-slate-400 block">
              Entrance Animation
            </label>
            <select
              value={showcaseConfig.entranceMotion}
              onChange={(e) => {
                updateShowcase('entranceMotion', e.target.value as ProjectEntranceMotion);
                setReplaySeed((s) => s + 1);
              }}
              className="w-full h-10 rounded-lg bg-slate-900 border border-white/[0.09] px-3 text-xs text-slate-100 focus:outline-none focus:border-emerald-400/50 cursor-pointer"
            >
              {ENTRANCE_MOTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-slate-900">
                  {opt.label} — {opt.hint}
                </option>
              ))}
            </select>
          </div>

          {/* Hover Physics */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-slate-400 block">
              Hover Physics
            </label>
            <select
              value={showcaseConfig.hoverPhysics}
              onChange={(e) =>
                updateShowcase('hoverPhysics', e.target.value as ProjectHoverPhysics)
              }
              className="w-full h-10 rounded-lg bg-slate-900 border border-white/[0.09] px-3 text-xs text-slate-100 focus:outline-none focus:border-emerald-400/50 cursor-pointer"
            >
              {HOVER_PHYSICS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-slate-900">
                  {opt.label} — {opt.hint}
                </option>
              ))}
            </select>
          </div>

          {/* Motion Pace */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono text-slate-400 block">
              Animation Speed
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 h-10 rounded-lg bg-slate-900 border border-white/[0.09]">
              {MOTION_SPEED_OPTIONS.map((opt) => {
                const active = showcaseConfig.motionSpeed === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      updateShowcase('motionSpeed', opt.value as ProjectMotionSpeed);
                      setReplaySeed((s) => s + 1);
                    }}
                    className={`rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stagger Delay */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <label className="text-slate-400">Card Stagger</label>
              <span className="text-slate-200 tabular-nums">{showcaseConfig.staggerMs}ms</span>
            </div>
            <div className="h-10 rounded-lg bg-slate-900 border border-white/[0.09] px-3 flex items-center">
              <input
                type="range"
                min={0}
                max={180}
                step={10}
                value={showcaseConfig.staggerMs}
                onChange={(e) => {
                  updateShowcase('staggerMs', Number(e.target.value));
                  setReplaySeed((s) => s + 1);
                }}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Admin-Only Controls Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-3 text-left">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Default Case Card Panel
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Start Outcome Cases on Product UI or Process &amp; Notes by default.
              </div>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-white/[0.08] shrink-0">
              <button
                type="button"
                onClick={() => updateShowcase('defaultCardTab', 'ui')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showcaseConfig.defaultCardTab !== 'process'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Product UI
              </button>
              <button
                type="button"
                onClick={() => updateShowcase('defaultCardTab', 'process')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showcaseConfig.defaultCardTab === 'process'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Process &amp; Notes
              </button>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showcaseConfig.showCarouselCustomizerOnLive}
            onClick={() =>
              updateShowcase(
                'showCarouselCustomizerOnLive',
                !showcaseConfig.showCarouselCustomizerOnLive
              )
            }
            className="p-3.5 rounded-xl bg-slate-900/70 border border-white/[0.08] hover:border-white/[0.15] flex items-center justify-between gap-4 text-left cursor-pointer transition-colors"
          >
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Expand 3D Carousel Customizer on Live Site
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Keep the 3D Ring customizer controls open by default on the live portfolio when 3D Circular Ring is active.
              </div>
            </div>
            <span
              className={`relative inline-flex items-center w-10 h-[22px] rounded-full transition-colors shrink-0 ${
                showcaseConfig.showCarouselCustomizerOnLive ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block w-4 h-4 rounded-full bg-white transition-transform ${
                  showcaseConfig.showCarouselCustomizerOnLive ? 'translate-x-[21px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Step 3: Live Interactive Preview Stage */}
      <div className="space-y-3 pt-2 border-t border-white/[0.07]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-semibold text-slate-300">
            3. Live Interactive Preview
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            Hover, drag, or click projects below to test motion feel
          </span>
        </div>

        {showcaseConfig.activeStyle === '3d-carousel' ? (
          <div className="space-y-4">
            <div
              className="rounded-2xl border border-white/[0.08] overflow-hidden h-[360px] sm:h-[420px] relative text-zinc-100"
              style={{ backgroundColor: carouselConfig.fadeColor }}
            >
              <CircularCarousel
                key={carouselIntroKey}
                items={adminCarouselPreviewItems}
                preset={carouselConfig.preset}
                intro={carouselConfig.intro}
                cardWidth={carouselConfig.cardWidth}
                aspectRatio={ASPECT_RATIO_MAP[carouselConfig.aspect]?.ratio ?? 0.78}
                gap={carouselConfig.gap}
                curve={carouselConfig.curve}
                tilt={carouselConfig.tilt}
                perspective={carouselConfig.perspective}
                autoplay={carouselConfig.autoplay}
                speed={carouselConfig.speed}
                interval={carouselConfig.interval}
                direction={carouselConfig.direction}
                draggable={carouselConfig.draggable}
                momentum={carouselConfig.momentum}
                snap={carouselConfig.snap}
                pauseOnHover={carouselConfig.pauseOnHover}
                focusOnClick={carouselConfig.focusOnClick}
                parallax={carouselConfig.parallax}
                stretch={carouselConfig.stretch}
                depthFade={carouselConfig.depthFade}
                fadeColor={carouselConfig.fadeColor}
                innerShade={carouselConfig.innerShade}
                cornerRadius={carouselConfig.cornerRadius}
                captions={carouselConfig.captions}
              />
            </div>

            <CircularCarouselCustomizer
              config={carouselConfig}
              onChange={onChangeCarouselConfig}
              onReset={() => onChangeCarouselConfig({ ...DEFAULT_CAROUSEL_CONFIG })}
              onReplayIntro={() => setCarouselIntroKey((k) => k + 1)}
              onSaveDefault={onSaveAll}
              isSavingDefault={isSaving}
              savedDefaultSuccess={savedSuccess}
              title="3D Circular Ring Fine-Tuning"
            />
          </div>
        ) : (
          <div className="rounded-2xl bg-[#050811] border border-white/[0.08] p-4 sm:p-5 overflow-hidden">
            {visibleProjects.length > 0 ? (
              <ProjectsShowcaseEngine
                projects={visibleProjects}
                showcaseConfig={showcaseConfig}
                carouselConfig={carouselConfig}
                compactPreview={true}
                replaySeed={replaySeed}
                onOpenProjectModal={() => {}}
                onSelectTechTag={() => {}}
              />
            ) : (
              <p className="text-xs font-mono text-slate-500 text-center py-10">
                Add at least one visible project to preview animations.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectsAnimationStudioPanel;
