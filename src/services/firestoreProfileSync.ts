import {
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  FIRESTORE_DATABASE_ID,
  formatFirebaseErrorMessage,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export const ADMIN_OWNER_EMAIL = 'chandrumohan550@gmail.com';
export const PUBLIC_PROFILE_COLLECTION = 'portfolio_public';
export const PUBLIC_PROFILE_DOC_ID = 'profile';
export const PUBLIC_PROFILE_PATH = `${PUBLIC_PROFILE_COLLECTION}/${PUBLIC_PROFILE_DOC_ID}`;

const IDENTITY_KEYS = [
  'fullName',
  'displayName',
  'heroName',
  'title',
  'heroTitle',
  'heroRoleTitle',
  'professionalLabel',
  'subtitle',
  'heroSubtitle',
  'shortTagline',
  'shortIntroduction',
  'heroDescription',
  'typingText',
  'email',
  'phone',
  'phoneNumber',
  'whatsapp',
  'location',
  'country',
  'availability',
  'yearsExperience',
  'currentCompany',
  'currentPosition',
  'experienceSummary',
  'skillsSummary',
  'quickStats',
  'resumeId',
  'githubUrl',
  'linkedinUrl',
  'twitterUrl',
  'websiteUrl',
] as const;

const ABOUT_KEYS = [
  'aboutBadge',
  'aboutHeading',
  'aboutImage',
  'shortBio',
  'biography',
  'aboutDescription',
  'careerObjective',
  'aboutHighlights',
] as const;

const HERO_KEYS = [
  'heroBadge',
  'heroEyebrow',
  'heroEyebrowVisible',
  'heroGreeting',
  'heroGreetingVisible',
  'heroRoleTitleVisible',
  'heroDescriptionVisible',
  'heroRingText',
  'heroRingTextVisible',
  'heroPortraitUrl',
  'heroAvatar',
  'heroPortraitPositionX',
  'heroPortraitPositionY',
  'heroPortraitScale',
  'heroVisibility',
  'heroCtaButtons',
  'heroBottomLinks',
  'heroSocialLinks',
  'heroOrbitalLinks',
  'primaryCtaText',
  'primaryCtaUrl',
  'primaryCtaVisible',
  'secondaryCtaText',
  'secondaryCtaUrl',
  'secondaryCtaVisible',
  'resumeCtaText',
  'resumeCtaVisible',
  'downloadCtaText',
  'resumeDownloadText',
  'downloadCtaVisible',
] as const;

const MEDIA_KEYS = [
  'profileImage',
  'footerImage',
  'coverImage',
  'heroBackground',
  'websiteLogo',
  'logoUrl',
  'logoText',
  'faviconUrl',
  'ogImage',
  'resumeUrl',
  'resumeFileName',
  'resumeUpdatedAt',
] as const;

const SEO_KEYS = [
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'ogTitle',
  'ogDescription',
  'contactSubheading',
  'contactHeading',
  'contactDescription',
  'contactFormTitle',
  'footerText',
  'codingProfilesBadge',
  'codingProfilesHeading',
  'codingProfilesSubtitle',
  'articlesBadge',
  'articlesHeading',
  'articlesSubtitle',
  'projectsBadge',
  'projectsHeading',
  'projectsSubtitle',
  'skillsBadge',
  'skillsHeading',
  'skillsSubtitle',
  'toolsBadge',
  'toolsHeading',
  'toolsSubtitle',
  'experienceBadge',
  'experienceHeading',
  'experienceSubtitle',
  'certificatesBadge',
  'certificatesHeading',
  'certificatesSubtitle',
  'achievementsBadge',
  'achievementsHeading',
  'achievementsSubtitle',
  'testimonialsBadge',
  'testimonialsHeading',
  'testimonialsSubtitle',
] as const;

const LAYOUT_KEYS = [
  'sectionLayouts',
  'sectionLayoutsUpdatedAt',
  'projectsShowcaseConfig',
  'projectsCarouselConfig',
  'articlesShowcaseConfig',
  'engineeringStackConfig',
  'biographyMilestones',
  'skillCategoryOrder',
  'toolCategoryOrder',
] as const;

const STRING_MAX_LENGTHS: Record<string, number> = {
  fullName: 200,
  displayName: 200,
  logoText: 200,
  email: 254,
  title: 200,
  professionalLabel: 200,
  aboutBadge: 200,
  aboutHeading: 400,
  aboutImage: 320000,
  profileImage: 220000,
  footerImage: 220000,
  heroAvatar: 220000,
  heroPortraitUrl: 220000,
  websiteLogo: 220000,
  logoUrl: 220000,
  faviconUrl: 120000,
  ogImage: 220000,
  coverImage: 220000,
  heroBackground: 220000,
  shortBio: 4000,
  biography: 25000,
  aboutDescription: 15000,
  careerObjective: 5000,
  seoTitle: 300,
  seoDescription: 600,
  resumeUrl: 700000,
  resumeFileName: 255,
  resumeUpdatedAt: 64,
};

export const MAX_FIRESTORE_RESUME_PDF_BYTES = 500 * 1024; // 500 KB raw PDF ceiling
export const MAX_FIRESTORE_RESUME_DATA_URL_CHARS = 700000; // ~500 KB base64 data URI ceiling

export function isResumeDataUrlTooLarge(url: string | null | undefined): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('data:')) return false;
  return trimmed.length > MAX_FIRESTORE_RESUME_DATA_URL_CHARS;
}

export function extractGoogleDriveFileId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i,
    /docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/i,
  ];
  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function toDirectResumeDownloadUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    if (/docs\.google\.com\/document\/d\//i.test(trimmed)) {
      return `https://docs.google.com/document/d/${driveId}/export?format=pdf`;
    }
    return `https://drive.google.com/uc?export=download&id=${driveId}`;
  }
  return trimmed;
}

export function toDirectResumeViewUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId && /drive\.google\.com\/uc\?/i.test(trimmed)) {
    return `https://drive.google.com/file/d/${driveId}/view`;
  }
  return trimmed;
}

let cachedCloudVersion = 0;

export function isFirebaseAdminUser(user: User | null): boolean {
  if (!user) return false;
  return (
    Boolean(user.emailVerified) &&
    (user.email || '').toLowerCase() === ADMIN_OWNER_EMAIL
  );
}

export function subscribeFirebaseAuth(
  callback: (user: User | null) => void
): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInAdminGoogle(): Promise<User> {
  await setPersistence(auth, browserLocalPersistence);
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInAdminGoogleRedirect(): Promise<void> {
  await setPersistence(auth, browserLocalPersistence);
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeGoogleRedirectResult(): Promise<{
  user: User | null;
  errorCode?: string;
  errorMessage?: string;
}> {
  try {
    const result = await getRedirectResult(auth);
    return { user: result?.user ?? null };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    return {
      user: null,
      errorCode: formatted.code,
      errorMessage: formatted.message,
    };
  }
}

export async function signOutAdminGoogle(): Promise<void> {
  await signOut(auth);
}

function sanitizeValueForFirestore(key: string, value: unknown): unknown {
  if (value === undefined) return undefined;

  // Never emit null for string-typed fields enforced by firestore.rules
  if (value === null) {
    if (key in STRING_MAX_LENGTHS) {
      return '';
    }
    if (key === 'aboutHighlights') {
      return [];
    }
    return null;
  }

  if (typeof value === 'boolean' || typeof value === 'number') {
    if (key in STRING_MAX_LENGTHS) {
      return String(value).slice(0, STRING_MAX_LENGTHS[key]);
    }
    return value;
  }

  if (typeof value === 'string') {
    const maxLen = STRING_MAX_LENGTHS[key];
    // Protect Firestore 1MB document limit against oversized inline base64 blobs
    const maxDataLen = Math.max(320000, maxLen || 0);
    if (value.startsWith('data:') && value.length > maxDataLen) {
      return undefined;
    }
    if (maxLen && value.length > maxLen) {
      return value.slice(0, maxLen);
    }
    if (!maxLen && value.length > 25000) {
      return value.slice(0, 25000);
    }
    return value;
  }

  if (Array.isArray(value)) {
    const maxItems = key === 'aboutHighlights' ? 20 : 50;
    const cleaned = value
      .slice(0, maxItems)
      .map((item) => sanitizeNestedValue(item))
      .filter((item) => item !== undefined);
    if (key === 'aboutHighlights') {
      return cleaned.filter((item) => item && typeof item === 'object' && !Array.isArray(item));
    }
    return cleaned;
  }

  if (typeof value === 'object') {
    return sanitizeNestedValue(value);
  }

  return undefined;
}

function sanitizeNestedValue(val: unknown): unknown {
  if (val === undefined) return undefined;
  if (val === null || typeof val === 'boolean' || typeof val === 'number') {
    return val;
  }
  if (typeof val === 'string') {
    if (val.startsWith('data:') && val.length > 120000) {
      return '';
    }
    return val.length > 10000 ? val.slice(0, 10000) : val;
  }
  if (Array.isArray(val)) {
    return val
      .slice(0, 50)
      .map((item) => sanitizeNestedValue(item))
      .filter((item) => item !== undefined);
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const cleaned = sanitizeNestedValue(v);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

function pickGroup(
  source: Record<string, any>,
  keys: readonly string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of keys) {
    if (source[key] !== undefined) {
      const cleaned = sanitizeValueForFirestore(key, source[key]);
      if (cleaned !== undefined) {
        result[key] = cleaned;
      }
    }
  }
  return result;
}

export function deserializeFirestoreProfile(
  docData: Record<string, any> | undefined
): Record<string, any> | null {
  if (!docData || typeof docData !== 'object') return null;

  const flat: Record<string, any> = {};
  const groups = ['identity', 'about', 'hero', 'media', 'seo', 'layout'] as const;
  for (const group of groups) {
    const bucket = docData[group];
    if (bucket && typeof bucket === 'object') {
      Object.assign(flat, bucket);
    }
  }

  // Keep websiteLogo, logoUrl, and deduplicated profileImage / heroPortraitUrl mirrored when deserializing
  if (typeof flat.websiteLogo === 'string' && flat.websiteLogo && !flat.logoUrl) {
    flat.logoUrl = flat.websiteLogo;
  } else if (typeof flat.logoUrl === 'string' && flat.logoUrl && !flat.websiteLogo) {
    flat.websiteLogo = flat.logoUrl;
  }
  if (typeof flat.profileImage === 'string' && flat.profileImage && flat.websiteLogo === undefined) {
    flat.websiteLogo = flat.profileImage;
    flat.logoUrl = flat.profileImage;
  }
  if (typeof flat.heroAvatar === 'string' && flat.heroAvatar && flat.heroPortraitUrl === undefined) {
    flat.heroPortraitUrl = flat.heroAvatar;
  }

  let updatedAtIso = typeof docData.updatedAtIso === 'string' ? docData.updatedAtIso : '';
  if (!updatedAtIso && docData.updatedAt && typeof docData.updatedAt.toDate === 'function') {
    try {
      updatedAtIso = docData.updatedAt.toDate().toISOString();
    } catch {
      updatedAtIso = new Date().toISOString();
    }
  }
  if (updatedAtIso) {
    flat.updatedAt = updatedAtIso;
  }
  if (typeof docData.version === 'number') {
    cachedCloudVersion = Math.max(cachedCloudVersion, docData.version);
    flat.__cloudVersion = docData.version;
  }
  flat.__cloudSynced = true;
  flat.__unsyncedLocalEdit = false;
  return flat;
}

export function parseProfileTimestamp(profile: Record<string, any> | null | undefined): number {
  if (!profile || typeof profile !== 'object') return 0;
  const candidates = [profile.updatedAt, profile.sectionLayoutsUpdatedAt];
  let latest = 0;
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate) {
      const parsed = Date.parse(candidate);
      if (Number.isFinite(parsed) && parsed > latest) {
        latest = parsed;
      }
    }
  }
  return latest;
}

export function mergeProfileRevisions(
  baseProfile: Record<string, any> | null | undefined,
  incomingProfile: Record<string, any> | null | undefined,
  forceIncoming = false
): Record<string, any> {
  const base = baseProfile && typeof baseProfile === 'object' ? { ...baseProfile } : {};
  if (!incomingProfile || typeof incomingProfile !== 'object') return base;

  const baseCloudVersion = Number(base.__cloudVersion || 0);
  const incomingCloudVersion = Number(incomingProfile.__cloudVersion || 0);

  // Never let an older cloud snapshot overwrite a newer cloud snapshot
  if (
    !forceIncoming &&
    baseCloudVersion > 0 &&
    incomingCloudVersion > 0 &&
    incomingCloudVersion < baseCloudVersion
  ) {
    return base;
  }

  // If the admin just made a local edit that has not yet synced to Firestore
  // (e.g., before signing in with Google), do not let an unchanged or older cloud snapshot
  // snap the UI back to the old default. A strictly newer cloud write from another browser still wins.
  if (
    !forceIncoming &&
    Boolean(base.__unsyncedLocalEdit) &&
    Boolean(incomingProfile.__cloudSynced) &&
    incomingCloudVersion <= baseCloudVersion &&
    parseProfileTimestamp(base) >= parseProfileTimestamp(incomingProfile)
  ) {
    return base;
  }

  // Authoritative cloud data ALWAYS wins over non-cloud defaults (db.json / /api) regardless of build timestamps.
  // Between two cloud snapshots, equal-or-newer cloud version ALWAYS wins regardless of clock skew.
  const incomingIsAuthoritativeCloud =
    Boolean(incomingProfile.__cloudSynced) &&
    (!base.__cloudSynced || incomingCloudVersion >= baseCloudVersion);

  if (!forceIncoming && !incomingIsAuthoritativeCloud) {
    const baseTs = parseProfileTimestamp(base);
    const incomingTs = parseProfileTimestamp(incomingProfile);
    if (baseTs > 0 && incomingTs > 0 && incomingTs < baseTs) {
      return base;
    }
  }

  const merged: Record<string, any> = { ...base };
  for (const [key, value] of Object.entries(incomingProfile)) {
    if (value === undefined) continue;
    if (
      (key === 'sectionLayouts' ||
        key === 'projectsShowcaseConfig' ||
        key === 'projectsCarouselConfig' ||
        key === 'articlesShowcaseConfig' ||
        key === 'engineeringStackConfig') &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      merged[key] = {
        ...(base[key] && typeof base[key] === 'object' ? base[key] : {}),
        ...value,
      };
    } else {
      merged[key] = value;
    }
  }

  if (incomingProfile.updatedAt) {
    merged.updatedAt = incomingProfile.updatedAt;
  }
  if (incomingCloudVersion > 0) {
    merged.__cloudVersion = Math.max(baseCloudVersion, incomingCloudVersion);
    merged.__cloudSynced = true;
    merged.__unsyncedLocalEdit = false;
  }
  return merged;
}

export interface FirestoreFetchResult {
  profile: Record<string, any> | null;
  exists: boolean;
  errorCode?: string;
  errorMessage?: string;
}

export async function fetchProfileFromFirestoreDetailed(): Promise<FirestoreFetchResult> {
  try {
    const snap = await getDoc(
      doc(db, PUBLIC_PROFILE_COLLECTION, PUBLIC_PROFILE_DOC_ID)
    );
    if (!snap.exists()) {
      return { profile: null, exists: false };
    }
    return {
      profile: deserializeFirestoreProfile(snap.data()),
      exists: true,
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.GET, PUBLIC_PROFILE_PATH);
    } catch {
      return {
        profile: null,
        exists: false,
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

export async function fetchProfileFromFirestore(): Promise<Record<string, any> | null> {
  const result = await fetchProfileFromFirestoreDetailed();
  return result.profile;
}

export function subscribePublicProfile(
  onProfile: (cloudProfile: Record<string, any>) => void,
  onError?: (err: { code: string; message: string }) => void
): Unsubscribe {
  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, PUBLIC_PROFILE_DOC_ID);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const deserialized = deserializeFirestoreProfile(snapshot.data());
      if (deserialized) {
        onProfile(deserialized);
      }
    },
    (error) => {
      const formatted = formatFirebaseErrorMessage(error);
      onError?.(formatted);
      try {
        handleFirestoreError(error, OperationType.GET, PUBLIC_PROFILE_PATH);
      } catch {
        // Logged via structured FirestoreErrorInfo without breaking public portfolio rendering
      }
    }
  );
}

export interface FirestoreSaveResult {
  synced: boolean;
  reason?: 'not_signed_in' | 'not_admin' | 'error';
  updatedAtIso?: string;
  version?: number;
  mergedProfile?: Record<string, any>;
  errorCode?: string;
  errorMessage?: string;
  databaseId: string;
  path: string;
}

const NESTED_LAYOUT_OBJECT_KEYS = [
  'sectionLayouts',
  'projectsShowcaseConfig',
  'projectsCarouselConfig',
  'articlesShowcaseConfig',
  'engineeringStackConfig',
] as const;

export async function saveProfileToFirestore(
  flatProfile: Record<string, any>,
  options?: {
    preserveExisting?: boolean;
    preserveLayouts?: boolean;
    preserveNonEmptyStrings?: boolean;
    allowClearKeys?: string[];
  }
): Promise<FirestoreSaveResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      synced: false,
      reason: 'not_signed_in',
      errorCode: 'auth/not-signed-in',
      errorMessage: `Sign in with Google (${ADMIN_OWNER_EMAIL}) in the Cloud Sync bar above to publish layout and profile changes live to Firestore.`,
      databaseId: FIRESTORE_DATABASE_ID,
      path: PUBLIC_PROFILE_PATH,
    };
  }
  if (!isFirebaseAdminUser(user)) {
    return {
      synced: false,
      reason: 'not_admin',
      errorCode: 'auth/unauthorized-admin',
      errorMessage: `Signed in as ${user.email || 'unknown account'} (verified: ${String(user.emailVerified)}). Sign in with verified Google account ${ADMIN_OWNER_EMAIL} to publish cloud changes.`,
      databaseId: FIRESTORE_DATABASE_ID,
      path: PUBLIC_PROFILE_PATH,
    };
  }

  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, PUBLIC_PROFILE_DOC_ID);
  const preserveExisting = options?.preserveExisting !== false;
  const preserveLayouts = Boolean(options?.preserveLayouts);
  const preserveNonEmptyStrings = Boolean(options?.preserveNonEmptyStrings);
  const allowClearSet = new Set(options?.allowClearKeys || []);

  try {
    // Always read current cloud document BEFORE writing so version increments cleanly
    // AND existing sibling fields/layouts are NEVER wiped out by partial saves or stale serverless db.json defaults.
    // If the pre-read itself fails (e.g. offline / permission-denied), abort rather than performing a blind overwrite.
    let existingVersion = cachedCloudVersion;
    let existingCloudFlat: Record<string, any> | null = null;
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const rawExisting = existingSnap.data();
      const v = Number(rawExisting?.version || 0);
      if (Number.isFinite(v) && v >= 1) {
        existingVersion = Math.max(existingVersion, v);
      }
      existingCloudFlat = deserializeFirestoreProfile(rawExisting);
    }
    const nextVersion = Math.max(1, Math.floor(existingVersion) + 1);

    // Merge incoming profile fields safely onto existing Firestore cloud state
    let resolvedFlat: Record<string, any> = { ...flatProfile };
    if (preserveExisting && existingCloudFlat) {
      resolvedFlat = { ...existingCloudFlat };
      for (const [key, value] of Object.entries(flatProfile)) {
        if (value === undefined) continue;
        if (
          preserveLayouts &&
          (LAYOUT_KEYS as readonly string[]).includes(key) &&
          existingCloudFlat[key] !== undefined
        ) {
          // When saving from ProfilePage (identity/bio/photos), keep the authoritative cloud layout settings untouched
          continue;
        }
        if (
          preserveNonEmptyStrings &&
          !allowClearSet.has(key) &&
          value === '' &&
          typeof existingCloudFlat[key] === 'string' &&
          existingCloudFlat[key].trim().length > 0
        ) {
          // Never let an uninitialized empty string overwrite a populated Firestore field
          continue;
        }
        if (
          (NESTED_LAYOUT_OBJECT_KEYS as readonly string[]).includes(key) &&
          value &&
          typeof value === 'object' &&
          !Array.isArray(value)
        ) {
          resolvedFlat[key] = {
            ...(existingCloudFlat[key] && typeof existingCloudFlat[key] === 'object'
              ? existingCloudFlat[key]
              : {}),
            ...value,
          };
        } else {
          resolvedFlat[key] = value;
        }
      }
    }

    const updatedAtIso =
      typeof flatProfile.updatedAt === 'string' && flatProfile.updatedAt.length >= 10
        ? flatProfile.updatedAt.slice(0, 64)
        : new Date().toISOString();

    if (isResumeDataUrlTooLarge(resolvedFlat.resumeUrl)) {
      return {
        synced: false,
        reason: 'error',
        errorCode: 'firestore/resume-too-large',
        errorMessage:
          'Raw base64 PDF exceeds 500 KB and cannot be embedded inside Firestore (1 MiB document limit). Please host your PDF (e.g. Google Drive, GitHub, or Vercel /public) and paste a direct PDF URL instead.',
        databaseId: FIRESTORE_DATABASE_ID,
        path: PUBLIC_PROFILE_PATH,
      };
    }

    const heroGroup = pickGroup(resolvedFlat, HERO_KEYS);
    if (
      typeof heroGroup.heroAvatar === 'string' &&
      heroGroup.heroAvatar.startsWith('data:') &&
      heroGroup.heroPortraitUrl === heroGroup.heroAvatar
    ) {
      delete heroGroup.heroPortraitUrl;
    }

    const mediaGroup = pickGroup(resolvedFlat, MEDIA_KEYS);
    if (
      typeof mediaGroup.profileImage === 'string' &&
      mediaGroup.profileImage.startsWith('data:')
    ) {
      if (mediaGroup.websiteLogo === mediaGroup.profileImage) {
        delete mediaGroup.websiteLogo;
      }
      if (mediaGroup.logoUrl === mediaGroup.profileImage) {
        delete mediaGroup.logoUrl;
      }
    }
    if (
      typeof mediaGroup.websiteLogo === 'string' &&
      mediaGroup.websiteLogo.startsWith('data:') &&
      mediaGroup.logoUrl === mediaGroup.websiteLogo
    ) {
      delete mediaGroup.logoUrl;
    }

    const payload = {
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
      updatedAtIso,
      version: nextVersion,
      identity: pickGroup(resolvedFlat, IDENTITY_KEYS),
      about: pickGroup(resolvedFlat, ABOUT_KEYS),
      hero: heroGroup,
      media: mediaGroup,
      seo: pickGroup(resolvedFlat, SEO_KEYS),
      layout: pickGroup(resolvedFlat, LAYOUT_KEYS),
    };

    await setDoc(ref, payload);
    cachedCloudVersion = nextVersion;

    const mergedProfile = {
      ...resolvedFlat,
      updatedAt: updatedAtIso,
      __cloudVersion: nextVersion,
      __cloudSynced: true,
      __unsyncedLocalEdit: false,
    };

    return {
      synced: true,
      updatedAtIso,
      version: nextVersion,
      mergedProfile,
      databaseId: FIRESTORE_DATABASE_ID,
      path: PUBLIC_PROFILE_PATH,
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.WRITE, PUBLIC_PROFILE_PATH);
    } catch {
      return {
        synced: false,
        reason: 'error',
        errorCode: formatted.code,
        errorMessage: formatted.message,
        databaseId: FIRESTORE_DATABASE_ID,
        path: PUBLIC_PROFILE_PATH,
      };
    }
  }
}
