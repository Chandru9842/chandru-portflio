import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit2,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  EngineeringStackGroup,
  EngineeringStackSectionConfig,
  buildDefaultEngineeringStackConfig,
  resolveEngineeringStackConfig,
} from '../../utils/engineeringStackConfig';
import { saveProfilePatch } from '../../utils/profileSync';

interface EngineeringStackManagerProps {
  onStatusMessage?: (msg: string, tone?: 'success' | 'error') => void;
}

export default function EngineeringStackManager({
  onStatusMessage,
}: EngineeringStackManagerProps) {
  const [config, setConfig] = useState<EngineeringStackSectionConfig>(() =>
    buildDefaultEngineeringStackConfig()
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    text: string;
    tone: 'success' | 'error';
  } | null>(null);

  // Header edit draft
  const [headingDraft, setHeadingDraft] = useState(config.heading);
  const [subtitleDraft, setSubtitleDraft] = useState(config.subtitle);
  const [headerDirty, setHeaderDirty] = useState(false);

  // Add new box form state
  const [showAddBoxForm, setShowAddBoxForm] = useState(false);
  const [newBoxTitle, setNewBoxTitle] = useState('');
  const [newBoxItems, setNewBoxItems] = useState('');

  // Inline box title editing
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);
  const [editingBoxTitle, setEditingBoxTitle] = useState('');

  // Confirm delete box (iframe-safe)
  const [confirmDeleteBoxId, setConfirmDeleteBoxId] = useState<string | null>(null);

  // Confirm reset defaults (iframe-safe)
  const [confirmReset, setConfirmReset] = useState(false);

  // Quick-add skill tag per box
  const [tagInputByBox, setTagInputByBox] = useState<Record<string, string>>({});

  // Inline edit tag state
  const [editingTag, setEditingTag] = useState<{
    boxId: string;
    index: number;
    value: string;
  } | null>(null);

  const flashBanner = (text: string, tone: 'success' | 'error' = 'success') => {
    setStatusBanner({ text, tone });
    onStatusMessage?.(text, tone);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/profile?t=${Date.now()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((raw) => {
        if (!active) return;
        let source = raw || {};
        try {
          const overrideStr = localStorage.getItem('cms_profile_overrides');
          if (overrideStr) {
            const ov = JSON.parse(overrideStr);
            const serverTs = raw?.updatedAt ? Date.parse(raw.updatedAt) : 0;
            const localTs = ov?.updatedAt ? Date.parse(ov.updatedAt) : 0;
            if (localTs > serverTs && ov?.engineeringStackConfig) {
              source = { ...source, engineeringStackConfig: ov.engineeringStackConfig };
            }
          }
        } catch {
          // Ignore malformed localStorage
        }
        const resolved = resolveEngineeringStackConfig(source);
        setConfig(resolved);
        setHeadingDraft(resolved.heading);
        setSubtitleDraft(resolved.subtitle);
        setHeaderDirty(false);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistConfig = async (
    nextConfig: EngineeringStackSectionConfig,
    successText: string
  ) => {
    const normalized: EngineeringStackSectionConfig = {
      ...nextConfig,
      groups: nextConfig.groups.map((g, idx) => ({
        ...g,
        displayOrder: idx,
      })),
    };
    setConfig(normalized);
    setSaving(true);
    try {
      const res = await saveProfilePatch({ engineeringStackConfig: normalized });
      if (res.ok) {
        flashBanner(successText, 'success');
      } else {
        flashBanner('Failed to save Engineering Stack changes.', 'error');
      }
    } catch {
      flashBanner('Network error saving Engineering Stack changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHeader = async () => {
    const next: EngineeringStackSectionConfig = {
      ...config,
      heading: headingDraft.trim(),
      subtitle: subtitleDraft.trim(),
    };
    setHeaderDirty(false);
    await persistConfig(next, 'Stack section heading updated!');
  };

  const handleToggleSectionVisible = async () => {
    const next: EngineeringStackSectionConfig = {
      ...config,
      visible: !config.visible,
    };
    await persistConfig(
      next,
      next.visible ? 'Engineering Stack card shown on live site.' : 'Engineering Stack card hidden.'
    );
  };

  const handleAddBox = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newBoxTitle.trim();
    if (!title) return;

    const parsedItems = newBoxItems
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newGroup: EngineeringStackGroup = {
      id: `stack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      items: parsedItems,
      isVisible: true,
      displayOrder: config.groups.length,
    };

    setNewBoxTitle('');
    setNewBoxItems('');
    setShowAddBoxForm(false);

    await persistConfig(
      { ...config, groups: [...config.groups, newGroup] },
      `Added "${title}" category box!`
    );
  };

  const handleSaveBoxTitle = async (boxId: string) => {
    const trimmed = editingBoxTitle.trim();
    if (!trimmed) return;
    const nextGroups = config.groups.map((g) =>
      g.id === boxId ? { ...g, title: trimmed } : g
    );
    setEditingBoxId(null);
    setEditingBoxTitle('');
    await persistConfig({ ...config, groups: nextGroups }, `Renamed box to "${trimmed}".`);
  };

  const handleToggleBoxVisible = async (boxId: string) => {
    const nextGroups = config.groups.map((g) =>
      g.id === boxId ? { ...g, isVisible: g.isVisible === false ? true : false } : g
    );
    await persistConfig({ ...config, groups: nextGroups }, 'Box visibility updated.');
  };

  const handleMoveBox = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.groups.length) return;
    const copy = [...config.groups];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await persistConfig({ ...config, groups: copy }, 'Category order updated.');
  };

  const handleDeleteBox = async (boxId: string) => {
    const removed = config.groups.find((g) => g.id === boxId);
    const nextGroups = config.groups.filter((g) => g.id !== boxId);
    setConfirmDeleteBoxId(null);
    await persistConfig(
      { ...config, groups: nextGroups },
      `Deleted "${removed?.title || 'category'}" box.`
    );
  };

  const handleAddTagsToBox = async (boxId: string) => {
    const raw = (tagInputByBox[boxId] || '').trim();
    if (!raw) return;
    const incoming = raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;

    const nextGroups = config.groups.map((g) => {
      if (g.id !== boxId) return g;
      const existingLower = new Set(g.items.map((i) => i.toLowerCase()));
      const uniqueNew = incoming.filter((t) => !existingLower.has(t.toLowerCase()));
      return { ...g, items: [...g.items, ...uniqueNew] };
    });

    setTagInputByBox((prev) => ({ ...prev, [boxId]: '' }));
    await persistConfig(
      { ...config, groups: nextGroups },
      `Added ${incoming.length > 1 ? `${incoming.length} items` : `"${incoming[0]}"`}!`
    );
  };

  const handleSaveEditedTag = async () => {
    if (!editingTag) return;
    const trimmed = editingTag.value.trim();
    if (!trimmed) return;

    const nextGroups = config.groups.map((g) => {
      if (g.id !== editingTag.boxId) return g;
      const nextItems = [...g.items];
      nextItems[editingTag.index] = trimmed;
      return { ...g, items: nextItems };
    });

    setEditingTag(null);
    await persistConfig({ ...config, groups: nextGroups }, `Updated item to "${trimmed}".`);
  };

  const handleDeleteTag = async (boxId: string, idx: number) => {
    const nextGroups = config.groups.map((g) => {
      if (g.id !== boxId) return g;
      return { ...g, items: g.items.filter((_, i) => i !== idx) };
    });
    await persistConfig({ ...config, groups: nextGroups }, 'Removed item.');
  };

  const handleResetDefaults = async () => {
    setConfirmReset(false);
    const defaults = buildDefaultEngineeringStackConfig();
    setHeadingDraft(defaults.heading);
    setSubtitleDraft(defaults.subtitle);
    setHeaderDirty(false);
    await persistConfig(defaults, 'Restored default Engineering Stack & CS Foundations.');
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
      {/* Top Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Complete Engineering Stack &amp; CS Foundations Manager
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                  config.visible
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {config.visible ? 'Visible Live' : 'Hidden'}
              </span>
              {saving && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Saving...
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Add separate category boxes (like Backend, Frontend, AI, DevOps) and add, edit, or delete technologies (like Spring Boot) inside any box.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSectionVisible}
            className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {config.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{config.visible ? 'Hide Card' : 'Show Card'}</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1.5">
              <span className="text-[11px] font-mono text-rose-300">Reset all?</span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-2 py-0.5 rounded-lg bg-rose-500 text-slate-950 text-[11px] font-bold cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddBoxForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-500/15 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add New Box</span>
          </button>
        </div>
      </div>

      {/* Inline Status Toast */}
      {statusBanner && (
        <div
          className={`px-3.5 py-2 rounded-xl text-xs font-mono flex items-center gap-2 border ${
            statusBanner.tone === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Section Title & Subtitle Editor */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
        <div className="md:col-span-6 space-y-1">
          <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
            Card Heading
          </label>
          <input
            type="text"
            value={headingDraft}
            onChange={(e) => {
              setHeadingDraft(e.target.value);
              setHeaderDirty(true);
            }}
            placeholder="Complete Engineering Stack & Computer Science Foundations"
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/60"
          />
        </div>
        <div className="md:col-span-4 space-y-1">
          <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
            Right Meta Label
          </label>
          <input
            type="text"
            value={subtitleDraft}
            onChange={(e) => {
              setSubtitleDraft(e.target.value);
              setHeaderDirty(true);
            }}
            placeholder="Chandru (Chandru M) · Core to Applied AI"
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/60"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="button"
            disabled={!headerDirty || saving}
            onClick={handleSaveHeader}
            className={`w-full py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              headerDirty
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Title</span>
          </button>
        </div>
      </div>

      {/* Add New Category Box Form */}
      {showAddBoxForm && (
        <form
          onSubmit={handleAddBox}
          className="rounded-xl bg-emerald-500/[0.06] border border-emerald-500/30 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
              Create New Category Box
            </h4>
            <button
              type="button"
              onClick={() => setShowAddBoxForm(false)}
              className="text-slate-400 hover:text-white p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">
                Box / Section Name *
              </label>
              <input
                type="text"
                required
                value={newBoxTitle}
                onChange={(e) => setNewBoxTitle(e.target.value)}
                placeholder="e.g. Backend Engineering"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div className="md:col-span-7 space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">
                Initial Skills (comma-separated, optional)
              </label>
              <input
                type="text"
                value={newBoxItems}
                onChange={(e) => setNewBoxItems(e.target.value)}
                placeholder="e.g. Spring Boot, Hibernate, JPA, Microservices, Kafka"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddBoxForm(false)}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Create Box</span>
            </button>
          </div>
        </form>
      )}

      {/* Category Boxes Grid */}
      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          <span>Loading Engineering Stack configuration...</span>
        </div>
      ) : config.groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center space-y-2">
          <p className="text-xs font-mono text-slate-400">
            No category boxes yet. Click <span className="text-emerald-400 font-semibold">Add New Box</span> to create your first stack section (e.g., Backend).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {config.groups.map((box, boxIdx) => {
            const isBoxHidden = box.isVisible === false;
            const isEditingTitle = editingBoxId === box.id;

            return (
              <div
                key={box.id}
                className={`rounded-xl border p-4 space-y-3 transition-colors ${
                  isBoxHidden
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-65'
                    : 'bg-[#0b1120] border-white/[0.08]'
                }`}
              >
                {/* Box Header Row */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
                  {isEditingTitle ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingBoxTitle}
                        onChange={(e) => setEditingBoxTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveBoxTitle(box.id);
                          } else if (e.key === 'Escape') {
                            setEditingBoxId(null);
                          }
                        }}
                        autoFocus
                        className="flex-1 bg-slate-950 border border-emerald-500/60 rounded-lg px-2.5 py-1 text-xs font-mono text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveBoxTitle(box.id)}
                        className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer"
                        title="Save title"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingBoxId(null)}
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <h4 className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-[0.08em] truncate">
                        {box.title || 'Untitled Box'}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        ({box.items.length})
                      </span>
                    </div>
                  )}

                  {!isEditingTitle && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={boxIdx === 0}
                        onClick={() => handleMoveBox(boxIdx, -1)}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                        title="Move box up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={boxIdx === config.groups.length - 1}
                        onClick={() => handleMoveBox(boxIdx, 1)}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                        title="Move box down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBoxVisible(box.id)}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                        title={isBoxHidden ? 'Show box' : 'Hide box'}
                      >
                        {isBoxHidden ? (
                          <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBoxId(box.id);
                          setEditingBoxTitle(box.title);
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-emerald-300 hover:bg-slate-800 cursor-pointer"
                        title="Edit box title"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteBoxId === box.id ? (
                        <div className="inline-flex items-center gap-1 ml-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteBox(box.id)}
                            className="px-2 py-0.5 rounded bg-rose-500 text-slate-950 text-[10px] font-bold cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBoxId(null)}
                            className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBoxId(box.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Delete box"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Skill Tags List inside Box */}
                <div className="flex flex-wrap gap-1.5 min-h-[34px]">
                  {box.items.length === 0 ? (
                    <span className="text-[11px] font-mono text-slate-500 italic">
                      No technologies added yet — type below to add (e.g. Spring Boot).
                    </span>
                  ) : (
                    box.items.map((tech, idx) => {
                      const isEditingThisTag =
                        editingTag?.boxId === box.id && editingTag?.index === idx;

                      if (isEditingThisTag) {
                        return (
                          <div
                            key={`${box.id}-edit-${idx}`}
                            className="inline-flex items-center gap-1 bg-slate-950 border border-emerald-500/60 rounded-md px-1.5 py-0.5"
                          >
                            <input
                              type="text"
                              value={editingTag.value}
                              onChange={(e) =>
                                setEditingTag({ ...editingTag, value: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveEditedTag();
                                } else if (e.key === 'Escape') {
                                  setEditingTag(null);
                                }
                              }}
                              autoFocus
                              className="w-32 bg-transparent text-[11px] font-mono text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleSaveEditedTag}
                              className="text-emerald-400 hover:text-emerald-300 cursor-pointer"
                              title="Save"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTag(null)}
                              className="text-slate-400 hover:text-white cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`${box.id}-${tech}-${idx}`}
                          className="group/tag inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-mono text-slate-200 transition-colors"
                        >
                          <span>{tech}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingTag({ boxId: box.id, index: idx, value: tech })
                            }
                            className="text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer"
                            title={`Edit ${tech}`}
                          >
                            <Edit2 className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTag(box.id, idx)}
                            className="text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                            title={`Remove ${tech}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quick-Add Tag Input Row */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={tagInputByBox[box.id] || ''}
                    onChange={(e) =>
                      setTagInputByBox((prev) => ({
                        ...prev,
                        [box.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTagsToBox(box.id);
                      }
                    }}
                    placeholder="Add skill(s) e.g. Spring Boot, Kafka..."
                    className="flex-1 bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-1.5 text-[11px] font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTagsToBox(box.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-mono font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
