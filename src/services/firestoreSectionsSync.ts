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
      // Protect Firestore 1MB document limit against huge uncompressed inline images inside lists
      if (value.length > 160000) {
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
  if (estimatePayloadBytes(items) < 850000) {
    return items;
  }
  const strip = (val: unknown): unknown => {
    if (typeof val === 'string' && val.startsWith('data:') && val.length > 35000) {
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
  return items.map((item) => strip(item) as Record<string, unknown>);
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
      return { exists: false, items: [], version: 0, updatedAtIso: '' };
    }
    const raw = snap.data();
    const version = typeof raw?.version === 'number' ? raw.version : 1;
    cachedSectionVersions[docId] = Math.max(cachedSectionVersions[docId] || 0, version);
    const items = Array.isArray(raw?.items) ? (raw.items as T[]) : [];
    return {
      exists: true,
      items,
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
    const sanitizedItems = stripLargeDataUrlsIfOversized(sanitizeItemsArray(items));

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
  onListSection: (docId: PortfolioListSectionDocId, items: any[], meta: { version: number; updatedAtIso: string }) => void;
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
        const items = Array.isArray(raw?.items) ? raw.items : [];
        callbacks.onListSection(docId, items, {
          version,
          updatedAtIso: extractUpdatedAtIso(raw),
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
