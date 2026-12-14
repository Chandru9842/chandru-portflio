import React, { useEffect, useState } from 'react';
import {
  Sliders,
  Globe,
  Code2,
  Check,
  Loader2,
  Eye,
  AlertCircle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { SettingsConfig, initialSettings } from '../../data/cmsMockData';
import WelcomeOverlay from '../WelcomeOverlay';
import ContactRoutingManagerCard from './ContactRoutingManagerCard';

interface SettingsPageProps {
  settings: SettingsConfig;
  onSave: (settings: SettingsConfig) => Promise<void>;
  triggerToast?: (msg: string, type: 'success' | 'error') => void;
}

const DURATION_PRESETS = [800, 1000, 1500, 2500];

export default function SettingsPage({ settings, onSave, triggerToast }: SettingsPageProps) {
  // System Form states
  const [siteName, setSiteName] = useState(settings.siteName);
  const [siteDescription, setSiteDescription] = useState(settings.siteDescription);
  const [metaKeywords, setMetaKeywords] = useState(settings.metaKeywords);
  const [themeColor, setThemeColor] = useState(settings.themeColor);
  const [analyticsId, setAnalyticsId] = useState(settings.analyticsId);
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(settings.isMaintenanceMode);
  const [allowContact, setAllowContact] = useState(settings.allowContact);

  // Welcome Screen Overlay states
  const [welcomeEnabled, setWelcomeEnabled] = useState<boolean>(
    settings.welcomeEnabled ?? initialSettings.welcomeEnabled ?? true
  );
  const [welcomeTitle, setWelcomeTitle] = useState<string>(
    settings.welcomeTitle ?? initialSettings.welcomeTitle ?? 'Welcome to the world of Chandru'
  );
  const [welcomeSubtitle, setWelcomeSubtitle] = useState<string>(
    settings.welcomeSubtitle ?? initialSettings.welcomeSubtitle ?? ''
  );
  const [welcomeDurationMs, setWelcomeDurationMs] = useState<number>(
    settings.welcomeDurationMs ?? initialSettings.welcomeDurationMs ?? 1000
  );
  const [showOncePerSession, setShowOncePerSession] = useState<boolean>(
    settings.showOncePerSession ?? initialSettings.showOncePerSession ?? true
  );

  // Preview state (test overlay instantly without clearing browser storage)
  const [showWelcomePreview, setShowWelcomePreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  // Sync local form state when persisted settings arrive from backend
  useEffect(() => {
    setSiteName(settings.siteName);
    setSiteDescription(settings.siteDescription);
    setMetaKeywords(settings.metaKeywords);
    setThemeColor(settings.themeColor);
    setAnalyticsId(settings.analyticsId);
    setIsMaintenanceMode(settings.isMaintenanceMode);
    setAllowContact(settings.allowContact);
    setWelcomeEnabled(settings.welcomeEnabled ?? true);
    setWelcomeTitle(settings.welcomeTitle ?? 'Welcome to the world of Chandru');
    setWelcomeSubtitle(settings.welcomeSubtitle ?? '');
    setWelcomeDurationMs(settings.welcomeDurationMs ?? 1000);
    setShowOncePerSession(settings.showOncePerSession ?? true);
  }, [settings]);

  // Status
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSaving, setIsSaving] = useState(false);

  const validateForm = () => {
    const tempErrors: { [key: string]: string } = {};
    if (!siteName.trim()) tempErrors.siteName = 'Site SEO Name is required.';
    if (!siteDescription.trim()) tempErrors.siteDescription = 'Site SEO Description is required.';
    if (analyticsId && !analyticsId.startsWith('G-')) {
      tempErrors.analyticsId = "Google Analytics Measurement IDs should begin with 'G-'.";
    }
    if (!welcomeTitle.trim()) {
      tempErrors.welcomeTitle = 'Welcome title cannot be empty.';
    }
    if (Number.isNaN(welcomeDurationMs) || welcomeDurationMs < 300 || welcomeDurationMs > 15000) {
      tempErrors.welcomeDurationMs = 'Duration must be between 300ms and 15000ms.';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSystemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      await onSave({
        ...settings,
        siteName,
        siteDescription,
        metaKeywords,
        themeColor,
        analyticsId,
        isMaintenanceMode,
        allowContact,
        welcomeEnabled,
        welcomeTitle: welcomeTitle.trim(),
        welcomeSubtitle: welcomeSubtitle.trim(),
        welcomeDurationMs: Math.max(300, Math.min(15000, Math.round(welcomeDurationMs))),
        showOncePerSession,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const triggerPreview = () => {
    setPreviewKey((k) => k + 1);
    setShowWelcomePreview(true);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Live Interactive Welcome Overlay Preview */}
      <WelcomeOverlay
        key={previewKey}
        visible={showWelcomePreview}
        title={welcomeTitle.trim() || 'Welcome to the world of Chandru'}
        subtitle={welcomeSubtitle.trim()}
        durationMs={welcomeDurationMs}
        isPreview={true}
        onDismiss={() => setShowWelcomePreview(false)}
        onNavigateSection={() => setShowWelcomePreview(false)}
      />

      <div>
        <h2 className="text-xl font-extrabold text-slate-100 tracking-tight">
          System Settings &amp; Welcome Screen Controls
        </h2>
        <p className="text-xs text-slate-400">
          Configure the interactive portfolio welcome screen, global SEO metadata, analytics, and system states.
        </p>
      </div>

      <form onSubmit={handleSystemSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Welcome Screen + General SEO Configuration (Col 8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Welcome Screen Overlay Configuration Card */}
          <div className="bg-slate-900 border border-emerald-500/25 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-mono font-bold uppercase text-emerald-400 tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Welcome Screen Overlay
                </h3>
                <p className="text-xs text-slate-400">
                  Lightweight entrance screen shown when visitors open your portfolio.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerPreview}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Overlay</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWelcomeEnabled(true);
                    setWelcomeTitle('Welcome to the world of Chandru');
                    setWelcomeSubtitle('Principal Systems Architect & Full Stack Java Developer');
                    setWelcomeDurationMs(1000);
                    setShowOncePerSession(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Toggles Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-100 block">
                    Enable Welcome Screen
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Display welcome overlay on portfolio entry.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none shrink-0">
                  <input
                    type="checkbox"
                    checked={welcomeEnabled}
                    onChange={(e) => setWelcomeEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-slate-950 peer-checked:after:border-emerald-400" />
                </label>
              </div>

              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-100 block">
                    Show Once Per Session
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Skip on reloads during the same browser session.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none shrink-0">
                  <input
                    type="checkbox"
                    checked={showOncePerSession}
                    onChange={(e) => setShowOncePerSession(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-slate-950 peer-checked:after:border-emerald-400" />
                </label>
              </div>
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-mono text-slate-400">
                  Welcome Title *
                </label>
                <input
                  type="text"
                  value={welcomeTitle}
                  onChange={(e) => setWelcomeTitle(e.target.value)}
                  className={`w-full bg-slate-950 border rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-100 focus:outline-none focus:border-emerald-500/50 ${
                    errors.welcomeTitle ? 'border-rose-500' : 'border-slate-800 hover:border-slate-700'
                  }`}
                  placeholder="Welcome to the world of Chandru"
                />
                {errors.welcomeTitle && (
                  <span className="text-[10px] text-rose-500 font-mono flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {errors.welcomeTitle}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-mono text-slate-400">
                  Welcome Subtitle (Optional)
                </label>
                <input
                  type="text"
                  value={welcomeSubtitle}
                  onChange={(e) => setWelcomeSubtitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
                  placeholder="Optional short tagline (leave blank to hide)"
                />
              </div>

              {/* Duration control */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-mono text-slate-400">
                    Display Duration (ms)
                  </label>
                  <span className="text-xs font-mono text-emerald-400 tabular-nums">
                    {(welcomeDurationMs / 1000).toFixed(2)}s
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={300}
                    max={15000}
                    step={100}
                    value={welcomeDurationMs}
                    onChange={(e) => setWelcomeDurationMs(Number(e.target.value))}
                    className={`w-36 bg-slate-950 border rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 tabular-nums focus:outline-none focus:border-emerald-500/50 ${
                      errors.welcomeDurationMs
                        ? 'border-rose-500'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DURATION_PRESETS.map((presetMs) => (
                      <button
                        key={presetMs}
                        type="button"
                        onClick={() => setWelcomeDurationMs(presetMs)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                          welcomeDurationMs === presetMs
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {presetMs}ms
                      </button>
                    ))}
                  </div>
                </div>
                {errors.welcomeDurationMs && (
                  <span className="text-[10px] text-rose-500 font-mono flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {errors.welcomeDurationMs}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* General Metadata card */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-5">
            <h3 className="text-xs font-mono font-bold uppercase text-emerald-400 tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4" /> General SEO Configuration
            </h3>

            <div className="space-y-4">
              {/* Site Title */}
              <div className="space-y-1">
                <label className="block text-xs font-mono text-slate-400">Site Title *</label>
                <input
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className={`w-full bg-slate-950 border rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-100 focus:outline-none focus:border-emerald-500/50 ${
                    errors.siteName ? 'border-rose-500' : 'border-slate-800 hover:border-slate-700'
                  }`}
                  placeholder="e.g. Chandru Mohan Portfolio"
                  required
                />
                {errors.siteName && (
                  <span className="text-[10px] text-rose-500 font-mono flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {errors.siteName}
                  </span>
                )}
              </div>

              {/* Site Description */}
              <div className="space-y-1">
                <label className="block text-xs font-mono text-slate-400">Site Description *</label>
                <textarea
                  value={siteDescription}
                  onChange={(e) => setSiteDescription(e.target.value)}
                  rows={4}
                  className={`w-full bg-slate-950 border rounded-xl px-3.5 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 ${
                    errors.siteDescription
                      ? 'border-rose-500'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                  placeholder="Tell search engines who you are..."
                  required
                />
                {errors.siteDescription && (
                  <span className="text-[10px] text-rose-500 font-mono flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {errors.siteDescription}
                  </span>
                )}
              </div>

              {/* Meta Keywords */}
              <div className="space-y-1">
                <label className="block text-xs font-mono text-slate-400">
                  Meta Keywords (Comma Separated)
                </label>
                <input
                  type="text"
                  value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
                  placeholder="e.g. portfolio, react developer, fullstack engineer"
                />
              </div>
            </div>
          </div>

          {/* Third Party Integrations card */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-5">
            <h3 className="text-xs font-mono font-bold uppercase text-emerald-400 tracking-wider flex items-center gap-2">
              <Code2 className="w-4 h-4" /> Integrations &amp; Telemetry
            </h3>

            <div className="space-y-4">
              {/* Google Analytics ID */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-mono text-slate-400">
                    Google Analytics Measurement ID
                  </label>
                  <span className="text-[9px] font-mono text-slate-500">
                    Requires production build
                  </span>
                </div>
                <input
                  type="text"
                  value={analyticsId}
                  onChange={(e) => setAnalyticsId(e.target.value)}
                  className={`w-full bg-slate-950 border rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-emerald-500/50 ${
                    errors.analyticsId
                      ? 'border-rose-500'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                  placeholder="e.g. G-XXXXXX"
                />
                {errors.analyticsId && (
                  <span className="text-[10px] text-rose-500 font-mono flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {errors.analyticsId}
                  </span>
                )}
              </div>

              {/* Theme Primary Palette */}
              <div className="space-y-1">
                <label className="block text-xs font-mono text-slate-400">
                  CMS Theme Hex Accent Override
                </label>
                <div className="flex gap-2">
                  <div className="w-10 h-10 rounded-xl border border-slate-800 bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
                    <div
                      className="w-6 h-6 rounded-lg shadow-inner transition-colors"
                      style={{ backgroundColor: themeColor }}
                    />
                  </div>
                  <input
                    type="text"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500/50 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-100 focus:outline-none"
                    placeholder="e.g. #10B981"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Server Toggle Controls & Save Action (Col 4) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-5">
            <h3 className="text-xs font-mono font-bold uppercase text-emerald-400 tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4" /> System States
            </h3>

            <div className="space-y-4">
              {/* Maintenance Mode Toggle */}
              <div className="flex items-start justify-between gap-4 p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-200 block">
                    Maintenance Mode
                  </span>
                  <span className="text-[10px] text-slate-500 block leading-normal">
                    Halts public-facing traffic with an adaptive countdown screen.
                  </span>
                </div>

                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isMaintenanceMode}
                    onChange={(e) => setIsMaintenanceMode(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-slate-950 peer-checked:after:border-emerald-400" />
                </label>
              </div>

              {/* Allow Contact Toggle */}
              <div className="flex items-start justify-between gap-4 p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-200 block">
                    Accept Incoming Messages
                  </span>
                  <span className="text-[10px] text-slate-500 block leading-normal">
                    Exposes lead forms and triggers automated email confirmation triggers.
                  </span>
                </div>

                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowContact}
                    onChange={(e) => setAllowContact(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-slate-950 peer-checked:after:border-emerald-400" />
                </label>
              </div>
            </div>
          </div>

          {/* Commit Save Action block */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4.5 shadow-xl space-y-2.5">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving config...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  Save System Settings
                </>
              )}
            </button>

            <button
              type="button"
              onClick={triggerPreview}
              className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>Preview Welcome Overlay</span>
            </button>
          </div>
        </div>
      </form>

      {/* Live Firestore Contact, Email Routing & Allowed Origins Manager */}
      <ContactRoutingManagerCard triggerToast={triggerToast} />
    </div>
  );
}
