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
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  ADMIN_OWNER_EMAIL,
  isFirebaseAdminUser,
  PUBLIC_PROFILE_COLLECTION,
} from './firestoreProfileSync';

export const PORTFOLIO_LIST_SECTION_IDS = [
  'projects',
  'articles',
  'coding_profiles',
  'skills',
  'tools',
  'experience',
  'education',
  'certificates',
  'achievements',
  'testimonials',
] as const;

export type PortfolioListSectionDocId = (typeof PORTFOLIO_LIST_SECTION_IDS)[number];

export const CONTACT_SECTION_DOC_ID = 'contact' as const;
export const SECTIONS_DATA_DOC_ID = 'sections_data' as const;

export interface ContactSectionData {
  footer?: Record<string, any> | null;
  footerSocialLinks?: Record<string, any>[];
  socialLinks?: Record<string, any>[];
  settings?: Record<string, any> | null;
  theme?: Record<string, any> | null;
  portfolioMetrics?: Record<string, any>[];
}

export interface SectionSyncResult {
  synced: boolean;
  reason?: 'not_signed_in' | 'not_admin' | 'error';
  docId: string;
  path: string;
  databaseId: string;
  updatedAtIso?: string;
  version?: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface SectionListSnapshot<T = Record<string, any>> {
  exists: boolean;
  items: T[];
  rawCount?: number;
  duplicateCount?: number;
  version: number;
  updatedAtIso: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface ContactSectionSnapshot {
  exists: boolean;
  data: ContactSectionData;
  version: number;
  updatedAtIso: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface SectionsDataSnapshot {
  exists: boolean;
  data: Record<string, any>;
  version: number;
  updatedAtIso: string;
  errorCode?: string;
  errorMessage?: string;
}

const cachedSectionVersions: Record<string, number> = {};

/**
 * Recursively sanitizes objects/arrays for Firestore:
 * - Drops `undefined` keys
 * - Converts `null` to `""` (prevents Firestore rules string validation failures)
 * - Caps oversized inline data URLs so documents stay safely below Firestore's 1MB ceiling
 */
export function sanitizeForFirestoreSection(value: unknown, depth = 0): unknown {
  if (value === undefined) return undefined;
  if (value === null) return '';
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;

  if (typeof value === 'string') {
    if (value.startsWith('data:')) {
      // Allow high-clarity ~250-450 KB WebP/JPEG certificate & project images while protecting Firestore's 1 MiB ceiling
      if (value.length > 620000) {
        return '';
      }
      return value;
    }
    return value.length > 60000 ? value.slice(0, 60000) : value;
  }

  if (depth > 8) {
    return '';
  }

  if (Array.isArray(value)) {
    const limit = depth === 0 ? 200 : 80;
    return value
      .slice(0, limit)
      .map((entry) => sanitizeForFirestoreSection(entry, depth + 1))
      .filter((entry) => entry !== undefined);
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith('__')) continue;
      const cleaned = sanitizeForFirestoreSection(v, depth + 1);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }

  return '';
}

function sanitizeItemsArray<T>(items: T[]): Record<string, unknown>[] {
  if (!Array.isArray(items)) return [];
  return items
    .slice(0, 200)
    .map((item, idx) => {
      const cleaned = sanitizeForFirestoreSection(item, 1);
      if (cleaned && typeof cleaned === 'object' && !Array.isArray(cleaned)) {
        const obj = cleaned as Record<string, unknown>;
        if (obj.displayOrder === undefined && obj.order === undefined) {
          obj.displayOrder = idx + 1;
        }
        return obj;
      }
      return { id: idx + 1, value: String(item ?? '') };
    });
}

function estimatePayloadBytes(payload: unknown): number {
  try {
    return new Blob([JSON.stringify(payload)]).size;
  } catch {
    return JSON.stringify(payload).length;
  }
}

function stripLargeDataUrlsIfOversized(items: Record<string, unknown>[]): Record<string, unknown>[] {
  if (estimatePayloadBytes(items) < 940000) {
    return items;
  }
  const stripOverThreshold = (list: Record<string, unknown>[], threshold: number): Record<string, unknown>[] => {
    const strip = (val: unknown): unknown => {
      if (typeof val === 'string' && val.startsWith('data:') && val.length > threshold) {
        return '';
      }
      if (Array.isArray(val)) return val.map(strip);
      if (val && typeof val === 'object') {
        const next: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
          next[k] = strip(v);
        }
        return next;
      }
      return val;
    };
    return list.map((item) => strip(item) as Record<string, unknown>);
  };

  let trimmed = stripOverThreshold(items, 420000);
  if (estimatePayloadBytes(trimmed) >= 940000) {
    trimmed = stripOverThreshold(trimmed, 180000);
  }
  if (estimatePayloadBytes(trimmed) >= 940000) {
    trimmed = stripOverThreshold(trimmed, 45000);
  }
  return trimmed;
}

function extractUpdatedAtIso(docData: Record<string, any> | undefined): string {
  if (!docData) return '';
  if (typeof docData.updatedAtIso === 'string' && docData.updatedAtIso) {
    return docData.updatedAtIso;
  }
  if (docData.updatedAt && typeof docData.updatedAt.toDate === 'function') {
    try {
      return docData.updatedAt.toDate().toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

export const DEDUPLICATED_LIST_SECTIONS = new Set<PortfolioListSectionDocId>([
  'projects',
  'experience',
  'certificates',
  'achievements',
]);

export type DeduplicatableSectionDocId = 'projects' | 'experience' | 'certificates' | 'achievements';

function normalizeKeyPart(val: unknown): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function getItemTimestampMs(item: Record<string, any> | undefined | null): number {
  if (!item || typeof item !== 'object') return 0;
  const candidates = [item.updatedAtIso, item.updatedAt, item.modifiedAt, item.createdAt];
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      return candidate;
    }
    if (typeof candidate === 'string') {
      const parsed = Date.parse(candidate);
      if (Number.isFinite(parsed)) return parsed;
    }
    if (typeof candidate === 'object' && typeof (candidate as any).toDate === 'function') {
      try {
        const ms = (candidate as any).toDate().getTime();
        if (Number.isFinite(ms)) return ms;
      } catch {
        // ignore invalid timestamp object
      }
    }
  }
  return 0;
}

function getItemContentKeys(docId: PortfolioListSectionDocId, item: Record<string, any>): string[] {
  if (!item || typeof item !== 'object') return [];
  const keys: string[] = [];

  if (docId === 'projects') {
    const slug = normalizeKeyPart(item.slug);
    const title = normalizeKeyPart(item.title);
    if (slug) keys.push(`slug:${slug}`);
    if (title) keys.push(`title:${title}`);
  } else if (docId === 'experience') {
    const company = normalizeKeyPart(item.company);
    const role = normalizeKeyPart(item.role);
    const period = normalizeKeyPart(item.startDate || item.duration);
    if (company && role) {
      keys.push(`exp:${company}::${role}::${period}`);
    }
  } else if (docId === 'certificates') {
    const credId = normalizeKeyPart(item.credentialId);
    const name = normalizeKeyPart(item.name);
    const org = normalizeKeyPart(item.issuingOrganization);
    if (credId && credId.length >= 4 && credId !== 'n/a' && credId !== 'none' && credId !== '-') {
      keys.push(`cred:${credId}`);
    }
    if (name && org) {
      keys.push(`cert:${name}::${org}`);
    } else if (name) {
      keys.push(`cert-name:${name}`);
    }
  } else if (docId === 'achievements') {
    const title = normalizeKeyPart(item.title);
    const org = normalizeKeyPart(item.organization);
    if (title && org) {
      keys.push(`ach:${title}::${org}`);
    } else if (title) {
      keys.push(`ach-title:${title}`);
    }
  }

  return keys;
}

export interface DeduplicateResult<T> {
  items: T[];
  removedIds: Array<string | number>;
  removedCount: number;
}

/**
 * Deduplicates a section list by canonical item `id` (and optionally by semantic content keys
 * such as `slug` / `title` for projects, company+role+period for experience, credentialId / name+org
 * for certificates, and title+org for achievements).
 * Always keeps the most recently updated record and guarantees every returned item has a unique `id`.
 */
export function deduplicateSectionItems<T extends Record<string, any>>(
  docId: PortfolioListSectionDocId,
  rawItems: T[],
  options: { dedupeByContent?: boolean } = {}
): DeduplicateResult<T> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { items: [], removedIds: [], removedCount: 0 };
  }

  const dedupeByContent = Boolean(options.dedupeByContent);
  const removedIds: Array<string | number> = [];

  // Track max numeric id so any legacy item missing an id gets a unique safe id
  let maxNumericId = rawItems.reduce((acc, item) => {
    const n = Number(item?.id);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);

  const normalizedEntries = rawItems
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const hasValidId =
        item.id !== undefined &&
        item.id !== null &&
        String(item.id).trim() !== '';
      const resolvedId = hasValidId ? item.id : ++maxNumericId;
      return {
        item: hasValidId ? item : ({ ...item, id: resolvedId } as T),
        idKey: String(resolvedId).trim(),
        ts: getItemTimestampMs(item),
        originalIndex: idx,
        order: Number(item.displayOrder ?? item.order ?? idx + 1),
      };
    });

  // Pass 1: Strict deduplication by canonical idKey (keeps most recently updated entry)
  const byId = new Map<string, (typeof normalizedEntries)[number]>();
  for (const entry of normalizedEntries) {
    const existing = byId.get(entry.idKey);
    if (!existing) {
      byId.set(entry.idKey, entry);
      continue;
    }
    const incomingWins =
      entry.ts > existing.ts ||
      (entry.ts === existing.ts && entry.originalIndex > existing.originalIndex);
    if (incomingWins) {
      const preservedOrder = Math.min(existing.order, entry.order);
      byId.set(entry.idKey, {
        ...entry,
        order: preservedOrder,
      });
    }
    // Same ID collision — note as removed duplicate without adding to external delete list
  }

  let kept = Array.from(byId.values());
  let removedCount = normalizedEntries.length - kept.length;

  // Pass 2: Semantic content deduplication (slug / title / company+role / cert / achievement)
  if (dedupeByContent && DEDUPLICATED_LIST_SECTIONS.has(docId)) {
    const contentKeyToSlot = new Map<string, number>();
    const slots: Array<(typeof normalizedEntries)[number] | null> = [];

    for (const entry of kept) {
      const keys = getItemContentKeys(docId, entry.item);
      let matchedSlotIndex: number | undefined;
      for (const k of keys) {
        const slotIdx = contentKeyToSlot.get(k);
        if (slotIdx !== undefined && slots[slotIdx] !== null) {
          matchedSlotIndex = slotIdx;
          break;
        }
      }

      if (matchedSlotIndex === undefined) {
        const newIdx = slots.length;
        slots.push(entry);
        for (const k of keys) {
          contentKeyToSlot.set(k, newIdx);
        }
      } else {
        const existing = slots[matchedSlotIndex]!;
        const incomingWins =
          entry.ts > existing.ts ||
          (entry.ts === existing.ts && entry.originalIndex > existing.originalIndex);
        const preservedOrder = Math.min(existing.order, entry.order);

        if (incomingWins) {
          if (existing.item.id !== undefined && existing.item.id !== null) {
            removedIds.push(existing.item.id);
          }
          slots[matchedSlotIndex] = { ...entry, order: preservedOrder };
        } else {
          if (entry.item.id !== undefined && entry.item.id !== null) {
            removedIds.push(entry.item.id);
          }
          slots[matchedSlotIndex] = { ...existing, order: preservedOrder };
        }
        for (const k of keys) {
          contentKeyToSlot.set(k, matchedSlotIndex);
        }
        removedCount += 1;
      }
    }

    kept = slots.filter((s): s is (typeof normalizedEntries)[number] => s !== null);
  }

  kept.sort((a, b) => a.order - b.order || a.originalIndex - b.originalIndex);

  return {
    items: kept.map((entry) => entry.item),
    removedIds,
    removedCount,
  };
}

export function countDuplicateSectionItems<T extends Record<string, any>>(
  docId: PortfolioListSectionDocId,
  items: T[]
): number {
  if (!Array.isArray(items) || items.length < 2) return 0;
  return deduplicateSectionItems(docId, items, { dedupeByContent: true }).removedCount;
}

export function sortSectionItems<T extends Record<string, any>>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      (a?.displayOrder ?? a?.order ?? 9999) - (b?.displayOrder ?? b?.order ?? 9999)
  );
}

export async function fetchSectionListFromFirestore<T = Record<string, any>>(
  docId: PortfolioListSectionDocId
): Promise<SectionListSnapshot<T>> {
  const path = `${PUBLIC_PROFILE_COLLECTION}/${docId}`;
  try {
    const snap = await getDoc(doc(db, PUBLIC_PROFILE_COLLECTION, docId));
    if (!snap.exists()) {
      return { exists: false, items: [], rawCount: 0, duplicateCount: 0, version: 0, updatedAtIso: '' };
    }
    const raw = snap.data();
    const version = typeof raw?.version === 'number' ? raw.version : 1;
    cachedSectionVersions[docId] = Math.max(cachedSectionVersions[docId] || 0, version);
    const rawItems = Array.isArray(raw?.items) ? (raw.items as T[]) : [];
    const deduped = deduplicateSectionItems(docId, rawItems as any[], {
      dedupeByContent: DEDUPLICATED_LIST_SECTIONS.has(docId),
    });
    return {
      exists: true,
      items: deduped.items as T[],
      rawCount: rawItems.length,
      duplicateCount: deduped.removedCount,
      version,
      updatedAtIso: extractUpdatedAtIso(raw),
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return {
        exists: false,
        items: [],
        rawCount: 0,
        duplicateCount: 0,
        version: 0,
        updatedAtIso: '',
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

export async function fetchContactSectionFromFirestore(): Promise<ContactSectionSnapshot> {
  const path = `${PUBLIC_PROFILE_COLLECTION}/${CONTACT_SECTION_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, PUBLIC_PROFILE_COLLECTION, CONTACT_SECTION_DOC_ID));
    if (!snap.exists()) {
      return { exists: false, data: {}, version: 0, updatedAtIso: '' };
    }
    const raw = snap.data();
    const version = typeof raw?.version === 'number' ? raw.version : 1;
    cachedSectionVersions[CONTACT_SECTION_DOC_ID] = Math.max(
      cachedSectionVersions[CONTACT_SECTION_DOC_ID] || 0,
      version
    );
    const data =
      raw?.data && typeof raw.data === 'object' ? (raw.data as ContactSectionData) : {};
    return {
      exists: true,
      data,
      version,
      updatedAtIso: extractUpdatedAtIso(raw),
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return {
        exists: false,
        data: {},
        version: 0,
        updatedAtIso: '',
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

export async function fetchSectionsDataFromFirestore(): Promise<SectionsDataSnapshot> {
  const path = `${PUBLIC_PROFILE_COLLECTION}/${SECTIONS_DATA_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, PUBLIC_PROFILE_COLLECTION, SECTIONS_DATA_DOC_ID));
    if (!snap.exists()) {
      return { exists: false, data: {}, version: 0, updatedAtIso: '' };
    }
    const raw = snap.data();
    const version = typeof raw?.version === 'number' ? raw.version : 1;
    cachedSectionVersions[SECTIONS_DATA_DOC_ID] = Math.max(
      cachedSectionVersions[SECTIONS_DATA_DOC_ID] || 0,
      version
    );
    const data =
      raw?.data && typeof raw.data === 'object' ? (raw.data as Record<string, any>) : {};
    return {
      exists: true,
      data,
      version,
      updatedAtIso: extractUpdatedAtIso(raw),
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return {
        exists: false,
        data: {},
        version: 0,
        updatedAtIso: '',
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

export async function saveSectionListToFirestore<T>(
  docId: PortfolioListSectionDocId,
  items: T[]
): Promise<SectionSyncResult> {
  const path = `${PUBLIC_PROFILE_COLLECTION}/${docId}`;
  const user = auth.currentUser;
  if (!user) {
    return {
      synced: false,
      reason: 'not_signed_in',
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
    };
  }
  if (!isFirebaseAdminUser(user)) {
    return {
      synced: false,
      reason: 'not_admin',
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
      errorCode: 'auth/unauthorized-admin',
      errorMessage: `Signed in as ${user.email || 'unknown'} (verified: ${String(user.emailVerified)}). Sign in with verified Google account ${ADMIN_OWNER_EMAIL} to publish live.`,
    };
  }

  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, docId);
  try {
    // Always fetch latest cloud document first so version increments safely and we never blindly overwrite on offline errors
    let existingVersion = cachedSectionVersions[docId] || 0;
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const v = Number(existingSnap.data()?.version || 0);
      if (Number.isFinite(v) && v >= 1) {
        existingVersion = Math.max(existingVersion, v);
      }
    }

    const nextVersion = Math.max(1, existingVersion + 1);
    const updatedAtIso = new Date().toISOString();
    const uniqueById = deduplicateSectionItems(docId, items as any[], { dedupeByContent: false }).items;
    const sanitizedItems = stripLargeDataUrlsIfOversized(sanitizeItemsArray(uniqueById));

    const payload = {
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
      updatedAtIso,
      version: nextVersion,
      items: sanitizedItems,
    };

    await setDoc(ref, payload);
    cachedSectionVersions[docId] = nextVersion;

    return {
      synced: true,
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
      updatedAtIso,
      version: nextVersion,
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      return {
        synced: false,
        reason: 'error',
        docId,
        path,
        databaseId: FIRESTORE_DATABASE_ID,
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

function nonDestructiveMergeMap(
  existingObj: Record<string, unknown>,
  incomingObj: Record<string, unknown>
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...existingObj };
  for (const [k, v] of Object.entries(incomingObj)) {
    if (v === undefined) continue;
    const prevVal = existingObj[k];
    if (
      v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      prevVal &&
      typeof prevVal === 'object' &&
      !Array.isArray(prevVal)
    ) {
      merged[k] = {
        ...(prevVal as Record<string, unknown>),
        ...(v as Record<string, unknown>),
      };
    } else {
      merged[k] = v;
    }
  }
  return merged;
}

export async function saveContactSectionToFirestore(
  partialData: Partial<ContactSectionData>
): Promise<SectionSyncResult> {
  const docId = CONTACT_SECTION_DOC_ID;
  const path = `${PUBLIC_PROFILE_COLLECTION}/${docId}`;
  const user = auth.currentUser;
  if (!user) {
    return {
      synced: false,
      reason: 'not_signed_in',
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
    };
  }
  if (!isFirebaseAdminUser(user)) {
    return {
      synced: false,
      reason: 'not_admin',
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
      errorCode: 'auth/unauthorized-admin',
      errorMessage: `Signed in as ${user.email || 'unknown'}. Sign in with verified Google account ${ADMIN_OWNER_EMAIL} to publish live.`,
    };
  }

  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, docId);
  try {
    // Always fetch latest cloud document first; never blindly overwrite existing keys if pre-read fails
    let existingVersion = cachedSectionVersions[docId] || 0;
    let existingData: Record<string, unknown> = {};
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const raw = existingSnap.data();
      const v = Number(raw?.version || 0);
      if (Number.isFinite(v) && v >= 1) {
        existingVersion = Math.max(existingVersion, v);
      }
      if (raw?.data && typeof raw.data === 'object') {
        existingData = raw.data as Record<string, unknown>;
      }
    }

    const nextVersion = Math.max(1, existingVersion + 1);
    const updatedAtIso = new Date().toISOString();
    const cleanedPartial = sanitizeForFirestoreSection(partialData, 1) as Record<string, unknown>;
    const mergedData = nonDestructiveMergeMap(existingData, cleanedPartial);

    const payload = {
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
      updatedAtIso,
      version: nextVersion,
      data: mergedData,
    };

    await setDoc(ref, payload);
    cachedSectionVersions[docId] = nextVersion;

    return {
      synced: true,
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
      updatedAtIso,
      version: nextVersion,
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      return {
        synced: false,
        reason: 'error',
        docId,
        path,
        databaseId: FIRESTORE_DATABASE_ID,
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

export async function saveSectionsDataToFirestore(
  partialData: Record<string, any>
): Promise<SectionSyncResult> {
  const docId = SECTIONS_DATA_DOC_ID;
  const path = `${PUBLIC_PROFILE_COLLECTION}/${docId}`;
  const user = auth.currentUser;
  if (!user) {
    return {
      synced: false,
      reason: 'not_signed_in',
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
    };
  }
  if (!isFirebaseAdminUser(user)) {
    return {
      synced: false,
      reason: 'not_admin',
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
      errorCode: 'auth/unauthorized-admin',
      errorMessage: `Signed in as ${user.email || 'unknown'}. Sign in with verified Google account ${ADMIN_OWNER_EMAIL} to publish live.`,
    };
  }

  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, docId);
  try {
    let existingVersion = cachedSectionVersions[docId] || 0;
    let existingData: Record<string, unknown> = {};
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const raw = existingSnap.data();
      const v = Number(raw?.version || 0);
      if (Number.isFinite(v) && v >= 1) {
        existingVersion = Math.max(existingVersion, v);
      }
      if (raw?.data && typeof raw.data === 'object') {
        existingData = raw.data as Record<string, unknown>;
      }
    }

    const nextVersion = Math.max(1, existingVersion + 1);
    const updatedAtIso = new Date().toISOString();
    const cleanedPartial = sanitizeForFirestoreSection(partialData, 1) as Record<string, unknown>;
    const mergedData = nonDestructiveMergeMap(existingData, cleanedPartial);

    const payload = {
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
      updatedAtIso,
      version: nextVersion,
      data: mergedData,
    };

    await setDoc(ref, payload);
    cachedSectionVersions[docId] = nextVersion;

    return {
      synced: true,
      docId,
      path,
      databaseId: FIRESTORE_DATABASE_ID,
      updatedAtIso,
      version: nextVersion,
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      return {
        synced: false,
        reason: 'error',
        docId,
        path,
        databaseId: FIRESTORE_DATABASE_ID,
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }
}

export interface AllPortfolioSectionsFetch {
  lists: Partial<Record<PortfolioListSectionDocId, SectionListSnapshot<any>>>;
  contact: ContactSectionSnapshot;
  sectionsData: SectionsDataSnapshot;
}

export async function fetchAllPortfolioSectionsFromFirestore(): Promise<AllPortfolioSectionsFetch> {
  const listPromises = PORTFOLIO_LIST_SECTION_IDS.map(async (id) => {
    const snap = await fetchSectionListFromFirestore(id);
    return [id, snap] as const;
  });
  const [listEntries, contact, sectionsData] = await Promise.all([
    Promise.all(listPromises),
    fetchContactSectionFromFirestore(),
    fetchSectionsDataFromFirestore(),
  ]);
  const lists: Partial<Record<PortfolioListSectionDocId, SectionListSnapshot<any>>> = {};
  for (const [id, snap] of listEntries) {
    lists[id] = snap;
  }
  return { lists, contact, sectionsData };
}

export interface AllSectionsRealtimeCallbacks {
  onListSection: (
    docId: PortfolioListSectionDocId,
    items: any[],
    meta: { version: number; updatedAtIso: string; duplicateCount: number }
  ) => void;
  onContactSection: (data: ContactSectionData, meta: { version: number; updatedAtIso: string }) => void;
  onError?: (docId: string, err: { code: string; message: string }) => void;
}

export function subscribeAllPortfolioSections(
  callbacks: AllSectionsRealtimeCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  for (const docId of PORTFOLIO_LIST_SECTION_IDS) {
    const path = `${PUBLIC_PROFILE_COLLECTION}/${docId}`;
    const ref = doc(db, PUBLIC_PROFILE_COLLECTION, docId);
    const unsub = onSnapshot(
      ref,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const raw = snapshot.data();
        const version = typeof raw?.version === 'number' ? raw.version : 1;
        cachedSectionVersions[docId] = Math.max(cachedSectionVersions[docId] || 0, version);
        const rawItems = Array.isArray(raw?.items) ? raw.items : [];
        const deduped = deduplicateSectionItems(docId, rawItems, {
          dedupeByContent: DEDUPLICATED_LIST_SECTIONS.has(docId),
        });
        callbacks.onListSection(docId, deduped.items, {
          version,
          updatedAtIso: extractUpdatedAtIso(raw),
          duplicateCount: deduped.removedCount,
        });
      },
      (error) => {
        const formatted = formatFirebaseErrorMessage(error);
        callbacks.onError?.(docId, formatted);
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          // Structured error logged without crashing UI
        }
      }
    );
    unsubs.push(unsub);
  }

  const contactPath = `${PUBLIC_PROFILE_COLLECTION}/${CONTACT_SECTION_DOC_ID}`;
  const contactRef = doc(db, PUBLIC_PROFILE_COLLECTION, CONTACT_SECTION_DOC_ID);
  const contactUnsub = onSnapshot(
    contactRef,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const raw = snapshot.data();
      const version = typeof raw?.version === 'number' ? raw.version : 1;
      cachedSectionVersions[CONTACT_SECTION_DOC_ID] = Math.max(
        cachedSectionVersions[CONTACT_SECTION_DOC_ID] || 0,
        version
      );
      const data =
        raw?.data && typeof raw.data === 'object' ? (raw.data as ContactSectionData) : {};
      callbacks.onContactSection(data, {
        version,
        updatedAtIso: extractUpdatedAtIso(raw),
      });
    },
    (error) => {
      const formatted = formatFirebaseErrorMessage(error);
      callbacks.onError?.(CONTACT_SECTION_DOC_ID, formatted);
      try {
        handleFirestoreError(error, OperationType.GET, contactPath);
      } catch {
        // Structured error logged without crashing UI
      }
    }
  );
  unsubs.push(contactUnsub);

  return () => {
    for (const unsub of unsubs) {
      try {
        unsub();
      } catch {
        // Ignore cleanup errors
      }
    }
  };
}

/**
 * Seeds ONLY missing portfolio_public section documents from current Admin state / db.json
 * when explicitly triggered by the signed-in verified admin (never auto-runs on mount).
 */
export async function seedMissingSectionsToFirestore(seed: {
  lists: Partial<Record<PortfolioListSectionDocId, any[]>>;
  contact?: Partial<ContactSectionData>;
}): Promise<{
  seededDocs: string[];
  skippedExisting: string[];
  failed: { docId: string; code: string; message: string }[];
  updatedAtIso: string;
}> {
  const seededDocs: string[] = [];
  const skippedExisting: string[] = [];
  const failed: { docId: string; code: string; message: string }[] = [];
  const nowIso = new Date().toISOString();

  for (const docId of PORTFOLIO_LIST_SECTION_IDS) {
    const items = seed.lists[docId];
    if (!Array.isArray(items)) continue;
    const current = await fetchSectionListFromFirestore(docId);
    if (current.errorCode) {
      // NEVER treat a transient read error as a missing doc — abort seeding this doc so cloud data is never overwritten
      failed.push({
        docId,
        code: current.errorCode,
        message: current.errorMessage || `Could not verify existing ${docId} document in Firestore.`,
      });
      continue;
    }
    if (current.exists) {
      skippedExisting.push(docId);
      continue;
    }
    const res = await saveSectionListToFirestore(docId, items);
    if (res.synced) {
      seededDocs.push(docId);
    } else {
      failed.push({
        docId,
        code: res.errorCode || res.reason || 'unknown',
        message: res.errorMessage || `Failed to seed ${docId}`,
      });
    }
  }

  if (seed.contact) {
    const currentContact = await fetchContactSectionFromFirestore();
    if (currentContact.errorCode) {
      failed.push({
        docId: CONTACT_SECTION_DOC_ID,
        code: currentContact.errorCode,
        message: currentContact.errorMessage || 'Could not verify existing contact document in Firestore.',
      });
    } else if (currentContact.exists) {
      skippedExisting.push(CONTACT_SECTION_DOC_ID);
    } else {
      const res = await saveContactSectionToFirestore(seed.contact);
      if (res.synced) {
        seededDocs.push(CONTACT_SECTION_DOC_ID);
      } else {
        failed.push({
          docId: CONTACT_SECTION_DOC_ID,
          code: res.errorCode || res.reason || 'unknown',
          message: res.errorMessage || 'Failed to seed contact',
        });
      }
    }
  }

  return { seededDocs, skippedExisting, failed, updatedAtIso: nowIso };
}

export interface CleanDuplicatesResult<T> {
  cleanedItems: T[];
  removedIds: Array<string | number>;
  removedCount: number;
  syncResult: SectionSyncResult | null;
}

/**
 * Scans the authoritative Firestore document (`portfolio_public/{docId}`), keeps the most
 * recently updated entry for any matching `id` / `slug` / `title` (or semantic key),
 * removes duplicates, normalizes `displayOrder`, and writes the clean list back to Firestore.
 */
export async function cleanDuplicateSectionItemsInFirestore<T extends Record<string, any>>(
  docId: DeduplicatableSectionDocId,
  fallbackItems: T[]
): Promise<CleanDuplicatesResult<T>> {
  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, docId);
  let sourceItems: T[] = Array.isArray(fallbackItems) ? fallbackItems : [];
  let docExisted = false;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      docExisted = true;
      const raw = snap.data();
      if (Array.isArray(raw?.items)) {
        sourceItems = raw.items as T[];
      }
    }
  } catch {
    // Fall back to current in-memory items if cloud read fails temporarily
  }

  const deduped = deduplicateSectionItems(docId, sourceItems, { dedupeByContent: true });
  const normalized = deduped.items.map((item, idx) => ({
    ...item,
    displayOrder: idx + 1,
  })) as T[];

  let syncResult: SectionSyncResult | null = null;
  if (deduped.removedCount > 0 || !docExisted) {
    syncResult = await saveSectionListToFirestore(docId, normalized);
  }

  return {
    cleanedItems: normalized,
    removedIds: deduped.removedIds,
    removedCount: deduped.removedCount,
    syncResult,
  };
}

