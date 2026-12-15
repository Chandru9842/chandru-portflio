import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Box,
  Braces,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  Layers,
  Network,
  Palette,
  Send,
  Server,
  Sparkles,
  Terminal,
  Webhook,
  Workflow,
  Zap,
} from 'lucide-react';
import { SkillItem } from '../data/cmsMockData';

/* ============================================================================ */
/* DATA TYPES (Clean & Easy to Extend or Swap)                                  */
/* ============================================================================ */

export type StackFilterCategory =
  | 'All Systems'
  | 'Backend & APIs'
  | 'AI & ML'
  | 'Frontend'
  | 'Cloud & DevOps';

export type ArchitectureStageId = 'client' | 'api' | 'intelligence' | 'data-cicd';

export type ToolIconKey =
  | 'python'
  | 'java'
  | 'fastapi'
  | 'nodejs'
  | 'postgresql'
  | 'websockets'
  | 'langchain'
  | 'llm'
  | 'prompt'
  | 'sklearn'
  | 'openrouter'
  | 'react'
  | 'typescript'
  | 'nextjs'
  | 'tailwind'
  | 'docker'
  | 'github-actions'
  | 'render'
  | 'linux'
  | 'postman';

export interface StackToolItem {
  id: string;
  name: string;
  /** Short visible proof label shown directly on the badge */
  proofTag: string;
  /** Extended engineering context shown on hover tooltip */
  proofDetail: string;
  /** Authentic subtle brand accent used strictly on hover / active flow node */
  brandColor: string;
  icon: ToolIconKey;
  /** Which production flow node(s) highlight this tool */
  flowStages: ArchitectureStageId[];
}

export interface StackLayerModule {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  category: Exclude<StackFilterCategory, 'All Systems'>;
  /** Asymmetric 12-column bento span on desktop */
  colSpanClass: string;
  tools: StackToolItem[];
}

export interface ArchitectureFlowNode {
  id: ArchitectureStageId;
  stageNumber: string;
  label: string;
  stackSummary: string;
  description: string;
  relatedCategory: Exclude<StackFilterCategory, 'All Systems'>;
}

/* ============================================================================ */
/* CURATED ENTERPRISE STACK DATA (Edit tool names & proof tags right here)      */
/* ============================================================================ */

export const STACK_FILTERS: StackFilterCategory[] = [
  'All Systems',
  'Backend & APIs',
  'AI & ML',
  'Frontend',
  'Cloud & DevOps',
];

export const STACK_LAYER_MODULES: StackLayerModule[] = [
  {
    id: 'backend-core',
    index: '01',
    title: 'Core Languages & Backend',
    subtitle: 'High-throughput services, relational integrity, and resilient API boundaries',
    category: 'Backend & APIs',
    colSpanClass: 'lg:col-span-7',
    tools: [
      {
        id: 'python',
        name: 'Python',
        proofTag: 'Used in PhishShield CI',
        proofDetail: 'Async threat-scoring workers, data pipelines, and automated verification scripts.',
        brandColor: '#3776AB',
        icon: 'python',
        flowStages: ['api', 'intelligence'],
      },
      {
        id: 'java',
        name: 'Java',
        proofTag: 'Spring Boot microservices',
        proofDetail: 'Enterprise backend services with structured concurrency and JWT security boundaries.',
        brandColor: '#EA580C',
        icon: 'java',
        flowStages: ['api'],
      },
      {
        id: 'fastapi',
        name: 'FastAPI',
        proofTag: 'API failure recovery',
        proofDetail: 'Typed Pydantic contracts, automatic OpenAPI docs, and circuit-breaker fallbacks.',
        brandColor: '#009688',
        icon: 'fastapi',
        flowStages: ['api'],
      },
      {
        id: 'nodejs',
        name: 'Node.js',
        proofTag: 'Realtime room orchestration',
        proofDetail: 'Event-driven Express & socket servers powering low-latency collaborative state.',
        brandColor: '#339933',
        icon: 'nodejs',
        flowStages: ['api'],
      },
      {
        id: 'postgresql',
        name: 'PostgreSQL',
        proofTag: '500+ user analytics',
        proofDetail: 'Normalized relational schemas, composite indexes, and query-plan optimization.',
        brandColor: '#336791',
        icon: 'postgresql',
        flowStages: ['data-cicd'],
      },
      {
        id: 'rest-websockets',
        name: 'REST / WebSockets',
        proofTag: 'Sub-45ms state sync',
        proofDetail: 'Versioned REST endpoints paired with bidirectional WebSocket room locks.',
        brandColor: '#2563EB',
        icon: 'websockets',
        flowStages: ['api', 'client'],
      },
    ],
  },
  {
    id: 'ai-ml',
    index: '02',
    title: 'AI & Machine Learning',
    subtitle: 'Deterministic model orchestration, structured outputs, and inference safety',
    category: 'AI & ML',
    colSpanClass: 'lg:col-span-5',
    tools: [
      {
        id: 'langchain',
        name: 'LangChain',
        proofTag: 'Multi-step agent chains',
        proofDetail: 'Composable retrieval, tool-calling chains, and deterministic output parsers.',
        brandColor: '#0F766E',
        icon: 'langchain',
        flowStages: ['intelligence'],
      },
      {
        id: 'llm-workflows',
        name: 'LLM Workflows',
        proofTag: 'Meeting recap automation',
        proofDetail: 'End-to-end call transcription, topic categorization, and action extraction.',
        brandColor: '#2563EB',
        icon: 'llm',
        flowStages: ['intelligence'],
      },
      {
        id: 'prompt-engineering',
        name: 'Prompt Engineering',
        proofTag: 'Schema-validated JSON',
        proofDetail: 'Strict system instructions, few-shot guardrails, and hallucination evaluation.',
        brandColor: '#4F46E5',
        icon: 'prompt',
        flowStages: ['intelligence'],
      },
      {
        id: 'scikit-learn',
        name: 'Scikit-Learn',
        proofTag: 'Threat feature scoring',
        proofDetail: 'Lightweight tabular classifiers, cross-validation, and feature importance auditing.',
        brandColor: '#D97706',
        icon: 'sklearn',
        flowStages: ['intelligence'],
      },
      {
        id: 'openrouter',
        name: 'OpenRouter',
        proofTag: 'Multi-model fallback',
        proofDetail: 'Unified gateway routing across frontier models with latency & cost failover.',
        brandColor: '#6366F1',
        icon: 'openrouter',
        flowStages: ['intelligence', 'api'],
      },
    ],
  },
  {
    id: 'frontend-ui',
    index: '03',
    title: 'Frontend & UI Engineering',
    subtitle: 'Accessible, type-safe interfaces engineered for crisp visual clarity',
    category: 'Frontend',
    colSpanClass: 'lg:col-span-5',
    tools: [
      {
        id: 'react',
        name: 'React',
        proofTag: 'Modular UI systems',
        proofDetail: 'Composable hooks, concurrent rendering, and zero-jank interactive canvases.',
        brandColor: '#0284C7',
        icon: 'react',
        flowStages: ['client'],
      },
      {
        id: 'typescript',
        name: 'TypeScript',
        proofTag: 'Strict end-to-end types',
        proofDetail: 'Discriminated unions and shared API contracts eliminating runtime regressions.',
        brandColor: '#3178C6',
        icon: 'typescript',
        flowStages: ['client', 'api'],
      },
      {
        id: 'nextjs',
        name: 'Next.js',
        proofTag: 'SSR & edge caching',
        proofDetail: 'Hybrid server/client rendering, SEO metadata pipelines, and fast route transitions.',
        brandColor: '#0F172A',
        icon: 'nextjs',
        flowStages: ['client'],
      },
      {
        id: 'tailwind',
        name: 'Tailwind CSS',
        proofTag: 'Design-token UI kit',
        proofDetail: 'Consistent spacing rhythm, hairline grids, and accessible contrast systems.',
        brandColor: '#0EA5E9',
        icon: 'tailwind',
        flowStages: ['client'],
      },
    ],
  },
  {
    id: 'infra-devops',
    index: '04',
    title: 'Infrastructure & DevOps',
    subtitle: 'Automated delivery pipelines, container parity, and API reliability checks',
    category: 'Cloud & DevOps',
    colSpanClass: 'lg:col-span-7',
    tools: [
      {
        id: 'docker',
        name: 'Docker',
        proofTag: 'Reproducible builds',
        proofDetail: 'Multi-stage container images ensuring identical local, staging, and prod runtimes.',
        brandColor: '#2496ED',
        icon: 'docker',
        flowStages: ['data-cicd'],
      },
      {
        id: 'github-actions',
        name: 'GitHub Actions (CI/CD)',
        proofTag: 'Automated release gates',
        proofDetail: 'Automated lint, typecheck, test suites, and zero-touch production deployments.',
        brandColor: '#2563EB',
        icon: 'github-actions',
        flowStages: ['data-cicd'],
      },
      {
        id: 'render',
        name: 'Render',
        proofTag: 'Zero-downtime deploys',
        proofDetail: 'Managed cloud hosting with health-check rollbacks and environment isolation.',
        brandColor: '#0F172A',
        icon: 'render',
        flowStages: ['data-cicd'],
      },
      {
        id: 'linux',
        name: 'Linux',
        proofTag: 'Server & shell ops',
        proofDetail: 'Process supervision, reverse proxies, log diagnostics, and environment hardening.',
        brandColor: '#CA8A04',
        icon: 'linux',
        flowStages: ['data-cicd'],
      },
      {
        id: 'postman',
        name: 'Postman',
        proofTag: 'API contract suites',
        proofDetail: 'Automated collection assertions validating auth headers and edge-case payloads.',
        brandColor: '#FF6C37',
        icon: 'postman',
        flowStages: ['data-cicd', 'api'],
      },
    ],
  },
];

export const ARCHITECTURE_FLOW_NODES: ArchitectureFlowNode[] = [
  {
    id: 'client',
    stageNumber: '01',
    label: 'Client',
    stackSummary: 'React + TS',
    description: 'Type-safe interface layer, optimistic state, and real-time socket views',
    relatedCategory: 'Frontend',
  },
  {
    id: 'api',
    stageNumber: '02',
    label: 'API Layer',
    stackSummary: 'FastAPI / Node',
    description: 'Auth-hardened REST & WebSocket gateways with validation and recovery',
    relatedCategory: 'Backend & APIs',
  },
  {
    id: 'intelligence',
    stageNumber: '03',
    label: 'Intelligence',
    stackSummary: 'LLM / ML',
    description: 'LangChain orchestration, OpenRouter failover, and Scikit-Learn scoring',
    relatedCategory: 'AI & ML',
  },
  {
    id: 'data-cicd',
    stageNumber: '04',
    label: 'Data & CI/CD',
    stackSummary: 'Postgres + Docker',
    description: 'Indexed relational persistence, containerized builds, and CI release gates',
    relatedCategory: 'Cloud & DevOps',
  },
];

/* ============================================================================ */
/* MONOCHROME -> BRAND COLOR ICON RENDERER                                      */
/* ============================================================================ */

const ToolMark: React.FC<{ icon: ToolIconKey; color?: string; active: boolean }> = ({
  icon,
  color,
  active,
}) => {
  const iconStyle: React.CSSProperties = {
    color: active ? color : '#64748B',
    transition: 'color 180ms ease',
  };

  const commonProps = {
    className: 'w-4 h-4 shrink-0',
    style: iconStyle,
    strokeWidth: 1.85,
  };

  switch (icon) {
    case 'python':
      return <Code2 {...commonProps} />;
    case 'java':
      return <Server {...commonProps} />;
    case 'fastapi':
      return <Zap {...commonProps} />;
    case 'nodejs':
      return <HexIcon style={iconStyle} />;
    case 'postgresql':
      return <Database {...commonProps} />;
    case 'websockets':
      return <Webhook {...commonProps} />;
    case 'langchain':
      return <Workflow {...commonProps} />;
    case 'llm':
      return <Bot {...commonProps} />;
    case 'prompt':
      return <Sparkles {...commonProps} />;
    case 'sklearn':
      return <Cpu {...commonProps} />;
    case 'openrouter':
      return <Network {...commonProps} />;
    case 'react':
      return <AtomIcon style={iconStyle} />;
    case 'typescript':
      return <FileCode2 {...commonProps} />;
    case 'nextjs':
      return <Globe {...commonProps} />;
    case 'tailwind':
      return <Palette {...commonProps} />;
    case 'docker':
      return <Box {...commonProps} />;
    case 'github-actions':
      return <GitBranch {...commonProps} />;
    case 'render':
      return <Cloud {...commonProps} />;
    case 'linux':
      return <Terminal {...commonProps} />;
    case 'postman':
      return <Send {...commonProps} />;
    default:
      return <Braces {...commonProps} />;
  }
};

const AtomIcon: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4 shrink-0"
    style={style}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
  </svg>
);

const HexIcon: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4 shrink-0"
    style={style}
    aria-hidden="true"
  >
    <path d="M12 2.75 20 7.35v9.3l-8 4.6-8-4.6v-9.3L12 2.75Z" />
    <path d="M9.5 14.5V9.5l5 5V9.5" />
  </svg>
);

/* ============================================================================ */
/* TOOL BADGE COMPONENT (Grayscale -> Brand Color + Proof Micro-Tag & Tooltip)  */
/* ============================================================================ */

interface ToolBadgeProps {
  tool: StackToolItem;
  isFlowHighlighted: boolean;
  isFlowDimmed: boolean;
  onSelect?: () => void;
}

const ToolBadge: React.FC<ToolBadgeProps> = ({
  tool,
  isFlowHighlighted,
  isFlowDimmed,
  onSelect,
}) => {
  const [hovered, setHovered] = useState(false);
  const isColorActive = hovered || isFlowHighlighted;

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        data-compact-btn="true"
        onClick={onSelect}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={`btn-unstyled w-full min-w-0 min-h-[72px] sm:min-h-[44px] text-center sm:text-left px-1.5 py-2 sm:px-3 sm:py-2.5 rounded-lg border transition-all duration-150 flex flex-col sm:flex-row items-center sm:items-start justify-center sm:justify-start gap-1.5 sm:gap-2.5 cursor-pointer overflow-hidden ${
          isFlowHighlighted
            ? 'bg-[#FFFFFF] border-[#2563EB] ring-1 ring-[#2563EB]/20'
            : hovered
              ? 'bg-[#FFFFFF] border-[#94A3B8]'
              : 'bg-[#FFFFFF] border-[#E2E8F0]'
        } ${isFlowDimmed ? 'opacity-40' : 'opacity-100'}`}
      >
        <div
          className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 sm:mt-0.5 transition-colors duration-150 ${
            isFlowHighlighted
              ? 'bg-[#EFF6FF] border-[#BFDBFE]'
              : hovered
                ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                : 'bg-[#F8FAFC] border-[#E2E8F0]'
          }`}
        >
          <ToolMark icon={tool.icon} color={tool.brandColor} active={isColorActive} />
        </div>

        <div className="min-w-0 w-full sm:flex-1">
          <div className="text-[11px] sm:text-[13px] font-semibold text-[#0F172A] leading-tight truncate">
            {tool.name}
          </div>
          <div className="text-[9.5px] sm:text-[11px] text-[#475569] leading-snug mt-0.5 truncate">
            {tool.proofTag}
          </div>
        </div>
      </button>

      {/* Crisp Hairline Hover Tooltip with Engineering Proof */}
      {hovered && (
        <div
          role="tooltip"
          className="hidden sm:block pointer-events-none absolute left-0 bottom-[calc(100%+6px)] z-30 w-60 rounded-lg bg-[#0F172A] text-[#F8FAFC] px-3 py-2.5 border border-[#1E293B]"
        >
          <div className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-white/10">
            <span className="text-[11px] font-semibold text-white">{tool.name}</span>
            <span className="text-[10px] font-mono text-[#93C5FD]">{tool.proofTag}</span>
          </div>
          <p className="text-[11px] text-[#CBD5E1] leading-relaxed">{tool.proofDetail}</p>
        </div>
      )}
    </div>
  );
};

/* ============================================================================ */
/* MAIN COMPONENT: ENTERPRISE STACK & SYSTEMS BENTO MATRIX                      */
/* ============================================================================ */

export interface EnterpriseStackMatrixProps {
  /** Optional custom modules to override defaults */
  modules?: StackLayerModule[];
  /** Optional CMS skills list to wire click-through inspection when a skill matches */
  cmsSkills?: SkillItem[];
  onSelectCmsSkill?: (skill: SkillItem) => void;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

const EnterpriseStackMatrix: React.FC<EnterpriseStackMatrixProps> = ({
  modules = STACK_LAYER_MODULES,
  cmsSkills = [],
  onSelectCmsSkill,
  eyebrow = 'TECHNICAL ARCHITECTURE',
  title = 'Stack & Systems',
  subtitle = 'Curated production languages, AI workflows, interface primitives, and cloud infrastructure mapped to real system ownership.',
}) => {
  const [activeFilter, setActiveFilter] = useState<StackFilterCategory>('All Systems');
  const [hoveredStage, setHoveredStage] = useState<ArchitectureStageId | null>(null);
  const [lockedStage, setLockedStage] = useState<ArchitectureStageId | null>(null);

  const activeStage = hoveredStage ?? lockedStage;

  const visibleModules = useMemo(() => {
    if (activeFilter === 'All Systems') return modules;
    return modules.filter((m) => m.category === activeFilter);
  }, [modules, activeFilter]);

  const totalToolCount = useMemo(
    () => modules.reduce((acc, m) => acc + m.tools.length, 0),
    [modules]
  );

  const handleToolClick = (tool: StackToolItem) => {
    if (!onSelectCmsSkill || !cmsSkills.length) return;
    const normalized = tool.name.toLowerCase();
    const matched = cmsSkills.find((s) => {
      const sName = (s.name || '').toLowerCase();
      return (
        sName === normalized ||
        sName.includes(normalized.split(' ')[0]) ||
        normalized.includes(sName.split(' ')[0])
      );
    });
    if (matched) {
      onSelectCmsSkill(matched);
    }
  };

  const handleSelectStage = (stageId: ArchitectureStageId) => {
    setLockedStage((prev) => (prev === stageId ? null : stageId));
    // Ensure All Systems is active when inspecting cross-layer flow so every linked tool is visible
    if (activeFilter !== 'All Systems') {
      setActiveFilter('All Systems');
    }
  };

  return (
    <div className="w-full rounded-2xl bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0] p-5 sm:p-8 lg:p-10 space-y-8">
      {/* 1. Header & Interactive Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E2E8F0]">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{eyebrow}</span>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#475569] tabular-nums">{totalToolCount} Core Systems</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] leading-tight">
            {title}
          </h2>

          <p className="text-sm text-[#475569] leading-relaxed">{subtitle}</p>
        </div>

        {/* Right-Aligned Interactive Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter stack by system layer"
          className="flex flex-wrap items-center gap-1.5 shrink-0"
        >
          {STACK_FILTERS.map((filter) => {
            const isSelected = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveFilter(filter);
                  setLockedStage(null);
                }}
                className={`btn-unstyled min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#2563EB] text-[#FFFFFF] border-[#2563EB]'
                    : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#94A3B8] hover:text-[#0F172A]'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Asymmetric Bento Stack Matrix */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          visibleModules.length === 1 ? 'lg:grid-cols-1' : 'lg:grid-cols-12'
        }`}
      >
        {visibleModules.map((module) => {
          const hasMatchingToolInFlow =
            !activeStage ||
            module.tools.some((t) => t.flowStages.includes(activeStage));

          return (
            <section
              key={module.id}
              aria-label={module.title}
              className={`${
                visibleModules.length === 1 ? '' : module.colSpanClass
              } rounded-xl bg-[#F8FAFC] border transition-colors duration-150 p-5 sm:p-6 flex flex-col justify-between gap-5 ${
                activeStage && hasMatchingToolInFlow
                  ? 'border-[#2563EB]/45'
                  : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              {/* Module Card Header */}
              <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#475569]">
                    <span className="font-semibold text-[#2563EB] tabular-nums">
                      {module.index}
                    </span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      /
                    </span>
                    <span className="uppercase tracking-[0.1em]">{module.category}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] tracking-tight">
                    {module.title}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{module.subtitle}</p>
                </div>

                <span className="text-[11px] font-mono text-[#64748B] tabular-nums shrink-0 pt-0.5">
                  {module.tools.length} tools
                </span>
              </div>

              {/* Curated Tool Badges Grid */}
              <div
                data-preserve-grid="true"
                className={`grid grid-cols-3 ${
                  module.tools.length >= 6 && visibleModules.length > 1
                    ? 'sm:grid-cols-2 xl:grid-cols-3'
                    : visibleModules.length === 1
                      ? 'md:grid-cols-3'
                      : 'sm:grid-cols-2'
                } gap-1.5 sm:gap-2.5`}
              >
                {module.tools.map((tool) => {
                  const isFlowHighlighted = Boolean(
                    activeStage && tool.flowStages.includes(activeStage)
                  );
                  const isFlowDimmed = Boolean(activeStage && !isFlowHighlighted);

                  return (
                    <ToolBadge
                      key={tool.id}
                      tool={tool}
                      isFlowHighlighted={isFlowHighlighted}
                      isFlowDimmed={isFlowDimmed}
                      onSelect={() => handleToolClick(tool)}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* 3. Interactive Architecture Flow Strip (Bottom Full-Width Bento Tile) */}
      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div className="space-y-0.5">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
              Production Request Flow
            </span>
            <p className="text-xs text-[#475569]">
              Hover or click any architecture stage to highlight its supporting technologies above.
            </p>
          </div>

          {lockedStage && (
            <button
              type="button"
              onClick={() => setLockedStage(null)}
              className="btn-unstyled px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8] text-[11px] font-medium text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset highlight
            </button>
          )}
        </div>

        {/* Horizontal Interactive Node Diagram */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {ARCHITECTURE_FLOW_NODES.map((node, idx) => {
            const isNodeActive = activeStage === node.id;
            const isNodeLocked = lockedStage === node.id;

            return (
              <React.Fragment key={node.id}>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredStage(node.id)}
                  onMouseLeave={() => setHoveredStage(null)}
                  onFocus={() => setHoveredStage(node.id)}
                  onBlur={() => setHoveredStage(null)}
                  onClick={() => handleSelectStage(node.id)}
                  aria-pressed={isNodeLocked}
                  className={`btn-unstyled flex-1 text-left rounded-lg border px-4 py-3.5 transition-all duration-150 cursor-pointer ${
                    isNodeActive
                      ? 'bg-[#FFFFFF] border-[#2563EB] ring-1 ring-[#2563EB]/20'
                      : 'bg-[#FFFFFF] border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-[10px] font-mono font-semibold uppercase tracking-[0.12em] ${
                        isNodeActive ? 'text-[#2563EB]' : 'text-[#64748B]'
                      }`}
                    >
                      {node.stageNumber} · {node.label}
                    </span>
                    {isNodeLocked && (
                      <span className="text-[10px] font-mono font-medium text-[#2563EB]">
                        Pinned
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-[#0F172A] tracking-tight">
                    {node.stackSummary}
                  </div>
                  <p className="text-[11px] text-[#475569] leading-snug mt-1">
                    {node.description}
                  </p>
                </button>

                {idx < ARCHITECTURE_FLOW_NODES.length - 1 && (
                  <div
                    className="flex items-center justify-center shrink-0 text-[#94A3B8] py-0.5 lg:py-0"
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-4 h-4 rotate-90 lg:rotate-0" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EnterpriseStackMatrix;
