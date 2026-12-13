import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Edit2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Orbit,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  HeroOrbitalLinkItem,
  ORBITAL_PRESET_OPTIONS,
  OrbitalPresetIconKey,
  renderOrbitalBadgeGlyph,
  renderPresetOrbitalSvg,
  sanitizeOrbitalSvg,
} from '../../utils/heroOrbitalLinks';
import {
  buildDefaultHeroSocialLinks,
  computeRightArcAngles,
} from '../../utils/heroConfig';
import { saveProfilePatch } from '../../utils/profileSync';
import { fetchProfileFromFirestoreDetailed } from '../../services/firestoreProfileSync';
import { notifyCmsUpdate } from '../../utils/notifyCmsSync';
import { checkAndBlockDemoAction } from '../../utils/demoAuthUtils';

interface HeroOrbitalLinksManagerProps {
  onTriggerToast: (message: string, type: 'success' | 'error') => void;
  onLinksSaved?: (links: HeroOrbitalLinkItem[]) => void;
  externalLinks?: HeroOrbitalLinkItem[];
}

const COLOR_SWATCHES = [
  '#18181b',
  '#0a66c2',
  '#ffffff',
  '#ffa116',
  '#2f8d46',
  '#e1306c',
  '#1877f2',
  '#38bdf8',
  '#ff0000',
  '#ea4c89',
  '#1769ff',
  '#25d366',
  '#10b981',
];

export default function HeroOrbitalLinksManager({
  onTriggerToast,
  onLinksSaved,
  externalLinks,
}: HeroOrbitalLinksManagerProps) {
  const [links, setLinks] = useState<HeroOrbitalLinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Add / Edit form modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [iconType, setIconType] = useState<'preset' | 'svg' | 'image'>('preset');
  const [presetIcon, setPresetIcon] = useState<OrbitalPresetIconKey>('linkedin');
  const [customSvg, setCustomSvg] = useState('');
  const [iconImageUrl, setIconImageUrl] = useState('');
  const [accentColor, setAccentColor] = useState('#18181b');
  const [isVisible, setIsVisible] = useState(true);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (Array.isArray(externalLinks)) {
      setLinks(
        [...externalLinks].sort(
          (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
        )
      );
      setLoading(false);
    }
  }, [externalLinks]);

  useEffect(() => {
    if (Array.isArray(externalLinks)) return;
    let active = true;
    Promise.all([
      fetchProfileFromFirestoreDetailed().catch(() => ({ exists: false, profile: null })),
      fetch(`/api/profile?t=${Date.now()}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`/api/social-links?t=${Date.now()}`)
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
      fetch(`/api/coding-profiles?t=${Date.now()}`)
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ])
      .then(([cloudRes, apiProfileData, socialData, codingData]) => {
        if (!active) return;
        const profileData = cloudRes?.exists && cloudRes.profile
          ? { ...(apiProfileData || {}), ...cloudRes.profile }
          : apiProfileData;
        const existing = Array.isArray(profileData?.heroSocialLinks)
          ? profileData.heroSocialLinks
          : Array.isArray(profileData?.heroOrbitalLinks)
            ? profileData.heroOrbitalLinks
            : null;
        if (existing) {
          setLinks(
            [...existing].sort(
              (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
            )
          );
        } else {
          setLinks(
            buildDefaultHeroSocialLinks(
              profileData,
              Array.isArray(socialData) ? socialData : [],
              Array.isArray(codingData) ? codingData : []
            )
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [externalLinks]);

  const persistLinks = async (
    nextList: HeroOrbitalLinkItem[],
    successMsg: string
  ) => {
    if (checkAndBlockDemoAction(onTriggerToast)) return;
    const normalized = nextList.map((item, idx) => ({
      ...item,
      displayOrder: idx,
    }));
    setLinks(normalized);
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await saveProfilePatch({
        heroSocialLinks: normalized,
        heroOrbitalLinks: normalized,
      });
      if (res.ok) {
        onLinksSaved?.(normalized);
        notifyCmsUpdate();
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2200);
        if (res.cloudSynced) {
          onTriggerToast(`${successMsg} (Synced to Cloud)`, 'success');
        } else if (res.errorMessage) {
          onTriggerToast(`${successMsg} locally — ${res.errorMessage}`, 'error');
        } else {
          onTriggerToast(successMsg, 'success');
        }
      } else {
        onTriggerToast(
          res.errorMessage || 'Failed to save orbital arc links.',
          'error'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const openAddForm = (presetKey?: OrbitalPresetIconKey) => {
    const preset = presetKey
      ? ORBITAL_PRESET_OPTIONS.find((p) => p.key === presetKey)
      : null;
    setEditingId(null);
    setLabel(preset ? preset.label : '');
    setUrl(preset ? preset.placeholderUrl : '');
    setIconType(preset ? 'preset' : 'preset');
    setPresetIcon(preset ? preset.key : 'instagram');
    setCustomSvg('');
    setIconImageUrl('');
    setAccentColor(preset ? preset.defaultColor : '#10b981');
    setIsVisible(true);
    setFormError('');
    setIsFormOpen(true);
  };

  const openCustomSvgForm = () => {
    setEditingId(null);
    setLabel('');
    setUrl('');
    setIconType('svg');
    setPresetIcon('globe');
    setCustomSvg('');
    setIconImageUrl('');
    setAccentColor('#10b981');
    setIsVisible(true);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (item: HeroOrbitalLinkItem) => {
    setEditingId(item.id);
    setLabel(item.label || '');
    setUrl(item.url || '');
    setIconType(item.iconType || 'preset');
    setPresetIcon(item.presetIcon || 'globe');
    setCustomSvg(item.customSvg || '');
    setIconImageUrl(item.iconImageUrl || '');
    setAccentColor(item.accentColor || '#10b981');
    setIsVisible(item.isVisible !== false);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSvgFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const cleaned = sanitizeOrbitalSvg(content);
      if (!cleaned) {
        onTriggerToast('Please upload a valid .svg icon file.', 'error');
        return;
      }
      setCustomSvg(cleaned);
      setIconType('svg');
      if (!label.trim()) {
        const cleanName = file.name.replace(/\.svg$/i, '').replace(/[-_]+/g, ' ');
        setLabel(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      onTriggerToast('Icon image must be under 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setIconImageUrl(result);
        setIconType('image');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();
    if (!trimmedLabel) {
      setFormError('Platform / link name is required.');
      return;
    }
    if (!trimmedUrl) {
      setFormError('Destination URL is required (e.g. https://..., mailto:..., or #projects).');
      return;
    }
    if (iconType === 'svg' && !sanitizeOrbitalSvg(customSvg)) {
      setFormError('Paste valid <svg>...</svg> code or upload an .svg file.');
      return;
    }
    if (iconType === 'image' && !iconImageUrl.trim()) {
      setFormError('Upload an icon image or paste a valid image URL.');
      return;
    }

    const nextItem: HeroOrbitalLinkItem = {
      id: editingId || `orb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: trimmedLabel,
      url: trimmedUrl,
      iconType,
      presetIcon,
      customSvg: iconType === 'svg' ? sanitizeOrbitalSvg(customSvg) : '',
      iconImageUrl: iconType === 'image' ? iconImageUrl.trim() : '',
      accentColor: accentColor || '#10b981',
      isVisible,
      displayOrder: editingId
        ? links.find((l) => l.id === editingId)?.displayOrder ?? links.length
        : links.length,
    };

    const nextList = editingId
      ? links.map((l) => (l.id === editingId ? nextItem : l))
      : [...links, nextItem];

    setIsFormOpen(false);
    await persistLinks(
      nextList,
      editingId
        ? `Updated "${trimmedLabel}" in rotating orbit`
        : `Added "${trimmedLabel}" to rotating orbit`
    );
  };

  const handleDelete = async (item: HeroOrbitalLinkItem) => {
    const nextList = links.filter((l) => l.id !== item.id);
    await persistLinks(nextList, `Removed "${item.label}" from rotating orbit`);
  };

  const handleToggleVisible = async (item: HeroOrbitalLinkItem) => {
    const nextList = links.map((l) =>
      l.id === item.id ? { ...l, isVisible: l.isVisible === false ? true : false } : l
    );
    await persistLinks(
      nextList,
      item.isVisible === false
        ? `"${item.label}" is now visible in orbit`
        : `"${item.label}" hidden from orbit`
    );
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= links.length) return;
    const nextList = [...links];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIdx, 0, moved);
    await persistLinks(nextList, `Reordered "${moved.label}" in rotating orbit`);
  };

  const handleResetDefaults = async () => {
    const defaults = buildDefaultHeroSocialLinks(null, [], []);
    await persistLinks(defaults, 'Restored default orbital social icons (Email, LinkedIn, GitHub, LeetCode)');
  };

  const visibleCount = links.filter((l) => l.isVisible !== false).length;
  const arcAngles = computeRightArcAngles(visibleCount);
  const angleBetween =
    arcAngles.length > 1
      ? Math.round((arcAngles[1] - arcAngles[0]) * 10) / 10
      : 0;

  const previewFormItem: HeroOrbitalLinkItem = {
    id: 'preview',
    label: label || 'Preview',
    url: url || '#',
    iconType,
    presetIcon,
    customSvg,
    iconImageUrl,
    accentColor,
    isVisible: true,
  };

  return (
    <div className="rounded-3xl bg-slate-900/50 border border-white/[0.08] p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
            <Orbit className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Orbital Social Icons
              </h3>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {visibleCount} active
                {angleBetween > 0 ? ` · ${angleBetween}° arc spacing` : ''}
              </span>
              {saving && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                  <Loader2 className="w-3 h-3 animate-spin" /> Saving...
                </span>
              )}
              {!saving && savedNotice && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                  <Check className="w-3 h-3" /> Synced Live
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Add, edit, delete, or reorder icons along the right portrait orbital arc (Email, LinkedIn, GitHub, LeetCode, GeeksforGeeks, Instagram, X/Twitter, Website, or custom SVG/image). Active icons distribute evenly automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCustomSvgForm}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Add Custom SVG / Pic</span>
          </button>
          <button
            type="button"
            onClick={() => openAddForm()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-emerald-500/15"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Social Icon</span>
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            title="Restore default orbital social icons"
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200 text-xs font-mono inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick 1-Click Platform Preset Bar */}
      <div className="space-y-2">
        <p className="text-[11px] font-mono text-slate-400">
          Quick Add Platform (Click any to pre-fill):
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {ORBITAL_PRESET_OPTIONS.slice(0, 12).map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => openAddForm(preset.key)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-white text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span className="scale-[0.82] inline-flex items-center justify-center">
                {renderPresetOrbitalSvg(preset.key)}
              </span>
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Active Links List */}
      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          <span>Loading rotating orbital links...</span>
        </div>
      ) : links.length === 0 ? (
        <div className="py-10 rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-300">
            No rotating orbital links configured
          </p>
          <p className="text-xs text-slate-500">
            Add LinkedIn, Instagram, Facebook, GitHub, LeetCode, or your own custom SVG icons above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {links.map((item, idx) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                item.isVisible === false
                  ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                  : 'bg-slate-950/80 border-white/[0.08] hover:border-white/[0.16]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-full bg-[#222533] border text-white flex items-center justify-center shrink-0"
                  style={{ borderColor: item.accentColor || 'rgba(255,255,255,0.4)' }}
                >
                  {renderOrbitalBadgeGlyph(item)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {item.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">
                      {item.iconType}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 truncate max-w-[180px]">
                    {item.url}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                  className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === links.length - 1}
                  title="Move down"
                  className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleVisible(item)}
                  title={item.isVisible === false ? 'Show in orbit' : 'Hide from orbit'}
                  className={`w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center cursor-pointer ${
                    item.isVisible === false ? 'text-slate-500' : 'text-emerald-400'
                  }`}
                >
                  {item.isVisible === false ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  title="Edit link & SVG icon"
                  className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-300 hover:text-emerald-300 flex items-center justify-center cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  title="Delete link"
                  className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-slate-900 border border-white/[0.12] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-full bg-[#222533] border-2 text-white flex items-center justify-center shadow-lg"
                  style={{ borderColor: accentColor || '#ffffff' }}
                >
                  {renderOrbitalBadgeGlyph(previewFormItem)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {editingId ? 'Edit Orbital Link & Icon' : 'Add New Orbital Link'}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Choose a preset icon, upload/paste custom SVG, or upload an image icon.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-9 h-9 rounded-xl hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitForm}
              className="p-6 space-y-5 overflow-y-auto"
            >
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono text-slate-300">
                    Platform / Label *
                  </label>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. Instagram, Facebook, LeetCode"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono text-slate-300">
                    Destination URL *
                  </label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://instagram.com/your-handle"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              {/* Icon Source Selector */}
              <div className="space-y-3">
                <label className="block text-xs font-mono text-slate-300">
                  Icon Type
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIconType('preset')}
                    className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      iconType === 'preset'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Preset Icon</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconType('svg')}
                    className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      iconType === 'svg'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Custom SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconType('image')}
                    className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      iconType === 'image'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Image / Pic</span>
                  </button>
                </div>

                {/* Tab 1: Preset Icon Picker */}
                {iconType === 'preset' && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                    {ORBITAL_PRESET_OPTIONS.map((opt) => {
                      const active = presetIcon === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setPresetIcon(opt.key);
                            if (!label.trim()) setLabel(opt.label);
                            setAccentColor(opt.defaultColor);
                          }}
                          className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <span className="inline-flex items-center justify-center">
                            {renderPresetOrbitalSvg(opt.key)}
                          </span>
                          <span className="text-[10px] truncate w-full text-center">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Tab 2: Custom SVG Upload or Raw SVG Paste */}
                {iconType === 'svg' && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload .SVG File</span>
                        <input
                          type="file"
                          accept=".svg,image/svg+xml"
                          onChange={handleSvgFileUpload}
                          className="hidden"
                        />
                      </label>
                      {customSvg && (
                        <button
                          type="button"
                          onClick={() => setCustomSvg('')}
                          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          Clear SVG
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      value={customSvg}
                      onChange={(e) => setCustomSvg(e.target.value)}
                      placeholder='<svg viewBox="0 0 24 24" fill="currentColor"><path d="..."/></svg>'
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-[11px] font-mono text-emerald-200 focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                )}

                {/* Tab 3: Image Upload / URL */}
                {iconType === 'image' && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Icon Image (PNG / SVG / WebP)</span>
                        <input
                          type="file"
                          accept="image/*,.svg"
                          onChange={handleImageFileUpload}
                          className="hidden"
                        />
                      </label>
                      {iconImageUrl && (
                        <button
                          type="button"
                          onClick={() => setIconImageUrl('')}
                          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          Clear Image
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={iconImageUrl}
                      onChange={(e) => setIconImageUrl(e.target.value)}
                      placeholder="https://example.com/icon.svg or uploaded data URL"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                )}
              </div>

              {/* Hover Accent Color + Visibility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-2">
                  <label className="block text-xs font-mono text-slate-300">
                    Hover Glow / Border Accent
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setAccentColor(swatch)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                          accentColor.toLowerCase() === swatch.toLowerCase()
                            ? 'scale-115 border-white'
                            : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: swatch }}
                        title={swatch}
                      />
                    ))}
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-7 h-7 rounded-lg bg-transparent border border-slate-700 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-xs font-semibold text-slate-200">
                    Visible in Orbit
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsVisible(!isVisible)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      isVisible
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {isVisible ? 'Visible' : 'Hidden'}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/15"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{editingId ? 'Save Changes' : 'Add to Orbit'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
