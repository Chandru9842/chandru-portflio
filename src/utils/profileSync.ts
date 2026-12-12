import { notifyCmsUpdate } from './notifyCmsSync';
import { saveProfileToFirestore } from '../services/firestoreProfileSync';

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

export function readLocalProfileOverrides(): Record<string, any> {
  try {
    const raw = localStorage.getItem('cms_profile_overrides');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function mergeProfileObjects(
  base: Record<string, any>,
  patch: Record<string, any>
): Record<string, any> {
  const next: Record<string, any> = {
    ...(base || {}),
    ...(patch || {}),
  };

  if (patch?.sectionLayouts && typeof patch.sectionLayouts === 'object') {
    next.sectionLayouts = {
      ...((base?.sectionLayouts && typeof base.sectionLayouts === 'object')
        ? base.sectionLayouts
        : {}),
      ...patch.sectionLayouts,
      allowVisitorLayoutSwitch: false,
    };
  }

  if (
    patch?.projectsShowcaseConfig &&
    typeof patch.projectsShowcaseConfig === 'object'
  ) {
    next.projectsShowcaseConfig = {
      ...((base?.projectsShowcaseConfig &&
      typeof base.projectsShowcaseConfig === 'object')
        ? base.projectsShowcaseConfig
        : {}),
      ...patch.projectsShowcaseConfig,
    };
  }

  if (
    patch?.articlesShowcaseConfig &&
    typeof patch.articlesShowcaseConfig === 'object'
  ) {
    next.articlesShowcaseConfig = {
      ...((base?.articlesShowcaseConfig &&
      typeof base.articlesShowcaseConfig === 'object')
        ? base.articlesShowcaseConfig
        : {}),
      ...patch.articlesShowcaseConfig,
    };
  }

  return next;
}

export function mergeLocalProfileCache(patch: Record<string, unknown>) {
  try {
    const nowIso = new Date().toISOString();
    const stampedPatch: Record<string, any> = {
      ...patch,
      updatedAt: (patch as any)?.updatedAt || nowIso,
    };
    if (patch?.sectionLayouts && typeof patch.sectionLayouts === 'object') {
      stampedPatch.sectionLayoutsUpdatedAt =
        (patch as any)?.sectionLayoutsUpdatedAt || nowIso;
    }

    const existingOverrides = readLocalProfileOverrides();
    const mergedOverrides = mergeProfileObjects(existingOverrides, stampedPatch);
    localStorage.setItem(
      'cms_profile_overrides',
      JSON.stringify(mergedOverrides)
    );

    const cachedCombined = localStorage.getItem('cms_portfolio_combined_cache');
    if (cachedCombined) {
      const parsed = JSON.parse(cachedCombined);
      if (parsed && typeof parsed === 'object') {
        parsed.profile = mergeProfileObjects(parsed.profile || {}, stampedPatch);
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
): Promise<{ ok: boolean; status?: number; profile?: Record<string, unknown>; cloudSynced?: boolean }> {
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
    return { ok: false, status: res.status };
  }

  const savedProfile = await res.json().catch(() => null);
  const nowIso = new Date().toISOString();
  const mergedResult = mergeProfileObjects(savedProfile || {}, {
    ...patch,
    updatedAt: savedProfile?.updatedAt || nowIso,
    ...(patch?.sectionLayouts
      ? {
          sectionLayoutsUpdatedAt:
            savedProfile?.sectionLayoutsUpdatedAt || nowIso,
        }
      : {}),
  });

  let cloudSynced = false;
  let cloudVersion: number | undefined;
  try {
    const cloudResult = await saveProfileToFirestore(mergedResult);
    cloudSynced = cloudResult.synced;
    cloudVersion = cloudResult.version;
  } catch {
    // Cloud sync is best-effort when Google Admin session isn't connected
  }

  const finalMerged = {
    ...mergedResult,
    __cloudSynced: cloudSynced,
    __unsyncedLocalEdit: !cloudSynced,
    ...(cloudVersion ? { __cloudVersion: cloudVersion } : {}),
  };

  mergeLocalProfileCache(finalMerged);
  notifyCmsUpdate();

  return { ok: true, status: res.status, profile: finalMerged, cloudSynced };
}
