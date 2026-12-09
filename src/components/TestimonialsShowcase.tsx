import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Linkedin,
  Quote,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { TestimonialItem } from '../data/cmsMockData';
import {
  TESTIMONIALS_LAYOUTS,
  TestimonialsLayoutStyle,
} from '../utils/sectionLayoutsConfig';

interface TestimonialsShowcaseProps {
  testimonials: TestimonialItem[];
  sectionCopy?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
  };
  defaultLayout?: TestimonialsLayoutStyle;
  allowVisitorLayoutSwitch?: boolean;
  prefersReduced?: boolean;
  isSectionActive?: boolean;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function normalizeTestimonial(t: TestimonialItem) {
  const authorName = t.name || (t as any).authorName || 'Verified Engineering Peer';
  const authorRole = t.role || (t as any).authorTitle || 'Technical Director';
  const authorCompany = t.company || (t as any).authorCompany || '';
  const avatarUrl = t.avatarUrl || (t as any).authorAvatarUrl || '';
  const content = t.testimonialText || (t as any).content || '';
  const rating = t.rating || 5;
  const dateVal = t.createdAt || (t as any).date || '2026-01-01';
  const formattedDate = (() => {
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return dateVal;
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  })();
  return {
    authorName,
    authorRole,
    authorCompany,
    avatarUrl,
    content,
    rating,
    formattedDate,
    initialLetter: authorName.charAt(0).toUpperCase(),
    relationship: t.relationship || '',
    linkedInUrl: t.linkedInUrl || '',
  };
}

export default function TestimonialsShowcase({
  testimonials,
  sectionCopy,
  defaultLayout = 'spotlight-stage',
  allowVisitorLayoutSwitch = true,
  prefersReduced = false,
  isSectionActive = true,
}: TestimonialsShowcaseProps) {
  const [selectedLayout, setSelectedLayout] = useState<TestimonialsLayoutStyle>(defaultLayout);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(true);

  useEffect(() => {
    setSelectedLayout(defaultLayout);
  }, [defaultLayout]);

  const activeLayout: TestimonialsLayoutStyle = allowVisitorLayoutSwitch
    ? selectedLayout
    : defaultLayout;

  useEffect(() => {
    if (activeIndex >= testimonials.length) {
      setActiveIndex(0);
    }
  }, [testimonials.length, activeIndex]);

  useEffect(() => {
    if (
      activeLayout !== 'spotlight-stage' ||
      !isAutoplay ||
      testimonials.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [activeLayout, isAutoplay, testimonials.length]);

  if (!testimonials.length) return null;

  return (
    <div className="space-y-8">
      {/* Section Masthead + Layout Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.08] pb-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span className="text-emerald-400 font-semibold">
              {sectionCopy?.badge || 'Endorsements & Recommendations'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {testimonials.length}{' '}
              {testimonials.length === 1 ? 'Endorsement' : 'Endorsements'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
            {sectionCopy?.heading || 'Client & Peer Testimonials'}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
            {sectionCopy?.subtitle ||
              'Verified feedback and recommendations from Engineering Directors, Technical Leads, and enterprise stakeholders.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {allowVisitorLayoutSwitch && (
            <div
              role="tablist"
              aria-label="Testimonials layout"
              className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/[0.08] overflow-x-auto max-w-full"
            >
              {TESTIMONIALS_LAYOUTS.map((opt) => {
                const isActive = activeLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedLayout(opt.id)}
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

          {activeLayout === 'spotlight-stage' && testimonials.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1))
                }
                className="p-2 rounded-xl border border-white/[0.08] bg-slate-900/80 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
                aria-label="Previous Testimonial"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % testimonials.length)}
                className="p-2 rounded-xl border border-white/[0.08] bg-slate-900/80 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
                aria-label="Next Testimonial"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsAutoplay((prev) => !prev)}
                className={`px-3 py-2 rounded-xl border text-[11px] font-mono font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isAutoplay
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/[0.08] bg-slate-900/80 text-slate-400'
                }`}
              >
                {isAutoplay ? 'Autoplay On' : 'Autoplay Off'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* LAYOUT 1: SPOTLIGHT STAGE (Focused Carousel Showcase) */}
      {activeLayout === 'spotlight-stage' && (
        <div className="relative overflow-hidden">
          <AnimatePresence mode="wait">
            {(() => {
              const raw = testimonials[activeIndex] || testimonials[0];
              const item = normalizeTestimonial(raw);
              return (
                <motion.div
                  key={raw.id || `spot-${activeIndex}`}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
                  transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                  className="rounded-3xl border border-white/[0.1] p-6 sm:p-8 lg:p-10 bg-[#090e1a] relative"
                >
                  <Quote className="w-12 h-12 sm:w-16 sm:h-16 text-emerald-500/10 absolute top-6 right-6 pointer-events-none" />

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-4 flex flex-col items-center sm:items-start text-center sm:text-left space-y-4 border-b lg:border-b-0 lg:border-r border-white/[0.08] pb-6 lg:pb-0 lg:pr-8">
                      <div className="relative">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border border-white/[0.12] bg-slate-950">
                          {item.avatarUrl ? (
                            <img
                              src={item.avatarUrl}
                              alt={item.authorName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-2xl text-emerald-400 bg-emerald-500/10">
                              {item.initialLetter}
                            </div>
                          )}
                        </div>
                        {item.linkedInUrl && (
                          <div
                            className="absolute -bottom-2 -right-2 bg-[#0A66C2] text-white p-1.5 rounded-lg"
                            title="Verified LinkedIn Recommendation"
                          >
                            <Linkedin className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 justify-center sm:justify-start">
                          <h3 className="text-lg font-bold text-white">{item.authorName}</h3>
                          {item.linkedInUrl && (
                            <a
                              href={item.linkedInUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-400 hover:text-emerald-400 transition-colors"
                              aria-label="View LinkedIn Profile"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-emerald-400">{item.authorRole}</p>
                        {item.authorCompany && (
                          <p className="text-xs font-mono text-slate-400">{item.authorCompany}</p>
                        )}
                        {item.relationship && (
                          <p className="text-[11px] font-mono text-slate-400 pt-1">
                            {item.relationship}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-8 space-y-5">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              idx < item.rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                        <span className="text-xs font-mono text-slate-400 ml-2 tabular-nums">
                          {item.rating}.0 / 5.0
                        </span>
                      </div>

                      <blockquote className="text-base sm:text-lg text-slate-200 leading-relaxed">
                        &ldquo;{item.content}&rdquo;
                      </blockquote>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 pt-3 border-t border-white/[0.06]">
                        <span>{item.formattedDate}</span>
                        <span className="text-emerald-400 inline-flex items-center gap-1 font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified Recommendation
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>

          {testimonials.length > 1 && (
            <div className="flex items-center justify-center gap-2 mt-5">
              {testimonials.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`w-6 h-2 rounded-full cursor-pointer transition-[transform,background-color] duration-300 ${
                    activeIndex === idx
                      ? 'bg-emerald-400 scale-x-100'
                      : 'bg-slate-700 hover:bg-slate-500 scale-x-40'
                  }`}
                  aria-label={`Go to testimonial ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* LAYOUT 2: EDITORIAL QUOTES (2-Column Magazine Pull-Quote Spread) */}
      {activeLayout === 'editorial-quotes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
          {testimonials.map((raw, idx) => {
            const item = normalizeTestimonial(raw);
            return (
              <article
                key={raw.id || `ed-${idx}`}
                className="bg-[#070b14] p-7 sm:p-9 flex flex-col justify-between gap-7"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span className="tabular-nums">{String(idx + 1).padStart(2, '0')} · {item.formattedDate}</span>
                    <span className="text-amber-300 tabular-nums">{item.rating}.0 ★</span>
                  </div>
                  <blockquote className="text-base sm:text-lg text-slate-100 leading-relaxed font-normal">
                    &ldquo;{item.content}&rdquo;
                  </blockquote>
                </div>

                <div className="pt-5 border-t border-white/[0.07] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/[0.1] bg-slate-950 shrink-0">
                      {item.avatarUrl ? (
                        <img src={item.avatarUrl} alt={item.authorName} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-sm text-emerald-400">
                          {item.initialLetter}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{item.authorName}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {item.authorRole}{item.authorCompany ? ` · ${item.authorCompany}` : ''}
                      </div>
                    </div>
                  </div>
                  {item.linkedInUrl && (
                    <a
                      href={item.linkedInUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-emerald-300 transition-colors shrink-0"
                      aria-label={`View ${item.authorName} on LinkedIn`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* LAYOUT 3: ENDORSEMENT GRID (3-Column Balanced Cards) */}
      {activeLayout === 'card-grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {testimonials.map((raw, idx) => {
            const item = normalizeTestimonial(raw);
            return (
              <article
                key={raw.id || `grid-${idx}`}
                className="rounded-2xl bg-[#090e1a] border border-white/[0.08] hover:border-white/[0.2] p-6 flex flex-col justify-between gap-5 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < item.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">{item.formattedDate}</span>
                  </div>

                  <blockquote className="text-sm text-slate-300 leading-relaxed">
                    &ldquo;{item.content}&rdquo;
                  </blockquote>
                </div>

                <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/[0.1] bg-slate-950 shrink-0">
                      {item.avatarUrl ? (
                        <img src={item.avatarUrl} alt={item.authorName} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-sm text-emerald-400">
                          {item.initialLetter}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{item.authorName}</div>
                      <div className="text-xs text-emerald-400/90 truncate">{item.authorRole}</div>
                      {item.authorCompany && (
                        <div className="text-[11px] font-mono text-slate-400 truncate">{item.authorCompany}</div>
                      )}
                    </div>
                  </div>
                  {item.linkedInUrl && (
                    <a
                      href={item.linkedInUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-emerald-300 shrink-0"
                      aria-label={`View ${item.authorName} on LinkedIn`}
                    >
                      <Linkedin className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* LAYOUT 4: ENDORSEMENT LEDGER (Full-Width Hairline Rows) */}
      {activeLayout === 'compact-wall' && (
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {testimonials.map((raw, idx) => {
            const item = normalizeTestimonial(raw);
            return (
              <div
                key={raw.id || `wall-${idx}`}
                className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
              >
                <div className="lg:col-span-4 flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/[0.1] bg-slate-950 shrink-0">
                    {item.avatarUrl ? (
                      <img src={item.avatarUrl} alt={item.authorName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-sm text-emerald-400">
                        {item.initialLetter}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white truncate">{item.authorName}</h3>
                      {item.linkedInUrl && (
                        <a
                          href={item.linkedInUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-emerald-300"
                          aria-label={`View ${item.authorName} on LinkedIn`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-emerald-400 truncate">{item.authorRole}</p>
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      {item.authorCompany || item.relationship || item.formattedDate}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-2">
                  <blockquote className="text-sm sm:text-base text-slate-200 leading-relaxed">
                    &ldquo;{item.content}&rdquo;
                  </blockquote>
                  <div className="text-[11px] font-mono text-slate-400 flex items-center gap-3">
                    <span className="text-amber-300 tabular-nums">{item.rating}.0 / 5.0</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.formattedDate}</span>
                    {item.relationship && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.relationship}</span>
                      </>
                    )}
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
