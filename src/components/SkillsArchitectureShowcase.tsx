import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  ChevronRight,
  FolderGit2,
  Grid2x2,
  Layers,
  LayoutGrid,
  List,
  Search,
  TableProperties,
  X,
} from 'lucide-react';
import { ProjectItem, SkillItem } from '../data/cmsMockData';
import SkillMediaRenderer from './SkillMediaRenderer';
import EnterpriseStackMatrix from './EnterpriseStackMatrix';
import { SKILLS_LAYOUTS, SkillsLayoutStyle } from '../utils/sectionLayoutsConfig';

interface SkillsArchitectureShowcaseProps {
  skills: SkillItem[];
  projects: ProjectItem[];
  sectionCopy?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
  };
  categoryOrder?: string[];
  defaultLayout?: SkillsLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  prefersReduced?: boolean;
  onSelectSkillForModal: (skill: SkillItem) => void;
  soundFx: {
    playHover: () => void;
    playClick: (freq?: number) => void;
    playModalOpen: () => void;
  };
}

interface SkillDossier {
  years: number;
  roleLabel: string;
  capabilities: string[];
  summary: string;
  accent: string;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function deriveSkillDossier(skill: SkillItem): SkillDossier {
  const sName = (skill.name || '').toLowerCase();
  const sCat = (skill.category || '').toLowerCase();
  const accent = skill.color || '#10b981';

  let defaultYears = 3;
  let roleLabel = skill.tierBadge || 'Core Production';
  let capabilities =
    Array.isArray(skill.capabilities) && skill.capabilities.length > 0
      ? skill.capabilities.filter(Boolean)
      : ['Production Architecture', 'Modular Design', 'Automated Verification'];
  let summary =
    skill.architectureNotes ||
    skill.description ||
    'Used in production systems with strict modularity, predictable latency, and maintainable boundaries.';

  if (
    sName.includes('java') ||
    sName.includes('spring') ||
    sName.includes('microservice')
  ) {
    defaultYears = 4;
    roleLabel = skill.tierBadge || 'Primary Backend';
    if (!skill.capabilities?.length) {
      capabilities = [
        'Java 21 Virtual Threads & concurrency',
        'Spring Boot REST & service orchestration',
        'HikariCP pooling & resilient API boundaries',
      ];
    }
    if (!skill.architectureNotes && !skill.description) {
      summary =
        'Foundation for distributed backend services, high-throughput REST APIs, structured concurrency, and production resilience.';
    }
  } else if (
    sName.includes('security') ||
    sName.includes('jwt') ||
    sName.includes('oauth')
  ) {
    defaultYears = 4;
    roleLabel = skill.tierBadge || 'Auth & Security';
    if (!skill.capabilities?.length) {
      capabilities = [
        'Stateless JWT & OAuth2 session architecture',
        'Role-based access boundaries',
        'Hardened API middleware & validation',
      ];
    }
  } else if (
    sName.includes('sql') ||
    sName.includes('postgres') ||
    sName.includes('redis') ||
    sName.includes('kafka') ||
    sName.includes('mysql') ||
    sName.includes('hibernate') ||
    sCat.includes('database')
  ) {
    defaultYears = 4;
    roleLabel = skill.tierBadge || 'Data & Messaging';
    if (!skill.capabilities?.length) {
      capabilities = [
        'Normalized relational schema & composite indexing',
        'Transactional integrity & query plan tuning',
        'Read-through caching & event streaming',
      ];
    }
    if (!skill.architectureNotes && !skill.description) {
      summary =
        'Schema design, query optimization, transactional safety, and low-latency caching layers for data-intensive workloads.';
    }
  } else if (
    sName.includes('react') ||
    sName.includes('next') ||
    sName.includes('typescript') ||
    sName.includes('javascript') ||
    sName.includes('tailwind')
  ) {
    defaultYears = 4;
    roleLabel = skill.tierBadge || 'Interface Systems';
    if (!skill.capabilities?.length) {
      capabilities = [
        'Component architecture & strict TypeScript contracts',
        'Fluid 60fps UI motion & state synchronization',
        'Accessible responsive layouts & token systems',
      ];
    }
  } else if (
    sName.includes('docker') ||
    sName.includes('aws') ||
    sName.includes('kubernetes') ||
    sName.includes('cloud') ||
    sName.includes('ci/cd') ||
    sCat.includes('devops')
  ) {
    defaultYears = 3;
    roleLabel = skill.tierBadge || 'Infrastructure';
    if (!skill.capabilities?.length) {
      capabilities = [
        'Multi-stage container builds & runtime hardening',
        'Automated CI/CD delivery pipelines',
        'Cloud deployments & operational observability',
      ];
    }
  }

  return {
    years: Number(skill.yearsOfExperience) || defaultYears,
    roleLabel,
    capabilities,
    summary,
    accent,
  };
}

export default function SkillsArchitectureShowcase({
  skills,
  projects,
  sectionCopy,
  categoryOrder,
  defaultLayout = 'enterprise-stack',
  allowVisitorLayoutSwitch = true,
  prefersReduced = false,
  onSelectSkillForModal,
  soundFx,
}: SkillsArchitectureShowcaseProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<SkillsLayoutStyle>(defaultLayout);
  const [activeSkillId, setActiveSkillId] = useState<number | null>(null);
  const [mobileExpandedId, setMobileExpandedId] = useState<number | null>(null);

  useEffect(() => {
    setViewMode(defaultLayout);
  }, [defaultLayout]);

  const activeViewMode: SkillsLayoutStyle = allowVisitorLayoutSwitch
    ? viewMode
    : defaultLayout;

  const visibleSkills = useMemo(() => {
    return (Array.isArray(skills) ? skills : [])
      .filter((s) => s && s.visibility !== false)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  }, [skills]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(visibleSkills.map((s) => s.category).filter(Boolean))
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
  }, [visibleSkills, categoryOrder]);

  const projectsBySkillId = useMemo(() => {
    const map = new Map<number, ProjectItem[]>();
    const validProjects = (Array.isArray(projects) ? projects : []).filter(
      (p) => p && p.isVisible !== false
    );

    visibleSkills.forEach((skill) => {
      const sNameLower = (skill.name || '').toLowerCase();
      const matched = validProjects.filter((proj) => {
        const projSkills = Array.isArray(proj.skills) ? proj.skills : [];
        return projSkills.some((ps) => {
          const psLower = ps.toLowerCase();
          return (
            psLower === sNameLower ||
            psLower.includes(sNameLower) ||
            sNameLower.includes(psLower)
          );
        });
      });
      map.set(skill.id, matched);
    });

    return map;
  }, [visibleSkills, projects]);

  const filteredSkills = useMemo(() => {
    let list = [...visibleSkills];
    if (selectedCategory !== 'All') {
      list = list.filter((s) => s.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (s) =>
          (s.name || '').toLowerCase().includes(q) ||
          (s.category || '').toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q) ||
          (s.architectureNotes || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [visibleSkills, selectedCategory, searchQuery]);

  // Keep active desktop inspector focused on a valid filtered skill
  useEffect(() => {
    if (filteredSkills.length === 0) {
      setActiveSkillId(null);
      return;
    }
    const stillExists = filteredSkills.some((s) => s.id === activeSkillId);
    if (!stillExists) {
      setActiveSkillId(filteredSkills[0].id);
    }
  }, [filteredSkills, activeSkillId]);

  const activeSkill = useMemo(() => {
    if (filteredSkills.length === 0) return null;
    return (
      filteredSkills.find((s) => s.id === activeSkillId) || filteredSkills[0]
    );
  }, [filteredSkills, activeSkillId]);

  const groupedByDomain = useMemo(() => {
    const order: string[] = [];
    const groups = new Map<string, SkillItem[]>();
    filteredSkills.forEach((skill) => {
      const domain = skill.category || 'Engineering';
      if (!groups.has(domain)) {
        groups.set(domain, []);
        order.push(domain);
      }
      groups.get(domain)!.push(skill);
    });
    const customOrder = Array.isArray(categoryOrder) ? categoryOrder : [];
    order.sort((a, b) => {
      const idxA = customOrder.findIndex((c) => c.toLowerCase() === a.toLowerCase());
      const idxB = customOrder.findIndex((c) => c.toLowerCase() === b.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
    return order.map((domain) => ({
      domain,
      items: (groups.get(domain) || []).sort(
        (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
      ),
    }));
  }, [filteredSkills, categoryOrder]);

  const activeDossier = activeSkill ? deriveSkillDossier(activeSkill) : null;
  const activeProjects = activeSkill
    ? projectsBySkillId.get(activeSkill.id) || []
    : [];

  const renderLayoutSwitcher = () => {
    if (!allowVisitorLayoutSwitch) return null;
    return (
      <div
        className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
        role="tablist"
        aria-label="Skills view layout"
      >
        {SKILLS_LAYOUTS.map((opt) => {
          const isActive = activeViewMode === opt.id;
          const Icon =
            opt.id === 'enterprise-stack'
              ? LayoutGrid
              : opt.id === 'ledger'
              ? List
              : opt.id === 'layers'
              ? Layers
              : opt.id === 'proficiency-matrix'
              ? Grid2x2
              : TableProperties;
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
              className={`btn-unstyled min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? opt.id === 'enterprise-stack'
                    ? 'bg-[#2563EB] text-white font-semibold'
                    : 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{opt.shortLabel}</span>
            </button>
          );
        })}
      </div>
    );
  };

  if (activeViewMode === 'enterprise-stack') {
    return (
      <div className="space-y-4">
        {allowVisitorLayoutSwitch && (
          <div className="flex items-center justify-end">{renderLayoutSwitcher()}</div>
        )}
        <EnterpriseStackMatrix
          cmsSkills={visibleSkills}
          onSelectCmsSkill={(skill) => {
            onSelectSkillForModal(skill);
            soundFx.playModalOpen();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Editorial Section Masthead — Zero Pills, Zero Neon Lines */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span className="text-emerald-400 font-semibold">
              {sectionCopy?.badge || 'Capabilities'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {visibleSkills.length} Technologies
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {Math.max(1, categories.length - 1)} Domains
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
            {sectionCopy?.heading || 'Technical Stack & Engineering Depth'}
          </h2>

          <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
            {sectionCopy?.subtitle ||
              'Production languages, frameworks, and cloud primitives selected for distributed reliability, clean interfaces, and verifiable system ownership.'}
          </p>
        </div>

        {/* Minimal Controls: Search + View Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter stack..."
              className="w-full min-h-[40px] bg-slate-950/80 border border-white/[0.09] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:border-emerald-400/50 transition-colors placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear skill search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {renderLayoutSwitcher()}
        </div>
      </div>

      {/* Domain Filter Strip — Clean Hairline Tabs */}
      {categories.length > 1 && (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            const count =
              cat === 'All'
                ? visibleSkills.length
                : visibleSkills.filter((s) => s.category === cat).length;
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
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW 1: Asymmetric Editorial Stack Index + Sticky Live Proof Inspector */}
      {activeViewMode === 'ledger' && filteredSkills.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left 7 Columns: Precision Hairline Skill Ledger */}
          <div className="lg:col-span-7 space-y-9">
            {groupedByDomain.map((group, gIdx) => (
              <div key={group.domain} className="space-y-2">
                <div className="flex items-baseline justify-between pb-2 border-b border-white/[0.08]">
                  <h3 className="text-xs font-mono text-slate-400 tracking-wide">
                    <span className="text-slate-600 tabular-nums mr-2">
                      {String(gIdx + 1).padStart(2, '0')}.
                    </span>
                    <span className="text-slate-200 font-semibold">
                      {group.domain}
                    </span>
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {group.items.length}{' '}
                    {group.items.length === 1 ? 'skill' : 'skills'}
                  </span>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {group.items.map((skill) => {
                    const dossier = deriveSkillDossier(skill);
                    const matched = projectsBySkillId.get(skill.id) || [];
                    const isActive = activeSkill?.id === skill.id;
                    const isMobileOpen = mobileExpandedId === skill.id;

                    return (
                      <div key={skill.id}>
                        <button
                          type="button"
                          onMouseEnter={() => {
                            setActiveSkillId(skill.id);
                            soundFx.playHover();
                          }}
                          onFocus={() => setActiveSkillId(skill.id)}
                          onClick={() => {
                            setActiveSkillId(skill.id);
                            setMobileExpandedId((prev) =>
                              prev === skill.id ? null : skill.id
                            );
                            soundFx.playClick(580);
                          }}
                          className={`group w-full text-left py-3.5 px-3 -mx-3 rounded-xl flex items-center justify-between gap-4 transition-colors duration-150 cursor-pointer ${
                            isActive
                              ? 'bg-white/[0.05]'
                              : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center p-1.5 shrink-0">
                              <SkillMediaRenderer
                                src={skill.iconUrl}
                                customSvg={skill.customSvg}
                                fallbackIcon={skill.iconName || 'Code2'}
                                fallbackColor={dossier.accent}
                                isSpin={false}
                                alt={skill.name}
                              />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-sm sm:text-[15px] font-semibold tracking-tight transition-transform duration-150 truncate ${
                                    isActive
                                      ? 'text-white translate-x-0.5'
                                      : 'text-slate-200 group-hover:text-white'
                                  }`}
                                >
                                  {skill.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 font-mono">
                                <span className="tabular-nums">
                                  {dossier.years}+ yrs
                                </span>
                                {matched.length > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-emerald-400/90 tabular-nums">
                                      {matched.length}{' '}
                                      {matched.length === 1
                                        ? 'shipped project'
                                        : 'shipped projects'}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="hidden sm:inline text-xs text-slate-400">
                              {dossier.roleLabel}
                            </span>
                            <ChevronRight
                              className={`w-4 h-4 transition-transform duration-150 ${
                                isActive
                                  ? 'text-emerald-400 translate-x-0.5'
                                  : 'text-slate-600 group-hover:text-slate-300'
                              }`}
                            />
                          </div>
                        </button>

                        {/* Mobile / Tablet Inline Detail Drawer (Desktop uses sticky right pane) */}
                        <AnimatePresence initial={false}>
                          {isMobileOpen && (
                            <motion.div
                              initial={
                                prefersReduced
                                  ? { opacity: 1 }
                                  : { opacity: 0, y: -4 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                              className="lg:hidden pb-4 pt-1 pl-12 pr-2 space-y-3"
                            >
                              <p className="text-xs text-slate-400 leading-relaxed">
                                {dossier.summary}
                              </p>
                              <ul className="space-y-1 text-xs text-slate-300">
                                {dossier.capabilities.slice(0, 3).map((cap, idx) => (
                                  <li key={idx} className="leading-relaxed">
                                    — {cap}
                                  </li>
                                ))}
                              </ul>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectSkillForModal(skill);
                                  soundFx.playModalOpen();
                                }}
                                className="text-xs font-mono font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>Full specification</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Right 5 Columns: Sticky Architectural Dossier Inspector */}
          {activeSkill && activeDossier && (
            <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-28">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSkill.id}
                  initial={
                    prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="rounded-2xl bg-[#090e1a] border border-white/[0.09] p-6 sm:p-7 space-y-6"
                >
                  {/* Inspector Header */}
                  <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-white/[0.1] flex items-center justify-center p-2.5 shrink-0">
                        <SkillMediaRenderer
                          src={activeSkill.iconUrl}
                          customSvg={activeSkill.customSvg}
                          fallbackIcon={activeSkill.iconName || 'Code2'}
                          fallbackColor={activeDossier.accent}
                          isSpin={false}
                          alt={activeSkill.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                          <span className="text-emerald-400">
                            {activeSkill.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {activeDossier.years}+ yrs
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-white tracking-tight mt-0.5 truncate">
                          {activeSkill.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Production Architecture Context */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono text-slate-400">
                      Production Context
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {activeDossier.summary}
                    </p>
                  </div>

                  {/* Core Capabilities List (Clean Hairlines, No Pills) */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-mono text-slate-400">
                      Applied Capabilities
                    </div>
                    <ul className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                      {activeDossier.capabilities.slice(0, 4).map((cap, idx) => (
                        <li
                          key={idx}
                          className="py-2.5 text-xs text-slate-200 flex items-baseline gap-3"
                        >
                          <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                            0{idx + 1}
                          </span>
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Proof: Real Linked Portfolio Projects */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderGit2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Shipped In</span>
                      </span>
                      <span className="tabular-nums">
                        {activeProjects.length}{' '}
                        {activeProjects.length === 1 ? 'project' : 'projects'}
                      </span>
                    </div>

                    {activeProjects.length > 0 ? (
                      <div className="divide-y divide-white/[0.06]">
                        {activeProjects.slice(0, 3).map((proj) => (
                          <a
                            key={proj.id}
                            href="#projects"
                            onClick={() => soundFx.playClick(620)}
                            className="py-2.5 flex items-center justify-between gap-3 group/proj transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-200 group-hover/proj:text-emerald-300 truncate transition-colors">
                                {proj.title}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {proj.architectureType || proj.category}
                              </div>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover/proj:text-emerald-400 shrink-0 transition-colors" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Applied across backend services, internal tooling, and
                        system architecture builds.
                      </p>
                    )}
                  </div>

                  {/* Inspector Footer Action */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSkillForModal(activeSkill);
                        soundFx.playModalOpen();
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Open Full Specification</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </aside>
          )}
        </div>
      )}

      {/* VIEW 2: Full-Stack Architecture Layer Map (Clean 3-Column Mobile Grid + Horizontal System Bands on Desktop) */}
      {activeViewMode === 'layers' && filteredSkills.length > 0 && (
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {groupedByDomain.map((group, gIdx) => (
            <div
              key={group.domain}
              className="py-5 md:py-7 grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-6 items-start"
            >
              <div className="lg:col-span-3 flex items-baseline justify-between md:block md:space-y-1">
                <div className="flex items-baseline gap-2 md:block md:space-y-1">
                  <div className="text-[11px] md:text-xs font-mono text-emerald-400 tabular-nums">
                    Layer {String(gIdx + 1).padStart(2, '0')}
                  </div>
                  <h3 className="text-sm md:text-base font-bold text-white tracking-tight">
                    {group.domain}
                  </h3>
                </div>
                <p className="text-[11px] md:text-xs text-slate-400 tabular-nums shrink-0">
                  {group.items.length}{' '}
                  {group.items.length === 1 ? 'tech' : 'techs'}
                </p>
              </div>

              <div
                data-preserve-grid="true"
                className="lg:col-span-9 grid grid-cols-3 md:grid-cols-2 xl:grid-cols-3 gap-2 md:gap-px md:bg-white/[0.07] md:border md:border-white/[0.08] md:rounded-xl md:overflow-hidden"
              >
                {group.items.map((skill) => {
                  const dossier = deriveSkillDossier(skill);
                  const matched = projectsBySkillId.get(skill.id) || [];
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      data-compact-btn="true"
                      onClick={() => {
                        onSelectSkillForModal(skill);
                        soundFx.playModalOpen();
                      }}
                      onMouseEnter={() => soundFx.playHover()}
                      className="min-w-0 w-full rounded-xl md:rounded-none border border-white/[0.08] md:border-0 bg-[#070b14] hover:bg-[#0d1424] min-h-[84px] md:min-h-0 px-2 py-2.5 md:p-4 text-center md:text-left transition-colors cursor-pointer group flex flex-col items-center md:items-stretch justify-center md:justify-between gap-1.5 md:gap-3 overflow-hidden"
                    >
                      <div className="flex flex-col md:flex-row items-center md:items-start justify-center md:justify-between gap-1.5 md:gap-3 w-full min-w-0">
                        <div className="flex flex-col md:flex-row items-center gap-1.5 md:gap-3 min-w-0 w-full">
                          <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center p-1 md:p-1.5 shrink-0">
                            <SkillMediaRenderer
                              src={skill.iconUrl}
                              customSvg={skill.customSvg}
                              fallbackIcon={skill.iconName || 'Code2'}
                              fallbackColor={dossier.accent}
                              isSpin={false}
                              alt={skill.name}
                            />
                          </div>
                          <div className="min-w-0 w-full">
                            <div className="text-[11px] md:text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors truncate leading-tight">
                              {skill.name}
                            </div>
                            <div className="text-[9.5px] md:text-[11px] font-mono text-slate-400 truncate mt-0.5">
                              {dossier.years}+ yrs
                              {matched.length > 0
                                ? ` · ${matched.length}p`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="hidden md:block w-3.5 h-3.5 text-slate-600 group-hover:text-emerald-400 transition-colors shrink-0" />
                      </div>
                      <p className="hidden md:block text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {dossier.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW 3: Capability Matrix (Compact 3-Col Mobile / Structured 3-Column Desktop Engineering Cards) */}
      {activeViewMode === 'proficiency-matrix' && filteredSkills.length > 0 && (
        <div data-preserve-grid="true" className="grid grid-cols-3 sm:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-5">
          {filteredSkills.map((skill) => {
            const dossier = deriveSkillDossier(skill);
            const matched = projectsBySkillId.get(skill.id) || [];
            return (
              <article
                key={skill.id}
                onClick={() => {
                  onSelectSkillForModal(skill);
                  soundFx.playModalOpen();
                }}
                onMouseEnter={() => soundFx.playHover()}
                className="min-w-0 group rounded-xl sm:rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.2] p-2.5 sm:p-5 flex flex-col items-center sm:items-stretch justify-center sm:justify-between gap-2 sm:gap-5 text-center sm:text-left cursor-pointer transition-colors overflow-hidden"
              >
                <div className="space-y-2 sm:space-y-4 w-full min-w-0">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center sm:justify-between gap-1.5 sm:gap-3">
                    <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 min-w-0 w-full">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-slate-950 border border-white/[0.08] flex items-center justify-center p-1.5 sm:p-2 shrink-0">
                        <SkillMediaRenderer
                          src={skill.iconUrl}
                          customSvg={skill.customSvg}
                          fallbackIcon={skill.iconName || 'Code2'}
                          fallbackColor={dossier.accent}
                          isSpin={false}
                          alt={skill.name}
                        />
                      </div>
                      <div className="min-w-0 w-full">
                        <div className="hidden sm:block text-[11px] font-mono text-emerald-400 truncate">
                          {skill.category}
                        </div>
                        <h3 className="text-[11px] sm:text-base font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                          {skill.name}
                        </h3>
                        <div className="sm:hidden text-[9.5px] font-mono text-slate-400 truncate mt-0.5 tabular-nums">
                          {dossier.years}+ yrs
                          {matched.length > 0 ? ` · ${matched.length}p` : ''}
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight className="hidden sm:block w-4 h-4 text-slate-600 group-hover:text-emerald-400 shrink-0 transition-colors" />
                  </div>

                  <p className="hidden sm:block text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {dossier.summary}
                  </p>

                  <ul className="hidden sm:block space-y-1.5 border-t border-white/[0.06] pt-3 text-xs text-slate-300">
                    {dossier.capabilities.slice(0, 3).map((cap, idx) => (
                      <li key={idx} className="truncate">
                        — {cap}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="hidden sm:flex pt-3 border-t border-white/[0.06] items-center justify-between text-[11px] font-mono text-slate-400">
                  <span className="tabular-nums">{dossier.years}+ yrs · {dossier.roleLabel}</span>
                  {matched.length > 0 && (
                    <span className="text-emerald-400 tabular-nums">
                      {matched.length} {matched.length === 1 ? 'project' : 'projects'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* VIEW 4: Compact Directory (3-Column Grid on Phone / Dense Typographic Domain Index on Desktop) */}
      {activeViewMode === 'compact-directory' && filteredSkills.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {groupedByDomain.map((group, gIdx) => (
            <div
              key={group.domain}
              className="rounded-2xl bg-[#070b14] border border-white/[0.08] p-4 md:p-5 space-y-3"
            >
              <div className="flex items-baseline justify-between pb-2.5 border-b border-white/[0.08]">
                <h3 className="text-xs font-mono text-white font-semibold">
                  <span className="text-emerald-400 tabular-nums mr-2">
                    {String(gIdx + 1).padStart(2, '0')}
                  </span>
                  {group.domain}
                </h3>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {group.items.length}
                </span>
              </div>
              <div
                data-preserve-grid="true"
                className="grid grid-cols-3 gap-2 md:block md:divide-y md:divide-white/[0.05]"
              >
                {group.items.map((skill) => {
                  const dossier = deriveSkillDossier(skill);
                  const matched = projectsBySkillId.get(skill.id) || [];
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      data-compact-btn="true"
                      onClick={() => {
                        onSelectSkillForModal(skill);
                        soundFx.playModalOpen();
                      }}
                      className="min-w-0 w-full rounded-xl md:rounded-none border border-white/[0.07] md:border-0 bg-white/[0.02] md:bg-transparent p-2 md:px-0 md:py-2.5 flex flex-col md:flex-row items-center justify-center md:justify-between gap-1.5 md:gap-3 text-center md:text-left group cursor-pointer overflow-hidden"
                    >
                      <div className="flex flex-col md:flex-row items-center gap-1.5 md:gap-2.5 min-w-0 w-full">
                        <div className="w-7 h-7 md:w-6 md:h-6 rounded-md bg-slate-950 border border-white/[0.08] flex items-center justify-center p-1 shrink-0">
                          <SkillMediaRenderer
                            src={skill.iconUrl}
                            customSvg={skill.customSvg}
                            fallbackIcon={skill.iconName || 'Code2'}
                            fallbackColor={dossier.accent}
                            isSpin={false}
                            alt={skill.name}
                          />
                        </div>
                        <span className="text-[11px] md:text-sm font-medium text-slate-200 group-hover:text-emerald-300 transition-colors truncate w-full">
                          {skill.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-center md:justify-end gap-1.5 md:gap-2.5 text-[9.5px] md:text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                        <span>{dossier.years}+ yrs</span>
                        {matched.length > 0 && (
                          <span className="text-emerald-400">{matched.length}p</span>
                        )}
                        <ArrowUpRight className="hidden md:block w-3.5 h-3.5 text-slate-600 group-hover:text-emerald-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {filteredSkills.length === 0 && (
        <div className="py-14 text-center border border-white/[0.08] rounded-2xl space-y-3">
          <p className="text-sm font-semibold text-slate-200">
            No matching technologies found
          </p>
          <p className="text-xs text-slate-400">
            Clear your search or select another domain layer.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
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
