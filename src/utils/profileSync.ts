import { notifyCmsUpdate } from './notifyCmsSync';

export function getAdminAuthToken(): string {
  try {
    return (
      localStorage.getItem('admin_token') ||
      localStorage.getItem('admin_jwt_token') ||
      localStorage.getItem('alex_dev_jwt_token') ||
      sessionStorage.getItem('admin_token') ||
      sessionStorage.getItem('admin_jwt_token') ||
      ''
    );
  } catch {
    return '';
  }
}

export function mergeLocalProfileCache(patch: Record<string, unknown>) {
  try {
    const existingOverrides = JSON.parse(
      localStorage.getItem('cms_profile_overrides') || '{}'
    );
    localStorage.setItem(
      'cms_profile_overrides',
      JSON.stringify({ ...existingOverrides, ...patch })
    );
    const cachedCombined = localStorage.getItem('cms_portfolio_combined_cache');
    if (cachedCombined) {
      const parsed = JSON.parse(cachedCombined);
      if (parsed && typeof parsed === 'object') {
        parsed.profile = { ...(parsed.profile || {}), ...patch };
        localStorage.setItem(
          'cms_portfolio_combined_cache',
          JSON.stringify(parsed)
        );
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveProfilePatch(
  patch: Record<string, unknown>
): Promise<{ ok: boolean; profile?: Record<string, unknown> }> {
  const token = getAdminAuthToken();
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(patch),
  });

  if (!res.ok) {
    return { ok: false };
  }

  const savedProfile = await res.json().catch(() => null);
  mergeLocalProfileCache(savedProfile ? { ...savedProfile, ...patch } : patch);
  notifyCmsUpdate();
  return { ok: true, profile: savedProfile || patch };
}
