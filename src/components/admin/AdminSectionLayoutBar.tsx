import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Eye, LayoutGrid, Loader2 } from 'lucide-react';
import {
  readLocalProfileOverrides,
  saveProfilePatch,
} from '../../utils/profileSync';
import {
  fetchProfileFromFirestore,
  subscribePublicProfile,
} from '../../services/firestoreProfileSync';
import {
  ABOUT_HERO_LAYOUTS,
  ACHIEVEMENTS_LAYOUTS,
  CERTIFICATES_LAYOUTS,
  CODING_PROFILES_LAYOUTS,
  EXPERIENCE_EDUCATION_LAYOUTS,
  LayoutOptionMeta,
  SKILLS_LAYOUTS,
  SectionLayoutsConfig,
  TESTIMONIALS_LAYOUTS,
  TOOLS_LAYOUTS,
  sanitizeSectionLayoutsConfig,
} from '../../utils/sectionLayoutsConfig';
import AdminSectionLayoutPreviewModal from './AdminSectionLayoutPreviewModal';

export type AdminLayoutSectionKey = keyof Omit<SectionLayoutsConfig, 'allowVisitorLayoutSwitch'>;

interface AdminSectionLayoutBarProps {
  sectionKey: AdminLayoutSectionKey;
  title: string;
  accent?: 'emerald' | 'amber';
  onSaved?: (message: string) => void;
  onError?: (message: string) => void;
  onProfileUpdated?: (updatedProfile: Record<string, unknown>) => void;
}

const OPTIONS_MAP: Record<AdminLayoutSectionKey, LayoutOptionMeta[]> = {
  aboutHero: ABOUT_HERO_LAYOUTS,
  codingProfiles: CODING_PROFILES_LAYOUTS,
  skills: SKILLS_LAYOUTS,
  tools: TOOLS_LAYOUTS,
  experienceEducation: EXPERIENCE_EDUCATION_LAYOUTS,
  certificates: CERTIFICATES_LAYOUTS,
  achievements: ACHIEVEMENTS_LAYOUTS,
  testimonials: TESTIMONIALS_LAYOUTS,
};

function parseTs(value: unknown): number {
  if (typeof value !== 'string' || !value) return 0;
  const t = Date.parse(value);
  return Number.isFinite(t) ? t : 0;
}

export default function AdminSectionLayoutBar({
  sectionKey,
  title,
  accent = 'emerald',
  onSaved,
  onError,
  onProfileUpdated,
}: AdminSectionLayoutBarProps) {
  const [layouts, setLayouts] = useState<SectionLayoutsConfig>(() => {
    const localOverrides = readLocalProfileOverrides();
    return sanitizeSectionLayoutsConfig(localOverrides?.sectionLayouts);
  });
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const userInteractedRef = React.useRef(false);
  const savingRef = React.useRef(false);

  useEffect(() => {
    let active = true;
    const unsub = subscribePublicProfile((cloudProfile) => {
      if (!active || savingRef.current) return;
      if (cloudProfile?.sectionLayouts) {
        setLayouts(sanitizeSectionLayoutsConfig(cloudProfile.sectionLayouts));
      }
    });

    (async () => {
      try {
        const cloudProfile = await fetchProfileFromFirestore().catch(() => null);
        if (!active || userInteractedRef.current) return;
        if (cloudProfile?.sectionLayouts) {
          setLayouts(sanitizeSectionLayoutsConfig(cloudProfile.sectionLayouts));
          return;
        }
        const r = await fetch(`/api/profile?t=${Date.now()}`);
        const p = r.ok ? await r.json() : null;
        if (!active || userInteractedRef.current || !p || typeof p !== 'object') return;
        const localOverrides = readLocalProfileOverrides();
        const localTs = Math.max(
          parseTs(localOverrides?.sectionLayoutsUpdatedAt),
          parseTs(localOverrides?.updatedAt)
        );
        const serverTs = Math.max(
          parseTs(p.sectionLayoutsUpdatedAt),
          parseTs(p.updatedAt)
        );
        if (localOverrides?.sectionLayouts && localTs > serverTs) {
          setLayouts(sanitizeSectionLayoutsConfig(localOverrides.sectionLayouts));
        } else {
          setLayouts(sanitizeSectionLayoutsConfig(p.sectionLayouts));
        }
      } catch {}
    })();

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const options = OPTIONS_MAP[sectionKey];
  const activeValue = layouts[sectionKey];

  const publish = async (nextLayoutId: string) => {
    const matchedOption = options.find((o) => o.id === nextLayoutId);
    userInteractedRef.current = true;
    savingRef.current = true;
    setLayouts((prev) => ({
      ...prev,
      allowVisitorLayoutSwitch: false,
      [sectionKey]: nextLayoutId,
    }));
    setSaving(true);
    setSavedFlag(false);
    setErrorMsg(null);
    try {
      // Send ONLY the single changed section key so saveProfilePatch deep-merges it onto the authoritative Firestore doc
      const res = await saveProfilePatch({
        sectionLayouts: {
          [sectionKey]: nextLayoutId,
          allowVisitorLayoutSwitch: false,
        },
      });
      if (res.ok) {
        setSavedFlag(true);
        setTimeout(() => setSavedFlag(false), 2000);
        if (res.profile) {
          if (res.profile.sectionLayouts) {
            setLayouts(sanitizeSectionLayoutsConfig(res.profile.sectionLayouts));
          }
          onProfileUpdated?.(res.profile);
        }
        onSaved?.(`${title} layout set to ${matchedOption?.label || nextLayoutId}`);
      } else {
        const msg =
          res.errorMessage ||
          (res.status === 401 || res.status === 403
            ? 'Session expired. Please sign in again to save layout.'
            : `Failed to save ${title} layout. Please try again.`);
        setErrorMsg(msg);
        onError?.(msg);
      }
    } catch {
      const msg = `Network error saving ${title} layout.`;
      setErrorMsg(msg);
      onError?.(msg);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const activePillClass =
    accent === 'amber'
      ? 'bg-amber-400 text-slate-950 font-semibold'
      : 'bg-emerald-500 text-slate-950 font-semibold';

  return (
    <>
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-950 border border-white/[0.08] flex items-center justify-center text-emerald-400 shrink-0">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <span>{title} Live Layout</span>
              {saving && (
                <span className="text-[11px] font-mono text-emerald-400 inline-flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Publishing...
                </span>
              )}
              {!saving && savedFlag && (
                <span className="text-[11px] font-mono text-emerald-400 inline-flex items-center gap-1">
                  <Check className="w-3 h-3" /> Live
                </span>
              )}
              {!saving && errorMsg && (
                <span className="text-[11px] font-mono text-rose-400 inline-flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Save failed
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {errorMsg ||
                'Admin-only layout control. Preview all designs live or click any layout to publish.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={`${title} live layout`}
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
          >
            {options.map((opt) => {
              const isSelected = activeValue === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  title={opt.description}
                  onClick={() => publish(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? activePillClass
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Demo</span>
          </button>
        </div>
      </div>

      <AdminSectionLayoutPreviewModal
        isOpen={previewOpen}
        sectionKey={sectionKey}
        sectionTitle={title}
        liveLayoutId={activeValue}
        onPublishLayout={publish}
        onClose={() => setPreviewOpen(false)}
      />
    </>
  );
}
