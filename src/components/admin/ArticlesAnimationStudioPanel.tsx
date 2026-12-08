import React, { useMemo, useState } from 'react';
import { Check, Loader2, Play, RotateCcw, Save } from 'lucide-react';
import { ArticleItem } from '../../data/cmsMockData';
import ArticlesShowcaseEngine from '../ArticlesShowcaseEngine';
import {
  ARTICLE_ENTRANCE_OPTIONS,
  ARTICLE_SPEED_OPTIONS,
  ARTICLES_SHOWCASE_STYLES,
  ArticleEntranceMotion,
  ArticleMotionSpeed,
  ArticlesShowcaseConfig,
  DEFAULT_ARTICLES_SHOWCASE_CONFIG,
} from '../../utils/articlesAnimationConfig';

interface ArticlesAnimationStudioPanelProps {
  articles: ArticleItem[];
  config: ArticlesShowcaseConfig;
  onChange: (next: ArticlesShowcaseConfig) => void;
  onSave: () => void;
  isSaving: boolean;
  savedSuccess: boolean;
}

const ArticlesAnimationStudioPanel: React.FC<ArticlesAnimationStudioPanelProps> = ({
  articles,
  config,
  onChange,
  onSave,
  isSaving,
  savedSuccess,
}) => {
  const [replaySeed, setReplaySeed] = useState(0);

  const publishedArticles = useMemo(
    () => articles.filter((a) => a.isPublished !== false),
    [articles]
  );

  const update = <K extends keyof ArticlesShowcaseConfig>(
    key: K,
    value: ArticlesShowcaseConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="rounded-2xl bg-slate-950/90 border border-amber-500/20 p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">
            Articles Editorial Showcase Studio
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Select a distinct publication layout and motion style for your live Articles section.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReplaySeed((s) => s + 1)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.09] text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-amber-400" />
            <span>Replay Motion</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onChange({ ...DEFAULT_ARTICLES_SHOWCASE_CONFIG });
              setReplaySeed((s) => s + 1);
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.09] text-xs font-medium text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedSuccess ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{savedSuccess ? 'Published Live!' : 'Save & Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* 5 Editorial Publication Layouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ARTICLES_SHOWCASE_STYLES.map((style) => {
          const isSelected = config.activeStyle === style.id;
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => {
                update('activeStyle', style.id);
                setReplaySeed((s) => s + 1);
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                isSelected
                  ? 'bg-amber-400/[0.1] border-amber-400/60'
                  : 'bg-slate-900/60 border-white/[0.07] hover:border-white/[0.18] hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-semibold ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                  {style.label}
                </span>
                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-amber-400/90">{style.tagline}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{style.description}</p>
            </button>
          );
        })}
      </div>

      {/* Motion & Visitor Switcher Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/[0.07]">
        <div className="space-y-1.5">
          <label className="text-[11px] font-mono text-slate-400 block">
            Entrance Motion
          </label>
          <select
            value={config.entranceMotion}
            onChange={(e) => {
              update('entranceMotion', e.target.value as ArticleEntranceMotion);
              setReplaySeed((s) => s + 1);
            }}
            className="w-full h-10 rounded-lg bg-slate-900 border border-white/[0.09] px-3 text-xs text-slate-100 focus:outline-none focus:border-amber-400/50 cursor-pointer"
          >
            {ARTICLE_ENTRANCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-slate-900">
                {opt.label} — {opt.hint}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-mono text-slate-400 block">
            Transition Pace
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 h-10 rounded-lg bg-slate-900 border border-white/[0.09]">
            {ARTICLE_SPEED_OPTIONS.map((opt) => {
              const active = config.motionSpeed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    update('motionSpeed', opt.value as ArticleMotionSpeed);
                    setReplaySeed((s) => s + 1);
                  }}
                  className={`rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-mono text-slate-400 block">
            Frontend Visibility
          </label>
          <div className="w-full h-10 px-3.5 rounded-lg bg-slate-900 border border-amber-400/30 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-200 truncate">
              Selected layout only (Admin-controlled)
            </span>
            <span className="text-[10px] font-mono font-semibold text-amber-300 shrink-0">
              Admin Only
            </span>
          </div>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
        <span className="text-xs font-mono font-semibold text-slate-300 block">
          Live Editorial Preview
        </span>
        <div className="rounded-2xl bg-[#07060c] border border-white/[0.08] p-4 sm:p-5 overflow-hidden">
          {publishedArticles.length > 0 ? (
            <ArticlesShowcaseEngine
              articles={publishedArticles}
              showcaseConfig={config}
              compactPreview={true}
              replaySeed={replaySeed}
              onOpenArticleModal={() => {}}
              onSelectTag={() => {}}
            />
          ) : (
            <p className="text-xs font-mono text-slate-500 text-center py-8">
              Publish at least one article to preview the editorial showcase.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticlesAnimationStudioPanel;
