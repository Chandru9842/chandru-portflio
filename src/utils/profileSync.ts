import { notifyCmsUpdate } from './notifyCmsSync';
import {
  fetchProfileFromFirestoreDetailed,
  saveProfileToFirestore,
} from '../services/firestoreProfileSync';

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
    patch?.projectsCarouselConfig &&
    typeof patch.projectsCarouselConfig === 'object'
  ) {
    next.projectsCarouselConfig = {
      ...((base?.projectsCarouselConfig &&
      typeof base.projectsCarouselConfig === 'object')
        ? base.projectsCarouselConfig
        : {}),
      ...patch.projectsCarouselConfig,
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

  if (
    patch?.engineeringStackConfig &&
    typeof patch.engineeringStackConfig === 'object'
  ) {
    next.engineeringStackConfig = {
      ...((base?.engineeringStackConfig &&
      typeof base.engineeringStackConfig === 'object')
        ? base.engineeringStackConfig
        : {}),
      ...patch.engineeringStackConfig,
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
): Promise<{
  ok: boolean;
  status?: number;
  profile?: Record<string, unknown>;
  cloudSynced?: boolean;
  updatedAtIso?: string;
  errorCode?: string;
  errorMessage?: string;
}> {
  const token = getAdminAuthToken();
  const nowIso = new Date().toISOString();
  let apiOk = false;
  let apiStatus: number | undefined;
  let savedProfile: Record<string, any> | null = null;

  // Read authoritative Firestore profile in parallel with optional /api/profile write.
  // CRITICAL: Serverless /api/profile instances can return stale bundled db.json defaults for
  // untouched layouts/fields, so cloudProfile MUST ALWAYS take precedence over savedProfile!
  const [cloudFetch] = await Promise.all([
    fetchProfileFromFirestoreDetailed().catch(() => ({
      exists: false,
      profile: null,
      errorCode: 'firestore/read-failed',
      errorMessage: 'Failed to pre-read Firestore profile.',
    })),
    (async () => {
      try {
        const res = await fetch('/api/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(patch),
        });
        apiStatus = res.status;
        if (res.ok) {
          apiOk = true;
          savedProfile = await res.json().catch(() => null);
        }
      } catch {
        // Proceed directly to Firestore cloud publish when /api is unreachable
      }
    })(),
  ]);

  const cloudProfile = cloudFetch.exists ? cloudFetch.profile : null;
  const localOverrides = readLocalProfileOverrides();

  // Merge strictly lowest -> highest priority for local UI/cache hydration:
  // 1. Serverless /api/profile response (lowest — may contain cold db.json defaults)
  // 2. Local overrides (only when cloud doc doesn't exist yet)
  // 3. Authoritative Firestore cloud document (preserves ALL previously saved layouts & fields!)
  // 4. Incoming targeted patch (highest — exact field the user just modified)
  let authoritativeBase: Record<string, any> = savedProfile ? { ...savedProfile } : {};
  if (!cloudProfile && localOverrides && Object.keys(localOverrides).length > 0) {
    authoritativeBase = mergeProfileObjects(authoritativeBase, localOverrides);
  }
  if (cloudProfile) {
    authoritativeBase = mergeProfileObjects(authoritativeBase, cloudProfile);
  }

  const stampedPatch: Record<string, any> = {
    ...patch,
    updatedAt: nowIso,
    ...(patch?.sectionLayouts ? { sectionLayoutsUpdatedAt: nowIso } : {}),
  };

  const mergedResult = mergeProfileObjects(authoritativeBase, stampedPatch);

  // CRITICAL: When writing to Firestore, if the doc already exists (or read had an error),
  // write ONLY stampedPatch with preserveExisting: true so cold /api/profile defaults
  // NEVER leak into Firestore and overwrite untouched fields!
  const payloadForCloud =
    !cloudFetch.exists && !cloudFetch.errorCode ? mergedResult : stampedPatch;

  let cloudSynced = false;
  let cloudVersion: number | undefined;
  let updatedAtIso: string | undefined;
  let cloudMergedProfile: Record<string, any> | undefined;
  let errorCode: string | undefined;
  let errorMessage: string | undefined;

  try {
    // CRITICAL: Do NOT pass preserveLayouts: true here — saveProfilePatch IS the layout
    // writer! preserveExisting: true already deep-merges nested layout maps (sectionLayouts,
    // projectsShowcaseConfig, articlesShowcaseConfig, etc.) onto existing Firestore state
    // so changing one section's layout never overwrites any other section's layout.
    const cloudResult = await saveProfileToFirestore(payloadForCloud, {
      preserveExisting: true,
    });
    cloudSynced = cloudResult.synced;
    cloudVersion = cloudResult.version;
    updatedAtIso = cloudResult.updatedAtIso;
    cloudMergedProfile = cloudResult.mergedProfile;
    errorCode = cloudResult.errorCode;
    errorMessage = cloudResult.errorMessage;
  } catch {
    // Cloud sync error already formatted/logged
  }

  if (!apiOk && !cloudSynced) {
    return {
      ok: false,
      status: apiStatus,
      cloudSynced: false,
      errorCode,
      errorMessage,
    };
  }

  const finalMerged = {
    ...(cloudMergedProfile || mergedResult),
    __cloudSynced: cloudSynced,
    __unsyncedLocalEdit: !cloudSynced,
    ...(cloudVersion ? { __cloudVersion: cloudVersion } : {}),
  };

  mergeLocalProfileCache(finalMerged);
  notifyCmsUpdate();

  return {
    ok: true,
    status: apiStatus,
    profile: finalMerged,
    cloudSynced,
    updatedAtIso: updatedAtIso || nowIso,
    errorCode,
    errorMessage,
  };
}
