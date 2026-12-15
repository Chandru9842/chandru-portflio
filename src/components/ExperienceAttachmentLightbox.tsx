import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  ExternalLink,
  FileCheck2,
  FileText,
  Link2,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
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
    return { kind: 'image', embedUrl: raw, hostLabel: 'High-Res Image' };
  }
  if (raw.startsWith('data:application/pdf')) {
    return { kind: 'pdf', embedUrl: raw, hostLabel: 'PDF Document' };
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    // Direct Google User Content / Drive image links -> crisp native <img> preview
    if (
      host.includes('lh3.googleusercontent.com') ||
      (host.includes('drive.google.com') && pathLower === '/uc' && parsed.searchParams.get('id'))
    ) {
      return { kind: 'image', embedUrl: raw, hostLabel: 'Google Drive Image' };
    }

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

    // Cloudinary image delivery URLs or direct image extensions (including GitHub raw)
    if (
      /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(pathLower) ||
      (host.includes('res.cloudinary.com') && pathLower.includes('/image/upload/')) ||
      (host.includes('raw.githubusercontent.com') && /\.(png|jpe?g|webp|gif|svg|avif)/i.test(pathLower))
    ) {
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

function dataUrlToBlobUrl(dataUrl: string): string | null {
  if (!dataUrl.startsWith('data:')) return null;
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(5, commaIdx);
    const mime = header.split(';')[0] || 'image/webp';
    const isBase64 = header.includes(';base64');
    const body = dataUrl.slice(commaIdx + 1);
    const byteString = isBase64 ? atob(body) : decodeURIComponent(body);
    const bytes = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      bytes[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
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
          className="w-full h-full object-contain [image-rendering:auto] transition-transform duration-200 group-hover:scale-[1.03]"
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
    (att) => att && (att.title || att.url || att.thumbnailUrl)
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
  const [zoom, setZoom] = useState<number>(1);
  const [blobOpenUrl, setBlobOpenUrl] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const safeUrl = active && isSafeAttachmentUrl(active.attachment.url)
    ? active.attachment.url.trim()
    : '';
  const safeThumbUrl = active && isSafeAttachmentUrl(active.attachment.thumbnailUrl)
    ? active.attachment.thumbnailUrl!.trim()
    : '';
  const meta = useMemo(() => getAttachmentPreviewMeta(safeUrl), [safeUrl]);

  const displayedImageSrc =
    meta.kind === 'image' && safeUrl
      ? safeUrl
      : meta.kind !== 'gdrive' && meta.kind !== 'iframe' && meta.kind !== 'pdf' && safeThumbUrl
      ? safeThumbUrl
      : '';

  useEffect(() => {
    setImageError(false);
    setZoom(1);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      scrollContainerRef.current.scrollLeft = 0;
    }
  }, [active?.attachment.url, active?.attachment.thumbnailUrl]);

  // Lock background page scroll while modal is open so mouse-wheel & touch always scroll the lightbox
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [active]);

  // Create a clean native Blob URL for data:image/* links so "Open Full Size" opens in a new tab reliably
  useEffect(() => {
    const targetSrc = displayedImageSrc || safeUrl;
    if (targetSrc && targetSrc.startsWith('data:')) {
      const created = dataUrlToBlobUrl(targetSrc);
      setBlobOpenUrl(created);
      return () => {
        if (created) URL.revokeObjectURL(created);
      };
    }
    setBlobOpenUrl(null);
    return undefined;
  }, [displayedImageSrc, safeUrl]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (displayedImageSrc && (e.key === '+' || e.key === '=')) {
        setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
      }
      if (displayedImageSrc && e.key === '-') {
        setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
      }
      if (displayedImageSrc && e.key === '0') {
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onClose, displayedImageSrc]);

  if (!active || typeof document === 'undefined') return null;

  const { attachment, company, role } = active;
  const style = getAttachmentBadgeStyle(attachment.type);
  const Icon = style.Icon;
  const isImagePreview = Boolean(displayedImageSrc && !imageError);
  const fullSizeHref =
    safeUrl && !safeUrl.startsWith('data:')
      ? safeUrl
      : blobOpenUrl || (displayedImageSrc && !displayedImageSrc.startsWith('data:') ? displayedImageSrc : '');

  const handleZoomIn = () => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
  const handleZoomToggle = () => setZoom((z) => (z > 1 ? 1 : 1.5));

  return createPortal(
    <div className="portfolio-root contents">
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/90 backdrop-blur-md overscroll-contain"
        role="dialog"
        aria-modal="true"
        aria-label={attachment.title || 'Experience Attachment Preview'}
        onClick={onClose}
      >
      <div
        className="w-full max-w-6xl h-[90dvh] max-h-[90dvh] rounded-2xl bg-[#090f1d] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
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

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {isImagePreview && (
              <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-xl bg-white/[0.05] border border-white/[0.1]">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 1}
                  title="Zoom Out"
                  aria-label="Zoom Out"
                  className="w-8 h-8 rounded-lg hover:bg-white/[0.1] text-slate-300 hover:text-white disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="min-w-[44px] text-center text-[11px] font-mono font-semibold text-slate-200 select-none">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= 2.5}
                  title="Zoom In"
                  aria-label="Zoom In"
                  className="w-8 h-8 rounded-lg hover:bg-white/[0.1] text-slate-300 hover:text-white disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {zoom > 1 && (
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    title="Reset Zoom"
                    aria-label="Reset Zoom"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.1] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {fullSizeHref && (
              <a
                href={fullSizeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{isImagePreview ? 'Open Full Size' : 'Open in New Tab'}</span>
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

        {/* Viewer Body — Full available modal area with unobstructed up/down & horizontal scrolling */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-auto overscroll-contain touch-pan-x touch-pan-y bg-[#060a14] p-3 sm:p-5"
        >
          {(meta.kind === 'gdrive' || meta.kind === 'iframe' || meta.kind === 'pdf') && safeUrl ? (
            <div className="w-full min-h-full flex flex-col gap-3">
              <div className="w-full flex-1 min-h-[65dvh] rounded-xl overflow-hidden border border-white/[0.1] bg-slate-950">
                <iframe
                  src={meta.embedUrl}
                  title={attachment.title || 'Document Preview'}
                  className="w-full h-full min-h-[65dvh] border-0"
                  allow="autoplay"
                />
              </div>
              <p className="text-xs text-slate-400 text-center shrink-0">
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
          ) : isImagePreview ? (
            <div
              className={
                zoom > 1
                  ? 'inline-block min-w-full text-center'
                  : 'min-h-full w-full flex flex-col items-center justify-center gap-3'
              }
            >
              <img
                src={displayedImageSrc}
                alt={attachment.title}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                onClick={handleZoomToggle}
                title={zoom > 1 ? 'Click to fit modal' : 'Click to zoom in for sharp detail'}
                style={
                  zoom > 1
                    ? { width: `${Math.round(zoom * 100)}%`, maxWidth: 'none' }
                    : undefined
                }
                className={
                  zoom > 1
                    ? 'inline-block h-auto object-contain rounded-lg [image-rendering:auto] cursor-zoom-out transition-all duration-200 shadow-2xl'
                    : 'w-full max-h-[calc(90dvh-130px)] object-contain rounded-lg [image-rendering:auto] cursor-zoom-in transition-all duration-200 shadow-2xl'
                }
              />

              {safeUrl && meta.kind !== 'image' && (
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 pt-2">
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
            <div className="min-h-full w-full flex items-center justify-center">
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
            </div>
          )}
        </div>
      </div>
      </div>
    </div>,
    document.body
  );
};
