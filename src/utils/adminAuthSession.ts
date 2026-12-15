export const ADMIN_AUTH_SESSION_KEY = 'admin_auth_session';
export const CHANDRU_ADMIN_TOKEN_KEY = 'chandru_admin_token';

export interface StoredAdminUser {
  id?: number | string;
  name: string;
  username: string;
  email: string;
  role: string;
  isDemo?: boolean;
}

export interface StoredAdminSession {
  token: string;
  refreshToken?: string;
  user: StoredAdminUser;
  authenticatedAt: number;
  expiresAt: number;
}

const DEFAULT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Persists the verified Admin session cleanly in localStorage (and mirrors to sessionStorage)
 * so creating/editing items, React re-renders, and tab refreshes never lose authentication.
 */
export function saveAdminSession(params: {
  token: string;
  refreshToken?: string;
  user: StoredAdminUser;
  ttlMs?: number;
}): StoredAdminSession {
  const now = Date.now();
  const session: StoredAdminSession = {
    token: params.token,
    refreshToken: params.refreshToken || '',
    user: params.user,
    authenticatedAt: now,
    expiresAt: now + (params.ttlMs ?? DEFAULT_SESSION_TTL_MS),
  };

  try {
    localStorage.setItem(ADMIN_AUTH_SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(CHANDRU_ADMIN_TOKEN_KEY, session.token);
    localStorage.setItem('admin_token', session.token);
    localStorage.setItem('alex_dev_jwt_token', session.token);
    localStorage.setItem('admin_user', JSON.stringify(session.user));
    if (session.refreshToken) {
      localStorage.setItem('admin_refresh_token', session.refreshToken);
    }
    if (!session.user.isDemo) {
      localStorage.setItem('admin_remember', 'true');
      localStorage.removeItem('is_demo_session');
      sessionStorage.removeItem('is_demo_session');
    } else {
      localStorage.setItem('is_demo_session', 'true');
      sessionStorage.setItem('is_demo_session', 'true');
    }
  } catch {
    // Ignore storage quota errors
  }

  try {
    sessionStorage.setItem(ADMIN_AUTH_SESSION_KEY, JSON.stringify(session));
    sessionStorage.setItem(CHANDRU_ADMIN_TOKEN_KEY, session.token);
    sessionStorage.setItem('admin_token', session.token);
    sessionStorage.setItem('alex_dev_jwt_token', session.token);
    sessionStorage.setItem('admin_user', JSON.stringify(session.user));
    if (session.refreshToken) {
      sessionStorage.setItem('admin_refresh_token', session.refreshToken);
    }
  } catch {
    // Ignore sessionStorage errors
  }

  return session;
}

/**
 * Reads the persisted Admin session from localStorage (with graceful migration from legacy keys).
 * Never mutates or clears the session on transient errors.
 */
export function readAdminSession(): StoredAdminSession | null {
  try {
    const raw =
      localStorage.getItem(ADMIN_AUTH_SESSION_KEY) ||
      sessionStorage.getItem(ADMIN_AUTH_SESSION_KEY);
    const parsed = safeParseJson<StoredAdminSession>(raw);
    if (parsed && typeof parsed.token === 'string' && parsed.token.trim().length > 0) {
      if (!parsed.expiresAt || parsed.expiresAt > Date.now()) {
        return parsed;
      }
    }

    // Primary chandru_admin_token & backward-compatible migration from legacy keys
    const legacyToken =
      localStorage.getItem(CHANDRU_ADMIN_TOKEN_KEY) ||
      sessionStorage.getItem(CHANDRU_ADMIN_TOKEN_KEY) ||
      localStorage.getItem('admin_token') ||
      sessionStorage.getItem('admin_token') ||
      localStorage.getItem('alex_dev_jwt_token') ||
      sessionStorage.getItem('alex_dev_jwt_token') ||
      '';
    if (!legacyToken.trim()) return null;

    const legacyUser =
      safeParseJson<StoredAdminUser>(
        localStorage.getItem('admin_user') || sessionStorage.getItem('admin_user')
      ) || {
        id: 1,
        name: 'Chandru Mohan',
        username: 'chandru',
        email: 'chandrumohan550@gmail.com',
        role: 'ROLE_ADMIN',
        isDemo:
          sessionStorage.getItem('is_demo_session') === 'true' ||
          localStorage.getItem('is_demo_session') === 'true' ||
          legacyToken.startsWith('demo_guest_token_'),
      };

    const legacyRefresh =
      localStorage.getItem('admin_refresh_token') ||
      sessionStorage.getItem('admin_refresh_token') ||
      '';

    return saveAdminSession({
      token: legacyToken.trim(),
      refreshToken: legacyRefresh,
      user: legacyUser,
    });
  } catch {
    return null;
  }
}

export function getStoredAdminToken(): string {
  const session = readAdminSession();
  if (session?.token) return session.token;
  try {
    return (
      localStorage.getItem(CHANDRU_ADMIN_TOKEN_KEY) ||
      sessionStorage.getItem(CHANDRU_ADMIN_TOKEN_KEY) ||
      localStorage.getItem('admin_token') ||
      sessionStorage.getItem('admin_token') ||
      localStorage.getItem('alex_dev_jwt_token') ||
      sessionStorage.getItem('alex_dev_jwt_token') ||
      ''
    );
  } catch {
    return '';
  }
}

/**
 * Clears Admin auth session keys ONLY on explicit user Logout.
 */
export function clearAdminSession(): void {
  const keys = [
    ADMIN_AUTH_SESSION_KEY,
    CHANDRU_ADMIN_TOKEN_KEY,
    'admin_token',
    'alex_dev_jwt_token',
    'admin_jwt_token',
    'admin_refresh_token',
    'admin_user',
    'admin_remember',
    'is_demo_session',
    'is_recruiter_tour',
    'is_fresh_login',
    'dashboard_welcomed',
  ];
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {}
    try {
      sessionStorage.removeItem(key);
    } catch {}
  }
}
