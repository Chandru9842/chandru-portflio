import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Info,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ContactRoutingConfig,
  DEFAULT_ALLOWED_ORIGINS,
  DEFAULT_FORMSUBMIT_ENDPOINT,
  DEFAULT_RECIPIENT_EMAIL,
  getCurrentOrigin,
  isOriginAllowed,
  normalizeOrigin,
  saveContactConfig,
  sendTestContactDispatch,
  subscribeContactConfig,
} from '../../services/contactRoutingService';

interface ContactRoutingManagerCardProps {
  triggerToast?: (msg: string, type: 'success' | 'error') => void;
}

export default function ContactRoutingManagerCard({
  triggerToast,
}: ContactRoutingManagerCardProps) {
  const [recipientEmail, setRecipientEmail] = useState(DEFAULT_RECIPIENT_EMAIL);
  const [formsubmitEndpoint, setFormsubmitEndpoint] = useState(DEFAULT_FORMSUBMIT_ENDPOINT);
  const [allowedOrigins, setAllowedOrigins] = useState<string[]>([...DEFAULT_ALLOWED_ORIGINS]);
  const [newOriginInput, setNewOriginInput] = useState('');
  const [lastSyncedIso, setLastSyncedIso] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [inlineStatus, setInlineStatus] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const currentOrigin = useMemo(() => getCurrentOrigin(), []);

  useEffect(() => {
    const unsubscribe = subscribeContactConfig((config: ContactRoutingConfig) => {
      setRecipientEmail(config.recipientEmail);
      setFormsubmitEndpoint(config.formsubmitEndpoint);
      setAllowedOrigins(config.allowedOrigins);
      setLastSyncedIso(config.updatedAtIso);
    });
    return () => unsubscribe();
  }, []);

  const currentOriginAuthorized = useMemo(
    () => isOriginAllowed(currentOrigin, allowedOrigins),
    [currentOrigin, allowedOrigins]
  );

  const notify = (msg: string, type: 'success' | 'error') => {
    setInlineStatus({ type, text: msg });
    triggerToast?.(msg, type);
  };

  const handleAddOrigin = (rawOrigin?: string) => {
    const candidate = normalizeOrigin(rawOrigin ?? newOriginInput);
    if (!candidate) return;
    if (!candidate.startsWith('http://') && !candidate.startsWith('https://')) {
      notify('Origins must start with https:// or http:// (e.g. https://chandrum.vercel.app).', 'error');
      return;
    }
    if (allowedOrigins.includes(candidate)) {
      setNewOriginInput('');
      return;
    }
    setAllowedOrigins((prev) => [...prev, candidate]);
    if (rawOrigin === undefined) {
      setNewOriginInput('');
    }
    setInlineStatus(null);
  };

  const handleRemoveOrigin = (originToRemove: string) => {
    setAllowedOrigins((prev) => prev.filter((item) => item !== originToRemove));
  };

  const handleSaveAndSync = async () => {
    const cleanEmail = recipientEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      notify('Please enter a valid Primary Recipient Email address.', 'error');
      return;
    }
    const cleanEndpoint = formsubmitEndpoint.trim();
    if (!cleanEndpoint) {
      notify('Please provide a FormSubmit email or activation token.', 'error');
      return;
    }

    setSaving(true);
    setInlineStatus(null);
    try {
      const saved = await saveContactConfig({
        recipientEmail: cleanEmail,
        formsubmitEndpoint: cleanEndpoint,
        allowedOrigins,
      });
      setLastSyncedIso(saved.updatedAtIso);
      notify(
        `Contact & CORS config synced to Firestore! All portfolio links and forms now route to ${saved.recipientEmail}.`,
        'success'
      );
    } catch (err: any) {
      notify(err?.message || 'Failed to sync config to Firestore.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestDispatch = async () => {
    setTesting(true);
    setInlineStatus(null);
    try {
      const result = await sendTestContactDispatch({
        recipientEmail: recipientEmail.trim() || DEFAULT_RECIPIENT_EMAIL,
        formsubmitEndpoint: formsubmitEndpoint.trim() || DEFAULT_FORMSUBMIT_ENDPOINT,
        allowedOrigins,
      });
      notify(result.message, result.ok ? 'success' : 'error');
    } catch (err: any) {
      notify(err?.message || 'Test dispatch failed.', 'error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-6 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-100">
                Contact, Email Routing &amp; Allowed Origins
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                  currentOriginAuthorized
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {currentOriginAuthorized ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Current Domain Authorized</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Current Domain Not Whitelisted</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Synced live to Firestore (<code className="text-emerald-400">settings/contactConfig</code>). Updating the recipient email immediately updates all displayed emails, Gmail links, mailto links, Hire Me, and Contact form routing.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSendTestDispatch}
            disabled={testing}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-mono font-bold rounded-xl border border-slate-700 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {testing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            ) : (
              <Send className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>Send Test Dispatch</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndSync}
            disabled={saving}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl shadow-lg shadow-emerald-600/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save &amp; Sync Config</span>
          </button>
        </div>
      </div>

      {/* Primary Recipient Email & FormSubmit Endpoint */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label
            htmlFor="admin-primary-recipient-email"
            className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-emerald-400" />
            <span>Primary Recipient Email</span>
          </label>
          <input
            id="admin-primary-recipient-email"
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="chandrumohan550@gmail.com"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <p className="text-[11px] text-slate-400">
            Automatically updates all displayed addresses, <code className="text-slate-300">mailto:</code> links, &ldquo;Open in Gmail&rdquo; buttons, and form dispatch targets across the entire portfolio.
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-formsubmit-endpoint"
            className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
            <span>FormSubmit Endpoint / Activation Token</span>
          </label>
          <input
            id="admin-formsubmit-endpoint"
            type="text"
            value={formsubmitEndpoint}
            onChange={(e) => setFormsubmitEndpoint(e.target.value)}
            placeholder="ff41d446fd240b4366201ff4c65500c7"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <p className="text-[11px] text-slate-400">
            Accepts either a FormSubmit hashed activation token (default) or a raw email address. Dispatched via <code className="text-slate-300">/ajax/&lt;token&gt;</code> with a 6s non-blocking timeout.
          </p>
        </div>
      </div>

      {/* Allowed Origins / CORS Whitelist Manager */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Allowed Origins / CORS Whitelist</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Active browser origin: <code className="text-slate-200 font-semibold">{currentOrigin || 'unknown'}</code>
              {lastSyncedIso ? (
                <span className="ml-2 text-slate-500">
                  · Last synced {new Date(lastSyncedIso).toLocaleString()}
                </span>
              ) : null}
            </p>
          </div>

          {currentOrigin && !currentOriginAuthorized && (
            <button
              type="button"
              onClick={() => handleAddOrigin(currentOrigin)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-[11px] font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Current Origin ({currentOrigin})</span>
            </button>
          )}
        </div>

        {/* Origin Tag Pills */}
        <div className="flex flex-wrap gap-2">
          {allowedOrigins.map((origin) => {
            const isCurrent = normalizeOrigin(origin) === currentOrigin;
            return (
              <span
                key={origin}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono border ${
                  isCurrent
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-200'
                }`}
              >
                <span>{origin}</span>
                {isCurrent && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-bold">
                    THIS DOMAIN
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveOrigin(origin)}
                  className="text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                  title={`Remove ${origin}`}
                  aria-label={`Remove ${origin}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            );
          })}
          {allowedOrigins.length === 0 && (
            <span className="text-xs font-mono text-amber-300">
              No origins listed — add your production and localhost domains below.
            </span>
          )}
        </div>

        {/* Add Origin Input Row */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={newOriginInput}
            onChange={(e) => setNewOriginInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddOrigin();
              }
            }}
            placeholder="https://custom-domain.com"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={() => handleAddOrigin()}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Add Origin</span>
          </button>
        </div>

        {/* Firebase Authorized Domains Reminder */}
        <div className="p-3.5 rounded-xl bg-slate-950/85 border border-slate-800 text-[11px] text-slate-300 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-slate-100">Firebase Auth Reminder:</strong> Keep these same domains listed in{' '}
            <span className="font-mono text-emerald-300">
              Firebase Authentication → Settings → Authorized domains
            </span>{' '}
            so Google Admin sign-in and Firestore sync work seamlessly on every custom or preview domain.
          </p>
        </div>
      </div>

      {inlineStatus && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            inlineStatus.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          {inlineStatus.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{inlineStatus.text}</span>
        </div>
      )}
    </div>
  );
}
