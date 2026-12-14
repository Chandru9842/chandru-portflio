import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  FolderGit2,
  Gem,
  Search,
  X,
} from 'lucide-react';
import {
  EducationItem,
  ExperienceItem,
  ProjectItem,
} from '../data/cmsMockData';
import {
  EXPERIENCE_EDUCATION_LAYOUTS,
  ExperienceEducationLayoutStyle,
} from '../utils/sectionLayoutsConfig';
import { SkeletonImage } from './SkeletonUI';
import {
  ActiveAttachmentPreview,
  ExperienceAttachmentLightbox,
  ExperienceAttachmentRow,
} from './ExperienceAttachmentLightbox';

interface ExperienceEducationShowcaseProps {
  experiences: ExperienceItem[];
  education: EducationItem[];
  projects?: ProjectItem[];
  sectionCopy?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
  };
  defaultLayout?: ExperienceEducationLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  prefersReduced?: boolean;
  soundFx: {
    playHover: () => void;
    playClick: (freq?: number) => void;
    playModalOpen: () => void;
  };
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

function parseFlexibleDate(val?: string): Date | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === 'present') return null;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  // YYYY-MM
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    const [y, m] = trimmed.split('-').map(Number);
    return new Date(y, m - 1, 1);
  }
  // YYYY only
  if (/^\d{4}$/.test(trimmed)) {
    return new Date(Number(trimmed), 0, 1);
  }
  // "Jun 2025", "June 2025", etc.
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  const withDay = new Date(`1 ${trimmed}`);
  if (!Number.isNaN(withDay.getTime())) {
    return withDay;
  }
  return null;
}

function calculateDurationLabel(
  startDate?: string,
  endDate?: string,
  isCurrent?: boolean
): string {
  if (!startDate) return isCurrent ? 'Current' : '';
  const start = parseFlexibleDate(startDate);
  if (!start) return '';
  const end = isCurrent || !endDate ? new Date() : parseFlexibleDate(endDate);
  if (!end) return '';

  const totalMonths = Math.max(
    1,
    (end.getFullYear() - start.getFullYear()) * 12 +
      (end.getMonth() - start.getMonth()) +
      1
  );
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years > 0 && months > 0) {
    return `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  }
  if (years > 0) return `${years} yr${years > 1 ? 's' : ''}`;
  return `${months} mo${months > 1 ? 's' : ''}`;
}

function formatReadablePeriod(
  startDate?: string,
  endDate?: string,
  isCurrent?: boolean
): string {
  const formatPart = (val?: string) => {
    if (!val) return '';
    if (/^\d{4}-\d{2}(-\d{2})?$/.test(val.trim())) {
      const d = parseFlexibleDate(val);
      if (d) {
        return d.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        });
      }
    }
    return val;
  };

  const s = formatPart(startDate) || 'Start';
  const e = isCurrent ? 'Present' : formatPart(endDate) || 'Completed';
  return `${s} — ${e}`;
}

function deriveExperienceDossier(exp: ExperienceItem) {
  const explicitSkills =
    Array.isArray(exp.skills) && exp.skills.length > 0
      ? exp.skills.filter(Boolean)
      : Array.isArray(exp.technologies) && exp.technologies.length > 0
      ? exp.technologies.filter(Boolean)
      : [];

  const explicitAchievements =
    Array.isArray(exp.achievements) && exp.achievements.length > 0
      ? exp.achievements.filter(Boolean)
      : [];

  return {
    employmentType: exp.employmentType || '',
    locationType: exp.locationType || exp.workMode || '',
    workMode: exp.locationType || exp.workMode || '',
    companyLogoUrl: exp.companyLogoUrl || exp.companyLogo || exp.logoUrl || '',
    impactMetrics: exp.impactMetrics || '',
    architectureRole: exp.architectureRole || '',
    achievements: explicitAchievements,
    technologies: explicitSkills,
    skills: explicitSkills,
    attachments: Array.isArray(exp.attachments) ? exp.attachments.filter((a) => a && (a.title || a.url)) : [],
    durationLabel: calculateDurationLabel(exp.startDate, exp.endDate, exp.isCurrent),
    periodLabel: formatReadablePeriod(exp.startDate, exp.endDate, exp.isCurrent),
  };
}

function deriveEducationDossier(edu: EducationItem) {
  const defaultHighlights = [
    'Focused on Data Structures, Graph Algorithms, Concurrency, Operating Systems, and JVM internals.',
    'Built normalized relational database systems and full-stack distributed engineering capstones.',
    'Consistent competitive programming practice across algorithmic problem-solving platforms.',
  ];

  const defaultCoursework = [
    'Data Structures & Algorithms',
    'Database Management Systems',
    'Operating Systems',
    'Computer Networks',
    'Distributed Systems',
    'Software Engineering',
  ];

  return {
    location: edu.location || '',
    honors: edu.honorsBadge || edu.grade || '',
    description:
      edu.description ||
      `Academic training in ${edu.fieldOfStudy || 'Computer Science & Engineering'}, focused on algorithms, database architecture, and production software engineering.`,
    capstoneProject: edu.capstoneProject || '',
    academicHighlights:
      Array.isArray(edu.academicHighlights) && edu.academicHighlights.length > 0
        ? edu.academicHighlights.filter(Boolean)
        : defaultHighlights,
    coursework:
      Array.isArray(edu.coursework) && edu.coursework.length > 0
        ? edu.coursework.filter(Boolean)
        : defaultCoursework,
    periodLabel: formatReadablePeriod(edu.startDate, edu.endDate, edu.isCurrent),
  };
}

/* Clean 48x48 LinkedIn-Style Organization / Institution Profile Picture with Geometric Fallback */
const OrganizationAvatar: React.FC<{
  logoUrl?: string;
  name: string;
  kind: 'company' | 'institution';
}> = ({ logoUrl, name, kind }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const cleanLogo = (logoUrl || '').trim();
  const initials = (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (cleanLogo && !failed) {
    return (
      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-900/95 border border-white/[0.12] shrink-0 flex items-center justify-center p-0.5">
        <SkeletonImage
          src={cleanLogo}
          alt={name}
          containerClassName="w-full h-full bg-transparent"
          className="w-full h-full object-contain rounded-[6px]"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  // Signature LinkedIn-style minimal geometric square fallback with 2-letter monogram
  if (kind === 'company') {
    return (
      <div
        aria-hidden="true"
        className="w-12 h-12 rounded-lg bg-[#11192c] border border-white/[0.1] shrink-0 relative overflow-hidden flex items-center justify-center select-none"
      >
        <div className="absolute bottom-0 left-1.5 w-4 h-5 rounded-t-[3px] bg-slate-600/60" />
        <div className="absolute bottom-0 right-1.5 w-4 h-7 rounded-t-[3px] bg-emerald-400/25" />
        <span className="relative z-10 text-xs font-bold font-mono text-white/95 tracking-tight">
          {initials || 'CO'}
        </span>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-12 h-12 rounded-lg bg-[#11192c] border border-white/[0.1] shrink-0 relative overflow-hidden flex items-center justify-center select-none"
    >
      <div className="w-7 h-7 rounded-full bg-sky-400/20 absolute top-1.5 right-1.5" />
      <div className="w-4 h-4 rounded-full bg-emerald-400/30 absolute bottom-2 left-2" />
      <span className="relative z-10 text-xs font-bold font-mono text-white/95 tracking-tight">
        {initials || 'ED'}
      </span>
    </div>
  );
};

function formatLinkedInDateRange(
  startDate?: string,
  endDate?: string,
  isCurrent?: boolean
): string {
  const fmt = (val?: string) => {
    if (!val) return '';
    if (/^\d{4}-\d{2}(-\d{2})?$/.test(val.trim())) {
      const d = parseFlexibleDate(val);
      if (d) {
        return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      }
    }
    return val;
  };
  const s = fmt(startDate);
  const e = isCurrent ? 'Present' : fmt(endDate);
  if (s && e) return `${s} – ${e}`;
  return s || e || '';
}

function formatYearRange(startDate?: string, endDate?: string, isCurrent?: boolean): string {
  const toYear = (val?: string) => {
    if (!val) return '';
    const match = val.match(/\d{4}/);
    return match ? match[0] : val;
  };
  const s = toYear(startDate);
  const e = isCurrent ? 'Present' : toYear(endDate);
  if (s && e) return `${s} – ${e}`;
  return s || e || '';
}

function calculateGroupTenureLabel(roles: ExperienceItem[]): string {
  const validStarts = roles
    .map((r) => parseFlexibleDate(r.startDate)?.getTime() ?? NaN)
    .filter((t) => !Number.isNaN(t));
  if (validStarts.length === 0) return '';
  const earliest = new Date(Math.min(...validStarts));
  const hasCurrent = roles.some((r) => r.isCurrent);
  const validEnds = roles
    .map((r) =>
      r.isCurrent || !r.endDate
        ? Date.now()
        : (parseFlexibleDate(r.endDate)?.getTime() ?? NaN)
    )
    .filter((t) => !Number.isNaN(t));
  const latest = hasCurrent || validEnds.length === 0 ? new Date() : new Date(Math.max(...validEnds));

  const totalMonths = Math.max(
    1,
    (latest.getFullYear() - earliest.getFullYear()) * 12 +
      (latest.getMonth() - earliest.getMonth()) +
      1
  );
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years > 0 && months > 0) {
    return `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  }
  if (years > 0) return `${years} yr${years > 1 ? 's' : ''}`;
  return `${months} mo${months > 1 ? 's' : ''}`;
}

function getCollapsedDescription(fullDesc: string, maxChars = 165): {
  isTruncatable: boolean;
  preview: string;
} {
  const lines = fullDesc.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length > 2) {
    const twoLines = lines.slice(0, 2).join('\n');
    const trimmed =
      twoLines.length > maxChars ? `${twoLines.slice(0, maxChars).trimEnd()}` : twoLines;
    return { isTruncatable: true, preview: trimmed };
  }
  if (fullDesc.length > maxChars) {
    return { isTruncatable: true, preview: fullDesc.slice(0, maxChars).trimEnd() };
  }
  return { isTruncatable: false, preview: fullDesc };
}

export default function ExperienceEducationShowcase({
  experiences,
  education,
  projects = [],
  sectionCopy,
  defaultLayout = 'linkedin-profile',
  allowVisitorLayoutSwitch = true,
  prefersReduced = false,
  soundFx,
}: ExperienceEducationShowcaseProps) {
  const [activeTrack, setActiveTrack] = useState<'all' | 'experience' | 'education'>('all');
  const [selectedLayout, setSelectedLayout] =
    useState<ExperienceEducationLayoutStyle>(defaultLayout);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllLinkedInExp, setShowAllLinkedInExp] = useState(false);
  const [expandedSkillsKeys, setExpandedSkillsKeys] = useState<Record<string, boolean>>({});
  const [activeAttachment, setActiveAttachment] = useState<ActiveAttachmentPreview | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (experiences[0]?.id) init[`exp-${experiences[0].id}`] = true;
    if (education[0]?.id) init[`edu-${education[0].id}`] = true;
    return init;
  });

  useEffect(() => {
    setSelectedLayout(defaultLayout);
  }, [defaultLayout]);

  const activeLayout: ExperienceEducationLayoutStyle = allowVisitorLayoutSwitch
    ? selectedLayout
    : defaultLayout;

  const visibleExperiences = useMemo(() => {
    const list = (Array.isArray(experiences) ? experiences : [])
      .filter((e) => e && e.isVisible !== false)
      .sort(
        (a, b) =>
          (a.displayOrder ?? a.order ?? 999) - (b.displayOrder ?? b.order ?? 999)
      );
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (e) =>
        (e.role || '').toLowerCase().includes(q) ||
        (e.company || '').toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q) ||
        (e.location || '').toLowerCase().includes(q)
    );
  }, [experiences, searchQuery]);

  const visibleEducation = useMemo(() => {
    const list = (Array.isArray(education) ? education : [])
      .filter((ed) => ed && ed.isVisible !== false)
      .sort(
        (a, b) =>
          (a.displayOrder ?? a.order ?? 999) - (b.displayOrder ?? b.order ?? 999)
      );
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (ed) =>
        (ed.degree || '').toLowerCase().includes(q) ||
        (ed.fieldOfStudy || '').toLowerCase().includes(q) ||
        (ed.institution || '').toLowerCase().includes(q) ||
        (ed.grade || '').toLowerCase().includes(q)
    );
  }, [education, searchQuery]);

  const projectsByExpId = useMemo(() => {
    const map = new Map<number, ProjectItem[]>();
    const validProjects = (Array.isArray(projects) ? projects : []).filter(
      (p) => p && p.isVisible !== false
    );
    visibleExperiences.forEach((exp) => {
      const dossier = deriveExperienceDossier(exp);
      const matched = validProjects.filter((proj) => {
        const pSkills = Array.isArray(proj.skills) ? proj.skills : [];
        return pSkills.some((ps) =>
          dossier.technologies.some(
            (t) =>
              t.toLowerCase().includes(ps.toLowerCase()) ||
              ps.toLowerCase().includes(t.toLowerCase())
          )
        );
      });
      map.set(exp.id, matched.slice(0, 3));
    });
    return map;
  }, [visibleExperiences, projects]);

  const toggleKey = (key: string) => {
    soundFx.playClick(580);
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const showExperienceBlock =
    (activeTrack === 'all' || activeTrack === 'experience') &&
    visibleExperiences.length > 0;
  const showEducationBlock =
    (activeTrack === 'all' || activeTrack === 'education') &&
    visibleEducation.length > 0;

  // Group roles by company for LinkedIn-style multi-role vertical progression rails
  const groupedLinkedInExperiences = useMemo(() => {
    const groups: {
      key: string;
      company: string;
      logoUrl?: string;
      companyUrl?: string;
      employmentType?: string;
      workMode?: string;
      roles: ExperienceItem[];
    }[] = [];

    const groupByCompany = new Map<string, (typeof groups)[number]>();

    visibleExperiences.forEach((exp) => {
      const normalizedCompany = (exp.company || '').trim().toLowerCase();
      const logoCandidate = exp.companyLogoUrl || exp.companyLogo || exp.logoUrl || '';
      const locTypeCandidate = exp.locationType || exp.workMode || '';
      const existing = normalizedCompany ? groupByCompany.get(normalizedCompany) : undefined;
      if (existing) {
        existing.roles.push(exp);
        if (!existing.logoUrl && logoCandidate) {
          existing.logoUrl = logoCandidate;
        }
        if (!existing.companyUrl && exp.companyUrl) {
          existing.companyUrl = exp.companyUrl;
        }
        if (!existing.workMode && locTypeCandidate) {
          existing.workMode = locTypeCandidate;
        }
      } else {
        const entry = {
          key: `li-group-${exp.id}-${normalizedCompany}`,
          company: exp.company,
          logoUrl: logoCandidate || undefined,
          companyUrl: exp.companyUrl,
          employmentType: exp.employmentType,
          workMode: locTypeCandidate || undefined,
          roles: [exp],
        };
        if (normalizedCompany) {
          groupByCompany.set(normalizedCompany, entry);
        }
        groups.push(entry);
      }
    });

    return groups;
  }, [visibleExperiences]);

  const toggleSkillsExpanded = (key: string) => {
    soundFx.playClick(620);
    setExpandedSkillsKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-10">
      {/* Swiss Editorial Curriculum Masthead */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span className="text-emerald-400 font-semibold">
              {sectionCopy?.badge || 'Curriculum Vitae'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {visibleExperiences.length}{' '}
              {visibleExperiences.length === 1 ? 'Role' : 'Roles'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {visibleEducation.length}{' '}
              {visibleEducation.length === 1 ? 'Degree' : 'Degrees'}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
            {sectionCopy?.heading || 'Experience & Education'}
          </h2>

          <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
            {sectionCopy?.subtitle ||
              'Engineering leadership, production systems ownership, and formal computer science foundations.'}
          </p>
        </div>

        {/* Clean Controls: Search + 3-Track Segmented Control */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter roles, degrees..."
              className="w-full min-h-[40px] bg-slate-950/80 border border-white/[0.09] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:border-emerald-400/50 transition-colors placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear timeline search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08]"
            role="tablist"
            aria-label="Career and education filter"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'experience', label: 'Experience' },
                { id: 'education', label: 'Education' },
              ] as const
            ).map((tab) => {
              const active = activeTrack === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTrack(tab.id);
                    soundFx.playClick(560);
                  }}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {allowVisitorLayoutSwitch && (
            <div
              className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
              role="tablist"
              aria-label="Experience and education layout"
            >
              {EXPERIENCE_EDUCATION_LAYOUTS.map((opt) => {
                const isActive = activeLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedLayout(opt.id);
                      soundFx.playClick(600);
                    }}
                    className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* LAYOUT 0: LINKEDIN PROFILE (Authentic LinkedIn Experience & Education Cards with Profile Pics & Progression Rails) */}
      {activeLayout === 'linkedin-profile' && (showExperienceBlock || showEducationBlock) && (
        <div className="space-y-6">
          {/* LINKEDIN EXPERIENCE CARD */}
          {showExperienceBlock && (
            <div className="rounded-2xl bg-[#090f1d] border border-white/[0.09] overflow-hidden shadow-xl shadow-black/40">
              <div className="px-6 sm:px-7 pt-6 pb-2 flex items-center justify-between gap-4">
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Experience
                </h3>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {visibleExperiences.length}{' '}
                  {visibleExperiences.length === 1 ? 'position' : 'positions'}
                </span>
              </div>

              <div className="divide-y divide-white/[0.07] px-6 sm:px-7">
                {(showAllLinkedInExp
                  ? groupedLinkedInExperiences
                  : groupedLinkedInExperiences.slice(0, 4)
                ).map((group) => {
                  const isMultiRole = group.roles.length > 1;
                  const safeGroupUrl = isSafeExternalUrl(group.companyUrl)
                    ? group.companyUrl
                    : '';

                  if (!isMultiRole) {
                    const exp = group.roles[0];
                    const dossier = deriveExperienceDossier(exp);
                    const expKey = `li-exp-${exp.id}`;
                    const skillsKey = `li-skills-${exp.id}`;
                    const isDescExpanded = Boolean(expandedKeys[expKey]);
                    const isSkillsOpen = Boolean(expandedSkillsKeys[skillsKey]);
                    const dateStr = formatLinkedInDateRange(
                      exp.startDate,
                      exp.endDate,
                      exp.isCurrent
                    );
                    const durationStr = calculateDurationLabel(
                      exp.startDate,
                      exp.endDate,
                      exp.isCurrent
                    );
                    const cleanEmpType = (dossier.employmentType || '')
                      .split('·')[0]
                      .trim();
                    const fullDesc = (exp.description || '').trim();
                    const descCollapse = getCollapsedDescription(fullDesc, 165);
                    const hasExpandableDetails =
                      descCollapse.isTruncatable || dossier.achievements.length > 0;
                    const displayedDesc =
                      !isDescExpanded && descCollapse.isTruncatable
                        ? descCollapse.preview
                        : fullDesc;
                    const primarySkills = dossier.skills.slice(0, 2);
                    const extraSkillCount = Math.max(0, dossier.skills.length - 2);

                    return (
                      <article key={group.key} className="py-5 sm:py-6 flex gap-3.5 sm:gap-4">
                        <OrganizationAvatar
                          logoUrl={dossier.companyLogoUrl}
                          name={exp.company}
                          kind="company"
                        />

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h4 className="text-base sm:text-[17px] font-bold text-white leading-snug tracking-tight">
                                {exp.role}
                              </h4>
                              <div className="text-sm text-slate-200 flex flex-wrap items-center gap-x-1.5 mt-0.5">
                                {safeGroupUrl ? (
                                  <a
                                    href={safeGroupUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-emerald-300 transition-colors inline-flex items-center gap-1"
                                  >
                                    <span>{exp.company}</span>
                                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                                  </a>
                                ) : (
                                  <span>{exp.company}</span>
                                )}
                                {cleanEmpType && (
                                  <>
                                    <span className="text-slate-400" aria-hidden="true">·</span>
                                    <span className="text-slate-300">{cleanEmpType}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            {exp.isCurrent && (
                              <span className="text-xs font-medium text-emerald-400 shrink-0 tabular-nums">
                                Present
                              </span>
                            )}
                          </div>

                          <div className="text-xs sm:text-[13px] text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5">
                            <span>{dateStr}</span>
                            {durationStr && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{durationStr}</span>
                              </>
                            )}
                          </div>

                          {(exp.location || dossier.locationType) && (
                            <div className="text-xs sm:text-[13px] text-slate-400 flex flex-wrap items-center gap-x-1.5">
                              {exp.location && <span>{exp.location}</span>}
                              {exp.location && dossier.locationType && (
                                <span aria-hidden="true">·</span>
                              )}
                              {dossier.locationType && <span>{dossier.locationType}</span>}
                            </div>
                          )}

                          {fullDesc && (
                            <div className="pt-2.5 text-sm text-slate-200/95 leading-relaxed whitespace-pre-line">
                              <span>{displayedDesc}</span>
                              {hasExpandableDetails && (
                                <button
                                  type="button"
                                  onClick={() => toggleKey(expKey)}
                                  className="ml-1 text-xs font-semibold text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
                                >
                                  {isDescExpanded ? 'less' : '... more'}
                                </button>
                              )}
                            </div>
                          )}

                          {isDescExpanded && dossier.achievements.length > 0 && (
                            <ul className="pt-2 space-y-1.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed list-disc pl-4 marker:text-slate-500">
                              {dossier.achievements.map((ach, i) => (
                                <li key={i}>{ach}</li>
                              ))}
                            </ul>
                          )}

                          {dossier.skills.length > 0 && (
                            <div className="pt-2.5 space-y-2">
                              <button
                                type="button"
                                onClick={() => toggleSkillsExpanded(skillsKey)}
                                className="inline-flex items-center flex-wrap gap-1.5 text-left text-xs sm:text-[13px] font-semibold text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
                              >
                                <Gem className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                {!isSkillsOpen ? (
                                  <>
                                    <span>{primarySkills.join(', ')}</span>
                                    {extraSkillCount > 0 && (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-[11px] font-medium text-slate-300 hover:text-emerald-300 hover:border-emerald-400/30 transition-colors">
                                        +{extraSkillCount} skill{extraSkillCount > 1 ? 's' : ''}
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <span>
                                    Skills ({dossier.skills.length})
                                    <span className="ml-1.5 text-xs font-normal text-slate-400">
                                      · hide
                                    </span>
                                  </span>
                                )}
                              </button>

                              {isSkillsOpen && (
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {dossier.skills.map((skill, sIdx) => (
                                    <span
                                      key={sIdx}
                                      className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-xs text-slate-200"
                                    >
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <ExperienceAttachmentRow
                            attachments={dossier.attachments}
                            company={exp.company}
                            role={exp.role}
                            onSelect={(preview) => {
                              soundFx.playModalOpen();
                              setActiveAttachment(preview);
                            }}
                          />
                        </div>
                      </article>
                    );
                  }

                  // MULTI-ROLE COMPANY PROGRESSION GROUP (Authentic LinkedIn vertical progression rail)
                  const combinedTenure = calculateGroupTenureLabel(group.roles);
                  const cleanEmpType = (group.employmentType || '')
                    .split('·')[0]
                    .trim();

                  return (
                    <article key={group.key} className="py-5 sm:py-6 space-y-4">
                      {/* Company Group Header */}
                      <div className="flex items-start gap-3.5 sm:gap-4">
                        <OrganizationAvatar
                          logoUrl={group.logoUrl}
                          name={group.company}
                          kind="company"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-base sm:text-[17px] font-bold text-white leading-snug tracking-tight">
                            {safeGroupUrl ? (
                              <a
                                href={safeGroupUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-emerald-300 transition-colors inline-flex items-center gap-1"
                              >
                                <span>{group.company}</span>
                                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                              </a>
                            ) : (
                              group.company
                            )}
                          </h4>
                          <div className="text-sm text-slate-300 flex flex-wrap items-center gap-x-1.5 mt-0.5">
                            {cleanEmpType && <span>{cleanEmpType}</span>}
                            {cleanEmpType && combinedTenure && (
                              <span className="text-slate-400" aria-hidden="true">·</span>
                            )}
                            {combinedTenure && <span className="tabular-nums">{combinedTenure}</span>}
                          </div>
                          {group.workMode && (
                            <div className="text-xs sm:text-[13px] text-slate-400 mt-0.5">
                              {group.workMode}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Nested Vertical Role Progression Rail */}
                      <div className="space-y-5">
                        {group.roles.map((exp, rIdx) => {
                          const isLastRole = rIdx === group.roles.length - 1;
                          const dossier = deriveExperienceDossier(exp);
                          const expKey = `li-exp-${exp.id}`;
                          const skillsKey = `li-skills-${exp.id}`;
                          const isDescExpanded = Boolean(expandedKeys[expKey]);
                          const isSkillsOpen = Boolean(expandedSkillsKeys[skillsKey]);
                          const dateStr = formatLinkedInDateRange(
                            exp.startDate,
                            exp.endDate,
                            exp.isCurrent
                          );
                          const durationStr = calculateDurationLabel(
                            exp.startDate,
                            exp.endDate,
                            exp.isCurrent
                          );
                          const roleEmpType = (dossier.employmentType || '')
                            .split('·')[0]
                            .trim();
                          const fullDesc = (exp.description || '').trim();
                          const descCollapse = getCollapsedDescription(fullDesc, 155);
                          const hasExpandableDetails =
                            descCollapse.isTruncatable || dossier.achievements.length > 0;
                          const displayedDesc =
                            !isDescExpanded && descCollapse.isTruncatable
                              ? descCollapse.preview
                              : fullDesc;
                          const primarySkills = dossier.skills.slice(0, 2);
                          const extraSkillCount = Math.max(0, dossier.skills.length - 2);

                          return (
                            <div key={exp.id} className="flex gap-3.5 sm:gap-4">
                              {/* Left 48px Rail Column aligning node directly under company logo center */}
                              <div className="w-12 shrink-0 flex flex-col items-center">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                                    exp.isCurrent
                                      ? 'bg-emerald-400 ring-4 ring-emerald-500/15'
                                      : 'bg-slate-500'
                                  }`}
                                />
                                {!isLastRole && (
                                  <span className="w-[2px] flex-1 bg-white/[0.12] mt-2 -mb-5 rounded-full" />
                                )}
                              </div>

                              {/* Role Details */}
                              <div className="flex-1 min-w-0 space-y-1 pb-1">
                                <div className="flex items-start justify-between gap-3">
                                  <h5 className="text-[15px] sm:text-base font-bold text-white leading-snug">
                                    {exp.role}
                                  </h5>
                                  {exp.isCurrent && (
                                    <span className="text-xs font-medium text-emerald-400 shrink-0 tabular-nums">
                                      Present
                                    </span>
                                  )}
                                </div>

                                {roleEmpType && roleEmpType !== cleanEmpType && (
                                  <div className="text-xs sm:text-[13px] text-slate-300">
                                    {roleEmpType}
                                  </div>
                                )}

                                <div className="text-xs sm:text-[13px] text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5">
                                  <span>{dateStr}</span>
                                  {durationStr && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{durationStr}</span>
                                    </>
                                  )}
                                </div>

                                {(exp.location || dossier.locationType) && (
                                  <div className="text-xs sm:text-[13px] text-slate-400 flex flex-wrap items-center gap-x-1.5">
                                    {exp.location && <span>{exp.location}</span>}
                                    {exp.location && dossier.locationType && (
                                      <span aria-hidden="true">·</span>
                                    )}
                                    {dossier.locationType && <span>{dossier.locationType}</span>}
                                  </div>
                                )}

                                {fullDesc && (
                                  <div className="pt-2 text-sm text-slate-200/95 leading-relaxed whitespace-pre-line">
                                    <span>{displayedDesc}</span>
                                    {hasExpandableDetails && (
                                      <button
                                        type="button"
                                        onClick={() => toggleKey(expKey)}
                                        className="ml-1 text-xs font-semibold text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
                                      >
                                        {isDescExpanded ? 'less' : '... more'}
                                      </button>
                                    )}
                                  </div>
                                )}

                                {isDescExpanded && dossier.achievements.length > 0 && (
                                  <ul className="pt-2 space-y-1.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed list-disc pl-4 marker:text-slate-500">
                                    {dossier.achievements.map((ach, i) => (
                                      <li key={i}>{ach}</li>
                                    ))}
                                  </ul>
                                )}

                                {dossier.skills.length > 0 && (
                                  <div className="pt-2 space-y-2">
                                    <button
                                      type="button"
                                      onClick={() => toggleSkillsExpanded(skillsKey)}
                                      className="inline-flex items-center flex-wrap gap-1.5 text-left text-xs sm:text-[13px] font-semibold text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
                                    >
                                      <Gem className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                      {!isSkillsOpen ? (
                                        <>
                                          <span>{primarySkills.join(', ')}</span>
                                          {extraSkillCount > 0 && (
                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-[11px] font-medium text-slate-300 hover:text-emerald-300 hover:border-emerald-400/30 transition-colors">
                                              +{extraSkillCount} skill{extraSkillCount > 1 ? 's' : ''}
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        <span>
                                          Skills ({dossier.skills.length})
                                          <span className="ml-1.5 text-xs font-normal text-slate-400">
                                            · hide
                                          </span>
                                        </span>
                                      )}
                                    </button>

                                    {isSkillsOpen && (
                                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                                        {dossier.skills.map((skill, sIdx) => (
                                          <span
                                            key={sIdx}
                                            className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-xs text-slate-200"
                                          >
                                            {skill}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                <ExperienceAttachmentRow
                                  attachments={dossier.attachments}
                                  company={exp.company}
                                  role={exp.role}
                                  onSelect={(preview) => {
                                    soundFx.playModalOpen();
                                    setActiveAttachment(preview);
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>

              {groupedLinkedInExperiences.length > 4 && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick(540);
                    setShowAllLinkedInExp((prev) => !prev);
                  }}
                  className="w-full py-3.5 px-6 border-t border-white/[0.08] bg-white/[0.015] hover:bg-white/[0.04] text-sm font-semibold text-slate-200 hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {showAllLinkedInExp
                      ? 'Show fewer experiences'
                      : `Show all ${groupedLinkedInExperiences.length} experiences`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* LINKEDIN EDUCATION CARD */}
          {showEducationBlock && (
            <div className="rounded-2xl bg-[#090f1d] border border-white/[0.09] overflow-hidden shadow-xl shadow-black/40">
              <div className="px-6 sm:px-7 pt-6 pb-2 flex items-center justify-between gap-4">
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Education
                </h3>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {visibleEducation.length}{' '}
                  {visibleEducation.length === 1 ? 'institution' : 'institutions'}
                </span>
              </div>

              <div className="divide-y divide-white/[0.07] px-6 sm:px-7">
                {visibleEducation.map((edu) => {
                  const dossier = deriveEducationDossier(edu);
                  const eduKey = `li-edu-${edu.id}`;
                  const cwKey = `li-cw-${edu.id}`;
                  const isExpanded = Boolean(expandedKeys[eduKey]);
                  const isCwExpanded = Boolean(expandedSkillsKeys[cwKey]);
                  const yearRange = formatYearRange(
                    edu.startDate,
                    edu.endDate,
                    edu.isCurrent
                  );
                  const descText = (edu.description || '').trim();
                  const hasMore =
                    descText.length > 170 || dossier.academicHighlights.length > 0;
                  const shortDesc =
                    !isExpanded && descText.length > 170
                      ? `${descText.slice(0, 170).trimEnd()}...`
                      : descText;
                  const primaryCw = dossier.coursework.slice(0, 2);
                  const extraCw = Math.max(0, dossier.coursework.length - 2);

                  return (
                    <article key={`li-edu-row-${edu.id}`} className="py-5 sm:py-6 flex gap-3.5 sm:gap-4">
                      <OrganizationAvatar
                        logoUrl={edu.institutionLogo || edu.logoUrl}
                        name={edu.institution}
                        kind="institution"
                      />

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-base sm:text-[17px] font-bold text-white leading-snug tracking-tight">
                            {edu.institution}
                          </h4>
                          {edu.isCurrent && (
                            <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-medium shrink-0">
                              Pursuing
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-slate-200 leading-snug">
                          <span>{edu.degree}</span>
                          {edu.fieldOfStudy && <span>, {edu.fieldOfStudy}</span>}
                        </div>

                        <div className="text-xs sm:text-[13px] text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5">
                          <span>{yearRange || dossier.periodLabel}</span>
                          {edu.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{edu.location}</span>
                            </>
                          )}
                        </div>

                        {dossier.honors && (
                          <div className="text-xs sm:text-[13px] text-slate-300 pt-0.5">
                            <span className="text-slate-400">Grade: </span>
                            <span className="font-medium text-emerald-300">{dossier.honors}</span>
                          </div>
                        )}

                        {descText && (
                          <div className="pt-2 text-sm text-slate-200/95 leading-relaxed">
                            <span>{shortDesc}</span>
                            {hasMore && (
                              <button
                                type="button"
                                onClick={() => toggleKey(eduKey)}
                                className="ml-1.5 text-xs font-medium text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
                              >
                                {isExpanded ? 'less' : 'more'}
                              </button>
                            )}
                          </div>
                        )}

                        {isExpanded && dossier.academicHighlights.length > 0 && (
                          <ul className="pt-2 space-y-1.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed pl-3 border-l border-emerald-500/30">
                            {dossier.academicHighlights.map((hl, i) => (
                              <li key={i}>{hl}</li>
                            ))}
                          </ul>
                        )}

                        {dossier.coursework.length > 0 && (
                          <div className="pt-2.5">
                            <button
                              type="button"
                              onClick={() => toggleSkillsExpanded(cwKey)}
                              className="inline-flex items-start gap-2 text-left text-xs sm:text-[13px] font-semibold text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
                            >
                              <Gem className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>
                                {isCwExpanded
                                  ? dossier.coursework.join(' · ')
                                  : extraCw > 0
                                  ? `${primaryCw.join(', ')} and +${extraCw} skill${extraCw > 1 ? 's' : ''}`
                                  : primaryCw.join(' and ')}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* LAYOUT 1: SPLIT DOSSIER (Original Swiss Editorial Ledger) */}
      {activeLayout === 'split-dossier' && showExperienceBlock && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
              01. Professional Experience
            </h3>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {visibleExperiences.length}{' '}
              {visibleExperiences.length === 1 ? 'role' : 'roles'}
            </span>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {visibleExperiences.map((exp, idx) => {
              const key = `exp-${exp.id}`;
              const isExpanded = Boolean(expandedKeys[key]);
              const dossier = deriveExperienceDossier(exp);
              const matchedProjects = projectsByExpId.get(exp.id) || [];
              const safeCompanyUrl = isSafeExternalUrl(exp.companyUrl)
                ? exp.companyUrl
                : '';

              return (
                <motion.article
                  key={key}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="py-7 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start"
                >
                  {/* Left Meta Rail */}
                  <div className="lg:col-span-4 space-y-1.5">
                    <div className="text-sm font-mono font-semibold text-white tabular-nums">
                      {dossier.periodLabel}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                      {dossier.durationLabel && (
                        <span className="tabular-nums">{dossier.durationLabel}</span>
                      )}
                      {exp.isCurrent && (
                        <>
                          {dossier.durationLabel && <span aria-hidden="true">·</span>}
                          <span className="text-emerald-400 font-semibold">Current</span>
                        </>
                      )}
                      {exp.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{exp.location}</span>
                        </>
                      )}
                    </div>

                    {dossier.impactMetrics && (
                      <div className="pt-2 text-xs font-mono text-emerald-300 tabular-nums">
                        {dossier.impactMetrics}
                      </div>
                    )}
                  </div>

                  {/* Right Narrative Dossier */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                        <span className="text-emerald-400 font-semibold">
                          {exp.company}
                        </span>
                        {safeCompanyUrl && (
                          <a
                            href={safeCompanyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-white inline-flex items-center gap-0.5 transition-colors"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {dossier.employmentType && (
                          <>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span>{dossier.employmentType}</span>
                          </>
                        )}
                        {dossier.workMode && (
                          <>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span>{dossier.workMode}</span>
                          </>
                        )}
                      </div>

                      <h4 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {exp.role}
                      </h4>
                    </div>

                    {exp.description && (
                      <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                        {exp.description}
                      </p>
                    )}

                    {/* Inline Unboxed Tech Stack */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-400">
                      {dossier.technologies.map((tech, tIdx) => (
                        <React.Fragment key={`${tech}-${tIdx}`}>
                          <span className="text-slate-300">{tech}</span>
                          {tIdx < dossier.technologies.length - 1 && (
                            <span className="text-slate-600" aria-hidden="true">·</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    <ExperienceAttachmentRow
                      attachments={dossier.attachments}
                      company={exp.company}
                      role={exp.role}
                      onSelect={(preview) => {
                        soundFx.playModalOpen();
                        setActiveAttachment(preview);
                      }}
                    />

                    {/* Expand / Collapse Impact Trigger */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => toggleKey(key)}
                        className="text-xs font-mono font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>
                          {isExpanded
                            ? 'Hide deliverables'
                            : 'Key deliverables & systems'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                          className="pt-3 border-t border-white/[0.06] space-y-4"
                        >
                          <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                            {dossier.achievements.map((ach, aIdx) => (
                              <li key={aIdx} className="flex items-baseline gap-3">
                                <span className="font-mono text-[11px] text-slate-600 tabular-nums shrink-0">
                                  0{aIdx + 1}
                                </span>
                                <span>{ach}</span>
                              </li>
                            ))}
                          </ul>

                          {matchedProjects.length > 0 && (
                            <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                              <span className="font-mono text-slate-400 inline-flex items-center gap-1.5">
                                <FolderGit2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Related builds:</span>
                              </span>
                              {matchedProjects.map((proj) => (
                                <a
                                  key={proj.id}
                                  href="#projects"
                                  onClick={() => soundFx.playClick(620)}
                                  className="font-medium text-slate-200 hover:text-emerald-300 inline-flex items-center gap-1 transition-colors"
                                >
                                  <span>{proj.title}</span>
                                  <ArrowUpRight className="w-3 h-3 text-slate-400" />
                                </a>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      )}

      {/* EDUCATION LEDGER */}
      {activeLayout === 'split-dossier' && showEducationBlock && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
              {showExperienceBlock ? '02. Academic Background' : '01. Academic Background'}
            </h3>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {visibleEducation.length}{' '}
              {visibleEducation.length === 1 ? 'degree' : 'degrees'}
            </span>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {visibleEducation.map((edu, idx) => {
              const key = `edu-${edu.id}`;
              const isExpanded = Boolean(expandedKeys[key]);
              const dossier = deriveEducationDossier(edu);

              return (
                <motion.article
                  key={key}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="py-7 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start"
                >
                  {/* Left Date & Standing Rail */}
                  <div className="lg:col-span-4 space-y-1.5">
                    <div className="text-sm font-mono font-semibold text-white tabular-nums">
                      {dossier.periodLabel}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                      {edu.isCurrent && (
                        <span className="text-emerald-400 font-semibold">Enrolled</span>
                      )}
                      {edu.isCurrent && dossier.location && <span aria-hidden="true">·</span>}
                      {dossier.location && <span>{dossier.location}</span>}
                    </div>

                    {dossier.honors && (
                      <div className="pt-2 text-xs font-mono text-amber-300">
                        {dossier.honors}
                      </div>
                    )}
                  </div>

                  {/* Right Academic Dossier */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-emerald-400 font-semibold">
                        {edu.institution}
                      </div>
                      <h4 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {edu.degree}
                      </h4>
                      {edu.fieldOfStudy && (
                        <div className="text-sm text-slate-400">
                          {edu.fieldOfStudy}
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                      {dossier.description}
                    </p>

                    {/* Core Coursework Inline */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-400">
                      {dossier.coursework.map((cw, cIdx) => (
                        <React.Fragment key={`${cw}-${cIdx}`}>
                          <span className="text-slate-300">{cw}</span>
                          {cIdx < dossier.coursework.length - 1 && (
                            <span className="text-slate-600" aria-hidden="true">·</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    {/* Expand / Collapse Academic Thesis & Highlights */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => toggleKey(key)}
                        className="text-xs font-mono font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>
                          {isExpanded
                            ? 'Hide academic notes'
                            : 'Coursework highlights & capstone'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                          className="pt-3 border-t border-white/[0.06] space-y-3"
                        >
                          {dossier.capstoneProject && (
                            <div className="text-xs font-mono text-slate-400">
                              Capstone:{' '}
                              <span className="text-white font-semibold">
                                {dossier.capstoneProject}
                              </span>
                            </div>
                          )}

                          <ul className="space-y-2 text-sm text-slate-300 leading-relaxed">
                            {dossier.academicHighlights.map((hl, hIdx) => (
                              <li key={hIdx} className="flex items-baseline gap-3">
                                <span className="font-mono text-[11px] text-slate-600 tabular-nums shrink-0">
                                  0{hIdx + 1}
                                </span>
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      )}

      {/* LAYOUT 2: CHRONOLOGICAL VERTICAL TIMELINE */}
      {activeLayout === 'chronological-timeline' && (showExperienceBlock || showEducationBlock) && (
        <div className="relative pl-6 sm:pl-8 space-y-10">
          <div className="absolute left-2 sm:left-3 top-2 bottom-2 w-px bg-white/[0.1]" aria-hidden="true" />

          {showExperienceBlock &&
            visibleExperiences.map((exp) => {
              const dossier = deriveExperienceDossier(exp);
              return (
                <article key={`tl-exp-${exp.id}`} className="relative space-y-3">
                  <div
                    className="absolute -left-[21px] sm:-left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-[#020617]"
                    aria-hidden="true"
                  />
                  <div className="rounded-2xl bg-[#090e1a] border border-white/[0.08] p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-emerald-400 font-semibold">
                        Experience · {exp.company}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {dossier.periodLabel}
                        {dossier.durationLabel ? ` · ${dossier.durationLabel}` : ''}
                      </span>
                    </div>
                    <h4 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                      {exp.role}
                    </h4>
                    {exp.description && (
                      <p className="text-sm text-slate-300 leading-relaxed">{exp.description}</p>
                    )}
                    <ul className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-white/[0.06]">
                      {dossier.achievements.slice(0, 3).map((ach, i) => (
                        <li key={i}>— {ach}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400 pt-1">
                      {dossier.technologies.slice(0, 8).map((tech, i) => (
                        <React.Fragment key={i}>
                          <span>{tech}</span>
                          {i < Math.min(dossier.technologies.length, 8) - 1 && (
                            <span className="text-slate-600" aria-hidden="true">·</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                    <ExperienceAttachmentRow
                      attachments={dossier.attachments}
                      company={exp.company}
                      role={exp.role}
                      onSelect={(preview) => {
                        soundFx.playModalOpen();
                        setActiveAttachment(preview);
                      }}
                    />
                  </div>
                </article>
              );
            })}

          {showEducationBlock &&
            visibleEducation.map((edu) => {
              const dossier = deriveEducationDossier(edu);
              return (
                <article key={`tl-edu-${edu.id}`} className="relative space-y-3">
                  <div
                    className="absolute -left-[21px] sm:-left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-amber-300 ring-4 ring-[#020617]"
                    aria-hidden="true"
                  />
                  <div className="rounded-2xl bg-[#090e1a] border border-white/[0.08] p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-amber-300 font-semibold">
                        Education · {edu.institution}
                      </span>
                      <span className="text-slate-400 tabular-nums">{dossier.periodLabel}</span>
                    </div>
                    <h4 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                      {edu.degree}
                      {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ''}
                    </h4>
                    {dossier.honors && (
                      <div className="text-xs font-mono text-emerald-300">{dossier.honors}</div>
                    )}
                    <p className="text-sm text-slate-300 leading-relaxed">{dossier.description}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400 pt-1">
                      {dossier.coursework.slice(0, 6).map((cw, i) => (
                        <React.Fragment key={i}>
                          <span>{cw}</span>
                          {i < Math.min(dossier.coursework.length, 6) - 1 && (
                            <span className="text-slate-600" aria-hidden="true">·</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      )}

      {/* LAYOUT 3: EDITORIAL CARDS (2-Column Balanced Career & Education Cards) */}
      {activeLayout === 'editorial-cards' && (showExperienceBlock || showEducationBlock) && (
        <div className="space-y-10">
          {showExperienceBlock && (
            <div className="space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
                01. Professional Experience
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {visibleExperiences.map((exp) => {
                  const dossier = deriveExperienceDossier(exp);
                  return (
                    <article
                      key={`card-exp-${exp.id}`}
                      className="rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.18] p-6 flex flex-col justify-between gap-5 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <span className="text-emerald-400 font-semibold truncate">{exp.company}</span>
                          <span className="text-slate-400 tabular-nums shrink-0">{dossier.periodLabel}</span>
                        </div>
                        <h4 className="text-xl font-bold text-white tracking-tight">{exp.role}</h4>
                        {exp.description && (
                          <p className="text-sm text-slate-400 leading-relaxed">{exp.description}</p>
                        )}
                        <ul className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-white/[0.06]">
                          {dossier.achievements.slice(0, 3).map((ach, i) => (
                            <li key={i}>— {ach}</li>
                          ))}
                        </ul>
                        <ExperienceAttachmentRow
                          attachments={dossier.attachments}
                          company={exp.company}
                          role={exp.role}
                          onSelect={(preview) => {
                            soundFx.playModalOpen();
                            setActiveAttachment(preview);
                          }}
                        />
                      </div>
                      <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400">
                        {dossier.technologies.slice(0, 6).map((t, i) => (
                          <React.Fragment key={i}>
                            <span className="text-slate-300">{t}</span>
                            {i < Math.min(dossier.technologies.length, 6) - 1 && (
                              <span aria-hidden="true">·</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {showEducationBlock && (
            <div className="space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
                {showExperienceBlock ? '02. Academic Background' : '01. Academic Background'}
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {visibleEducation.map((edu) => {
                  const dossier = deriveEducationDossier(edu);
                  return (
                    <article
                      key={`card-edu-${edu.id}`}
                      className="rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.18] p-6 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <span className="text-amber-300 font-semibold truncate">{edu.institution}</span>
                          <span className="text-slate-400 tabular-nums shrink-0">{dossier.periodLabel}</span>
                        </div>
                        <h4 className="text-xl font-bold text-white tracking-tight">{edu.degree}</h4>
                        {edu.fieldOfStudy && (
                          <p className="text-xs text-slate-400">{edu.fieldOfStudy}</p>
                        )}
                        <p className="text-sm text-slate-300 leading-relaxed pt-1">{dossier.description}</p>
                      </div>
                      {dossier.honors && (
                        <div className="pt-3 border-t border-white/[0.06] text-xs font-mono text-emerald-300">
                          {dossier.honors}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* LAYOUT 4: EXECUTIVE CV SHEET (Print-Grade Scannable Document) */}
      {activeLayout === 'resume-sheet' && (showExperienceBlock || showEducationBlock) && (
        <div className="rounded-2xl bg-[#070b14] border border-white/[0.09] p-6 sm:p-8 lg:p-10 space-y-8">
          {showExperienceBlock && (
            <div className="space-y-5">
              <div className="pb-2 border-b border-white/[0.1] flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-emerald-400 font-semibold">
                  Experience
                </h3>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {visibleExperiences.length} positions
                </span>
              </div>
              <div className="space-y-6">
                {visibleExperiences.map((exp) => {
                  const dossier = deriveExperienceDossier(exp);
                  return (
                    <div key={`cv-exp-${exp.id}`} className="space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <div>
                          <span className="text-base font-bold text-white">{exp.role}</span>
                          <span className="text-slate-400 mx-2">·</span>
                          <span className="text-sm font-medium text-emerald-400">{exp.company}</span>
                        </div>
                        <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                          {dossier.periodLabel}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs sm:text-sm text-slate-300 leading-relaxed pl-3 border-l border-white/[0.1]">
                        {dossier.achievements.map((ach, i) => (
                          <li key={i}>{ach}</li>
                        ))}
                      </ul>
                      <ExperienceAttachmentRow
                        attachments={dossier.attachments}
                        company={exp.company}
                        role={exp.role}
                        onSelect={(preview) => {
                          soundFx.playModalOpen();
                          setActiveAttachment(preview);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {showEducationBlock && (
            <div className="space-y-5">
              <div className="pb-2 border-b border-white/[0.1] flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-amber-300 font-semibold">
                  Education
                </h3>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {visibleEducation.length} degrees
                </span>
              </div>
              <div className="space-y-4">
                {visibleEducation.map((edu) => {
                  const dossier = deriveEducationDossier(edu);
                  return (
                    <div
                      key={`cv-edu-${edu.id}`}
                      className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1"
                    >
                      <div>
                        <span className="text-base font-bold text-white">{edu.degree}</span>
                        {edu.fieldOfStudy && (
                          <span className="text-sm text-slate-300"> — {edu.fieldOfStudy}</span>
                        )}
                        <div className="text-xs font-mono text-slate-400 mt-0.5">
                          {edu.institution}
                          {dossier.honors ? ` · ${dossier.honors}` : ''}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                        {dossier.periodLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!showExperienceBlock && !showEducationBlock && (
        <div className="py-14 text-center border border-white/[0.08] rounded-2xl space-y-3">
          <p className="text-sm font-semibold text-slate-200">
            No matching timeline entries found
          </p>
          <p className="text-xs text-slate-400">
            Clear your search or switch tracks to view all roles and degrees.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTrack('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}
      {/* In-App Lightbox / PDF Document Preview Modal */}
      <ExperienceAttachmentLightbox
        active={activeAttachment}
        onClose={() => setActiveAttachment(null)}
      />
    </div>
  );
}
