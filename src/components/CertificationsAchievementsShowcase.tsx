import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Gem,
  Search,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { AchievementItem, CertificateItem } from '../data/cmsMockData';
import SkillMediaRenderer from './SkillMediaRenderer';
import { SkeletonImage } from './SkeletonUI';
import {
  ACHIEVEMENTS_LAYOUTS,
  AchievementsLayoutStyle,
  CERTIFICATES_LAYOUTS,
  CertificatesLayoutStyle,
} from '../utils/sectionLayoutsConfig';

interface CertificationsAchievementsShowcaseProps {
  certificates: CertificateItem[];
  achievements: AchievementItem[];
  certSectionCopy?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
  };
  achSectionCopy?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
  };
  defaultCertLayout?: CertificatesLayoutStyle;
  defaultAchLayout?: AchievementsLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  prefersReduced?: boolean;
  onSelectCertificate: (cert: CertificateItem) => void;
  onSelectAchievement: (ach: AchievementItem) => void;
  soundFx: {
    playHover: () => void;
    playClick: (freq?: number) => void;
    playSuccess: () => void;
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

function deriveCertCompetencies(cert: CertificateItem): string[] {
  const text = `${cert.name} ${cert.issuingOrganization}`.toLowerCase();
  if (text.includes('java') || text.includes('spring') || text.includes('oracle')) {
    return [
      'JVM memory model & concurrency architecture',
      'Spring Boot microservices & API design',
      'Enterprise security & transactional reliability',
    ];
  }
  if (text.includes('aws') || text.includes('cloud') || text.includes('docker')) {
    return [
      'Cloud-native distributed infrastructure',
      'Multi-stage container builds & orchestration',
      'High-availability & fault-tolerant deployments',
    ];
  }
  if (text.includes('sql') || text.includes('data') || text.includes('database')) {
    return [
      'Normalized relational schema architecture',
      'Query execution plans & composite indexing',
      'ACID transaction isolation & durability',
    ];
  }
  return [
    'Production systems engineering & code quality',
    'Scalable backend & frontend integration',
    'Verified technical assessment & mastery',
  ];
}

function formatAchievementDate(raw?: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function getIssuerMonogramTone(org?: string): { bg: string; text: string; label: string } {
  const clean = (org || 'Cert').trim();
  const lower = clean.toLowerCase();
  const initials = clean
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (lower.includes('coursera')) {
    return { bg: 'bg-[#0056D2]', text: 'text-white', label: 'coursera' };
  }
  if (lower.includes('aws') || lower.includes('amazon')) {
    return { bg: 'bg-[#FF9900]/15 border-[#FF9900]/40', text: 'text-amber-300', label: 'AWS' };
  }
  if (lower.includes('google') || lower.includes('gcp')) {
    return { bg: 'bg-sky-500/15 border-sky-400/35', text: 'text-sky-300', label: 'G' };
  }
  if (lower.includes('oracle') || lower.includes('java')) {
    return { bg: 'bg-rose-500/15 border-rose-400/35', text: 'text-rose-300', label: initials || 'OR' };
  }
  if (lower.includes('microsoft') || lower.includes('azure')) {
    return { bg: 'bg-blue-500/15 border-blue-400/35', text: 'text-blue-300', label: 'MS' };
  }
  if (lower.includes('hackerrank')) {
    return { bg: 'bg-emerald-500/15 border-emerald-400/35', text: 'text-emerald-300', label: 'HR' };
  }
  return { bg: 'bg-slate-800/80 border-white/[0.12]', text: 'text-slate-200', label: initials || 'C' };
}

const IssuerLogoAvatar: React.FC<{ logoUrl?: string; organization: string }> = ({
  logoUrl,
  organization,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  if (logoUrl && logoUrl.trim() && !failed) {
    return (
      <div className="w-12 h-12 rounded-lg overflow-hidden border border-white/[0.12] bg-white/[0.04] shrink-0">
        <SkeletonImage
          src={logoUrl.trim()}
          alt={`${organization} logo`}
          referrerPolicy="no-referrer"
          containerClassName="w-full h-full"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const tone = getIssuerMonogramTone(organization);
  const isWordmark = tone.label.length > 3;

  return (
    <div
      aria-hidden="true"
      className={`w-12 h-12 rounded-lg border flex items-center justify-center shrink-0 select-none ${tone.bg} ${tone.text}`}
    >
      <span
        className={
          isWordmark
            ? 'text-[10px] font-bold tracking-tight lowercase px-1'
            : 'text-sm font-bold tracking-tight font-mono'
        }
      >
        {tone.label}
      </span>
    </div>
  );
};

export default function CertificationsAchievementsShowcase({
  certificates,
  achievements,
  certSectionCopy,
  achSectionCopy,
  defaultCertLayout = 'linkedin-licenses',
  defaultAchLayout = 'editorial-honors',
  allowVisitorLayoutSwitch = true,
  prefersReduced = false,
  onSelectCertificate,
  onSelectAchievement,
  soundFx,
}: CertificationsAchievementsShowcaseProps) {
  // Certifications state
  const [certSearchQuery, setCertSearchQuery] = useState('');
  const [selectedCertOrg, setSelectedCertOrg] = useState('All');
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null);
  const [expandedCertId, setExpandedCertId] = useState<number | null>(null);
  const [showAllLinkedInCerts, setShowAllLinkedInCerts] = useState(false);
  const [expandedCertSkills, setExpandedCertSkills] = useState<Record<number, boolean>>({});
  const [selectedCertLayout, setSelectedCertLayout] =
    useState<CertificatesLayoutStyle>(defaultCertLayout);

  // Achievements state
  const [achSearchQuery, setAchSearchQuery] = useState('');
  const [selectedAchievementCategory, setSelectedAchievementCategory] = useState('All');
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [selectedAchLayout, setSelectedAchLayout] =
    useState<AchievementsLayoutStyle>(defaultAchLayout);

  useEffect(() => {
    setSelectedCertLayout(defaultCertLayout);
  }, [defaultCertLayout]);

  useEffect(() => {
    setSelectedAchLayout(defaultAchLayout);
  }, [defaultAchLayout]);

  const activeCertLayout: CertificatesLayoutStyle = allowVisitorLayoutSwitch
    ? selectedCertLayout
    : defaultCertLayout;
  const activeAchLayout: AchievementsLayoutStyle = allowVisitorLayoutSwitch
    ? selectedAchLayout
    : defaultAchLayout;

  const visibleCertificates = useMemo(
    () =>
      [...(Array.isArray(certificates) ? certificates : [])]
        .filter((c) => c && c.isVisible !== false)
        .sort(
          (a, b) =>
            (a.displayOrder ?? a.order ?? 999) - (b.displayOrder ?? b.order ?? 999)
        ),
    [certificates]
  );

  const certOrganizations = useMemo(() => {
    const orgs = Array.from(
      new Set(visibleCertificates.map((c) => c.issuingOrganization).filter(Boolean))
    );
    return ['All', ...orgs];
  }, [visibleCertificates]);

  const filteredCertificates = useMemo(() => {
    return visibleCertificates.filter((cert) => {
      const matchesOrg =
        selectedCertOrg === 'All' || cert.issuingOrganization === selectedCertOrg;
      if (!matchesOrg) return false;
      if (!certSearchQuery.trim()) return true;
      const q = certSearchQuery.toLowerCase();
      return (
        (cert.name || '').toLowerCase().includes(q) ||
        (cert.issuingOrganization || '').toLowerCase().includes(q) ||
        (cert.credentialId || '').toLowerCase().includes(q)
      );
    });
  }, [visibleCertificates, selectedCertOrg, certSearchQuery]);

  const visibleAchievements = useMemo(
    () =>
      (Array.isArray(achievements) ? achievements : [])
        .filter((a) => a && a.visibility !== false)
        .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999)),
    [achievements]
  );

  const achievementCategories = useMemo(() => {
    const cats = Array.from(
      new Set(visibleAchievements.map((a) => a.category).filter(Boolean))
    );
    return ['All', ...cats];
  }, [visibleAchievements]);

  const filteredAchievements = useMemo(() => {
    return visibleAchievements.filter((ach) => {
      if (showFeaturedOnly && !ach.featured) return false;
      const matchesCat =
        selectedAchievementCategory === 'All' ||
        ach.category === selectedAchievementCategory;
      if (!matchesCat) return false;
      if (!achSearchQuery.trim()) return true;
      const q = achSearchQuery.toLowerCase();
      return (
        (ach.title || '').toLowerCase().includes(q) ||
        (ach.organization || '').toLowerCase().includes(q) ||
        (ach.shortDescription || '').toLowerCase().includes(q) ||
        (ach.category || '').toLowerCase().includes(q)
      );
    });
  }, [
    visibleAchievements,
    selectedAchievementCategory,
    achSearchQuery,
    showFeaturedOnly,
  ]);

  const handleCopyCertId = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedCertId(id);
    soundFx.playSuccess();
    setTimeout(() => {
      setCopiedCertId((prev) => (prev === id ? null : prev));
    }, 2200);
  };

  // Pick a lead featured honor for the asymmetric editorial spotlight
  const leadAchievement = useMemo(() => {
    if (filteredAchievements.length === 0) return null;
    const featured = filteredAchievements.find((a) => a.featured);
    return featured || filteredAchievements[0];
  }, [filteredAchievements]);

  const remainingAchievements = useMemo(() => {
    if (!leadAchievement) return [];
    return filteredAchievements.filter((a) => a !== leadAchievement);
  }, [filteredAchievements, leadAchievement]);

  return (
    <div className="space-y-24">
      {/* =================================================================== */}
      {/* SECTION 1: CERTIFICATIONS — VERIFIED CREDENTIAL REGISTRY LEDGER     */}
      {/* =================================================================== */}
      <section id="credentials" className="space-y-8 scroll-mt-24 relative">
        <div id="certificates" className="absolute -top-24" />

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
              <span className="text-emerald-400 font-semibold">
                {certSectionCopy?.badge || 'Accreditations'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {visibleCertificates.length}{' '}
                {visibleCertificates.length === 1 ? 'Credential' : 'Credentials'}
              </span>
              {certOrganizations.length > 2 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {certOrganizations.length - 1} Authorities
                  </span>
                </>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
              {certSectionCopy?.heading || 'Certifications & Licenses'}
            </h2>

            <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
              {certSectionCopy?.subtitle ||
                'Verifiable engineering credentials covering systems architecture, cloud infrastructure, and relational database internals.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={certSearchQuery}
                onChange={(e) => setCertSearchQuery(e.target.value)}
                placeholder="Search credentials, issuers, IDs..."
                className="w-full min-h-[40px] bg-slate-950/80 border border-white/[0.09] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:border-emerald-400/50 transition-colors placeholder:text-slate-500"
              />
              {certSearchQuery && (
                <button
                  type="button"
                  onClick={() => setCertSearchQuery('')}
                  aria-label="Clear certification search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {allowVisitorLayoutSwitch && (
              <div
                role="tablist"
                aria-label="Certifications layout"
                className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
              >
                {CERTIFICATES_LAYOUTS.map((opt) => {
                  const isActive = activeCertLayout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setSelectedCertLayout(opt.id);
                        soundFx.playClick(560);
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

        {/* Clean Issuing Authority Filter Strip */}
        {certOrganizations.length > 2 && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
            {certOrganizations.map((org) => {
              const isActive = selectedCertOrg === org;
              return (
                <button
                  key={org}
                  type="button"
                  onClick={() => {
                    setSelectedCertOrg(org);
                    soundFx.playClick(540);
                  }}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white/[0.1] text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  {org}
                </button>
              );
            })}
          </div>
        )}

        {/* Hairline Credential Registry Rows */}
        {filteredCertificates.length === 0 ? (
          <div className="py-14 text-center border border-white/[0.08] rounded-2xl space-y-3">
            <Award className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-200">
              No matching certifications found
            </p>
            {(certSearchQuery || selectedCertOrg !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCertOrg('All');
                  setCertSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : activeCertLayout === 'linkedin-licenses' ? (
          <div className="rounded-2xl bg-[#090f1d] border border-white/[0.09] overflow-hidden shadow-xl shadow-black/40">
            <div className="px-6 sm:px-7 pt-6 pb-2 flex items-center justify-between gap-4">
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Licenses &amp; certifications
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {filteredCertificates.length}{' '}
                {filteredCertificates.length === 1 ? 'license' : 'licenses'}
              </span>
            </div>

            <div className="divide-y divide-white/[0.07] px-6 sm:px-7">
              {(showAllLinkedInCerts
                ? filteredCertificates
                : filteredCertificates.slice(0, 4)
              ).map((cert) => {
                const safeUrl = isSafeExternalUrl(cert.credentialUrl)
                  ? cert.credentialUrl
                  : '';
                const issuedLabel = formatAchievementDate(cert.issueDate);
                const expiresLabel =
                  cert.expirationDate &&
                  !cert.expirationDate.toLowerCase().includes('lifetime') &&
                  !cert.expirationDate.toLowerCase().includes('no exp')
                    ? formatAchievementDate(cert.expirationDate)
                    : '';
                const certSkills =
                  Array.isArray(cert.skills) && cert.skills.length > 0
                    ? cert.skills
                    : [];
                const isSkillsExpanded = Boolean(expandedCertSkills[cert.id]);
                const primarySkills = certSkills.slice(0, 2);
                const extraSkills = Math.max(0, certSkills.length - 2);

                return (
                  <article
                    key={`li-cert-${cert.id}`}
                    className="py-5 sm:py-6 flex gap-3.5 sm:gap-4"
                  >
                    <IssuerLogoAvatar
                      logoUrl={cert.issuerLogo || cert.logoUrl}
                      organization={cert.issuingOrganization}
                    />

                    <div className="flex-1 min-w-0 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCertificate(cert);
                          soundFx.playModalOpen();
                        }}
                        className="text-left group cursor-pointer block max-w-full"
                      >
                        <h4 className="text-base sm:text-[17px] font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug tracking-tight">
                          {cert.name}
                        </h4>
                      </button>

                      <div className="text-sm text-slate-200 leading-snug">
                        {cert.issuingOrganization}
                      </div>

                      {(issuedLabel || expiresLabel) && (
                        <div className="text-xs sm:text-[13px] text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5">
                          {issuedLabel && <span>Issued {issuedLabel}</span>}
                          {issuedLabel && expiresLabel && (
                            <span aria-hidden="true">·</span>
                          )}
                          {expiresLabel && <span>Expires {expiresLabel}</span>}
                        </div>
                      )}

                      {cert.credentialId && (
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] text-slate-400">
                          <span className="tabular-nums break-all">
                            Credential ID {cert.credentialId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCertId(cert.credentialId)}
                            aria-label="Copy credential ID"
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-emerald-300 transition-colors cursor-pointer shrink-0"
                            title="Copy Credential ID"
                          >
                            {copiedCertId === cert.credentialId ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-[11px] font-mono text-emerald-400">
                                  Copied
                                </span>
                              </>
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}

                      {cert.description && (
                        <p className="pt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                          {cert.description}
                        </p>
                      )}

                      {/* Signature LinkedIn "Show credential" Action Button */}
                      <div className="pt-2.5 flex flex-wrap items-center gap-3">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => soundFx.playClick(620)}
                            className="min-h-[36px] px-4 py-1.5 rounded-full border border-white/25 hover:border-emerald-400/70 bg-transparent hover:bg-emerald-500/10 text-xs sm:text-[13px] font-semibold text-slate-100 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <span>Show credential</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCertificate(cert);
                              soundFx.playModalOpen();
                            }}
                            className="min-h-[36px] px-4 py-1.5 rounded-full border border-white/25 hover:border-emerald-400/70 bg-transparent hover:bg-emerald-500/10 text-xs sm:text-[13px] font-semibold text-slate-100 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Show credential</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {safeUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCertificate(cert);
                              soundFx.playModalOpen();
                            }}
                            className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
                          >
                            Details
                          </button>
                        )}
                      </div>

                      {certSkills.length > 0 && (
                        <div className="pt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCertSkills((prev) => ({
                                ...prev,
                                [cert.id]: !prev[cert.id],
                              }))
                            }
                            className="inline-flex items-start gap-2 text-left text-xs sm:text-[13px] font-semibold text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
                          >
                            <Gem className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>
                              {isSkillsExpanded
                                ? certSkills.join(' · ')
                                : extraSkills > 0
                                ? `${primarySkills.join(', ')} and +${extraSkills} skill${
                                    extraSkills > 1 ? 's' : ''
                                  }`
                                : primarySkills.join(' and ')}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredCertificates.length > 4 && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick(540);
                  setShowAllLinkedInCerts((prev) => !prev);
                }}
                className="w-full py-3.5 px-6 border-t border-white/[0.08] bg-white/[0.015] hover:bg-white/[0.04] text-sm font-semibold text-slate-200 hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {showAllLinkedInCerts
                    ? 'Show fewer licenses & certifications'
                    : `Show all ${filteredCertificates.length} licenses & certifications`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : activeCertLayout === 'credential-ledger' ? (
          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {filteredCertificates.map((cert, idx) => {
              const isExpanded = expandedCertId === cert.id;
              const competencies = deriveCertCompetencies(cert);
              const safeUrl = isSafeExternalUrl(cert.credentialUrl)
                ? cert.credentialUrl
                : '';

              return (
                <motion.div
                  key={cert.id}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  onMouseEnter={() => soundFx.playHover()}
                  className="py-6 px-2 -mx-2 rounded-xl hover:bg-white/[0.025] transition-colors"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
                    {/* Col 1: Index & Validity */}
                    <div className="lg:col-span-3 flex lg:flex-col justify-between gap-1 text-xs font-mono">
                      <span className="text-slate-500 tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · {cert.issueDate}
                      </span>
                      <span className="text-slate-500">
                        {cert.expirationDate
                          ? `Valid thru ${cert.expirationDate}`
                          : 'No expiration'}
                      </span>
                    </div>

                    {/* Col 2: Title, Issuer & Expandable Scope */}
                    <div className="lg:col-span-5 space-y-2 min-w-0">
                      <div className="text-xs font-mono text-emerald-400 font-semibold">
                        {cert.issuingOrganization}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectCertificate(cert);
                          soundFx.playModalOpen();
                        }}
                        className="text-left group cursor-pointer"
                      >
                        <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug">
                          {cert.name}
                        </h3>
                      </button>

                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedCertId((prev) =>
                              prev === cert.id ? null : cert.id
                            );
                            soundFx.playClick(560);
                          }}
                          className="text-xs font-mono text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>
                            {isExpanded ? 'Hide syllabus scope' : 'Verified scope'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.ul
                              initial={
                                prefersReduced
                                  ? { opacity: 1 }
                                  : { opacity: 0, y: -4 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                              className="mt-2.5 space-y-1.5 text-xs text-slate-300"
                            >
                              {competencies.map((comp, cIdx) => (
                                <li key={cIdx} className="leading-relaxed">
                                  — {comp}
                                </li>
                              ))}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Col 3: Credential ID + Verify / Inspect Actions */}
                    <div className="lg:col-span-4 flex flex-col lg:items-end justify-between gap-3">
                      {cert.credentialId && (
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span
                            className="text-slate-400 tabular-nums truncate max-w-[180px]"
                            title={cert.credentialId}
                          >
                            ID {cert.credentialId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCertId(cert.credentialId!)}
                            aria-label="Copy credential ID"
                            className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                          >
                            {copiedCertId === cert.credentialId ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-4 text-xs font-mono">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCertificate(cert);
                            soundFx.playModalOpen();
                          }}
                          className="text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>

                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => soundFx.playClick()}
                            className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <span>Verify</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : activeCertLayout === 'gallery-cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {filteredCertificates.map((cert, idx) => {
              const competencies = deriveCertCompetencies(cert);
              const safeUrl = isSafeExternalUrl(cert.credentialUrl)
                ? cert.credentialUrl
                : '';
              return (
                <article
                  key={`cert-card-${cert.id}`}
                  className="rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.2] p-6 flex flex-col justify-between gap-5 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                      <span className="text-emerald-400 font-semibold truncate">
                        {cert.issuingOrganization}
                      </span>
                      <span className="tabular-nums shrink-0">{cert.issueDate}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCertificate(cert);
                        soundFx.playModalOpen();
                      }}
                      className="text-left group cursor-pointer"
                    >
                      <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug">
                        {cert.name}
                      </h3>
                    </button>
                    <ul className="space-y-1 text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                      {competencies.slice(0, 2).map((comp, i) => (
                        <li key={i} className="truncate">— {comp}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3 text-xs font-mono">
                    <span className="text-slate-500 truncate">
                      {cert.credentialId ? `ID ${cert.credentialId}` : `${String(idx + 1).padStart(2, '0')} Verified`}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCertificate(cert);
                          soundFx.playModalOpen();
                        }}
                        className="text-slate-300 hover:text-white cursor-pointer"
                      >
                        Inspect
                      </button>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1"
                        >
                          <span>Verify</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#070b14] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.06]">
            {filteredCertificates.map((cert, idx) => {
              const safeUrl = isSafeExternalUrl(cert.credentialUrl)
                ? cert.credentialUrl
                : '';
              return (
                <div
                  key={`cert-compact-${cert.id}`}
                  className="px-5 py-3.5 hover:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-mono text-slate-600 tabular-nums shrink-0 w-6">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCertificate(cert);
                        soundFx.playModalOpen();
                      }}
                      className="text-sm font-semibold text-white hover:text-emerald-300 transition-colors truncate text-left cursor-pointer"
                    >
                      {cert.name}
                    </button>
                    <span className="hidden md:inline text-xs font-mono text-emerald-400/90 shrink-0">
                      · {cert.issuingOrganization}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono shrink-0">
                    <span className="text-slate-500 tabular-nums">{cert.issueDate}</span>
                    {cert.credentialId && (
                      <button
                        type="button"
                        onClick={() => handleCopyCertId(cert.credentialId!)}
                        className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCertId === cert.credentialId ? (
                          <span className="text-emerald-400">Copied ID</span>
                        ) : (
                          <span>Copy ID</span>
                        )}
                      </button>
                    )}
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1"
                      >
                        <span>Verify</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* SECTION 2: ACHIEVEMENTS — EDITORIAL HONORS & RECOGNITION SHOWCASE   */}
      {/* =================================================================== */}
      <section id="achievements" className="space-y-8 scroll-mt-24 relative">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
              <span className="text-amber-300 font-semibold">
                {achSectionCopy?.badge || 'Recognition'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {visibleAchievements.length}{' '}
                {visibleAchievements.length === 1 ? 'Honor' : 'Honors'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
              {achSectionCopy?.heading || 'Achievements & Honors'}
            </h2>

            <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
              {achSectionCopy?.subtitle ||
                'Distinguished engineering awards, competition wins, and verifiable technical milestones.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={achSearchQuery}
                onChange={(e) => setAchSearchQuery(e.target.value)}
                placeholder="Search honors..."
                className="w-full min-h-[40px] bg-slate-950/80 border border-white/[0.09] text-slate-200 text-xs rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:border-amber-400/50 transition-colors placeholder:text-slate-500"
              />
              {achSearchQuery && (
                <button
                  type="button"
                  onClick={() => setAchSearchQuery('')}
                  aria-label="Clear achievements search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowFeaturedOnly((prev) => !prev);
                soundFx.playClick(580);
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                showFeaturedOnly
                  ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                  : 'bg-slate-950/80 border-white/[0.09] text-slate-400 hover:text-white'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  showFeaturedOnly ? 'fill-amber-400 text-amber-400' : ''
                }`}
              />
              <span>Featured</span>
            </button>

            {allowVisitorLayoutSwitch && (
              <div
                role="tablist"
                aria-label="Achievements layout"
                className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
              >
                {ACHIEVEMENTS_LAYOUTS.map((opt) => {
                  const isActive = activeAchLayout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setSelectedAchLayout(opt.id);
                        soundFx.playClick(600);
                      }}
                      className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950 font-semibold'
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

        {/* Category Filter Tabs */}
        {achievementCategories.length > 2 && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
            {achievementCategories.map((cat) => {
              const isActive = selectedAchievementCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedAchievementCategory(cat);
                    soundFx.playClick(540);
                  }}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white/[0.1] text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Asymmetric Editorial Honors Showcase */}
        {filteredAchievements.length === 0 ? (
          <div className="py-14 text-center border border-white/[0.08] rounded-2xl space-y-3">
            <Trophy className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-200">
              No matching achievements found
            </p>
            {(achSearchQuery || selectedAchievementCategory !== 'All' || showFeaturedOnly) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedAchievementCategory('All');
                  setAchSearchQuery('');
                  setShowFeaturedOnly(false);
                }}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : activeAchLayout === 'editorial-honors' ? (
          <div className="space-y-8">
            {/* Lead Spotlight Honor (Asymmetric Split, Zero Card Bloat) */}
            {leadAchievement && (() => {
              const dateLabel = formatAchievementDate(leadAchievement.achievementDate);
              const rawProof =
                leadAchievement.credentialUrl ||
                leadAchievement.certificateUrl ||
                leadAchievement.projectUrl;
              const safeProofUrl = isSafeExternalUrl(rawProof) ? rawProof : '';
              const tags = [
                ...(leadAchievement.skills || []),
                ...(leadAchievement.technologies || []),
              ].slice(0, 5);

              return (
                <article
                  onClick={() => {
                    onSelectAchievement(leadAchievement);
                    soundFx.playModalOpen();
                  }}
                  onMouseEnter={() => soundFx.playHover()}
                  className="group grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl border border-white/[0.09] bg-[#090e1a] overflow-hidden cursor-pointer hover:border-white/[0.2] transition-colors"
                >
                  {/* Left Visual Frame */}
                  <div className="lg:col-span-5 relative h-40 sm:h-52 lg:h-auto lg:min-h-[300px] bg-slate-950 overflow-hidden border-b lg:border-b-0 lg:border-r border-white/[0.08]">
                    {leadAchievement.imageUrl ? (
                      <SkillMediaRenderer
                        src={leadAchievement.imageUrl}
                        alt={leadAchievement.title}
                        variant="cover"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-950">
                        <Trophy className="w-8 h-8 sm:w-10 sm:h-10 text-amber-300/70 mb-2.5" />
                        <span className="text-xs font-mono text-slate-400">
                          {leadAchievement.organization}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
                  </div>

                  {/* Right Editorial Narrative */}
                  <div className="lg:col-span-7 p-4 sm:p-7 flex flex-col justify-between gap-3.5 sm:gap-5">
                    <div className="space-y-2 sm:space-y-3">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs font-mono text-slate-400">
                        <span className="text-amber-300 font-semibold">
                          {leadAchievement.badge ||
                            (leadAchievement.featured ? 'Featured Honor' : leadAchievement.category)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[180px] sm:max-w-none">{leadAchievement.organization}</span>
                        {dateLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums whitespace-nowrap">{dateLabel}</span>
                          </>
                        )}
                      </div>

                      <h3 className="text-lg sm:text-2xl lg:text-3xl font-bold text-white group-hover:text-amber-200 transition-colors tracking-tight leading-snug text-balance">
                        {leadAchievement.title}
                      </h3>

                      {leadAchievement.subtitle && (
                        <p className="text-xs sm:text-sm text-slate-300 font-medium">
                          {leadAchievement.subtitle}
                        </p>
                      )}

                      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl line-clamp-3 sm:line-clamp-none">
                        {leadAchievement.description || leadAchievement.shortDescription}
                      </p>

                      {tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] sm:text-xs font-mono text-slate-400 pt-0.5">
                          {tags.map((t, i) => (
                            <React.Fragment key={`${t}-${i}`}>
                              <span className={`text-slate-300 ${i >= 3 ? 'hidden sm:inline' : ''}`}>{t}</span>
                              {i < tags.length - 1 && (
                                <span
                                  className={`text-slate-600 ${i >= 2 ? 'hidden sm:inline' : ''}`}
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 sm:pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3 text-xs font-mono">
                      <span className="text-white group-hover:text-amber-300 font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap">
                        <span>Read Full Story</span>
                        <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>

                      {safeProofUrl && (
                        <a
                          href={safeProofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-compact-btn="true"
                          onClick={(e) => e.stopPropagation()}
                          className="text-slate-400 hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                        >
                          <span>Verify</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })()}

            {/* Remaining Honors — Flush 1px Hairline Editorial Grid */}
            {remainingAchievements.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
                {remainingAchievements.map((item, idx) => {
                  const dateLabel = formatAchievementDate(item.achievementDate);
                  const rawProof =
                    item.credentialUrl || item.certificateUrl || item.projectUrl;
                  const safeProofUrl = isSafeExternalUrl(rawProof) ? rawProof : '';
                  const tags = [
                    ...(item.skills || []),
                    ...(item.technologies || []),
                  ].slice(0, 4);

                  return (
                    <article
                      key={item.id || `ach-${idx}`}
                      onClick={() => {
                        onSelectAchievement(item);
                        soundFx.playModalOpen();
                      }}
                      onMouseEnter={() => soundFx.playHover()}
                      className="group bg-[#070b14] hover:bg-[#0c1322] p-4 sm:p-6 flex flex-col justify-between gap-3.5 sm:gap-5 cursor-pointer transition-colors"
                    >
                      <div className="space-y-2.5 sm:space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs font-mono text-slate-400">
                            <span className="text-amber-300 font-semibold">
                              {item.badge || item.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.organization}</span>
                            {dateLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{dateLabel}</span>
                              </>
                            )}
                          </div>

                          <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-amber-300 transition-colors shrink-0" />
                        </div>

                        <div className="flex items-start gap-3 sm:gap-4">
                          {item.imageUrl && (
                            <div className="w-16 h-14 sm:w-20 sm:h-16 rounded-lg overflow-hidden bg-slate-950 border border-white/[0.08] shrink-0">
                              <SkillMediaRenderer
                                src={item.imageUrl}
                                alt={item.title}
                                variant="cover"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="min-w-0 space-y-0.5 sm:space-y-1">
                            <h3 className="text-sm sm:text-lg font-bold text-white group-hover:text-amber-200 transition-colors leading-snug">
                              {item.title}
                            </h3>
                            {item.subtitle && (
                              <p className="text-[11px] sm:text-xs text-slate-400 line-clamp-1">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2 sm:line-clamp-3">
                          {item.shortDescription || item.description}
                        </p>
                      </div>

                      <div className="pt-3 sm:pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3 text-[11px] sm:text-xs font-mono">
                        <div className="flex flex-wrap items-center gap-x-1.5 text-slate-500 truncate">
                          {tags.slice(0, 3).map((t, i) => (
                            <React.Fragment key={`${t}-${i}`}>
                              <span>{t}</span>
                              {i < Math.min(tags.length, 3) - 1 && (
                                <span aria-hidden="true">·</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>

                        {safeProofUrl && (
                          <a
                            href={safeProofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-compact-btn="true"
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-400 hover:text-white inline-flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <span>Proof</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeAchLayout === 'trophy-grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredAchievements.map((item, idx) => {
              const dateLabel = formatAchievementDate(item.achievementDate);
              const rawProof =
                item.credentialUrl || item.certificateUrl || item.projectUrl;
              const safeProofUrl = isSafeExternalUrl(rawProof) ? rawProof : '';
              return (
                <article
                  key={`ach-grid-${item.id || idx}`}
                  onClick={() => {
                    onSelectAchievement(item);
                    soundFx.playModalOpen();
                  }}
                  className="group rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.2] overflow-hidden flex flex-col justify-between cursor-pointer transition-colors"
                >
                  <div>
                    <div className="h-36 sm:h-44 bg-slate-950 border-b border-white/[0.08] overflow-hidden relative">
                      {item.imageUrl ? (
                        <SkillMediaRenderer
                          src={item.imageUrl}
                          alt={item.title}
                          variant="cover"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center">
                          <Trophy className="w-8 h-8 text-amber-300/70 mb-2" />
                          <span className="text-xs font-mono text-slate-400">{item.organization}</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 sm:p-5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span className="text-amber-300 font-semibold truncate">
                          {item.badge || item.category}
                        </span>
                        {dateLabel && <span className="tabular-nums shrink-0">{dateLabel}</span>}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-amber-200 transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 sm:line-clamp-3">
                        {item.shortDescription || item.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 sm:px-5 py-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400 truncate">{item.organization}</span>
                    {safeProofUrl ? (
                      <a
                        href={safeProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-compact-btn="true"
                        onClick={(e) => e.stopPropagation()}
                        className="text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 shrink-0"
                      >
                        <span>Proof</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-300 shrink-0" />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {filteredAchievements.map((item, idx) => {
              const dateLabel = formatAchievementDate(item.achievementDate);
              const rawProof =
                item.credentialUrl || item.certificateUrl || item.projectUrl;
              const safeProofUrl = isSafeExternalUrl(rawProof) ? rawProof : '';
              return (
                <div
                  key={`ach-list-${item.id || idx}`}
                  onClick={() => {
                    onSelectAchievement(item);
                    soundFx.playModalOpen();
                  }}
                  className="py-5 px-2 -mx-2 rounded-xl hover:bg-white/[0.025] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center cursor-pointer group transition-colors"
                >
                  <div className="lg:col-span-3 text-xs font-mono text-slate-500 tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {dateLabel || 'Milestone'}
                  </div>
                  <div className="lg:col-span-6 space-y-1 min-w-0">
                    <div className="text-xs font-mono text-amber-300 font-semibold">
                      {item.organization} · {item.badge || item.category}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-amber-200 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {item.shortDescription || item.description}
                    </p>
                  </div>
                  <div className="lg:col-span-3 flex items-center justify-end gap-4 text-xs font-mono">
                    {safeProofUrl && (
                      <a
                        href={safeProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-slate-400 hover:text-white inline-flex items-center gap-1"
                      >
                        <span>Proof</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <span className="text-amber-300 inline-flex items-center gap-1 font-semibold">
                      <span>Story</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
