import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Globe,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { formatFirebaseErrorMessage } from '../../firebase';
import {
  ADMIN_OWNER_EMAIL,
  consumeGoogleRedirectResult,
  isFirebaseAdminUser,
  signInAdminGoogle,
  signInAdminGoogleRedirect,
  signOutAdminGoogle,
  subscribeFirebaseAuth,
} from '../../services/firestoreProfileSync';

export interface CloudSyncAlert {
  code: string;
  message: string;
  section?: string;
}

interface AdminCloudSyncBarProps {
  activeTab: string;
  isDemoSession: boolean;
  lastSyncedIso: string | null;
  lastSyncedLabel?: string | null;
  cloudError: CloudSyncAlert | null;
  isSyncingCloud?: boolean;
  isSeedingAll?: boolean;
  onDismissError: () => void;
  onReportError: (err: CloudSyncAlert | null) => void;
  onAuthChange?: (user: FirebaseUser | null) => void;
  onSeedMissingSections?: () => Promise<void>;
  onTriggerToast?: (message: string, type: 'success' | 'error') => void;
}

export default function AdminCloudSyncBar({
  activeTab,
  isDemoSession,
  lastSyncedIso,
  lastSyncedLabel,
  cloudError,
  isSyncingCloud = false,
  isSeedingAll = false,
  onDismissError,
  onReportError,
  onAuthChange,
  onSeedMissingSections,
  onTriggerToast,
}: AdminCloudSyncBarProps) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((user) => {
      setFirebaseUser(user);
      onAuthChange?.(user);
    });
    consumeGoogleRedirectResult().then((res) => {
      if (res.user) {
        setFirebaseUser(res.user);
        onAuthChange?.(res.user);
        onReportError(null);
      } else if (res.errorCode && res.errorMessage) {
        onReportError({
          code: res.errorCode,
          message: res.errorMessage,
          section: 'Google Auth',
        });
      }
    });
    return () => unsub();
  }, []);

  if (isDemoSession) return null;

  const isVerifiedAdmin = isFirebaseAdminUser(firebaseUser);

  const handlePopupSignIn = async () => {
    setAuthLoading(true);
    onReportError(null);
    try {
      const user = await signInAdminGoogle();
      setFirebaseUser(user);
      onAuthChange?.(user);
      if (isFirebaseAdminUser(user)) {
        onTriggerToast?.(
          `Cloud Sync connected as ${user.email}. All Admin tabs now publish live to Firestore!`,
          'success'
        );
      } else {
        const msg = `Signed in as ${user.email || 'unknown'} (verified: ${String(user.emailVerified)}). Please sign in with ${ADMIN_OWNER_EMAIL}.`;
        onReportError({ code: 'auth/unauthorized-admin', message: msg, section: 'Google Auth' });
        onTriggerToast?.(msg, 'error');
      }
    } catch (error) {
      const formatted = formatFirebaseErrorMessage(error);
      onReportError({ code: formatted.code, message: formatted.message, section: 'Google Auth' });
      onTriggerToast?.(formatted.message, 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthLoading(true);
    onReportError(null);
    try {
      await signInAdminGoogleRedirect();
    } catch (error) {
      const formatted = formatFirebaseErrorMessage(error);
      onReportError({ code: formatted.code, message: formatted.message, section: 'Google Auth' });
      onTriggerToast?.(formatted.message, 'error');
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutAdminGoogle();
      setFirebaseUser(null);
      onAuthChange?.(null);
      onTriggerToast?.('Signed out of Firebase Cloud Sync.', 'success');
    } catch (error) {
      const formatted = formatFirebaseErrorMessage(error);
      onReportError({ code: formatted.code, message: formatted.message, section: 'Google Auth' });
    }
  };

  const formattedTime = lastSyncedIso
    ? (() => {
        try {
          return new Date(lastSyncedIso).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
        } catch {
          return lastSyncedIso;
        }
      })()
    : null;

  return (
    <div
      className={`mb-5 rounded-2xl border px-4 py-3 space-y-2.5 ${
        isVerifiedAdmin
          ? 'bg-emerald-950/25 border-emerald-500/30'
          : 'bg-amber-950/25 border-amber-500/35'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              isVerifiedAdmin
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                : 'bg-amber-500/15 border-amber-500/35 text-amber-400'
            }`}
          >
            {isSyncingCloud || isSeedingAll ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isVerifiedAdmin ? (
              <Cloud className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-100">
                {isVerifiedAdmin
                  ? `Cloud Sync Connected (${firebaseUser?.email})`
                  : 'Connect Google Admin Session for Live Cloud Sync'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-900/90 border border-white/[0.08] text-slate-300">
                Tab: {activeTab}
              </span>
              {isVerifiedAdmin && formattedTime && (
                <span className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Synced to Cloud{lastSyncedLabel ? ` (${lastSyncedLabel})` : ''} · {formattedTime}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {isVerifiedAdmin
                ? 'All adds, edits, reorders, and deletes across every tab write directly to Firestore and update live on all browsers & laptops.'
                : `Sign in once with verified Google account ${ADMIN_OWNER_EMAIL} to enable live multi-device Firestore sync across all Admin tabs.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isVerifiedAdmin ? (
            <>
              {onSeedMissingSections && (
                <button
                  type="button"
                  onClick={onSeedMissingSections}
                  disabled={isSeedingAll || isSyncingCloud}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  title="Initialize any portfolio_public Firestore documents that do not exist yet from your current Admin data"
                >
                  {isSeedingAll ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5" />
                  )}
                  <span>{isSeedingAll ? 'Publishing...' : 'Sync Missing Sections'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono transition cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handlePopupSignIn}
                disabled={authLoading}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {authLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Globe className="w-3.5 h-3.5" />
                )}
                <span>Sign in with Google</span>
              </button>
              <button
                type="button"
                onClick={handleRedirectSignIn}
                disabled={authLoading}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <span>Redirect Sign-In</span>
              </button>
            </>
          )}
        </div>
      </div>

      {cloudError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-mono font-bold text-rose-300">
                Firebase Error{cloudError.section ? ` (${cloudError.section})` : ''}: {cloudError.code}
              </p>
              <p className="text-[11px] text-rose-100/90 leading-relaxed break-words">
                {cloudError.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="text-[11px] font-mono text-rose-300 hover:text-white shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
