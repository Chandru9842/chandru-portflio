import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, BookOpen, ExternalLink } from 'lucide-react';
import { ArticleItem } from '../data/cmsMockData';
import { SkeletonImage } from './SkeletonUI';
import {
  ArticleEntranceMotion,
  ARTICLES_SHOWCASE_STYLES,
  ArticleShowcaseStyle,
  ArticlesShowcaseConfig,
  getArticleMotionDuration,
  sanitizeArticlesShowcaseConfig,
} from '../utils/articlesAnimationConfig';

interface ArticlesShowcaseEngineProps {
  articles: ArticleItem[];
  showcaseConfig?: Partial<ArticlesShowcaseConfig> | null;
  onOpenArticleModal: (article: ArticleItem) => void;
  onSelectTag: (tag: string) => void;
  prefersReducedMotion?: boolean;
  compactPreview?: boolean;
  replaySeed?: number;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getArticleCover(art: ArticleItem): string {
  return art.coverImageUrl || (art as unknown as { coverImage?: string }).coverImage || '';
}

function formatIssueDate(raw?: string): string {
  if (!raw) return '2026';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function getEntrance(motionType: ArticleEntranceMotion, reduced: boolean) {
  if (reduced || motionType === 'none') {
    return { initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 } };
  }
  switch (motionType) {
    case 'ink-fade':
      return {
        initial: { opacity: 0.94, y: 8 },
        animate: { opacity: 1, y: 0 },
      };
    case 'curtain-wipe':
      return {
        initial: { opacity: 0.94, y: 10 },
        animate: { opacity: 1, y: 0 },
      };
    case 'reveal-up':
    default:
      return {
        initial: { opacity: 0.94, y: 12 },
        animate: { opacity: 1, y: 0 },
      };
  }
}

const ArticleCoverFrame: React.FC<{
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}> = ({ src, alt, category, className = '' }) => {
  const fallback = (
    <div
      className={`w-full h-full bg-gradient-to-br from-[#17131d] via-[#0e0c14] to-[#08070d] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
    >
      <span className="font-serif text-4xl text-amber-300/60">§</span>
      {category && (
        <span className="mt-2 text-[11px] font-mono text-slate-400">{category}</span>
      )}
    </div>
  );

  return (
    <SkeletonImage
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      containerClassName="w-full h-full"
      className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${className}`}
      fallback={fallback}
    />
  );
};

/* ============================================================================ */
/* STYLE 1: BROADSHEET MAGAZINE (Lead Cover Story + Editorial Dispatch Column)  */
/* ============================================================================ */
const EditorialBroadsheetView: React.FC<{
  articles: ArticleItem[];
  config: ArticlesShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  onOpen: (a: ArticleItem) => void;
  onSelectTag: (t: string) => void;
}> = ({ articles, config, reduced, compactPreview, onOpen, onSelectTag }) => {
  const duration = getArticleMotionDuration(config.motionSpeed);
  const entrance = getEntrance(config.entranceMotion, reduced);
  const lead = articles[0];
  const dispatches = compactPreview ? articles.slice(1, 5) : articles.slice(1);

  if (!lead) return null;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Lead Cover Story (7 cols) */}
        <motion.article
          initial={entrance.initial}
          whileInView={entrance.animate}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration, ease: EDITORIAL_EASE }}
          onClick={() => onOpen(lead)}
          className="lg:col-span-7 group cursor-pointer space-y-5"
        >
          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0c0a12]">
            <ArticleCoverFrame
              src={getArticleCover(lead)}
              alt={lead.title}
              category={lead.category}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#08070d]/85 via-transparent to-transparent" />
            <span className="absolute bottom-4 left-4 text-[11px] font-mono text-amber-300/95 bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded">
              Cover Essay · {lead.readTimeMinutes || 6} min read
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
              <span className="text-amber-400 font-medium">{lead.category || 'Engineering'}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>{formatIssueDate(lead.publishedAt)}</span>
              {lead.readingDifficulty && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300">{lead.readingDifficulty}</span>
                </>
              )}
            </div>

            <h3 className="text-2xl sm:text-3xl lg:text-[34px] font-serif font-bold text-white leading-[1.16] tracking-tight group-hover:text-amber-200 transition-colors text-balance">
              {lead.title}
            </h3>

            <p className="text-sm sm:text-[15px] text-slate-300 leading-[1.7] max-w-[62ch]">
              {lead.executiveSummary || lead.excerpt}
            </p>

            {Array.isArray(lead.tags) && lead.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {lead.tags.slice(0, 5).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTag(tag);
                    }}
                    className="text-xs font-mono text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(lead);
                }}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Full Essay</span>
              </button>

              {isSafeExternalUrl(lead.externalUrl) && (
                <a
                  href={lead.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-xs font-medium text-slate-300 hover:text-amber-300 inline-flex items-center gap-1 transition-colors"
                >
                  <span>External Publication</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </motion.article>

        {/* Right Dispatches Column (5 cols) */}
        <div className="lg:col-span-5 divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {dispatches.length > 0 ? (
            dispatches.map((art, idx) => (
              <motion.article
                key={art.id || idx}
                initial={entrance.initial}
                whileInView={entrance.animate}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration,
                  delay: reduced ? 0 : Math.min((idx + 1) * 0.08, 0.32),
                  ease: EDITORIAL_EASE,
                }}
                onClick={() => onOpen(art)}
                className="group py-5 first:pt-4 last:pb-4 flex gap-4 items-start cursor-pointer hover:bg-white/[0.02] px-2 -mx-2 rounded-xl transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-slate-400">
                    <span className="text-amber-400/90 tabular-nums">
                      {String(idx + 2).padStart(2, '0')}.
                    </span>
                    <span>{art.category || 'Systems'}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="tabular-nums">{art.readTimeMinutes || 5} min</span>
                  </div>

                  <h4 className="text-base sm:text-lg font-serif font-bold text-slate-100 group-hover:text-amber-200 leading-snug transition-colors line-clamp-2">
                    {art.title}
                  </h4>

                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {art.excerpt}
                  </p>
                </div>

                {getArticleCover(art) && (
                  <div className="w-20 h-20 sm:w-24 sm:h-20 rounded-xl overflow-hidden border border-white/[0.07] shrink-0 bg-[#0b0a12]">
                    <ArticleCoverFrame
                      src={getArticleCover(art)}
                      alt={art.title}
                      category={art.category}
                    />
                  </div>
                )}
              </motion.article>
            ))
          ) : (
            <div className="py-6 text-xs font-mono text-slate-500">
              Publish additional essays in Admin → Articles to populate the dispatch rail.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================ */
/* STYLE 2: INTERACTIVE FOLIO INDEX (Numbered Table of Contents + Abstract Card)*/
/* ============================================================================ */
const ReadingFolioIndexView: React.FC<{
  articles: ArticleItem[];
  config: ArticlesShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  onOpen: (a: ArticleItem) => void;
  onSelectTag: (t: string) => void;
}> = ({ articles, config, reduced, compactPreview, onOpen, onSelectTag }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(0, articles.length - 1));
  const activeArt = articles[safeIdx] || articles[0];
  const duration = getArticleMotionDuration(config.motionSpeed);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Left: Folio Index */}
      <div className="lg:col-span-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {articles.map((art, idx) => {
          const isActive = idx === safeIdx;
          return (
            <div
              key={art.id || idx}
              onMouseEnter={() => setActiveIdx(idx)}
              onFocus={() => setActiveIdx(idx)}
              onClick={() => onOpen(art)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen(art);
                }
              }}
              className={`group py-5 px-3 flex items-start justify-between gap-4 cursor-pointer transition-colors outline-none focus-visible:bg-white/[0.04] ${
                isActive ? 'bg-amber-400/[0.05]' : 'hover:bg-white/[0.02]'
              }`}
            >
              <div className="flex items-baseline gap-4 min-w-0">
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isActive ? 'text-amber-400 font-semibold' : 'text-slate-500'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <div className="min-w-0 space-y-1">
                  <h3
                    className={`text-lg sm:text-xl font-serif font-bold leading-snug transition-transform duration-300 ${
                      isActive
                        ? 'text-white translate-x-1'
                        : 'text-slate-300 group-hover:text-white'
                    }`}
                  >
                    {art.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                    <span className="text-amber-400/90">{art.category || 'Engineering'}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="tabular-nums">{art.readTimeMinutes || 6} min read</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span>{formatIssueDate(art.publishedAt)}</span>
                  </div>
                </div>
              </div>

              <ArrowUpRight
                className={`w-4 h-4 mt-1 shrink-0 transition-transform ${
                  isActive
                    ? 'text-amber-400 translate-x-0.5 -translate-y-0.5'
                    : 'text-slate-500 group-hover:text-white'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Right: Synchronized Monograph Abstract Preview */}
      {activeArt && (
        <div className={`lg:col-span-6 ${compactPreview ? '' : 'lg:sticky lg:top-28'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeArt.id || safeIdx}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: Math.min(duration, 0.36), ease: EDITORIAL_EASE }}
              className="rounded-2xl bg-[#0c0a13] border border-white/[0.09] overflow-hidden shadow-[0_24px_55px_rgba(0,0,0,0.55)]"
            >
              <div
                onClick={() => onOpen(activeArt)}
                className="relative aspect-[16/9] overflow-hidden cursor-pointer bg-[#08070d]"
              >
                <ArticleCoverFrame
                  src={getArticleCover(activeArt)}
                  alt={activeArt.title}
                  category={activeArt.category}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0c0a13] via-[#0c0a13]/40 to-transparent" />
              </div>

              <div className="p-6 sm:p-7 space-y-4">
                <p className="text-sm text-slate-300 leading-[1.7]">
                  {activeArt.executiveSummary || activeArt.excerpt}
                </p>

                {Array.isArray(activeArt.keyTakeaways) && activeArt.keyTakeaways.length > 0 && (
                  <ul className="space-y-1.5 pt-2 border-t border-white/[0.07]">
                    {activeArt.keyTakeaways.slice(0, 3).map((item, kIdx) => (
                      <li key={kIdx} className="text-xs text-slate-400 flex items-baseline gap-2.5">
                        <span className="font-mono text-amber-400 tabular-nums shrink-0">
                          0{kIdx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {Array.isArray(activeArt.tags) && activeArt.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {activeArt.tags.slice(0, 5).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onSelectTag(tag)}
                        className="text-xs font-mono text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpen(activeArt)}
                    className="min-h-[40px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open Monograph</span>
                  </button>

                  {isSafeExternalUrl(activeArt.externalUrl) && (
                    <a
                      href={activeArt.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>External Link</span>
                      <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 3: CINEMA COVER SPREADS (Alternating Editorial 2-Page Print Spreads)   */
/* ============================================================================ */
const CinemaCoverSpreadsView: React.FC<{
  articles: ArticleItem[];
  config: ArticlesShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  onOpen: (a: ArticleItem) => void;
  onSelectTag: (t: string) => void;
}> = ({ articles, config, reduced, compactPreview, onOpen, onSelectTag }) => {
  const duration = getArticleMotionDuration(config.motionSpeed);
  const entrance = getEntrance(config.entranceMotion, reduced);
  const list = compactPreview ? articles.slice(0, 2) : articles;

  return (
    <div className="space-y-10">
      {list.map((art, idx) => {
        const isReversed = idx % 2 === 1;
        return (
          <motion.article
            key={art.id || idx}
            initial={entrance.initial}
            whileInView={entrance.animate}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration, ease: EDITORIAL_EASE }}
            onClick={() => onOpen(art)}
            className="group grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pb-10 border-b border-white/[0.08] last:border-b-0 last:pb-0 cursor-pointer"
          >
            <div
              className={`lg:col-span-6 relative aspect-[16/10] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0b0a12] ${
                isReversed ? 'lg:order-2' : ''
              }`}
            >
              <ArticleCoverFrame
                src={getArticleCover(art)}
                alt={art.title}
                category={art.category}
              />
            </div>

            <div className={`lg:col-span-6 space-y-4 ${isReversed ? 'lg:order-1' : ''}`}>
              <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                <span className="text-amber-400 tabular-nums">
                  Issue {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>{art.category || 'Engineering'}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="tabular-nums">{art.readTimeMinutes || 6} min read</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white group-hover:text-amber-200 leading-tight transition-colors text-balance">
                {art.title}
              </h3>

              <p className="text-sm text-slate-300 leading-[1.7] line-clamp-3">
                {art.executiveSummary || art.excerpt}
              </p>

              {Array.isArray(art.tags) && art.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  {art.tags.slice(0, 4).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTag(tag);
                      }}
                      className="text-xs font-mono text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 group-hover:translate-x-1 transition-transform">
                  <span>Read Essay</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 4: LAYERED ESSAY DECK (Sticky Stacked Monograph Sheets)                */
/* ============================================================================ */
const StackedEssaysView: React.FC<{
  articles: ArticleItem[];
  config: ArticlesShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  onOpen: (a: ArticleItem) => void;
}> = ({ articles, config, reduced, compactPreview, onOpen }) => {
  const duration = getArticleMotionDuration(config.motionSpeed);
  const entrance = getEntrance(config.entranceMotion, reduced);
  const list = compactPreview ? articles.slice(0, 3) : articles;

  return (
    <div className="space-y-6 relative">
      {list.map((art, idx) => (
        <motion.article
          key={art.id || idx}
          initial={entrance.initial}
          whileInView={entrance.animate}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration, ease: EDITORIAL_EASE }}
          style={
            !compactPreview
              ? {
                  position: 'sticky',
                  top: `${96 + Math.min(idx, 4) * 18}px`,
                  zIndex: idx + 1,
                }
              : undefined
          }
          onClick={() => onOpen(art)}
          className="group rounded-2xl bg-[#0c0a13] border border-white/[0.09] hover:border-amber-400/35 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)] cursor-pointer transition-colors"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-[280px] overflow-hidden bg-[#08070d]">
              <ArticleCoverFrame
                src={getArticleCover(art)}
                alt={art.title}
                category={art.category}
              />
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                  <span className="text-amber-400 font-semibold tabular-nums">
                    § {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>{art.category || 'Engineering'}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="tabular-nums">{art.readTimeMinutes || 6} min read</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white group-hover:text-amber-200 leading-tight transition-colors text-balance">
                  {art.title}
                </h3>

                <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                  {art.executiveSummary || art.excerpt}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/[0.07] text-xs">
                <span className="text-slate-400 font-mono">
                  {art.author || 'Chandru Mohan'} · {formatIssueDate(art.publishedAt)}
                </span>
                <span className="font-semibold text-amber-400 inline-flex items-center gap-1">
                  <span>Read Monograph</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        </motion.article>
      ))}
    </div>
  );
};

/* ============================================================================ */
/* STYLE 5: MINIMALIST ARCHIVE GRID (Clean 2-Column Editorial Gallery)          */
/* ============================================================================ */
const MinimalArchiveGridView: React.FC<{
  articles: ArticleItem[];
  config: ArticlesShowcaseConfig;
  reduced: boolean;
  compactPreview: boolean;
  onOpen: (a: ArticleItem) => void;
  onSelectTag: (t: string) => void;
}> = ({ articles, config, reduced, compactPreview, onOpen, onSelectTag }) => {
  const duration = getArticleMotionDuration(config.motionSpeed);
  const entrance = getEntrance(config.entranceMotion, reduced);
  const list = compactPreview ? articles.slice(0, 4) : articles;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
      {list.map((art, idx) => (
        <motion.article
          key={art.id || idx}
          initial={entrance.initial}
          whileInView={entrance.animate}
          viewport={{ once: true, amount: 0.12 }}
          transition={{
            duration,
            delay: reduced ? 0 : Math.min((idx % 2) * 0.08, 0.2),
            ease: EDITORIAL_EASE,
          }}
          onClick={() => onOpen(art)}
          className="group rounded-2xl bg-[#0b0a12] border border-white/[0.08] hover:border-white/[0.18] hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
        >
          <div className="relative aspect-[16/9] overflow-hidden bg-[#07060c]">
            <ArticleCoverFrame
              src={getArticleCover(art)}
              alt={art.title}
              category={art.category}
            />
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-slate-400">
                <span className="text-amber-400">{art.category || 'Engineering'}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="tabular-nums">{art.readTimeMinutes || 6} min read</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>{formatIssueDate(art.publishedAt)}</span>
              </div>

              <h3 className="text-xl font-serif font-bold text-white group-hover:text-amber-200 leading-snug transition-colors text-balance">
                {art.title}
              </h3>

              <p className="text-sm text-slate-400 leading-relaxed line-clamp-2">
                {art.excerpt}
              </p>
            </div>

            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 overflow-hidden">
                {(art.tags || []).slice(0, 3).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTag(tag);
                    }}
                    className="text-[11px] font-mono text-slate-500 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
              <span className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1 shrink-0">
                <span>Read</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </motion.article>
      ))}
    </div>
  );
};

/* ============================================================================ */
/* MAIN ARTICLES SHOWCASE ORCHESTRATOR                                          */
/* ============================================================================ */
const ArticlesShowcaseEngine: React.FC<ArticlesShowcaseEngineProps> = ({
  articles,
  showcaseConfig,
  onOpenArticleModal,
  onSelectTag,
  prefersReducedMotion = false,
  compactPreview = false,
  replaySeed = 0,
}) => {
  const sanitized = useMemo(
    () => sanitizeArticlesShowcaseConfig(showcaseConfig),
    [showcaseConfig]
  );

  const [selectedStyle, setSelectedStyle] = useState<ArticleShowcaseStyle>(
    sanitized.activeStyle
  );

  useEffect(() => {
    setSelectedStyle(sanitized.activeStyle);
  }, [sanitized.activeStyle]);

  const activeStyle: ArticleShowcaseStyle =
    !compactPreview && sanitized.allowVisitorStyleSwitch
      ? selectedStyle
      : sanitized.activeStyle;

  if (!articles.length) return null;

  return (
    <div className="space-y-6">
      {!compactPreview && sanitized.allowVisitorStyleSwitch && (
        <div
          role="tablist"
          aria-label="Articles reading layout"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] overflow-x-auto max-w-full"
        >
          {ARTICLES_SHOWCASE_STYLES.map((style) => {
            const isActive = activeStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedStyle(style.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {style.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      <div key={`${activeStyle}-${sanitized.entranceMotion}-${sanitized.motionSpeed}-${replaySeed}`}>
        {activeStyle === 'editorial-broadsheet' && (
          <EditorialBroadsheetView
            articles={articles}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            onOpen={onOpenArticleModal}
            onSelectTag={onSelectTag}
          />
        )}
        {activeStyle === 'reading-folio' && (
          <ReadingFolioIndexView
            articles={articles}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            onOpen={onOpenArticleModal}
            onSelectTag={onSelectTag}
          />
        )}
        {activeStyle === 'cover-spreads' && (
          <CinemaCoverSpreadsView
            articles={articles}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            onOpen={onOpenArticleModal}
            onSelectTag={onSelectTag}
          />
        )}
        {activeStyle === 'stacked-essays' && (
          <StackedEssaysView
            articles={articles}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            onOpen={onOpenArticleModal}
          />
        )}
        {activeStyle === 'minimal-archive' && (
          <MinimalArchiveGridView
            articles={articles}
            config={sanitized}
            reduced={prefersReducedMotion}
            compactPreview={compactPreview}
            onOpen={onOpenArticleModal}
            onSelectTag={onSelectTag}
          />
        )}
      </div>
    </div>
  );
};

export default ArticlesShowcaseEngine;
