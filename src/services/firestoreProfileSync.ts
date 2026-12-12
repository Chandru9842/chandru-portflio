import {
  getRedirectResult,
  onAuthStateChanged,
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
  'resumeUrl',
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
  'coverImage',
  'heroBackground',
  'websiteLogo',
  'logoUrl',
  'logoText',
  'faviconUrl',
  'ogImage',
] as const;

const SEO_KEYS = [
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'ogTitle',
  'ogDescription',
  'contactHeading',
  'contactDescription',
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
  heroAvatar: 220000,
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
};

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
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInAdminGoogleRedirect(): Promise<void> {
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
    return value;
  }

  if (typeof value === 'string') {
    const maxLen = STRING_MAX_LENGTHS[key];
    // Protect Firestore 1MB document limit against oversized inline base64 blobs
    if (value.startsWith('data:') && value.length > 320000) {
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

  // Keep websiteLogo and logoUrl mirrored when deserializing from Firestore
  if (typeof flat.websiteLogo === 'string' && flat.websiteLogo && !flat.logoUrl) {
    flat.logoUrl = flat.websiteLogo;
  } else if (typeof flat.logoUrl === 'string' && flat.logoUrl && !flat.websiteLogo) {
    flat.websiteLogo = flat.logoUrl;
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

  // If incoming is authoritative Firestore cloud data and base is NOT cloud data, always prefer cloud
  const incomingIsAuthoritativeCloud = Boolean(incomingProfile.__cloudSynced) && !base.__cloudSynced;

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
  errorCode?: string;
  errorMessage?: string;
  databaseId: string;
  path: string;
}

export async function saveProfileToFirestore(
  flatProfile: Record<string, any>
): Promise<FirestoreSaveResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      synced: false,
      reason: 'not_signed_in',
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
  try {
    // Always read current cloud version before writing so alternating between two laptops never trips version checks
    let existingVersion = cachedCloudVersion;
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        const v = Number(existingSnap.data()?.version || 0);
        if (Number.isFinite(v) && v >= 1) {
          existingVersion = Math.max(existingVersion, v);
        }
      }
    } catch {
      // Proceed with cachedCloudVersion if pre-read fails (e.g. brand-new doc)
    }
    const nextVersion = Math.max(1, existingVersion + 1);

    const updatedAtIso =
      typeof flatProfile.updatedAt === 'string' && flatProfile.updatedAt.length >= 10
        ? flatProfile.updatedAt.slice(0, 64)
        : new Date().toISOString();

    const mediaGroup = pickGroup(flatProfile, MEDIA_KEYS);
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
      identity: pickGroup(flatProfile, IDENTITY_KEYS),
      about: pickGroup(flatProfile, ABOUT_KEYS),
      hero: pickGroup(flatProfile, HERO_KEYS),
      media: mediaGroup,
      seo: pickGroup(flatProfile, SEO_KEYS),
      layout: pickGroup(flatProfile, LAYOUT_KEYS),
    };

    await setDoc(ref, payload);
    cachedCloudVersion = nextVersion;

    return {
      synced: true,
      updatedAtIso,
      version: nextVersion,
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
