import React from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  FileText,
  Link2,
  Paperclip,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ExperienceAttachment,
  ExperienceAttachmentType,
} from '../../data/cmsMockData';
import { getAttachmentPreviewMeta } from '../ExperienceAttachmentLightbox';
import { optimizeHighResImageFile } from '../../utils/highResImageUpload';

export const EXPERIENCE_ATTACHMENT_TYPES: ExperienceAttachmentType[] = [
  'Offer Letter',
  'Internship Certificate',
  'Experience Letter',
  'Certificate',
  'Project Link',
];

export const EXPERIENCE_EMPLOYMENT_TYPES = [
  'Full-time',
  'Internship',
  'Part-time',
  'Contract',
  'Freelance',
  'Apprenticeship',
  'Self-employed',
] as const;

export const EXPERIENCE_LOCATION_TYPES = ['On-site', 'Hybrid', 'Remote'] as const;

interface ExperienceAttachmentsEditorProps {
  attachments: ExperienceAttachment[];
  onChange: (next: ExperienceAttachment[]) => void;
}

function getTypeIcon(type: ExperienceAttachmentType) {
  switch (type) {
    case 'Offer Letter':
      return FileCheck2;
    case 'Internship Certificate':
    case 'Certificate':
      return Award;
    case 'Experience Letter':
      return FileText;
    case 'Project Link':
    default:
      return Link2;
  }
}

export default function ExperienceAttachmentsEditor({
  attachments,
  onChange,
}: ExperienceAttachmentsEditorProps) {
  const handleAddAttachment = () => {
    const newItem: ExperienceAttachment = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'Offer Letter',
      title: '',
      subtitle: '',
      url: '',
      thumbnailUrl: '',
    };
    onChange([...attachments, newItem]);
  };

  const handleUpdateField = (
    index: number,
    field: keyof ExperienceAttachment,
    value: string
  ) => {
    const next = attachments.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(attachments.filter((_, idx) => idx !== index));
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= attachments.length) return;
    const copy = [...attachments];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const [uploadStats, setUploadStats] = React.useState<Record<number, string>>({});

  const handleHighResImageUpload = async (
    index: number,
    targetField: 'url' | 'thumbnailUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    try {
      const optimized = await optimizeHighResImageFile(file, {
        maxLongestSide: 1600,
        quality: 0.88,
        maxBytes: 440 * 1024,
      });

      const next = attachments.map((item, idx) => {
        if (idx !== index) return item;
        if (targetField === 'url') {
          return {
            ...item,
            url: optimized.dataUrl,
            // Also keep thumbnail in sync if blank so card preview renders cleanly
            thumbnailUrl: item.thumbnailUrl || optimized.dataUrl,
          };
        }
        return {
          ...item,
          thumbnailUrl: optimized.dataUrl,
          // If no document URL is set yet, link the crisp uploaded image as the main document too
          url: item.url || optimized.dataUrl,
        };
      });
      onChange(next);

      const dims = optimized.width && optimized.height ? `${optimized.width}×${optimized.height}px · ` : '';
      setUploadStats((prev) => ({
        ...prev,
        [index]: `${dims}${optimized.compressedKb} KB (${optimized.format.toUpperCase()})`,
      }));
    } catch (err) {
      console.error('High-resolution attachment upload failed:', err);
    }
  };

  return (
    <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-400">
            <Paperclip className="w-3.5 h-3.5" />
            <span>LinkedIn Media &amp; Credential Attachments ({attachments.length})</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Attach Offer Letters, Internship/Completion Certificates, Experience Letters, or Project Links (Google Drive PDF links embed directly in the preview modal).
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddAttachment}
          className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-mono font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Offer Letter / Certificate / Media</span>
        </button>
      </div>

      {attachments.length === 0 ? (
        <div className="py-5 px-4 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
          No attachments added yet. Click &ldquo;Add Offer Letter / Certificate / Media&rdquo; to showcase verified documents beneath this role.
        </div>
      ) : (
        <div className="space-y-3">
          {attachments.map((att, idx) => {
            const Icon = getTypeIcon(att.type);
            const meta = getAttachmentPreviewMeta(att.url);
            return (
              <div
                key={att.id || idx}
                className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                  <div className="flex items-center gap-2 text-xs font-mono font-semibold text-slate-200 min-w-0">
                    <Icon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">
                      #{idx + 1} · {att.title.trim() || att.type}
                    </span>
                    {att.url.trim() && (
                      <span className="text-[10px] font-mono text-sky-300 shrink-0">
                        {meta.kind === 'gdrive'
                          ? '· Drive PDF Embed'
                          : meta.kind === 'pdf'
                          ? '· Direct PDF'
                          : meta.kind === 'image'
                          ? '· Image Preview'
                          : '· External Link'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="Move Up"
                      className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === attachments.length - 1}
                      title="Move Down"
                      className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      title="Remove Attachment"
                      className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase text-slate-400">
                      Attachment Type
                    </label>
                    <select
                      value={att.type}
                      onChange={(e) =>
                        handleUpdateField(idx, 'type', e.target.value as ExperienceAttachmentType)
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/50"
                    >
                      {EXPERIENCE_ATTACHMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase text-slate-400">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={att.title}
                      onChange={(e) => handleUpdateField(idx, 'title', e.target.value)}
                      placeholder="e.g., Internship Offer Letter"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase text-slate-400">
                      Subtitle / Issuer Note
                    </label>
                    <input
                      type="text"
                      value={att.subtitle || ''}
                      onChange={(e) => handleUpdateField(idx, 'subtitle', e.target.value)}
                      placeholder="e.g., Issued Jun 2025 · Verified PDF"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[10px] font-mono uppercase text-slate-400">
                        Document / High-Res Image / Drive URL *
                      </label>
                      {uploadStats[idx] && (
                        <span className="text-[10px] font-mono text-emerald-400">
                          {uploadStats[idx]}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={att.url}
                        onChange={(e) => handleUpdateField(idx, 'url', e.target.value)}
                        placeholder="Paste Google Drive, Cloudinary, GitHub raw, or PDF/Image URL (zero compression)"
                        className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500/50"
                      />
                      <label
                        title="Upload High-Res Certificate / Document Image (up to 1600px WebP/JPEG 0.88)"
                        className="px-2.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-mono font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">HD Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            handleHighResImageUpload(idx, 'url', e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Paste a direct Google Drive / Cloudinary / GitHub raw URL for zero compression, or upload an HD image (preserved up to 1600px at 0.88 WebP/JPEG).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase text-slate-400">
                      Optional Preview Thumbnail URL
                    </label>
                    <div className="flex items-center gap-2">
                      {att.thumbnailUrl ? (
                        <img
                          src={att.thumbnailUrl}
                          alt="Thumb preview"
                          className="w-12 h-9 rounded object-contain bg-slate-50 p-0.5 border border-slate-700 shrink-0"
                        />
                      ) : null}
                      <input
                        type="text"
                        value={att.thumbnailUrl || ''}
                        onChange={(e) => handleUpdateField(idx, 'thumbnailUrl', e.target.value)}
                        placeholder="Direct high-res image URL or upload crisp preview"
                        className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/50"
                      />
                      <label
                        title="Upload High-Res Preview Image (up to 1600px)"
                        className="px-2.5 py-2 rounded-lg bg-slate-950 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-500/35 text-slate-300 hover:text-emerald-300 text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            handleHighResImageUpload(idx, 'thumbnailUrl', e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
