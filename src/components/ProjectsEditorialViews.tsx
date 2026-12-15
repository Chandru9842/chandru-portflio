import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Layers,
  Monitor,
  Play,
  Smartphone,
  Tablet,
  Terminal,
  X,
} from 'lucide-react';
import { ProjectItem } from '../data/cmsMockData';
import {
  ProjectsShowcaseConfig,
  getMotionDuration,
} from '../utils/projectsAnimationConfig';

/* ============================================================================ */
/* SHARED HELPERS & CASE BRIEF SYNTHESIS                                        */
/* ============================================================================ */

interface ProjectCaseBrief {
  role: string;
  timeline: string;
  problem: string;
  contribution: string;
  outcome: string;
  metricValue: string;
  metricLabel: string;
  processSteps: Array<{ step: string; title: string; detail: string }>;
  frames: string[];
  hasRealLiveEmbed: boolean;
}

function optimizeUnsplashUrl(url: string, width = 680, quality = 75): string {
  if (!url) return '';
  if (url.includes('images.unsplash.com')) {
    let next = url
      .replace(/([?&])w=\d+/i, `$1w=${width}`)
      .replace(/([?&])q=\d+/i, `$1q=${quality}`);
    if (!/[?&]w=\d+/i.test(next)) {
      next += `${next.includes('?') ? '&' : '?'}w=${width}`;
    }
    if (!/[?&]q=\d+/i.test(next)) {
      next += `&q=${quality}`;
    }
    if (!/[?&]fm=/i.test(next)) {
      next += '&fm=webp';
    }
    return next;
  }
  return url;
}

function upgradeUnsplashWidth(url: string): string {
  return optimizeUnsplashUrl(url, 680, 75);
}

function buildUnsplashSrcSet(url: string): string | undefined {
  if (!url || !url.includes('images.unsplash.com')) return undefined;
  return `${optimizeUnsplashUrl(url, 400, 72)} 400w, ${optimizeUnsplashUrl(url, 680, 75)} 680w, ${optimizeUnsplashUrl(url, 960, 78)} 960w`;
}

function formatYearSpan(start?: string, end?: string): string {
  const s = start ? start.slice(0, 4) : '';
  const e = end ? end.slice(0, 4) : '';
  if (s && e && s !== e) return `${s}–${e}`;
  return e || s || 'Recent';
}

function isRealEmbeddableUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'example.com' ||
      host.endsWith('.example.com') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    ) {
      return false;
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function deriveProjectCaseBrief(proj: ProjectItem): ProjectCaseBrief {
  const titleLower = (proj.title || '').toLowerCase();
  const catLower = (proj.category || '').toLowerCase();
  const skills = Array.isArray(proj.skills) ? proj.skills : [];
  const primaryStack = skills.slice(0, 3).join(', ') || 'full-stack architecture';

  const role =
    proj.role ||
    (catLower.includes('frontend')
      ? 'Lead Frontend Architect'
      : catLower.includes('backend')
        ? 'Principal Backend Engineer'
        : 'Principal Full-Stack Architect');

  const timeline = formatYearSpan(proj.startDate, proj.endDate);

  // Domain-grounded Problem statement when not explicitly populated in CMS
  let defaultProblem = `Teams needed a resilient ${proj.category || 'production'} platform capable of handling real-world workflows without brittle tooling or manual handoffs.`;
  if (titleLower.includes('meeting') || titleLower.includes('summarizer') || titleLower.includes('ai')) {
    defaultProblem =
      'Engineering and product teams lost critical decisions across hours of unindexed calls with slow, manual note-taking.';
  } else if (titleLower.includes('collab') || titleLower.includes('board') || titleLower.includes('realtime')) {
    defaultProblem =
      'Concurrent multi-user canvas sessions suffered from conflicting edits, stale state, and cursor latency under parallel load.';
  } else if (titleLower.includes('fintech') || titleLower.includes('dashboard') || titleLower.includes('finance')) {
    defaultProblem =
      'Fragmented banking transaction streams made cash-flow tracking, goal pacing, and tax forecasting error-prone and opaque.';
  }

  const problem = proj.problemStatement?.trim() || defaultProblem;
  const contribution =
    proj.contributionSummary?.trim() ||
    proj.description ||
    `Designed and shipped end-to-end architecture with ${primaryStack}.`;

  // Measurable Outcome & Highlight Metric
  let metricValue = proj.metrics?.[0]?.value || proj.performanceStats?.uptimePercentage || '';
  let metricLabel = proj.metrics?.[0]?.label || (proj.performanceStats?.uptimePercentage ? 'Uptime SLA' : '');

  if (!metricValue) {
    if (titleLower.includes('meeting') || titleLower.includes('summarizer')) {
      metricValue = '78%';
      metricLabel = 'Faster Recap Turnaround';
    } else if (titleLower.includes('collab') || titleLower.includes('board')) {
      metricValue = '<45ms';
      metricLabel = 'State Sync Latency';
    } else if (titleLower.includes('fintech') || titleLower.includes('dashboard')) {
      metricValue = '100%';
      metricLabel = 'Live Stream Clarity';
    } else {
      metricValue = proj.status === 'Maintained' ? '99.9%' : 'Prod';
      metricLabel = proj.status === 'Maintained' ? 'Service Reliability' : 'Shipped Release';
    }
  }

  let defaultOutcome =
    proj.highlights && proj.highlights.length > 0
      ? proj.highlights[0]
      : `Delivered a production-ready ${proj.category || 'web'} system built on ${primaryStack} with measurable reliability and responsive UX.`;

  if (!proj.highlights?.length) {
    if (titleLower.includes('meeting') || titleLower.includes('summarizer')) {
      defaultOutcome =
        'Automated call transcription, structured action-item extraction, and searchable topic categorization cut post-meeting documentation overhead by 78%.';
    } else if (titleLower.includes('collab') || titleLower.includes('board')) {
      defaultOutcome =
        'Server-authoritative WebSocket room locks eliminated merge conflicts while sustaining fluid vector editing across concurrent sessions.';
    } else if (titleLower.includes('fintech') || titleLower.includes('dashboard')) {
      defaultOutcome =
        'Unified real-time D3 analytics, goal projections, and dynamic tax forecasting into a single responsive financial command view.';
    }
  }

  const outcome = proj.outcomeSummary?.trim() || defaultOutcome;

  // Tactile Process & Architecture Notes
  const rawNotes =
    (proj.processNotes && proj.processNotes.length > 0 && proj.processNotes) ||
    (proj.highlights && proj.highlights.length > 0 && proj.highlights) ||
    (proj.deploymentLogs && proj.deploymentLogs.length > 0 && proj.deploymentLogs) ||
    null;

  const processSteps = rawNotes
    ? rawNotes.slice(0, 3).map((note, idx) => ({
        step: `0${idx + 1}`,
        title: idx === 0 ? 'System Framing' : idx === 1 ? 'Core Architecture' : 'Delivery & Polish',
        detail: note,
      }))
    : [
        {
          step: '01',
          title: 'Domain & Data Contract',
          detail: `Modeled clear schema boundaries and API contracts tailored for ${proj.category || 'production'} workloads using ${skills[1] || skills[0] || 'strict TypeScript'}.`,
        },
        {
          step: '02',
          title: 'Interactive Surface & State',
          detail: `Engineered responsive interface modules in ${skills[0] || 'React'} with predictable state transitions and zero layout shift.`,
        },
        {
          step: '03',
          title: 'Hardening & Verification',
          detail: `Validated edge cases, error recovery, and ${proj.status.toLowerCase()} deployment readiness across desktop and mobile viewports.`,
        },
      ];

  // Collect unique high-res visual frames
  const frameSet: string[] = [];
  if (proj.imageUrl) frameSet.push(upgradeUnsplashWidth(proj.imageUrl));
  if (Array.isArray(proj.gallery)) {
    proj.gallery.forEach((url) => {
      const upgraded = upgradeUnsplashWidth(url);
      if (upgraded && !frameSet.includes(upgraded)) {
        frameSet.push(upgraded);
      }
    });
  }

  return {
    role,
    timeline,
    problem,
    contribution,
    outcome,
    metricValue,
    metricLabel,
    processSteps,
    frames: frameSet,
    hasRealLiveEmbed: isRealEmbeddableUrl(proj.liveUrl),
  };
}

/* ============================================================================ */
/* INTERACTIVE LIVE DEMO SANDBOX MODAL (Live Demos Over Static Mockups)         */
/* ============================================================================ */

interface InteractiveLiveDemoModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onInspectCaseStudy: (proj: ProjectItem) => void;
}

export const InteractiveLiveDemoModal: React.FC<InteractiveLiveDemoModalProps> = ({
  project,
  onClose,
  onInspectCaseStudy,
}) => {
  const brief = useMemo(() => (project ? deriveProjectCaseBrief(project) : null), [project]);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [mode, setMode] = useState<'walkthrough' | 'embed'>('walkthrough');
  const [screenIdx, setScreenIdx] = useState(0);
  const [walkthroughTab, setWalkthroughTab] = useState<'ui' | 'blueprint' | 'metrics'>('ui');

  useEffect(() => {
    if (!project || !brief) return;
    setViewport('desktop');
    setScreenIdx(0);
    setWalkthroughTab('ui');
    setMode(brief.hasRealLiveEmbed ? 'embed' : 'walkthrough');
  }, [project, brief]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project || !brief) return null;

  const viewportWidthClass =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
        ? 'max-w-[768px]'
        : 'max-w-full';

  const activeFrame = brief.frames[screenIdx] || brief.frames[0] || '';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={`${project.title} interactive preview`}
      >
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0b101d] border border-white/[0.12] shadow-[0_32px_90px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          {/* Top Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-[#080c16] border-b border-white/[0.08]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-white truncate">{project.title}</h4>
                <p className="text-[11px] font-mono text-slate-400 truncate">
                  {project.liveUrl || `${project.slug}.preview`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Mode Switcher */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setMode('walkthrough')}
                  className={`btn-unstyled px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'walkthrough'
                      ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Interactive Sandbox
                </button>
                {brief.hasRealLiveEmbed && (
                  <button
                    type="button"
                    onClick={() => setMode('embed')}
                    className={`btn-unstyled px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'embed'
                        ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Live Embed
                  </button>
                )}
              </div>

              {/* Viewport Breakpoint Toggle */}
              <div
                className="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]"
                role="group"
                aria-label="Preview viewport width"
              >
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  aria-label="Desktop viewport"
                  className={`btn-unstyled p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewport === 'desktop'
                      ? 'bg-white/15 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  aria-label="Tablet viewport"
                  className={`btn-unstyled p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewport === 'tablet'
                      ? 'bg-white/15 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  aria-label="Mobile viewport"
                  className={`btn-unstyled p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewport === 'mobile'
                      ? 'bg-white/15 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>

              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  <span>Open Site</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close live preview"
                className="btn-unstyled p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Preview Stage */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#070a12] flex flex-col items-center">
            <div
              className={`w-full ${viewportWidthClass} transition-all duration-300 rounded-xl border border-white/[0.1] bg-[#0d1323] overflow-hidden shadow-2xl`}
            >
              {mode === 'embed' && brief.hasRealLiveEmbed ? (
                <div className="relative w-full h-[58vh] min-h-[380px] bg-slate-950">
                  <iframe
                    src={project.liveUrl}
                    title={`${project.title} live application`}
                    className="w-full h-full border-0 bg-white"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    loading="lazy"
                  />
                  <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-white/15 text-[11px] text-slate-300 flex items-center gap-2">
                    <span>Site blocks framing?</span>
                    <button
                      type="button"
                      onClick={() => setMode('walkthrough')}
                      className="btn-unstyled text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer underline"
                    >
                      Switch to Sandbox
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col">
                  {/* Sandbox Internal Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#0a0f1d] border-b border-white/[0.08]">
                    <div className="flex items-center gap-1.5">
                      {(['ui', 'blueprint', 'metrics'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setWalkthroughTab(tab)}
                          className={`btn-unstyled px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            walkthroughTab === tab
                              ? 'bg-emerald-500 text-slate-950 font-semibold'
                              : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                          }`}
                        >
                          {tab === 'ui'
                            ? 'Product Screens'
                            : tab === 'blueprint'
                              ? 'Architecture & Process'
                              : 'Outcome Breakdown'}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {brief.role} · {brief.timeline}
                    </span>
                  </div>

                  {/* Tab Content */}
                  {walkthroughTab === 'ui' && (
                    <div className="p-4 sm:p-5 space-y-4">
                      <div className="relative rounded-lg overflow-hidden bg-slate-950 border border-white/[0.08] aspect-[16/9]">
                        {activeFrame ? (
                          <img
                            src={activeFrame}
                            alt={`${project.title} screen ${screenIdx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
                            Visual screen preview
                          </div>
                        )}
                        {brief.frames.length > 1 && (
                          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                setScreenIdx((i) => (i - 1 + brief.frames.length) % brief.frames.length)
                              }
                              aria-label="Previous screen"
                              className="btn-unstyled w-9 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="px-2.5 py-1 rounded-md bg-slate-950/85 border border-white/10 text-[11px] font-mono text-slate-200 tabular-nums">
                              Screen {screenIdx + 1} / {brief.frames.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => setScreenIdx((i) => (i + 1) % brief.frames.length)}
                              aria-label="Next screen"
                              className="btn-unstyled w-9 h-9 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {brief.frames.length > 1 && (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {brief.frames.map((frame, i) => (
                            <button
                              key={frame + i}
                              type="button"
                              onClick={() => setScreenIdx(i)}
                              className={`btn-unstyled shrink-0 w-24 h-14 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                                i === screenIdx
                                  ? 'border-emerald-400 opacity-100'
                                  : 'border-white/10 opacity-55 hover:opacity-90'
                              }`}
                            >
                              <img src={frame} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {walkthroughTab === 'blueprint' && (
                    <div className="p-5 sm:p-6 space-y-5 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:18px_18px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                        <div>
                          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400">
                            Engineering Process Blueprint
                          </span>
                          <h5 className="text-base font-semibold text-white mt-0.5">
                            How {project.title} was architected
                          </h5>
                        </div>
                        <span className="text-xs font-mono text-slate-400">
                          {project.skills.join(' → ')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {brief.processSteps.map((ps) => (
                          <div
                            key={ps.step}
                            className="p-4 rounded-xl bg-[#0a0f1d]/95 border border-white/[0.09] space-y-2"
                          >
                            <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                              {ps.step}
                            </span>
                            <h6 className="text-sm font-semibold text-white">{ps.title}</h6>
                            <p className="text-xs text-slate-300 leading-relaxed">{ps.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {walkthroughTab === 'metrics' && (
                    <div className="p-5 sm:p-6 bg-[#f4f2ec] text-slate-950 space-y-5">
                      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-slate-950/15">
                        <div>
                          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-600">
                            Outcome-First Summary
                          </span>
                          <h5 className="hero-editorial-serif text-2xl font-bold text-slate-950 mt-1">
                            {project.title}
                          </h5>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
                            {brief.metricValue}
                          </div>
                          <div className="text-xs font-mono uppercase tracking-wider text-slate-600">
                            {brief.metricLabel}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-slate-500">
                            01 · Problem
                          </span>
                          <p className="text-sm text-slate-800 leading-relaxed">{brief.problem}</p>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-slate-500">
                            02 · Contribution
                          </span>
                          <p className="text-sm text-slate-800 leading-relaxed">
                            {brief.contribution}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-slate-500">
                            03 · Result
                          </span>
                          <p className="text-sm font-medium text-slate-950 leading-relaxed">
                            {brief.outcome}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#080c16] border-t border-white/[0.08]">
            <span className="text-xs text-slate-400">
              Built with{' '}
              <strong className="text-slate-200 font-medium">
                {project.skills.slice(0, 4).join(' · ')}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>Source Code</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInspectCaseStudy(project);
                }}
                className="btn-unstyled inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Open Full Case Study</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

/* ============================================================================ */
/* SUBTLE 3D TILT STAGE WRAPPER (GPU-composited transform only)                 */
/* ============================================================================ */

interface TiltFrameProps {
  enabled: boolean;
  children: React.ReactNode;
  className?: string;
}

const Subtle3DStage: React.FC<TiltFrameProps> = ({ enabled, children, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 5.5 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: enabled
          ? `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
          : undefined,
        transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={className}
    >
      {children}
    </div>
  );
};

/* ============================================================================ */
/* VIEW A: OUTCOME-FIRST CASE CARDS (Editorial Contrast + Process Blueprint)    */
/* ============================================================================ */

interface EditorialShowcaseViewProps {
  projects: ProjectItem[];
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  compactPreview?: boolean;
  highlightedProjectId?: string | number | null;
  onOpen: (proj: ProjectItem) => void;
  onLaunchDemo: (proj: ProjectItem) => void;
  onSelectTech?: (tech: string) => void;
}

function getSafeLiveDemoUrl(url?: string): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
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

const OutcomeCaseCard: React.FC<{
  proj: ProjectItem;
  idx: number;
  config: ProjectsShowcaseConfig;
  reduced: boolean;
  isHighlighted?: boolean;
  onOpen: (proj: ProjectItem) => void;
  onLaunchDemo: (proj: ProjectItem) => void;
  onSelectTech?: (tech: string) => void;
}> = ({ proj, idx, config, reduced, isHighlighted = false, onOpen, onLaunchDemo, onSelectTech }) => {
  const brief = useMemo(() => deriveProjectCaseBrief(proj), [proj]);
  const defaultTab = config.defaultCardTab === 'process' ? 'process' : 'ui';
  const [stageMode, setStageMode] = useState<'ui' | 'process'>(defaultTab);
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    setStageMode(defaultTab);
  }, [defaultTab]);

  const duration = getMotionDuration(config.motionSpeed);
  const enableTilt = !reduced && config.hoverPhysics === 'magnetic-tilt';
  const activeFrame = brief.frames[frameIdx] || brief.frames[0] || '';
  const safeLiveUrl = getSafeLiveDemoUrl(proj.liveUrl);
  const safeGithubUrl = getSafeLiveDemoUrl(proj.githubUrl);

  return (
    <motion.article
      id={`project-${proj.id}`}
      data-project-slug={proj.slug || ''}
      initial={
        reduced || config.entranceMotion === 'none'
          ? { opacity: 1 }
          : { opacity: 0, y: 26 }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration,
        delay: reduced ? 0 : Math.min(idx * (config.staggerMs / 1000), 0.35),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`group scroll-mt-28 rounded-2xl bg-[#0a0f1d] border transition-all overflow-hidden shadow-[0_24px_60px_rgba(2,6,23,0.45)] ${
        isHighlighted
          ? 'border-emerald-400/90 ring-2 ring-emerald-400/75 shadow-[0_0_36px_rgba(16,185,129,0.28)]'
          : 'border-white/[0.09] hover:border-white/[0.18]'
      }`}
    >
      {/* Top Editorial Hairline Header — Metadata Left + Actions & Mode Switcher Right */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3 border-b border-white/[0.08] bg-[#080c17]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-400">
          <span className="text-emerald-400 font-bold tabular-nums">
            {String(idx + 1).padStart(2, '0')}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="uppercase tracking-[0.12em] text-slate-200">{proj.category}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>{brief.role}</span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline tabular-nums">{brief.timeline}</span>
        </div>

        {/* Top Action Strip (Live Demo · Full Case Study · Code) + Product UI / Process & Notes Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {safeLiveUrl ? (
            <a
              href={safeLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Live Demo — ${proj.title}`}
              data-compact-btn="true"
              className="min-h-[32px] px-3 py-1.5 rounded-lg bg-[#f4f2ec] hover:bg-white text-slate-950 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Live Demo</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onLaunchDemo(proj)}
              aria-label={`Live Demo — ${proj.title}`}
              data-compact-btn="true"
              className="btn-unstyled min-h-[32px] px-3 py-1.5 rounded-lg bg-[#f4f2ec] hover:bg-white text-slate-950 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Live Demo</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpen(proj)}
            aria-label={`Full Case Study — ${proj.title}`}
            data-compact-btn="true"
            className="btn-unstyled min-h-[32px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Full Case Study</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>

          {safeGithubUrl && (
            <a
              href={safeGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Source Code — ${proj.title}`}
              data-compact-btn="true"
              className="min-h-[32px] px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Code</span>
            </a>
          )}

          <span className="hidden sm:block h-4 w-px bg-white/[0.1] mx-0.5" aria-hidden="true" />

          {/* Tactile Product UI vs Process & Notes Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]"
            role="group"
            aria-label={`Inspect mode for ${proj.title}`}
          >
            <button
              type="button"
              onClick={() => setStageMode('ui')}
              data-compact-btn="true"
              className={`btn-unstyled px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                stageMode === 'ui'
                  ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Product UI
            </button>
            <button
              type="button"
              onClick={() => setStageMode('process')}
              data-compact-btn="true"
              className={`btn-unstyled px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                stageMode === 'process'
                  ? 'bg-[#f4f2ec] text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Process &amp; Notes
            </button>
          </div>
        </div>
      </div>

      {/* Main Editorial Split Body — Equal-Height Balanced Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left 6 Cols: Title + Full-Height Outcome Summary Sheet + Tech Stack */}
        <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col gap-4">
          <h3 className="hero-editorial-serif text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-[1.14]">
            {proj.title}
          </h3>

          {/* Expanded Editorial Contrast Sheet — Stretches to match Process & Architecture height */}
          <div className="flex-1 flex flex-col rounded-xl bg-[#f4f2ec] text-slate-950 border border-black/10 overflow-hidden">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-950/12">
              <div className="p-4 sm:p-5 flex flex-col justify-center gap-2">
                <span className="block text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-slate-600">
                  Problem
                </span>
                <p className="text-[13.5px] text-slate-800 leading-relaxed">{brief.problem}</p>
              </div>
              <div className="p-4 sm:p-5 flex flex-col justify-center gap-2">
                <span className="block text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-slate-600">
                  My Contribution
                </span>
                <p className="text-[13.5px] text-slate-800 leading-relaxed">{brief.contribution}</p>
              </div>
            </div>

            {/* Measurable Result Strip */}
            <div className="px-4 sm:px-5 py-4 bg-[#ebe7dd] border-t border-slate-950/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="block text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-800">
                  Measurable Result
                </span>
                <p className="text-[13.5px] font-medium text-slate-950 leading-snug">
                  {brief.outcome}
                </p>
              </div>
              <div className="sm:text-right shrink-0 sm:pl-4 sm:border-l sm:border-slate-950/15">
                <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-950 tabular-nums leading-none">
                  {brief.metricValue}
                </div>
                <div className="text-[10px] font-mono uppercase tracking-[0.1em] text-slate-600 mt-1 whitespace-nowrap">
                  {brief.metricLabel}
                </div>
              </div>
            </div>
          </div>

          {/* Tech Stack Strip cleanly aligned at base of left column */}
          {proj.skills.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-400 pt-0.5">
              {proj.skills.slice(0, 6).map((skill, sIdx) => (
                <React.Fragment key={skill}>
                  {sIdx > 0 && (
                    <span className="text-slate-700" aria-hidden="true">
                      /
                    </span>
                  )}
                  {onSelectTech ? (
                    <button
                      type="button"
                      onClick={() => onSelectTech(skill)}
                      className="btn-unstyled text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      {skill}
                    </button>
                  ) : (
                    <span className="text-slate-300">{skill}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* Right 6 Cols: Compact Balanced Product UI / Architecture Blueprint */}
        <div className="lg:col-span-6 p-5 sm:p-6 lg:pl-0 flex flex-col">
          <Subtle3DStage enabled={enableTilt} className="w-full flex-1 flex flex-col">
            <AnimatePresence mode="wait">
              {stageMode === 'ui' ? (
                <motion.div
                  key="ui-stage"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="flex-1 flex flex-col justify-between gap-2.5"
                >
                  {safeLiveUrl ? (
                    <a
                      href={safeLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative flex-1 min-h-[240px] max-h-[300px] lg:max-h-[320px] rounded-xl overflow-hidden bg-slate-950 border border-white/[0.1] block cursor-pointer group/img"
                    >
                      {activeFrame ? (
                        <img
                          src={activeFrame}
                          srcSet={buildUnsplashSrcSet(activeFrame)}
                          sizes="(max-width: 768px) 92vw, 560px"
                          alt={proj.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover/img:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-mono">
                          No preview image
                        </div>
                      )}

                      {/* Bottom Scrim with Direct Live Website Demo Link */}
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent flex items-end justify-between gap-2">
                        <span className="text-[11px] font-mono text-slate-200 truncate">
                          Click to open live demo website
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#f4f2ec] text-slate-950 text-[11px] font-semibold shrink-0">
                          <Play className="w-3 h-3 fill-current" />
                          <span>Demo</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </a>
                  ) : (
                    <div
                      onClick={() => onLaunchDemo(proj)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onLaunchDemo(proj);
                        }
                      }}
                      className="relative flex-1 min-h-[240px] max-h-[300px] lg:max-h-[320px] rounded-xl overflow-hidden bg-slate-950 border border-white/[0.1] cursor-pointer group/img"
                    >
                      {activeFrame ? (
                        <img
                          src={activeFrame}
                          srcSet={buildUnsplashSrcSet(activeFrame)}
                          sizes="(max-width: 768px) 92vw, 560px"
                          alt={proj.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover/img:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-mono">
                          No preview image
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent flex items-end justify-between gap-2">
                        <span className="text-[11px] font-mono text-slate-200">
                          Click to launch interactive preview
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#f4f2ec] text-slate-950 text-[11px] font-semibold shrink-0">
                          <Play className="w-3 h-3 fill-current" />
                          Demo
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Multi-screen thumbnail strip when gallery has >1 frame */}
                  {brief.frames.length > 1 && (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {brief.frames.map((frame, fIdx) => (
                          <button
                            key={frame + fIdx}
                            type="button"
                            onClick={() => setFrameIdx(fIdx)}
                            aria-label={`View screen ${fIdx + 1}`}
                            className={`btn-unstyled w-14 h-9 rounded-md overflow-hidden border transition-all cursor-pointer ${
                              fIdx === frameIdx
                                ? 'border-emerald-400 opacity-100'
                                : 'border-white/10 opacity-50 hover:opacity-85'
                            }`}
                          >
                            <img src={optimizeUnsplashUrl(frame, 160, 70)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        0{frameIdx + 1} / 0{brief.frames.length}
                      </span>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="process-stage"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="flex-1 rounded-xl border border-white/[0.1] bg-[#0c1222] bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:16px_16px] p-5 space-y-3.5 min-h-[290px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                      <Layers className="w-3.5 h-3.5" />
                      <span className="uppercase tracking-[0.12em]">Process &amp; Architecture</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">{proj.status}</span>
                  </div>

                  <div className="space-y-3 flex-1 flex flex-col justify-center">
                    {brief.processSteps.map((step) => (
                      <div
                        key={step.step}
                        className="flex items-start gap-3 p-3 rounded-lg bg-[#080d1a]/90 border border-white/[0.07]"
                      >
                        <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums pt-0.5 shrink-0">
                          {step.step}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-white">{step.title}</h4>
                          <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-[11px] font-mono text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-slate-500" />
                      <span>Stack pipeline: {proj.skills.slice(0, 4).join(' → ')}</span>
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Subtle3DStage>
        </div>
      </div>
    </motion.article>
  );
};

export const OutcomeFirstCasesView: React.FC<EditorialShowcaseViewProps> = ({
  projects,
  config,
  reduced,
  compactPreview = false,
  highlightedProjectId = null,
  onOpen,
  onLaunchDemo,
  onSelectTech,
}) => {
  const visibleList = compactPreview ? projects.slice(0, 2) : projects;

  return (
    <div className="space-y-6">
      {visibleList.map((proj, idx) => (
        <OutcomeCaseCard
          key={proj.id || proj.slug || idx}
          proj={proj}
          idx={idx}
          config={config}
          reduced={reduced}
          isHighlighted={
            highlightedProjectId !== null &&
            highlightedProjectId !== undefined &&
            String(proj.id) === String(highlightedProjectId)
          }
          onOpen={onOpen}
          onLaunchDemo={onLaunchDemo}
          onSelectTech={onSelectTech}
        />
      ))}
    </div>
  );
};

/* ============================================================================ */
/* VIEW B: SPLIT-SCREEN STICKY SHOWCASE                                         */
/* ============================================================================ */

export const SplitScreenStickyShowcaseView: React.FC<EditorialShowcaseViewProps> = ({
  projects,
  config,
  reduced,
  compactPreview = false,
  highlightedProjectId = null,
  onOpen,
  onLaunchDemo,
  onSelectTech,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const boardRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    setActiveIdx(0);
  }, [projects.length]);

  useEffect(() => {
    if (highlightedProjectId === null || highlightedProjectId === undefined) return;
    const matchIdx = projects.findIndex((p) => String(p.id) === String(highlightedProjectId));
    if (matchIdx >= 0) {
      setActiveIdx(matchIdx);
    }
  }, [highlightedProjectId, projects]);

  // Sync pinned left brief with whichever visual board is centered on the right
  useEffect(() => {
    if (compactPreview || projects.length <= 1) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idxAttr = entry.target.getAttribute('data-split-idx');
            if (idxAttr !== null) {
              const parsed = Number(idxAttr);
              if (!Number.isNaN(parsed)) setActiveIdx(parsed);
            }
          }
        });
      },
      {
        rootMargin: '-28% 0px -48% 0px',
        threshold: 0.1,
      }
    );

    boardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [projects.length, compactPreview]);

  const safeIdx = Math.min(activeIdx, Math.max(0, projects.length - 1));
  const activeProj = projects[safeIdx];
  const activeBrief = useMemo(
    () => (activeProj ? deriveProjectCaseBrief(activeProj) : null),
    [activeProj]
  );

  const scrollToBoard = (idx: number) => {
    setActiveIdx(idx);
    const el = boardRefs.current[idx];
    if (el && !compactPreview) {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
  };

  if (!activeProj || !activeBrief) return null;

  const enableTilt = !reduced && config.hoverPhysics === 'magnetic-tilt';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* LEFT 5 COLS: Pinned Editorial Narrative */}
      <div className={`${compactPreview ? '' : 'lg:sticky lg:top-24'} lg:col-span-5 space-y-5`}>
        <div className="rounded-2xl bg-[#0a0f1d] border border-white/[0.09] p-5 sm:p-7 space-y-6 shadow-[0_24px_60px_rgba(2,6,23,0.4)]">
          {/* Numbered Index Rail */}
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {projects.map((p, i) => {
                const selected = i === safeIdx;
                return (
                  <button
                    key={p.id || i}
                    type="button"
                    onClick={() => scrollToBoard(i)}
                    className={`btn-unstyled px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      selected
                        ? 'bg-[#f4f2ec] text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
              {String(safeIdx + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </span>
          </div>

          {/* Active Project Narrative */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeProj.id || safeIdx}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div className="space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400">
                  {activeProj.category} · {activeBrief.role} · {activeBrief.timeline}
                </p>
                <h3 className="hero-editorial-serif text-2xl sm:text-3xl font-bold text-white tracking-tight leading-[1.14]">
                  {activeProj.title}
                </h3>
              </div>

              {/* Outcome Metric Highlight */}
              <div className="flex items-baseline justify-between gap-3 px-4 py-3 rounded-xl bg-[#f4f2ec] text-slate-950">
                <span className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-slate-600">
                  {activeBrief.metricLabel}
                </span>
                <span className="text-2xl font-bold tracking-tight tabular-nums">
                  {activeBrief.metricValue}
                </span>
              </div>

              {/* Hairline Editorial Breakdown */}
              <dl className="divide-y divide-white/[0.08] text-xs leading-relaxed">
                <div className="py-3 first:pt-0 space-y-1">
                  <dt className="font-mono uppercase tracking-[0.12em] text-slate-500 text-[10px]">
                    Problem
                  </dt>
                  <dd className="text-slate-300">{activeBrief.problem}</dd>
                </div>
                <div className="py-3 space-y-1">
                  <dt className="font-mono uppercase tracking-[0.12em] text-slate-500 text-[10px]">
                    Contribution
                  </dt>
                  <dd className="text-slate-300">{activeBrief.contribution}</dd>
                </div>
                <div className="py-3 last:pb-0 space-y-1">
                  <dt className="font-mono uppercase tracking-[0.12em] text-emerald-400 text-[10px]">
                    Measurable Result
                  </dt>
                  <dd className="text-white font-medium">{activeBrief.outcome}</dd>
                </div>
              </dl>

              {/* Tech Stack */}
              {activeProj.skills.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-400 pt-1">
                  {activeProj.skills.map((skill, sIdx) => (
                    <React.Fragment key={skill}>
                      {sIdx > 0 && <span className="text-slate-700">/</span>}
                      {onSelectTech ? (
                        <button
                          type="button"
                          onClick={() => onSelectTech(skill)}
                          className="btn-unstyled text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
                        >
                          {skill}
                        </button>
                      ) : (
                        <span>{skill}</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/[0.08]">
                {getSafeLiveDemoUrl(activeProj.liveUrl) ? (
                  <a
                    href={getSafeLiveDemoUrl(activeProj.liveUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f2ec] hover:bg-white text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Live Demo</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onLaunchDemo(activeProj)}
                    className="btn-unstyled min-h-[40px] px-4 py-2 rounded-xl bg-[#f4f2ec] hover:bg-white text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Live Demo</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpen(activeProj)}
                  className="btn-unstyled min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Case Study</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                {activeProj.githubUrl && (
                  <a
                    href={activeProj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${activeProj.title} source code`}
                    className="min-h-[40px] px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.05] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>Code</span>
                  </a>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* RIGHT 7 COLS: Scrolling Product Visuals & Tactile Process Boards */}
      <div className="lg:col-span-7 space-y-8">
        {(compactPreview ? projects.slice(0, 2) : projects).map((proj, idx) => {
          const brief = deriveProjectCaseBrief(proj);
          const isFocused = idx === safeIdx;
          const isHighlighted =
            highlightedProjectId !== null &&
            highlightedProjectId !== undefined &&
            String(proj.id) === String(highlightedProjectId);
          return (
            <section
              key={proj.id || proj.slug || idx}
              id={`project-${proj.id}`}
              data-project-slug={proj.slug || ''}
              ref={(el) => {
                boardRefs.current[idx] = el;
              }}
              data-split-idx={idx}
              onMouseEnter={() => setActiveIdx(idx)}
              className={`scroll-mt-28 rounded-2xl border transition-all overflow-hidden bg-[#0a0f1d] ${
                isHighlighted
                  ? 'border-emerald-400/90 ring-2 ring-emerald-400/75 shadow-[0_0_36px_rgba(16,185,129,0.28)]'
                  : isFocused
                  ? 'border-white/[0.22] shadow-[0_28px_70px_rgba(2,6,23,0.55)]'
                  : 'border-white/[0.08]'
              }`}
            >
              {/* Board Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-3 bg-[#080c17] border-b border-white/[0.07]">
                <span className="text-xs font-mono text-slate-300">
                  <strong className="text-emerald-400 tabular-nums mr-2">
                    {String(idx + 1).padStart(2, '0')}
                  </strong>
                  {proj.title}
                </span>
                <button
                  type="button"
                  onClick={() => onLaunchDemo(proj)}
                  className="btn-unstyled text-[11px] font-mono text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3 h-3" />
                  <span>Interactive Preview</span>
                </button>
              </div>

              {/* Primary Visual Frame */}
              <div className="p-4 sm:p-5 space-y-4">
                <Subtle3DStage enabled={enableTilt}>
                  <div
                    onClick={() => onLaunchDemo(proj)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onLaunchDemo(proj);
                      }
                    }}
                    className="relative rounded-xl overflow-hidden bg-slate-950 border border-white/[0.09] aspect-[16/10] cursor-pointer group/board"
                  >
                    {brief.frames[0] ? (
                      <img
                        src={brief.frames[0]}
                        srcSet={buildUnsplashSrcSet(brief.frames[0])}
                        sizes="(max-width: 768px) 92vw, 600px"
                        alt={proj.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover/board:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        Product visual
                      </div>
                    )}
                  </div>
                </Subtle3DStage>

                {/* Tactile Process Note Strip + Secondary Gallery Tile */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div
                    className={`${
                      brief.frames.length > 1 ? 'sm:col-span-7' : 'sm:col-span-12'
                    } rounded-xl bg-[#f4f2ec] text-slate-950 p-4 space-y-2`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-slate-600">
                      <span>Process Note · {brief.processSteps[1]?.title || 'Architecture'}</span>
                      <span className="font-bold text-slate-950 tabular-nums">
                        {brief.metricValue}
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed">
                      {brief.processSteps[1]?.detail || brief.outcome}
                    </p>
                  </div>

                  {brief.frames.length > 1 && (
                    <div className="sm:col-span-5 rounded-xl overflow-hidden border border-white/[0.09] bg-slate-950 aspect-[16/10] sm:aspect-auto">
                      <img
                        src={brief.frames[1]}
                        srcSet={buildUnsplashSrcSet(brief.frames[1])}
                        sizes="(max-width: 768px) 92vw, 320px"
                        alt={`${proj.title} secondary view`}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
