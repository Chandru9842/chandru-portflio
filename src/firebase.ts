import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import appletFirebaseConfig from '../firebase-applet-config.json';

function cleanEnv(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/^["']+|["']+$/g, '').trim();
}

function cleanAuthDomain(val: unknown): string {
  return cleanEnv(val)
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
}

export const FIREBASE_PROJECT_ID = 'poetic-quarter-0rtgb';
export const FIREBASE_REGION = 'asia-southeast1';
export const FIRESTORE_DATABASE_ID =
  cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID) ||
  cleanEnv(appletFirebaseConfig.firestoreDatabaseId) ||
  'ai-studio-chandrudev-fba7ae6f-6676-4785-9018-51e02c6e1104';

const firebaseConfig = {
  apiKey:
    cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY) ||
    cleanEnv(appletFirebaseConfig.apiKey),
  authDomain:
    cleanAuthDomain(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ||
    cleanAuthDomain(appletFirebaseConfig.authDomain) ||
    `${FIREBASE_PROJECT_ID}.firebaseapp.com`,
  projectId:
    cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID) ||
    cleanEnv(appletFirebaseConfig.projectId) ||
    FIREBASE_PROJECT_ID,
  storageBucket:
    cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
    cleanEnv(appletFirebaseConfig.storageBucket) ||
    `${FIREBASE_PROJECT_ID}.firebasestorage.app`,
  messagingSenderId:
    cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    cleanEnv(appletFirebaseConfig.messagingSenderId),
  appId:
    cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID) ||
    cleanEnv(appletFirebaseConfig.appId),
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// CRITICAL: Always bind explicitly to the named Firestore database ID (never default)
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Persist Google Admin session reliably across page reloads
if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  code?: string;
  databaseId: string;
  projectId: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function extractFirebaseErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof (error as any).code === 'string') {
    return (error as any).code;
  }
  const msg = error instanceof Error ? error.message : String(error || '');
  const codeMatch = msg.match(/\((auth\/[a-z0-9-]+|firestore\/[a-z0-9-]+)\)/i);
  if (codeMatch) return codeMatch[1].toLowerCase();
  if (/permission[_-]?denied/i.test(msg)) return 'permission-denied';
  if (/not[_-]?found/i.test(msg)) return 'not-found';
  if (/unauthorized[_-]?domain/i.test(msg)) return 'auth/unauthorized-domain';
  if (/popup[_-]?blocked/i.test(msg)) return 'auth/popup-blocked';
  if (/popup[_-]?closed/i.test(msg)) return 'auth/popup-closed-by-user';
  if (/client is offline|unavailable/i.test(msg)) return 'unavailable';
  return 'unknown';
}

export function formatFirebaseErrorMessage(error: unknown): {
  code: string;
  message: string;
} {
  const code = extractFirebaseErrorCode(error);
  const rawMessage = error instanceof Error ? error.message : String(error || 'Unknown Firebase error');
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `[${code}] Domain "${host}" is not authorized in Firebase Auth. Add "${host}" under Firebase Console → Project "${FIREBASE_PROJECT_ID}" → Authentication → Settings → Authorized domains.`,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: `[${code}] Browser blocked the Google sign-in popup. Allow popups for "${host}" or click "Redirect Sign-In" below.`,
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: `[${code}] Google sign-in popup was closed before completing authentication.`,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: `[${code}] Another Google sign-in popup request is already open.`,
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: `[${code}] Your browser or network blocked the request to ${firebaseConfig.authDomain} / googleapis.com. Disable AdBlock or Brave Shields for "${host}", try "Try Redirect Sign-In", or switch DNS/network (some Wi-Fi/ISP networks block *.firebaseapp.com).`,
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        message: `[${code}] Popup auth is restricted in this browser context. Try opening the Admin Panel in a direct tab or using Redirect Sign-In.`,
      };
    case 'permission-denied':
    case 'firestore/permission-denied':
      return {
        code: 'permission-denied',
        message: `[permission-denied] Firestore rejected this request on database "${FIRESTORE_DATABASE_ID}". Verify you are signed in with verified admin account chandrumohan550@gmail.com and that firestore.rules are deployed.`,
      };
    case 'not-found':
    case 'firestore/not-found':
      return {
        code: 'not-found',
        message: `[not-found] Firestore database "${FIRESTORE_DATABASE_ID}" or document was not found in project "${FIREBASE_PROJECT_ID}".`,
      };
    case 'unavailable':
    case 'firestore/unavailable':
      return {
        code: 'unavailable',
        message: `[unavailable] Could not reach Firestore database "${FIRESTORE_DATABASE_ID}" (offline or network blocked).`,
      };
    default:
      return {
        code,
        message: code !== 'unknown' ? `[${code}] ${rawMessage}` : rawMessage,
      };
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const code = extractFirebaseErrorCode(error);
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    code,
    databaseId: FIRESTORE_DATABASE_ID,
    projectId: firebaseConfig.projectId,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
