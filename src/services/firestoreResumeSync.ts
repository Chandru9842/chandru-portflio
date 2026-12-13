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

export const RESUME_DOC_ID = 'resume';
export const RESUME_DOC_PATH = `${PUBLIC_PROFILE_COLLECTION}/${RESUME_DOC_ID}`;
export const CLOUD_RESUME_POINTER = 'firestore://portfolio_public/resume';

export const RESUME_CHUNK_DOC_IDS = [
  'resume_chunk_0',
  'resume_chunk_1',
  'resume_chunk_2',
  'resume_chunk_3',
  'resume_chunk_4',
  'resume_chunk_5',
  'resume_chunk_6',
  'resume_chunk_7',
] as const;

const INLINE_DATA_URL_MAX_CHARS = 650_000; // ~480 KB raw PDF fits in a single doc
const CHUNK_CHAR_SIZE = 600_000; // Well under Firestore's 1 MiB document ceiling
export const MAX_CLOUD_RESUME_DATA_URL_CHARS =
  CHUNK_CHAR_SIZE * RESUME_CHUNK_DOC_IDS.length; // 4,800,000 base64 chars (~3.5 MB raw PDF)
export const MAX_CLOUD_RESUME_PDF_BYTES = Math.floor(3.5 * 1024 * 1024); // 3.5 MB

export interface CloudResumePayloadInput {
  id?: number;
  title?: string;
  version?: string;
  description?: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  fileUrl: string;
  isDownloadEnabled?: boolean;
  updatedAt?: string;
}

export interface CloudSyncedResume {
  id: number;
  title: string;
  version: string;
  description: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  isActive: boolean;
  isDownloadEnabled: boolean;
  storageMode: 'url' | 'inline' | 'chunked';
  updatedAt: string;
  uploadedAt: string;
  __cloudSynced: true;
  __cloudVersion: number;
}

export interface CloudResumeSaveResult {
  synced: boolean;
  storageMode?: 'url' | 'inline' | 'chunked';
  chunkCount?: number;
  updatedAtIso?: string;
  version?: number;
  reason?: 'not_signed_in' | 'not_admin' | 'too_large' | 'error';
  errorCode?: string;
  errorMessage?: string;
  databaseId: string;
  path: string;
}

let cachedResumeDocVersion = 0;
const cachedChunkVersions: Record<string, number> = {};

async function readExistingDocVersion(docId: string): Promise<number> {
  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const v = Number(snap.data()?.version || 0);
      if (Number.isFinite(v) && v >= 1) {
        return Math.floor(v);
      }
    }
  } catch {
    // Fall back to cached version if read fails transiently
  }
  return docId === RESUME_DOC_ID
    ? cachedResumeDocVersion
    : cachedChunkVersions[docId] || 0;
}

function isRemoteHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export async function saveActiveResumeToFirestore(
  input: CloudResumePayloadInput
): Promise<CloudResumeSaveResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      synced: false,
      reason: 'not_signed_in',
      errorCode: 'auth/not-signed-in',
      errorMessage: `Sign in with Google (${ADMIN_OWNER_EMAIL}) in the Cloud Sync bar above to sync your Resume PDF live across Chrome, Edge, and all devices.`,
      databaseId: FIRESTORE_DATABASE_ID,
      path: RESUME_DOC_PATH,
    };
  }
  if (!isFirebaseAdminUser(user)) {
    return {
      synced: false,
      reason: 'not_admin',
      errorCode: 'auth/unauthorized-admin',
      errorMessage: `Signed in as ${user.email || 'unknown account'}. Sign in with verified Google account ${ADMIN_OWNER_EMAIL} to publish your Resume PDF.`,
      databaseId: FIRESTORE_DATABASE_ID,
      path: RESUME_DOC_PATH,
    };
  }

  const trimmedUrl = (input.fileUrl || '').trim();
  if (!trimmedUrl) {
    return {
      synced: false,
      reason: 'error',
      errorCode: 'firestore/empty-resume',
      errorMessage: 'Resume file or URL is empty.',
      databaseId: FIRESTORE_DATABASE_ID,
      path: RESUME_DOC_PATH,
    };
  }

  const isDataUrl = trimmedUrl.startsWith('data:');
  if (isDataUrl && trimmedUrl.length > MAX_CLOUD_RESUME_DATA_URL_CHARS) {
    const approxMb = ((trimmedUrl.length * 0.75) / (1024 * 1024)).toFixed(2);
    return {
      synced: false,
      reason: 'too_large',
      errorCode: 'firestore/resume-too-large',
      errorMessage: `PDF (${approxMb} MB) exceeds the 3.5 MB direct Firestore cloud limit. Compress the PDF under 3.5 MB or paste a Google Drive / direct PDF link in the Cloud Resume URL bar above.`,
      databaseId: FIRESTORE_DATABASE_ID,
      path: RESUME_DOC_PATH,
    };
  }

  const updatedAtIso = (input.updatedAt || new Date().toISOString()).slice(0, 64);
  const fileName = (input.fileName || 'Chandru_Mohan_Resume.pdf').trim().slice(0, 255);
  const fileType = (input.fileType || 'application/pdf').trim().slice(0, 128);
  const title = (input.title || fileName.replace(/\.[^/.]+$/, '') || 'Chandru Mohan Resume')
    .trim()
    .slice(0, 200);
  const resumeVersionLabel = (input.version || '1.0').trim().slice(0, 64);
  const description = (input.description || '').trim().slice(0, 2000);
  const fileSize =
    typeof input.fileSize === 'number' && Number.isFinite(input.fileSize) && input.fileSize >= 0
      ? Math.floor(input.fileSize)
      : isDataUrl
        ? Math.floor(trimmedUrl.length * 0.75)
        : 0;
  const resumeId =
    typeof input.id === 'number' && Number.isFinite(input.id) ? Math.floor(input.id) : 1;
  const isDownloadEnabled = input.isDownloadEnabled !== false;

  try {
    const existingVersion = await readExistingDocVersion(RESUME_DOC_ID);
    const nextVersion = Math.max(1, existingVersion + 1);

    let storageMode: 'url' | 'inline' | 'chunked' = 'url';
    let chunkCount = 0;
    const manifestData: Record<string, unknown> = {
      id: resumeId,
      title,
      version: resumeVersionLabel,
      description,
      fileName,
      fileType,
      fileSize,
      isActive: true,
      isDownloadEnabled,
      updatedAt: updatedAtIso,
      resumeRevision: nextVersion,
    };

    if (isDataUrl && trimmedUrl.length <= INLINE_DATA_URL_MAX_CHARS) {
      storageMode = 'inline';
      manifestData.storageMode = 'inline';
      manifestData.inlineDataUrl = trimmedUrl;
      manifestData.chunkCount = 0;
      manifestData.externalUrl = '';
    } else if (isDataUrl) {
      storageMode = 'chunked';
      const chunks: string[] = [];
      for (let i = 0; i < trimmedUrl.length; i += CHUNK_CHAR_SIZE) {
        chunks.push(trimmedUrl.slice(i, i + CHUNK_CHAR_SIZE));
      }
      chunkCount = chunks.length;

      // Write all chunks in parallel BEFORE updating the manifest doc so readers never observe partial data
      await Promise.all(
        chunks.map(async (chunkText, idx) => {
          const chunkDocId = RESUME_CHUNK_DOC_IDS[idx];
          const prevChunkVersion = await readExistingDocVersion(chunkDocId);
          const nextChunkVersion = Math.max(1, prevChunkVersion + 1);
          const chunkRef = doc(db, PUBLIC_PROFILE_COLLECTION, chunkDocId);
          await setDoc(chunkRef, {
            ownerUid: user.uid,
            updatedAt: serverTimestamp(),
            updatedAtIso,
            version: nextChunkVersion,
            data: {
              index: idx,
              chunk: chunkText,
              resumeRevision: nextVersion,
            },
          });
          cachedChunkVersions[chunkDocId] = nextChunkVersion;
        })
      );

      manifestData.storageMode = 'chunked';
      manifestData.chunkCount = chunkCount;
      manifestData.inlineDataUrl = '';
      manifestData.externalUrl = '';
    } else {
      storageMode = 'url';
      manifestData.storageMode = 'url';
      manifestData.externalUrl = trimmedUrl.slice(0, 4000);
      manifestData.inlineDataUrl = '';
      manifestData.chunkCount = 0;
    }

    const resumeRef = doc(db, PUBLIC_PROFILE_COLLECTION, RESUME_DOC_ID);
    await setDoc(resumeRef, {
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
      updatedAtIso,
      version: nextVersion,
      data: manifestData,
    });
    cachedResumeDocVersion = nextVersion;

    return {
      synced: true,
      storageMode,
      chunkCount,
      updatedAtIso,
      version: nextVersion,
      databaseId: FIRESTORE_DATABASE_ID,
      path: RESUME_DOC_PATH,
    };
  } catch (error) {
    const formatted = formatFirebaseErrorMessage(error);
    try {
      handleFirestoreError(error, OperationType.WRITE, RESUME_DOC_PATH);
    } catch {
      return {
        synced: false,
        reason: 'error',
        errorCode: formatted.code,
        errorMessage: formatted.message,
        databaseId: FIRESTORE_DATABASE_ID,
        path: RESUME_DOC_PATH,
      };
    }
  }
}

async function hydrateCloudResumeDoc(
  rawDoc: Record<string, any>
): Promise<CloudSyncedResume | null> {
  const d = rawDoc?.data;
  if (!d || typeof d !== 'object') return null;

  const docVersion = Number(rawDoc.version || 0);
  if (Number.isFinite(docVersion) && docVersion > 0) {
    cachedResumeDocVersion = Math.max(cachedResumeDocVersion, docVersion);
  }

  let storageMode: 'url' | 'inline' | 'chunked' =
    d.storageMode === 'inline' || d.storageMode === 'chunked' ? d.storageMode : 'url';
  let fileUrl = '';

  if (storageMode === 'inline' && typeof d.inlineDataUrl === 'string' && d.inlineDataUrl) {
    fileUrl = d.inlineDataUrl;
  } else if (storageMode === 'chunked') {
    const count = Math.min(
      RESUME_CHUNK_DOC_IDS.length,
      Math.max(0, Math.floor(Number(d.chunkCount || 0)))
    );
    if (count > 0) {
      const chunkSnaps = await Promise.all(
        RESUME_CHUNK_DOC_IDS.slice(0, count).map((chunkDocId) =>
          getDoc(doc(db, PUBLIC_PROFILE_COLLECTION, chunkDocId))
        )
      );
      const parts: string[] = [];
      let valid = true;
      for (const snap of chunkSnaps) {
        if (!snap.exists()) {
          valid = false;
          break;
        }
        const chunkData = snap.data()?.data;
        if (typeof chunkData?.chunk !== 'string') {
          valid = false;
          break;
        }
        parts.push(chunkData.chunk);
      }
      if (valid && parts.length === count) {
        fileUrl = parts.join('');
      }
    }
  } else if (typeof d.externalUrl === 'string' && d.externalUrl.trim()) {
    fileUrl = d.externalUrl.trim();
  }

  if (!fileUrl) return null;

  const updatedAtIso =
    (typeof rawDoc.updatedAtIso === 'string' && rawDoc.updatedAtIso) ||
    (typeof d.updatedAt === 'string' && d.updatedAt) ||
    new Date().toISOString();

  return {
    id: typeof d.id === 'number' ? d.id : 1,
    title: typeof d.title === 'string' && d.title ? d.title : 'Chandru Mohan Resume',
    version: typeof d.version === 'string' && d.version ? d.version : '1.0',
    description: typeof d.description === 'string' ? d.description : '',
    fileName:
      typeof d.fileName === 'string' && d.fileName ? d.fileName : 'Chandru_Mohan_Resume.pdf',
    fileUrl,
    fileType:
      typeof d.fileType === 'string' && d.fileType ? d.fileType : 'application/pdf',
    fileSize: typeof d.fileSize === 'number' ? d.fileSize : 0,
    isActive: true,
    isDownloadEnabled: d.isDownloadEnabled !== false,
    storageMode: isRemoteHttpUrl(fileUrl) ? 'url' : storageMode,
    updatedAt: updatedAtIso,
    uploadedAt: updatedAtIso,
    __cloudSynced: true,
    __cloudVersion: docVersion || 1,
  };
}

export async function fetchActiveResumeFromFirestore(): Promise<CloudSyncedResume | null> {
  try {
    const snap = await getDoc(doc(db, PUBLIC_PROFILE_COLLECTION, RESUME_DOC_ID));
    if (!snap.exists()) return null;
    return await hydrateCloudResumeDoc(snap.data());
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, RESUME_DOC_PATH);
    } catch {
      return null;
    }
  }
}

export function subscribeActiveResumeFromFirestore(
  onResume: (resume: CloudSyncedResume) => void,
  onError?: (err: { code: string; message: string }) => void
): Unsubscribe {
  const ref = doc(db, PUBLIC_PROFILE_COLLECTION, RESUME_DOC_ID);
  let latestSeq = 0;

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const seq = ++latestSeq;
      const rawData = snapshot.data();
      hydrateCloudResumeDoc(rawData)
        .then((hydrated) => {
          if (hydrated && seq === latestSeq) {
            onResume(hydrated);
          }
        })
        .catch(() => {
          // Transient chunk read error
        });
    },
    (error) => {
      const formatted = formatFirebaseErrorMessage(error);
      onError?.(formatted);
      try {
        handleFirestoreError(error, OperationType.GET, RESUME_DOC_PATH);
      } catch {
        // Logged via structured FirestoreErrorInfo
      }
    }
  );
}
