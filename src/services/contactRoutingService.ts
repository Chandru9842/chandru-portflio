import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export const CONTACT_CONFIG_COLLECTION = 'settings';
export const CONTACT_CONFIG_DOC_ID = 'contactConfig';
export const INQUIRIES_COLLECTION = 'inquiries';

export const DEFAULT_RECIPIENT_EMAIL = 'chandrumohan550@gmail.com';
export const DEFAULT_FORMSUBMIT_ENDPOINT = 'ff41d446fd240b4366201ff4c65500c7';
export const DEFAULT_ALLOWED_ORIGINS: string[] = [
  'https://chandrum.vercel.app',
  'https://chandru-dev-lime.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

const LOCAL_CACHE_KEY = 'chandru_contact_routing_config_v1';
const FORMSUBMIT_TIMEOUT_MS = 6000;
const OPTIMISTIC_WAIT_CAP_MS = 1500;

export interface ContactRoutingConfig {
  recipientEmail: string;
  formsubmitEndpoint: string;
  allowedOrigins: string[];
  updatedAtIso?: string;
  ownerUid?: string;
}

export interface PortfolioInquiryInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  company?: string;
  targetRole?: string;
  source: 'contact' | 'hire-me' | 'terminal' | 'test';
}

export interface DispatchInquiryResult {
  ok: boolean;
  dispatchedTo: string;
  inquiryId?: string;
  savedToFirestore: boolean;
  originAllowed: boolean;
  currentOrigin: string;
  relayStatus?: 'queued' | 'sent' | 'blocked_origin' | 'timeout' | 'error';
  error?: string;
}

export function normalizeOrigin(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return trimmed.replace(/\/+$/, '').toLowerCase();
  }
}

export function getCurrentOrigin(): string {
  if (typeof window === 'undefined' || !window.location?.origin) return '';
  return normalizeOrigin(window.location.origin);
}

export function sanitizeAllowedOrigins(origins: unknown): string[] {
  if (!Array.isArray(origins)) return [...DEFAULT_ALLOWED_ORIGINS];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of origins) {
    const normalized = normalizeOrigin(String(item || ''));
    if (normalized && !seen.has(normalized) && normalized.length <= 200) {
      seen.add(normalized);
      cleaned.push(normalized);
    }
    if (cleaned.length >= 40) break;
  }
  return cleaned;
}

export function normalizeContactConfig(raw?: Partial<ContactRoutingConfig> | null): ContactRoutingConfig {
  const recipientEmail =
    typeof raw?.recipientEmail === 'string' && raw.recipientEmail.trim().includes('@')
      ? raw.recipientEmail.trim()
      : DEFAULT_RECIPIENT_EMAIL;

  const formsubmitEndpoint =
    typeof raw?.formsubmitEndpoint === 'string' && raw.formsubmitEndpoint.trim().length > 0
      ? raw.formsubmitEndpoint.trim()
      : DEFAULT_FORMSUBMIT_ENDPOINT;

  const allowedOrigins =
    Array.isArray(raw?.allowedOrigins) && raw.allowedOrigins.length > 0
      ? sanitizeAllowedOrigins(raw.allowedOrigins)
      : [...DEFAULT_ALLOWED_ORIGINS];

  return {
    recipientEmail,
    formsubmitEndpoint,
    allowedOrigins,
    updatedAtIso: typeof raw?.updatedAtIso === 'string' ? raw.updatedAtIso : undefined,
    ownerUid: typeof raw?.ownerUid === 'string' ? raw.ownerUid : undefined,
  };
}

export function getCachedContactConfig(): ContactRoutingConfig {
  try {
    if (typeof window === 'undefined') return normalizeContactConfig(null);
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return normalizeContactConfig(null);
    return normalizeContactConfig(JSON.parse(raw));
  } catch {
    return normalizeContactConfig(null);
  }
}

function writeCachedContactConfig(config: ContactRoutingConfig): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  const normalizedCurrent = normalizeOrigin(origin);
  if (!normalizedCurrent) return true;
  if (!Array.isArray(allowedOrigins) || allowedOrigins.length === 0) return true;

  return allowedOrigins.some((entry) => {
    const normalizedEntry = normalizeOrigin(entry);
    if (!normalizedEntry) return false;
    if (normalizedEntry === '*') return true;
    return normalizedEntry === normalizedCurrent;
  });
}

export function buildGmailComposeUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: to || DEFAULT_RECIPIENT_EMAIL,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(to: string, subject: string, body?: string): string {
  const recipient = to || DEFAULT_RECIPIENT_EMAIL;
  const queryParts: string[] = [];
  if (subject) queryParts.push(`subject=${encodeURIComponent(subject)}`);
  if (body) queryParts.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${recipient}${queryParts.length > 0 ? `?${queryParts.join('&')}` : ''}`;
}

export async function fetchContactConfigOnce(): Promise<ContactRoutingConfig> {
  const cached = getCachedContactConfig();
  try {
    const ref = doc(db, CONTACT_CONFIG_COLLECTION, CONTACT_CONFIG_DOC_ID);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const normalized = normalizeContactConfig(snap.data() as Partial<ContactRoutingConfig>);
      writeCachedContactConfig(normalized);
      return normalized;
    }
  } catch (err) {
    // Graceful fallback to cache/defaults
    console.warn('[ContactRouting] Falling back to cached/default config:', err);
  }
  return cached;
}

export function subscribeContactConfig(
  onUpdate: (config: ContactRoutingConfig) => void
): () => void {
  onUpdate(getCachedContactConfig());

  const ref = doc(db, CONTACT_CONFIG_COLLECTION, CONTACT_CONFIG_DOC_ID);
  const unsubscribe = onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        const normalized = normalizeContactConfig(snapshot.data() as Partial<ContactRoutingConfig>);
        writeCachedContactConfig(normalized);
        onUpdate(normalized);
      } else {
        onUpdate(getCachedContactConfig());
      }
    },
    (error) => {
      console.warn('[ContactRouting] Snapshot listener fallback:', error?.message || error);
      onUpdate(getCachedContactConfig());
    }
  );

  const handleLocalSync = () => {
    onUpdate(getCachedContactConfig());
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('contact-config-updated', handleLocalSync);
  }

  return () => {
    unsubscribe();
    if (typeof window !== 'undefined') {
      window.removeEventListener('contact-config-updated', handleLocalSync);
    }
  };
}

export async function saveContactConfig(
  input: Pick<ContactRoutingConfig, 'recipientEmail' | 'formsubmitEndpoint' | 'allowedOrigins'>
): Promise<ContactRoutingConfig> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in with your verified Firebase Admin Google account to sync Contact & CORS settings to Firestore.');
  }

  const cleaned = normalizeContactConfig({
    recipientEmail: input.recipientEmail,
    formsubmitEndpoint: input.formsubmitEndpoint,
    allowedOrigins: sanitizeAllowedOrigins(input.allowedOrigins),
  });

  const updatedAtIso = new Date().toISOString();
  const payload = {
    recipientEmail: cleaned.recipientEmail,
    formsubmitEndpoint: cleaned.formsubmitEndpoint,
    allowedOrigins: cleaned.allowedOrigins,
    updatedAt: serverTimestamp(),
    updatedAtIso,
    ownerUid: currentUser.uid,
  };

  const ref = doc(db, CONTACT_CONFIG_COLLECTION, CONTACT_CONFIG_DOC_ID);
  try {
    await setDoc(ref, payload, { merge: false });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${CONTACT_CONFIG_COLLECTION}/${CONTACT_CONFIG_DOC_ID}`);
  }

  const saved: ContactRoutingConfig = {
    ...cleaned,
    updatedAtIso,
    ownerUid: currentUser.uid,
  };
  writeCachedContactConfig(saved);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('contact-config-updated', { detail: saved }));
  }

  return saved;
}

function buildCleanEmailSubject(payload: PortfolioInquiryInput): string {
  const sender = payload.name.trim() || 'Portfolio Visitor';
  const cleanSubject = payload.subject.trim();
  if (payload.source === 'hire-me') {
    const rolePart = payload.targetRole?.trim() ? ` — ${payload.targetRole.trim()}` : '';
    return `Direct Hire Request from ${sender}${rolePart}`;
  }
  if (payload.source === 'test') {
    return `Test Dispatch Verification — Portfolio Contact Routing`;
  }
  if (cleanSubject) {
    return `New Portfolio Inquiry from ${sender}: ${cleanSubject}`;
  }
  return `New Portfolio Inquiry from ${sender}`;
}

async function sendFormSubmitWithTimeout(
  payload: PortfolioInquiryInput,
  config: ContactRoutingConfig,
  timeoutMs = FORMSUBMIT_TIMEOUT_MS
): Promise<'sent' | 'timeout' | 'error'> {
  const endpointTarget = (config.formsubmitEndpoint || config.recipientEmail || DEFAULT_FORMSUBMIT_ENDPOINT).trim();
  const url = `https://formsubmit.co/ajax/${encodeURIComponent(endpointTarget)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        _replyto: payload.email.trim(),
        _subject: buildCleanEmailSubject(payload),
        subject: payload.subject.trim(),
        ...(payload.company?.trim() ? { company: payload.company.trim() } : {}),
        ...(payload.targetRole?.trim() ? { target_role: payload.targetRole.trim() } : {}),
        source: payload.source,
        origin: getCurrentOrigin() || 'unknown',
        recipient: config.recipientEmail,
        message: payload.message.trim(),
        _template: 'table',
        _captcha: 'false',
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok && (data?.success === 'true' || data?.success === true || !data?.error)) {
      return 'sent';
    }
    return 'error';
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return 'timeout';
    }
    return 'error';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fast, non-blocking portfolio inquiry dispatch:
 * 1. Persists immediately to Firestore `inquiries` collection (with optimistic 1.5s UI cap).
 * 2. Fires local `/api/messages` sync (best-effort, non-blocking).
 * 3. Validates `window.location.origin` against `config.allowedOrigins` and fires
 *    FormSubmit AJAX in the background with a strict 6-second AbortController timeout.
 * Never blocks the UI spinner for 30-60s!
 */
export async function dispatchPortfolioInquiry(
  input: PortfolioInquiryInput,
  configOverride?: ContactRoutingConfig
): Promise<DispatchInquiryResult> {
  const config = normalizeContactConfig(configOverride || getCachedContactConfig());
  const currentOrigin = getCurrentOrigin();
  const originAllowed = isOriginAllowed(currentOrigin, config.allowedOrigins);
  const createdAtIso = new Date().toISOString();

  const trimmedName = input.name.trim().slice(0, 120);
  const trimmedEmail = input.email.trim().slice(0, 254);
  const trimmedSubject = (input.subject.trim() || buildCleanEmailSubject(input)).slice(0, 200);
  const trimmedMessage = input.message.trim().slice(0, 5000);
  const trimmedCompany = (input.company || '').trim().slice(0, 160);
  const trimmedRole = (input.targetRole || '').trim().slice(0, 160);

  const firestoreDocPayload = {
    name: trimmedName,
    email: trimmedEmail,
    subject: trimmedSubject,
    message: trimmedMessage,
    company: trimmedCompany,
    targetRole: trimmedRole,
    source: input.source,
    recipientEmail: config.recipientEmail,
    origin: currentOrigin || 'direct',
    status: 'new',
    createdAt: serverTimestamp(),
    createdAtIso,
  };

  let savedToFirestore = false;
  let inquiryId: string | undefined;

  // 1. Save to Firestore `inquiries` immediately (race with 1.5s cap so UI confirms fast)
  const firestorePromise = addDoc(collection(db, INQUIRIES_COLLECTION), firestoreDocPayload)
    .then((docRef) => {
      savedToFirestore = true;
      inquiryId = docRef.id;
      return true;
    })
    .catch((err) => {
      console.warn('[ContactRouting] Firestore inquiry save warning:', err?.message || err);
      return false;
    });

  // 2. Best-effort local backend inbox persistence (non-blocking)
  const apiController = new AbortController();
  const apiTimer = setTimeout(() => apiController.abort(), 4000);
  const formattedApiMessage = [
    trimmedCompany ? `Company: ${trimmedCompany}` : '',
    trimmedRole ? `Target Role: ${trimmedRole}` : '',
    `Source: ${input.source}`,
    '',
    trimmedMessage,
  ]
    .filter(Boolean)
    .join('\n');

  fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: apiController.signal,
    body: JSON.stringify({
      senderName: trimmedCompany ? `${trimmedName} (${trimmedCompany})` : trimmedName,
      name: trimmedName,
      senderEmail: trimmedEmail,
      email: trimmedEmail,
      subject: trimmedSubject,
      messageContent: formattedApiMessage,
      message: formattedApiMessage,
    }),
  })
    .catch(() => {
      // Non-fatal on static/Vercel hosts without local Express DB
    })
    .finally(() => clearTimeout(apiTimer));

  // 3. Fire FormSubmit AJAX asynchronously in the background (6s AbortController timeout)
  if (originAllowed) {
    void sendFormSubmitWithTimeout(
      {
        ...input,
        name: trimmedName,
        email: trimmedEmail,
        subject: trimmedSubject,
        message: trimmedMessage,
        company: trimmedCompany,
        targetRole: trimmedRole,
      },
      config,
      FORMSUBMIT_TIMEOUT_MS
    );
  }

  // Wait at most 1.5s for Firestore acknowledgement so user gets instant optimistic feedback
  await Promise.race([
    firestorePromise,
    new Promise((resolve) => setTimeout(resolve, OPTIMISTIC_WAIT_CAP_MS)),
  ]);

  return {
    ok: true,
    dispatchedTo: config.recipientEmail,
    inquiryId,
    savedToFirestore,
    originAllowed,
    currentOrigin,
    relayStatus: originAllowed ? 'queued' : 'blocked_origin',
  };
}

/**
 * Live test dispatch invoked from the Admin Panel to verify Firestore + FormSubmit routing.
 */
export async function sendTestContactDispatch(
  configInput: Pick<ContactRoutingConfig, 'recipientEmail' | 'formsubmitEndpoint' | 'allowedOrigins'>
): Promise<{
  ok: boolean;
  firestoreOk: boolean;
  relayStatus: 'sent' | 'timeout' | 'error' | 'blocked_origin';
  message: string;
}> {
  const config = normalizeContactConfig(configInput);
  const currentOrigin = getCurrentOrigin();
  const originAllowed = isOriginAllowed(currentOrigin, config.allowedOrigins);

  const testPayload: PortfolioInquiryInput = {
    name: 'Portfolio Admin Test',
    email: config.recipientEmail,
    subject: 'Live Contact & Email Routing Verification',
    company: 'Chandru Portfolio Admin',
    targetRole: 'Delivery Verification',
    message: `Automated test dispatch triggered from ${currentOrigin || 'Admin Console'} at ${new Date().toISOString()} targeting ${config.recipientEmail}.`,
    source: 'test',
  };

  let firestoreOk = false;
  try {
    await addDoc(collection(db, INQUIRIES_COLLECTION), {
      name: testPayload.name,
      email: testPayload.email,
      subject: testPayload.subject,
      message: testPayload.message,
      company: testPayload.company || '',
      targetRole: testPayload.targetRole || '',
      source: 'test',
      recipientEmail: config.recipientEmail,
      origin: currentOrigin || 'admin',
      status: 'new',
      createdAt: serverTimestamp(),
      createdAtIso: new Date().toISOString(),
    });
    firestoreOk = true;
  } catch (err) {
    console.warn('[ContactRouting] Test Firestore write failed:', err);
  }

  if (!originAllowed) {
    return {
      ok: firestoreOk,
      firestoreOk,
      relayStatus: 'blocked_origin',
      message: `Current origin (${currentOrigin}) is not in Allowed Origins. Add it above to permit FormSubmit dispatch.`,
    };
  }

  const relayStatus = await sendFormSubmitWithTimeout(testPayload, config, FORMSUBMIT_TIMEOUT_MS);

  if (relayStatus === 'sent') {
    return {
      ok: true,
      firestoreOk,
      relayStatus,
      message: `Test dispatch verified and sent to ${config.recipientEmail}!`,
    };
  }
  if (relayStatus === 'timeout') {
    return {
      ok: firestoreOk,
      firestoreOk,
      relayStatus,
      message: `Saved to Firestore inquiries. FormSubmit exceeded 6s timeout — background delivery queued for ${config.recipientEmail}.`,
    };
  }
  return {
    ok: firestoreOk,
    firestoreOk,
    relayStatus,
    message: firestoreOk
      ? `Saved to Firestore inquiries, but FormSubmit returned an error (verify endpoint/token "${config.formsubmitEndpoint}").`
      : `Dispatch failed. Verify Firestore rules and FormSubmit endpoint "${config.formsubmitEndpoint}".`,
  };
}
