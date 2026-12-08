import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  Film,
  Github,
  Globe,
  Image as ImageIcon,
  Layers,
  Server,
  Terminal,
  X,
} from 'lucide-react';
import { ProjectItem } from '../data/cmsMockData';
import { deriveProjectCaseBrief } from './ProjectsEditorialViews';

interface ProjectFullCaseStudyModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onTrackClick?: (slugKey: string, label: string) => void;
  onSelectTech?: (tech: string) => void;
}

type ResolvedVideo =
  | { kind: 'direct'; src: string }
  | { kind: 'iframe'; src: string }
  | null;

function normalizeSafeUrl(url?: string): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:video/')) return trimmed;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveVideoSource(rawUrl?: string): ResolvedVideo {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();

  if (trimmed.startsWith('data:video/')) {
    return { kind: 'direct', src: trimmed };
  }

  const safeUrl = normalizeSafeUrl(trimmed);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    // Direct HTML5 video files
    if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(path)) {
      return { kind: 'direct', src: safeUrl };
    }

    // YouTube watch / shorts / youtu.be / embed
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      let videoId = '';
      if (host.includes('youtu.be')) {
        videoId = path.replace(/^\/+/, '').split('/')[0] || '';
      } else if (path.startsWith('/embed/')) {
        return { kind: 'iframe', src: safeUrl };
      } else if (path.startsWith('/shorts/')) {
        videoId = path.replace('/shorts/', '').split('/')[0] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (videoId) {
        return {
          kind: 'iframe',
          src: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`,
        };
      }
    }

    // Vimeo
    if (host.includes('vimeo.com')) {
      if (host.includes('player.vimeo.com')) {
        return { kind: 'iframe', src: safeUrl };
      }
      const match = path.match(/\/(\d+)/);
      if (match?.[1]) {
        return {
          kind: 'iframe',
          src: `https://player.vimeo.com/video/${match[1]}`,
        };
      }
    }

    // Loom
    if (host.includes('loom.com')) {
      if (path.includes('/share/')) {
        return { kind: 'iframe', src: safeUrl.replace('/share/', '/embed/') };
      }
      return { kind: 'iframe', src: safeUrl };
    }

    // Google Drive preview
    if (host.includes('drive.google.com') && path.includes('/file/d/')) {
      const match = path.match(/\/file\/d\/([^/]+)/);
      if (match?.[1]) {
        return {
          kind: 'iframe',
          src: `https://drive.google.com/file/d/${match[1]}/preview`,
        };
      }
    }

    return { kind: 'iframe', src: safeUrl };
  } catch {
    return null;
  }
}

interface ArchLayer {
  id: string;
  title: string;
  icon: React.ReactNode;
  items: string[];
}

function deriveArchitectureLayers(project: ProjectItem): ArchLayer[] {
  const skills = Array.isArray(project.skills) ? project.skills.filter(Boolean) : [];
  const frontendKeywords = [
    'react', 'next', 'vue', 'angular', 'typescript', 'javascript', 'tailwind', 'html', 'css',
    'd3', 'canvas', 'svg', 'three', 'framer', 'motion', 'redux', 'vite', 'ui', 'flutter',
  ];
  const dataCloudKeywords = [
    'sql', 'postgres', 'mysql', 'mongo', 'redis', 'firebase', 'supabase', 'kafka', 'docker',
    'kubernetes', 'aws', 'gcp', 'azure', 'vercel', 'prisma', 'drizzle', 'gemini', 'openai', 'ai', 'llm', 'graphql', 'elastic',
  ];

  const clientLayer: string[] = [];
  const coreLayer: string[] = [];
  const dataLayer: string[] = [];

  skills.forEach((skill) => {
    const lower = skill.toLowerCase();
    if (frontendKeywords.some((kw) => lower.includes(kw))) {
      clientLayer.push(skill);
    } else if (dataCloudKeywords.some((kw) => lower.includes(kw))) {
      dataLayer.push(skill);
    } else {
      coreLayer.push(skill);
    }
  });

  const layers: ArchLayer[] = [
    {
      id: 'client',
      title: 'Client & Experience Layer',
      icon: <Cpu className="w-4 h-4 text-emerald-400" />,
      items:
        clientLayer.length > 0
          ? clientLayer
          : ['Responsive Web UI', 'Accessible Component System'],
    },
    {
      id: 'service',
      title: 'Application & Domain Core',
      icon: <Server className="w-4 h-4 text-emerald-400" />,
      items:
        coreLayer.length > 0
          ? coreLayer
          : [project.architectureType || `${project.category || 'Full-Stack'} Service Layer`],
    },
    {
      id: 'infra',
      title: 'Data, AI & Infrastructure',
      icon: <Database className="w-4 h-4 text-emerald-400" />,
      items:
        dataLayer.length > 0
          ? dataLayer
          : ['Persistent Data Store', 'Production Deployment Pipeline'],
    },
  ];

  return layers;
}

export const ProjectFullCaseStudyModal: React.FC<ProjectFullCaseStudyModalProps> = ({
  project,
  onClose,
  onTrackClick,
  onSelectTech,
}) => {
  const brief = useMemo(() => (project ? deriveProjectCaseBrief(project) : null), [project]);
  const resolvedVideo = useMemo(
    () => (project ? resolveVideoSource(project.videoUrl) : null),
    [project]
  );
  const archLayers = useMemo(
    () => (project ? deriveArchitectureLayers(project) : []),
    [project]
  );

  const [mediaTab, setMediaTab] = useState<'video' | 'gallery'>('gallery');
  const [slideIdx, setSlideIdx] = useState(0);
  const [imgErrorMap, setImgErrorMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!project) return;
    setSlideIdx(0);
    setImgErrorMap({});
    setMediaTab(resolveVideoSource(project.videoUrl) ? 'video' : 'gallery');
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project || !brief) return null;

  const frames = brief.frames;
  const activeFrame = frames[slideIdx] || frames[0] || '';
  const safeLiveUrl = normalizeSafeUrl(project.liveUrl);
  const safeGithubUrl = normalizeSafeUrl(project.githubUrl);

  const customMetrics: Array<{ label: string; value: string }> = [
    ...(Array.isArray(project.metrics)
      ? project.metrics.filter((m) => m && (m.label?.trim() || m.value?.trim()))
      : []),
    ...(project.performanceStats?.dailyTrafficRps
      ? [{ label: 'Traffic Throughput', value: project.performanceStats.dailyTrafficRps }]
      : []),
    ...(project.performanceStats?.uptimePercentage
      ? [{ label: 'Production Uptime', value: project.performanceStats.uptimePercentage }]
      : []),
    ...(project.performanceStats?.deploymentSuccessRate
      ? [{ label: 'Release Success Rate', value: project.performanceStats.deploymentSuccessRate }]
      : []),
  ];

  const highlights = Array.isArray(project.highlights)
    ? project.highlights.map((h) => h?.trim()).filter(Boolean)
    : [];

  const deploymentLogs = Array.isArray(project.deploymentLogs)
    ? project.deploymentLogs.map((l) => l?.trim()).filter(Boolean)
    : [];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-2.5 sm:p-5 md:p-8 bg-[#02050c]/88 backdrop-blur-xl overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} full case study`}
    >
      <div
        className="relative w-full max-w-6xl bg-[#070b15] border border-white/[0.1] rounded-2xl overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.75)] my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Editorial Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-8 py-4 sm:py-5 border-b border-white/[0.08] bg-[#050811] shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-400">
              <span className="text-emerald-400 font-semibold">{project.category || 'Full-Stack'}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">{project.status || 'Completed'}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>{brief.role}</span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline tabular-nums">
                {project.startDate ? `${project.startDate} — ${project.endDate || 'Present'}` : brief.timeline}
              </span>
            </div>
            <h2 className="hero-editorial-serif text-xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              {project.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {safeLiveUrl && (
              <a
                href={safeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackClick?.(
                    'project_live_modal_' + project.slug,
                    'Live: ' + project.title
                  )
                }
                data-compact-btn="true"
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#f4f2ec] hover:bg-white text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Live Demo</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {safeGithubUrl && (
              <a
                href={safeGithubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackClick?.(
                    'project_repo_modal_' + project.slug,
                    'Repository: ' + project.title
                  )
                }
                data-compact-btn="true"
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Github className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Source Code</span>
                <span className="sm:hidden">Code</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close case study"
              data-compact-btn="true"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Full Dossier Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 sm:py-8 space-y-8 sm:space-y-10 custom-scrollbar">
          {/* 1. MEDIA THEATER: Demo Video + Full Screenshot Gallery */}
          {(resolvedVideo || frames.length > 0) && (
            <section className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                  {mediaTab === 'video' && resolvedVideo ? (
                    <>
                      <Film className="w-4 h-4 text-emerald-400" />
                      <span className="text-slate-200 font-semibold">Project Demo Video</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4 text-emerald-400" />
                      <span className="text-slate-200 font-semibold">Product Interface Gallery</span>
                      {frames.length > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {String(slideIdx + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </div>

                {resolvedVideo && frames.length > 0 && (
                  <div
                    role="tablist"
                    aria-label="Project media switcher"
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mediaTab === 'video'}
                      onClick={() => setMediaTab('video')}
                      data-compact-btn="true"
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        mediaTab === 'video'
                          ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Demo Video</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mediaTab === 'gallery'}
                      onClick={() => setMediaTab('gallery')}
                      data-compact-btn="true"
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        mediaTab === 'gallery'
                          ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Screenshots ({frames.length})</span>
                    </button>
                  </div>
                )}
              </div>

              {mediaTab === 'video' && resolvedVideo ? (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/[0.1] bg-black">
                  {resolvedVideo.kind === 'direct' ? (
                    <video
                      src={resolvedVideo.src}
                      poster={frames[0] || undefined}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <iframe
                      src={resolvedVideo.src}
                      title={`${project.title} Demo Video`}
                      className="absolute inset-0 w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative aspect-[16/9] max-h-[460px] w-full rounded-xl overflow-hidden border border-white/[0.1] bg-[#04070e]">
                    {activeFrame && !imgErrorMap[slideIdx] ? (
                      <img
                        src={activeFrame}
                        alt={`${project.title} interface preview ${slideIdx + 1}`}
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrorMap((prev) => ({ ...prev, [slideIdx]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500">
                        <Layers className="w-8 h-8 text-emerald-500/40" />
                        <span className="text-xs font-mono">{project.title}</span>
                      </div>
                    )}

                    {frames.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setSlideIdx((prev) => (prev - 1 + frames.length) % frames.length)
                          }
                          aria-label="Previous screenshot"
                          data-compact-btn="true"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSlideIdx((prev) => (prev + 1) % frames.length)}
                          aria-label="Next screenshot"
                          data-compact-btn="true"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {frames.length > 1 && (
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {frames.map((frame, i) => (
                        <button
                          key={frame + i}
                          type="button"
                          onClick={() => setSlideIdx(i)}
                          aria-label={`Select screenshot ${i + 1}`}
                          className={`shrink-0 w-24 h-14 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                            i === slideIdx
                              ? 'border-emerald-400 opacity-100'
                              : 'border-white/10 opacity-50 hover:opacity-90'
                          }`}
                        >
                          <img
                            src={frame}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 2. EXECUTIVE OUTCOME BRIEF (Warm Archival Contrast Sheet) */}
          <section className="rounded-xl bg-[#f4f2ec] text-slate-950 border border-black/10 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-950/12">
              <div className="p-5 sm:p-6 space-y-2">
                <span className="block text-[11px] font-mono font-bold text-slate-500">
                  01 · Problem Statement
                </span>
                <p className="text-sm text-slate-800 leading-relaxed">{brief.problem}</p>
              </div>
              <div className="p-5 sm:p-6 space-y-2">
                <span className="block text-[11px] font-mono font-bold text-slate-500">
                  02 · Contribution &amp; Ownership
                </span>
                <p className="text-sm text-slate-800 leading-relaxed">{brief.contribution}</p>
              </div>
              <div className="p-5 sm:p-6 space-y-2 bg-[#ebe7dd]">
                <span className="block text-[11px] font-mono font-bold text-emerald-800">
                  03 · Measurable Impact
                </span>
                <p className="text-sm font-medium text-slate-950 leading-relaxed">
                  {brief.outcome}
                </p>
                <div className="pt-2 flex items-baseline gap-2.5 border-t border-slate-950/12">
                  <span className="text-2xl font-bold tracking-tight text-slate-950 tabular-nums">
                    {brief.metricValue}
                  </span>
                  <span className="text-xs font-mono text-slate-600">{brief.metricLabel}</span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. PROJECT OVERVIEW + ARCHITECTURE PIPELINE */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2 border-t border-white/[0.08]">
            {/* Left 7 Cols: Overview + Engineering Highlights */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  Project Overview &amp; Technical Scope
                </h3>
                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed whitespace-pre-line">
                  {project.description}
                </p>
              </div>

              {highlights.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-white/[0.08]">
                  <h3 className="text-sm font-semibold text-white tracking-tight">
                    Key Engineering Highlights
                  </h3>
                  <ol className="divide-y divide-white/[0.06]">
                    {highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3 text-sm text-slate-300 leading-relaxed"
                      >
                        <span className="text-xs font-mono font-semibold text-emerald-400 tabular-nums pt-0.5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {/* Right 5 Cols: Project Metadata & Custom Benchmarks */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-5 space-y-3">
                <h3 className="text-xs font-mono font-semibold text-slate-400">
                  Project Specifications
                </h3>
                <dl className="divide-y divide-white/[0.06] text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-400">Engineering Role</dt>
                    <dd className="text-white font-medium text-right">{brief.role}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-400">Timeline</dt>
                    <dd className="text-slate-200 font-mono tabular-nums text-right">
                      {project.startDate
                        ? `${project.startDate} — ${project.endDate || 'Present'}`
                        : brief.timeline}
                    </dd>
                  </div>
                  {project.architectureType && (
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-slate-400">Architecture Pattern</dt>
                      <dd className="text-emerald-400 font-medium text-right">
                        {project.architectureType}
                      </dd>
                    </div>
                  )}
                  {project.metricsBadge && (
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-slate-400">Primary Benchmark</dt>
                      <dd className="text-slate-100 font-medium text-right">
                        {project.metricsBadge}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {customMetrics.length > 0 && (
                <div className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-5 space-y-3">
                  <h3 className="text-xs font-mono font-semibold text-slate-400">
                    Measured Benchmarks &amp; Performance
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {customMetrics.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-[#050811] border border-white/[0.06]"
                      >
                        <div className="text-lg font-bold text-white tabular-nums leading-tight">
                          {m.value}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">{m.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 4. SYSTEM TECHNICAL ARCHITECTURE & PROCESS BLUEPRINT */}
          <section className="space-y-5 pt-6 border-t border-white/[0.08]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Technical Architecture &amp; Engineering Process
                </h3>
                <p className="text-xs text-slate-400">
                  {project.architectureType
                    ? `${project.architectureType} — layer breakdown and execution milestones.`
                    : 'End-to-end system layer breakdown and engineering execution milestones.'}
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400">
                {project.skills.length} Core Technologies
              </span>
            </div>

            {/* 3-Tier Visual Architecture Layer Map */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {archLayers.map((layer, lIdx) => (
                <div
                  key={layer.id}
                  className="p-4 sm:p-5 rounded-xl bg-[#0b1120] border border-white/[0.08] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      {layer.icon}
                      <span className="text-xs font-semibold text-white">{layer.title}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                      0{lIdx + 1}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs font-mono text-slate-300">
                    {layer.items.map((tech, tIdx) => (
                      <React.Fragment key={tech}>
                        {tIdx > 0 && (
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span>{tech}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Numbered Engineering Process & Architecture Notes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {brief.processSteps.map((step) => (
                <div
                  key={step.step}
                  className="p-4 sm:p-5 rounded-xl bg-[#050811] border border-white/[0.08] space-y-2"
                >
                  <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                    {step.step}
                  </span>
                  <h4 className="text-sm font-semibold text-white">{step.title}</h4>
                  <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 5. COMPLETE TECHNOLOGY STACK & RELEASE NOTES */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 border-t border-white/[0.08]">
            <div className={deploymentLogs.length > 0 ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'}>
              <h3 className="text-xs font-mono font-semibold text-slate-400">
                Complete Technology Stack
              </h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-mono text-slate-200">
                {project.skills.map((tech, idx) => (
                  <React.Fragment key={tech}>
                    {idx > 0 && (
                      <span className="text-slate-700" aria-hidden="true">
                        /
                      </span>
                    )}
                    {onSelectTech ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectTech(tech);
                        }}
                        className="text-slate-200 hover:text-emerald-400 transition-colors cursor-pointer"
                      >
                        {tech}
                      </button>
                    ) : (
                      <span>{tech}</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {deploymentLogs.length > 0 && (
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-slate-400">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Release &amp; Delivery Notes</span>
                </div>
                <ul className="space-y-1.5 text-xs font-mono text-slate-300">
                  {deploymentLogs.map((log, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-slate-600 tabular-nums shrink-0">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-relaxed">{log}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 sm:px-8 py-4 border-t border-white/[0.08] bg-[#050811] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-mono text-slate-500 truncate">
            /{project.slug || project.title.toLowerCase().replace(/\s+/g, '-')}
          </span>
          <div className="flex items-center gap-2.5">
            {safeGithubUrl && (
              <a
                href={safeGithubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackClick?.(
                    'project_repo_modal_' + project.slug,
                    'Repository: ' + project.title
                  )
                }
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Github className="w-4 h-4" />
                <span>View Repository</span>
              </a>
            )}
            {safeLiveUrl && (
              <a
                href={safeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackClick?.(
                    'project_live_modal_' + project.slug,
                    'Live: ' + project.title
                  )
                }
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Open Live Website</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectFullCaseStudyModal;
