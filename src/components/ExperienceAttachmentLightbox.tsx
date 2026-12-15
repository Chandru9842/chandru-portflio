import React, { useEffect, useState } from 'react';
import {
  Award,
  ExternalLink,
  FileCheck2,
  FileText,
  Link2,
  Maximize2,
  X,
} from 'lucide-react';
import {
  ExperienceAttachment,
  ExperienceAttachmentType,
} from '../data/cmsMockData';

export interface ActiveAttachmentPreview {
  attachment: ExperienceAttachment;
  company: string;
  role: string;
}

export function isSafeAttachmentUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:application/pdf')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getAttachmentPreviewMeta(url?: string): {
  kind: 'gdrive' | 'pdf' | 'image' | 'iframe' | 'external';
  embedUrl: string;
  hostLabel: string;
} {
  const raw = (url || '').trim();
  if (!raw) {
    return { kind: 'external', embedUrl: '', hostLabel: '' };
  }

  if (raw.startsWith('data:image/')) {
    return { kind: 'image', embedUrl: raw, hostLabel: 'Embedded Image' };
  }
  if (raw.startsWith('data:application/pdf')) {
    return { kind: 'pdf', embedUrl: raw, hostLabel: 'PDF Document' };
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    // Google Drive file links -> /preview embed
    if (host.includes('drive.google.com')) {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = parsed.searchParams.get('id');
      const fileId = fileMatch?.[1] || idParam;
      if (fileId) {
        return {
          kind: 'gdrive',
          embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`,
          hostLabel: 'Google Drive',
        };
      }
    }

    // Google Docs / Slides / Sheets -> /preview embed
    if (host.includes('docs.google.com')) {
      const docMatch = parsed.pathname.match(/\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
      if (docMatch) {
        return {
          kind: 'iframe',
          embedUrl: `https://docs.google.com/${docMatch[1]}/d/${encodeURIComponent(docMatch[2])}/preview`,
          hostLabel: 'Google Docs',
        };
      }
    }

    if (/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(pathLower)) {
      return { kind: 'image', embedUrl: raw, hostLabel: host.replace(/^www\./, '') };
    }

    if (pathLower.endsWith('.pdf') || raw.toLowerCase().includes('.pdf?')) {
      return { kind: 'pdf', embedUrl: raw, hostLabel: host.replace(/^www\./, '') };
    }

    return { kind: 'external', embedUrl: raw, hostLabel: host.replace(/^www\./, '') };
  } catch {
    return { kind: 'external', embedUrl: raw, hostLabel: '' };
  }
}

function getAttachmentBadgeStyle(type: ExperienceAttachmentType | string) {
  switch (type) {
    case 'Offer Letter':
      return {
        Icon: FileCheck2,
        code: 'OFFER',
        accent: 'text-emerald-300',
        bg: 'bg-emerald-500/[0.09] border-emerald-400/20',
      };
    case 'Internship Certificate':
    case 'Certificate':
      return {
        Icon: Award,
        code: 'CERT',
        accent: 'text-sky-300',
        bg: 'bg-sky-500/[0.09] border-sky-400/20',
      };
    case 'Experience Letter':
      return {
        Icon: FileText,
        code: 'LETTER',
        accent: 'text-amber-300',
        bg: 'bg-amber-500/[0.09] border-amber-400/20',
      };
    case 'Project Link':
    default:
      return {
        Icon: Link2,
        code: 'LINK',
        accent: 'text-violet-300',
        bg: 'bg-violet-500/[0.09] border-violet-400/20',
      };
  }
}

const AttachmentThumb: React.FC<{ attachment: ExperienceAttachment }> = ({ attachment }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = getAttachmentPreviewMeta(attachment.url);
  const directImageSrc =
    (attachment.thumbnailUrl || '').trim() ||
    (meta.kind === 'image' ? attachment.url : '');

  useEffect(() => {
    setImgFailed(false);
  }, [directImageSrc]);

  const style = getAttachmentBadgeStyle(attachment.type);
  const Icon = style.Icon;

  if (directImageSrc && !imgFailed) {
    return (
      <div
        data-exp-thumb-frame="true"
        className="w-[100px] h-[64px] rounded-lg overflow-hidden bg-slate-50 border border-slate-200/80 p-1 shrink-0 relative flex items-center justify-center"
      >
        <img
          src={directImageSrc}
          alt={attachment.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-[100px] h-[62px] rounded-lg border shrink-0 flex flex-col items-center justify-center gap-1 select-none transition-colors ${style.bg}`}
    >
      <Icon className={`w-4 h-4 ${style.accent}`} />
      <span className={`text-[9px] font-mono font-semibold tracking-wider ${style.accent}`}>
        {meta.kind === 'pdf' || meta.kind === 'gdrive' ? 'PDF' : style.code}
      </span>
    </div>
  );
};

export const ExperienceAttachmentRow: React.FC<{
  attachments?: ExperienceAttachment[];
  company: string;
  role: string;
  onSelect: (preview: ActiveAttachmentPreview) => void;
}> = ({ attachments, company, role, onSelect }) => {
  const valid = (Array.isArray(attachments) ? attachments : []).filter(
    (att) => att && (att.title || att.url)
  );
  if (valid.length === 0) return null;

  return (
    <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {valid.map((att, idx) => (
        <button
          key={att.id || `att-${idx}`}
          type="button"
          onClick={() => onSelect({ attachment: att, company, role })}
          className="group flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.055] border border-white/[0.08] hover:border-white/[0.18] text-left transition-all cursor-pointer min-h-[76px]"
        >
          <AttachmentThumb attachment={att} />

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-emerald-400/90 truncate">
                {att.type || 'Certificate'}
              </span>
              <Maximize2 className="w-3 h-3 text-slate-500 group-hover:text-slate-200 shrink-0 transition-colors" />
            </div>
            <p className="text-[13px] font-semibold text-white group-hover:text-emerald-200 leading-snug line-clamp-1 transition-colors">
              {att.title || 'Attached Document'}
            </p>
            {att.subtitle && (
              <p className="text-xs text-slate-400 leading-snug line-clamp-1">
                {att.subtitle}
              </p>
            )}
          </div>
        </button>
      ))}
    </div>
  );
};

export const ExperienceAttachmentLightbox: React.FC<{
  active: ActiveAttachmentPreview | null;
  onClose: () => void;
}> = ({ active, onClose }) => {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [active?.attachment.url, active?.attachment.thumbnailUrl]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onClose]);

  if (!active) return null;

  const { attachment, company, role } = active;
  const safeUrl = isSafeAttachmentUrl(attachment.url) ? attachment.url.trim() : '';
  const meta = getAttachmentPreviewMeta(safeUrl);
  const style = getAttachmentBadgeStyle(attachment.type);
  const Icon = style.Icon;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={attachment.title || 'Experience Attachment Preview'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[#090f1d] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
              <span className="text-emerald-400 font-medium">{attachment.type}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{company}</span>
              {role && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate text-slate-300">{role}</span>
                </>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white leading-snug truncate">
              {attachment.title}
            </h3>
            {attachment.subtitle && (
              <p className="text-xs text-slate-400 truncate">{attachment.subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open in New Tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 min-h-0 overflow-auto bg-[#060a14] flex flex-col items-center justify-center p-4 sm:p-5">
          {(meta.kind === 'gdrive' || meta.kind === 'iframe' || meta.kind === 'pdf') && safeUrl ? (
            <div className="w-full space-y-3">
              <div className="w-full h-[64vh] sm:h-[70vh] rounded-xl overflow-hidden border border-white/[0.1] bg-slate-950">
                <iframe
                  src={meta.embedUrl}
                  title={attachment.title || 'Document Preview'}
                  className="w-full h-full border-0"
                  allow="autoplay"
                />
              </div>
              <p className="text-xs text-slate-400 text-center">
                If the preview does not render due to browser or Drive sharing settings, use{' '}
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 underline"
                >
                  Open in New Tab
                </a>
                .
              </p>
            </div>
          ) : meta.kind === 'image' && safeUrl && !imageError ? (
            <div
              data-exp-doc-stage="true"
              className="max-w-4xl w-full max-h-[82vh] flex items-center justify-center bg-slate-900 rounded-xl p-3 border border-white/[0.08]"
            >
              <img
                src={safeUrl}
                alt={attachment.title}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-auto h-auto max-w-full max-h-[75vh] object-contain rounded-lg"
              />
            </div>
          ) : attachment.thumbnailUrl && !imageError ? (
            <div className="max-w-4xl w-full flex flex-col items-center justify-center gap-3">
              <div
                data-exp-doc-stage="true"
                className="max-w-4xl w-full max-h-[82vh] flex items-center justify-center bg-slate-900 rounded-xl p-3 border border-white/[0.08]"
              >
                <img
                  src={attachment.thumbnailUrl}
                  alt={attachment.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-auto h-auto max-w-full max-h-[70vh] object-contain rounded-lg"
                />
              </div>
              {safeUrl && (
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400">
                  {meta.hostLabel && (
                    <span className="font-mono text-slate-500">{meta.hostLabel}</span>
                  )}
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors"
                  >
                    <span>Open Original Document</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-lg w-full py-8 px-6 rounded-2xl bg-[#0b1222] border border-white/[0.09] text-center space-y-4">
              <div
                className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center ${style.bg}`}
              >
                <Icon className={`w-7 h-7 ${style.accent}`} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">{attachment.title}</p>
                {attachment.subtitle && (
                  <p className="text-xs text-slate-400">{attachment.subtitle}</p>
                )}
                {meta.hostLabel && (
                  <p className="text-xs font-mono text-slate-500 pt-1">{meta.hostLabel}</p>
                )}
              </div>
              {safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors"
                >
                  <span>Open Document in New Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <p className="text-xs text-slate-400">
                  No external link has been attached to this item yet.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
