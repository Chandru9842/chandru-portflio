import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Grid2x2,
  LayoutGrid,
  List,
  Search,
  Star,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import { ToolItem } from '../data/cmsMockData';
import { ToolIconRenderer } from '../utils/portfolioIconHelpers';
import { TOOLS_LAYOUTS, ToolsLayoutStyle } from '../utils/sectionLayoutsConfig';

interface ToolsEcosystemWorkbenchProps {
  tools: ToolItem[];
  sectionCopy?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
  };
  categoryOrder?: string[];
  defaultLayout?: ToolsLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  prefersReduced?: boolean;
  onSelectToolForModal: (tool: ToolItem) => void;
  soundFx: {
    playHover: () => void;
    playClick: (freq?: number) => void;
    playModalOpen: () => void;
  };
}

interface DerivedToolDossier {
  cliCommand: string;
  workflowStage: string;
  yearsLabel: string;
  useCases: string[];
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function deriveToolDossier(tool: ToolItem): DerivedToolDossier {
  const nameLower = (tool.name || '').toLowerCase();
  const catLower = (tool.category || '').toLowerCase();

  let defaultCli = `${tool.slug || nameLower.replace(/\s+/g, '-')} --version`;
  let defaultStage = tool.workflowStage || 'Core Engineering';
  let defaultUseCases =
    Array.isArray(tool.useCases) && tool.useCases.length > 0
      ? tool.useCases.filter(Boolean)
      : ['Daily engineering workflow', 'Automated development checks'];

  if (
    nameLower.includes('intellij') ||
    nameLower.includes('eclipse') ||
    nameLower.includes('vs code') ||
    nameLower.includes('vscode') ||
    catLower.includes('ide')
  ) {
    defaultCli = 'idea64 ./enterprise-service --profile=jvm21';
    defaultStage = '01. Authoring & Editor';
    if (!tool.useCases?.length) {
      defaultUseCases = [
        'JVM profiling & live debugging',
        'AST refactoring & static analysis',
      ];
    }
  } else if (
    nameLower.includes('git') ||
    nameLower.includes('github') ||
    catLower.includes('version')
  ) {
    defaultCli = 'git switch -c feat/core-service && gh pr create --fill';
    defaultStage = '01. Authoring & Editor';
    if (!tool.useCases?.length) {
      defaultUseCases = ['Trunk-based workflow', 'Automated CI review gates'];
    }
  } else if (
    nameLower.includes('maven') ||
    nameLower.includes('gradle') ||
    nameLower.includes('spring') ||
    nameLower.includes('java') ||
    catLower.includes('backend')
  ) {
    defaultCli = 'mvn clean verify -Pproduction';
    defaultStage = '02. Build & Persistence';
    if (!tool.useCases?.length) {
      defaultUseCases = [
        'Deterministic builds & dependency resolution',
        'Production service packaging',
      ];
    }
  } else if (
    nameLower.includes('mysql') ||
    nameLower.includes('postgres') ||
    nameLower.includes('redis') ||
    nameLower.includes('mongo') ||
    catLower.includes('database')
  ) {
    defaultCli = 'psql -h prod-replica -c "EXPLAIN ANALYZE SELECT ..."';
    defaultStage = '02. Build & Persistence';
    if (!tool.useCases?.length) {
      defaultUseCases = [
        'Query plan inspection & indexing',
        'Cache hit ratio & latency profiling',
      ];
    }
  } else if (
    nameLower.includes('react') ||
    nameLower.includes('vite') ||
    nameLower.includes('tailwind') ||
    nameLower.includes('figma') ||
    catLower.includes('frontend') ||
    catLower.includes('design')
  ) {
    defaultCli = 'npm run build && vite preview --port 3000';
    defaultStage = '03. Interface & Design';
    if (!tool.useCases?.length) {
      defaultUseCases = [
        'Fast module bundling & bundle inspection',
        'Design token & responsive layout work',
      ];
    }
  } else if (
    nameLower.includes('docker') ||
    nameLower.includes('kubernetes') ||
    nameLower.includes('aws') ||
    nameLower.includes('vercel') ||
    nameLower.includes('cloud') ||
    catLower.includes('devops') ||
    catLower.includes('cloud')
  ) {
    defaultCli = 'docker compose -f compose.prod.yml up -d --build';
    defaultStage = '04. Cloud & Runtime';
    if (!tool.useCases?.length) {
      defaultUseCases = [
        'Reproducible multi-stage containers',
        'Zero-downtime deployment pipelines',
      ];
    }
  } else if (
    nameLower.includes('postman') ||
    nameLower.includes('swagger') ||
    nameLower.includes('junit') ||
    catLower.includes('api') ||
    catLower.includes('test')
  ) {
    defaultCli = 'newman run ./collections/api-suite.json -e prod.env.json';
    defaultStage = '05. Verification & QA';
    if (!tool.useCases?.length) {
      defaultUseCases = [
        'OpenAPI contract verification',
        'Endpoint latency & regression suites',
      ];
    }
  }

  const years = Number(tool.yearsOfExperience) || 3;
  const rawCli = (tool.cliCommand || defaultCli).trim().replace(/^\$\s*/, '');

  return {
    cliCommand: rawCli,
    workflowStage: tool.workflowStage || defaultStage,
    yearsLabel: `${years}+ yrs`,
    useCases: defaultUseCases,
  };
}

export default function ToolsEcosystemWorkbench({
  tools,
  sectionCopy,
  categoryOrder,
  defaultLayout = 'desk',
  allowVisitorLayoutSwitch = true,
  prefersReduced = false,
  onSelectToolForModal,
  soundFx,
}: ToolsEcosystemWorkbenchProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ToolsLayoutStyle>(defaultLayout);
  const [activeToolId, setActiveToolId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    setViewMode(defaultLayout);
  }, [defaultLayout]);

  const activeViewMode: ToolsLayoutStyle = allowVisitorLayoutSwitch
    ? viewMode
    : defaultLayout;

  const visibleTools = useMemo(() => {
    const customOrder = Array.isArray(categoryOrder) ? categoryOrder : [];
    return (Array.isArray(tools) ? tools : [])
      .filter((t) => t && t.isVisible !== false)
      .sort((a, b) => {
        if (customOrder.length > 0) {
          const catA = customOrder.findIndex(
            (c) => c.toLowerCase() === (a.category || '').toLowerCase()
          );
          const catB = customOrder.findIndex(
            (c) => c.toLowerCase() === (b.category || '').toLowerCase()
          );
          if (catA !== -1 && catB !== -1 && catA !== catB) return catA - catB;
          if (catA !== -1 && catB === -1) return -1;
          if (catA === -1 && catB !== -1) return 1;
        }
        return (a.displayOrder || 0) - (b.displayOrder || 0);
      });
  }, [tools, categoryOrder]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(visibleTools.map((t) => t.category).filter(Boolean))
    );
    const customOrder = Array.isArray(categoryOrder) ? categoryOrder : [];
    const sortedUnique = [...unique].sort((a, b) => {
      const idxA = customOrder.findIndex((c) => c.toLowerCase() === a.toLowerCase());
      const idxB = customOrder.findIndex((c) => c.toLowerCase() === b.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
    return ['All', ...sortedUnique];
  }, [visibleTools, categoryOrder]);

  const filteredTools = useMemo(() => {
    let list = [...visibleTools];
    if (selectedCategory !== 'All') {
      list = list.filter((t) => t.category === selectedCategory);
    }
    if (featuredOnly) {
      list = list.filter((t) => t.isFeatured);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          (t.name || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [visibleTools, selectedCategory, featuredOnly, searchQuery]);

  useEffect(() => {
    if (filteredTools.length === 0) {
      setActiveToolId(null);
      return;
    }
    const stillExists = filteredTools.some((t) => t.id === activeToolId);
    if (!stillExists) {
      setActiveToolId(filteredTools[0].id);
    }
  }, [filteredTools, activeToolId]);

  const activeTool = useMemo(() => {
    if (filteredTools.length === 0) return null;
    return filteredTools.find((t) => t.id === activeToolId) || filteredTools[0];
  }, [filteredTools, activeToolId]);

  const workflowGroups = useMemo(() => {
    const stageMap = new Map<string, ToolItem[]>();
    filteredTools.forEach((tool) => {
      const stage = deriveToolDossier(tool).workflowStage;
      if (!stageMap.has(stage)) stageMap.set(stage, []);
      stageMap.get(stage)!.push(tool);
    });
    return Array.from(stageMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredTools]);

  const handleCopyCommand = (toolId: number, command: string) => {
    navigator.clipboard?.writeText(command).catch(() => {});
    setCopiedId(toolId);
    soundFx.playClick(700);
    setTimeout(() => {
      setCopiedId((prev) => (prev === toolId ? null : prev));
    }, 1800);
  };

  const activeDossier = activeTool ? deriveToolDossier(activeTool) : null;
  const activeSafeUrl =
    activeTool && isSafeExternalUrl(activeTool.officialWebsite)
      ? activeTool.officialWebsite
      : '';

  return (
    <div className="space-y-8">
      {/* Studio /uses Masthead — Crisp Hairline Discipline */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span className="text-emerald-400 font-semibold">
              {sectionCopy?.badge || 'Daily Environment'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{visibleTools.length} Tools</span>
            <span aria-hidden="true">·</span>
            <span>/uses</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
            {sectionCopy?.heading || 'Developer Setup & Toolchain'}
          </h2>

          <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
            {sectionCopy?.subtitle ||
              'The editors, build systems, container runtimes, and diagnostic utilities I rely on every day from local authoring to production releases.'}
          </p>
        </div>

        {/* Clean Single-Row Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools..."
              className="w-full min-h-[40px] bg-slate-950/80 border border-white/[0.09] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:border-emerald-400/50 transition-colors placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear tools search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setFeaturedOnly((prev) => !prev);
              soundFx.playClick();
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              featuredOnly
                ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                : 'bg-slate-950/80 border-white/[0.09] text-slate-400 hover:text-white'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                featuredOnly ? 'fill-amber-400 text-amber-400' : ''
              }`}
            />
            <span>Daily Drivers</span>
          </button>

          {allowVisitorLayoutSwitch && (
            <div
              className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
              role="tablist"
              aria-label="Tools view layout"
            >
              {TOOLS_LAYOUTS.map((opt) => {
                const isActive = activeViewMode === opt.id;
                const Icon =
                  opt.id === 'desk'
                    ? LayoutGrid
                    : opt.id === 'workflow'
                    ? Workflow
                    : opt.id === 'compact-dock'
                    ? Grid2x2
                    : List;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setViewMode(opt.id);
                      soundFx.playClick(580);
                    }}
                    className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      {categories.length > 1 && (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            const count =
              cat === 'All'
                ? visibleTools.length
                : visibleTools.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  soundFx.playClick();
                }}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white/[0.1] text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <span>{cat}</span>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW 1: Precision 1px Hairline Developer Desk + Live Command Spotlight */}
      {activeViewMode === 'desk' && filteredTools.length > 0 && (
        <div className="space-y-6">
          {/* Focused Command & Specification Spotlight Bar */}
          {activeTool && activeDossier && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTool.id}
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                className="rounded-2xl bg-[#090e1a] border border-white/[0.09] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
              >
                <div className="lg:col-span-7 flex items-start gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-950 border border-white/[0.1] flex items-center justify-center p-2.5 shrink-0">
                    <ToolIconRenderer tool={activeTool} />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                      <span className="text-emerald-400">
                        {activeTool.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeTool.experienceLevel || 'Expert'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {activeDossier.yearsLabel}
                      </span>
                      {activeTool.isFeatured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300">Daily Driver</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                      {activeTool.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
                      {activeTool.description ||
                        activeDossier.useCases.join(' · ')}
                    </p>
                  </div>
                </div>

                {/* Live Copyable CLI Snippet + Links */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="rounded-xl bg-slate-950 border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 font-mono text-xs text-emerald-300">
                      <Terminal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <code className="truncate">{activeDossier.cliCommand}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyCommand(activeTool.id, activeDossier.cliCommand)
                      }
                      aria-label={`Copy ${activeTool.name} command`}
                      className="text-xs font-mono text-slate-400 hover:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                    >
                      {copiedId === activeTool.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs">
                    {activeSafeUrl ? (
                      <a
                        href={activeSafeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Official Docs</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="font-mono text-slate-500 truncate">
                        {activeDossier.workflowStage}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onSelectToolForModal(activeTool);
                        soundFx.playModalOpen();
                      }}
                      className="font-mono font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {/* 1px Hairline Precision Bento Dock Grid (Linear / Vercel / Raycast Aesthetic) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
            {filteredTools.map((tool) => {
              const dossier = deriveToolDossier(tool);
              const isSelected = activeTool?.id === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onMouseEnter={() => {
                    setActiveToolId(tool.id);
                    soundFx.playHover();
                  }}
                  onFocus={() => setActiveToolId(tool.id)}
                  onClick={() => {
                    setActiveToolId(tool.id);
                    onSelectToolForModal(tool);
                    soundFx.playModalOpen();
                  }}
                  className={`group text-left p-5 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-5 ${
                    isSelected
                      ? 'bg-[#0f172a]'
                      : 'bg-[#070b14] hover:bg-[#0c1322]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-950 border border-white/[0.09] flex items-center justify-center p-2 shrink-0 transition-transform duration-150 group-hover:scale-105">
                      <ToolIconRenderer tool={tool} />
                    </div>
                    <ArrowUpRight
                      className={`w-4 h-4 transition-colors shrink-0 ${
                        isSelected
                          ? 'text-emerald-400'
                          : 'text-slate-600 group-hover:text-slate-300'
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-sm font-semibold tracking-tight truncate transition-colors ${
                          isSelected
                            ? 'text-white'
                            : 'text-slate-200 group-hover:text-white'
                        }`}
                      >
                        {tool.name}
                      </h3>
                      {tool.isFeatured && (
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 truncate">
                      <span className="truncate">{tool.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums shrink-0">
                        {dossier.yearsLabel}
                      </span>
                    </div>

                    {tool.description && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed pt-1">
                        {tool.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: Editorial End-to-End Delivery Sequence */}
      {activeViewMode === 'workflow' && filteredTools.length > 0 && (
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {workflowGroups.map(([stageName, stageTools]) => (
            <div
              key={stageName}
              className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-3 space-y-1">
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  {stageName}
                </h3>
                <p className="text-xs font-mono text-slate-500 tabular-nums">
                  {stageTools.length}{' '}
                  {stageTools.length === 1 ? 'utility' : 'utilities'}
                </p>
              </div>

              <div className="lg:col-span-9 divide-y divide-white/[0.06]">
                {stageTools.map((tool) => {
                  const dossier = deriveToolDossier(tool);
                  const safeUrl = isSafeExternalUrl(tool.officialWebsite)
                    ? tool.officialWebsite
                    : '';

                  return (
                    <div
                      key={tool.id}
                      onClick={() => {
                        onSelectToolForModal(tool);
                        soundFx.playModalOpen();
                      }}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center p-1.5 shrink-0">
                          <ToolIconRenderer tool={tool} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors truncate">
                              {tool.name}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {tool.experienceLevel || 'Expert'} ·{' '}
                              {dossier.yearsLabel}
                            </span>
                          </div>
                          <div className="font-mono text-xs text-slate-400 truncate mt-0.5">
                            $ {dossier.cliCommand}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 text-xs font-mono">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyCommand(tool.id, dossier.cliCommand);
                          }}
                          className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          {copiedId === tool.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy CLI</span>
                            </>
                          )}
                        </button>

                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-400 hover:text-emerald-300 inline-flex items-center gap-1 transition-colors"
                          >
                            <span>Docs</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW 3: Minimal Dock (Clean Studio Cards Grid) */}
      {activeViewMode === 'compact-dock' && filteredTools.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTools.map((tool) => {
            const dossier = deriveToolDossier(tool);
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  onSelectToolForModal(tool);
                  soundFx.playModalOpen();
                }}
                onMouseEnter={() => soundFx.playHover()}
                className="group text-left rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.2] p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-950 border border-white/[0.09] flex items-center justify-center p-2 shrink-0">
                    <ToolIconRenderer tool={tool} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {tool.isFeatured && (
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    )}
                    <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-emerald-400 transition-colors" />
                  </div>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                    {tool.name}
                  </h3>
                  <div className="text-[11px] font-mono text-slate-500">
                    {tool.category} · {dossier.yearsLabel}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed pt-1">
                    {tool.description || dossier.useCases.join(' · ')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW 4: CLI Registry (Hairline Directory with Direct Command Copy) */}
      {activeViewMode === 'stack-directory' && filteredTools.length > 0 && (
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {filteredTools.map((tool, idx) => {
            const dossier = deriveToolDossier(tool);
            const safeUrl = isSafeExternalUrl(tool.officialWebsite)
              ? tool.officialWebsite
              : '';
            return (
              <div
                key={tool.id}
                onClick={() => {
                  onSelectToolForModal(tool);
                  soundFx.playModalOpen();
                }}
                className="py-4 px-2 -mx-2 rounded-xl hover:bg-white/[0.025] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center cursor-pointer group transition-colors"
              >
                <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono text-slate-600 tabular-nums w-6 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center p-1.5 shrink-0">
                    <ToolIconRenderer tool={tool} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors truncate">
                      {tool.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 truncate">
                      {tool.category} · {dossier.yearsLabel}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="rounded-lg bg-slate-950 border border-white/[0.07] px-3 py-1.5 font-mono text-xs text-emerald-300/90 truncate">
                    $ {dossier.cliCommand}
                  </div>
                </div>

                <div className="lg:col-span-2 flex items-center justify-end gap-3 text-xs font-mono">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyCommand(tool.id, dossier.cliCommand);
                    }}
                    className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === tool.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-slate-400 hover:text-emerald-300"
                      aria-label={`Open ${tool.name} documentation`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {filteredTools.length === 0 && (
        <div className="py-14 text-center border border-white/[0.08] rounded-2xl space-y-3">
          <p className="text-sm font-semibold text-slate-200">
            No matching tools found
          </p>
          <p className="text-xs text-slate-500">
            Reset your search or category filter to view the full setup.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setFeaturedOnly(false);
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
