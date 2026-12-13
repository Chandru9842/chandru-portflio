import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  Eye,
  EyeOff,
  Folder,
  Image as ImageIcon,
  Link2,
  Monitor,
  MousePointerClick,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import MediaLibraryModal from './MediaLibraryModal';
import AdminSectionLayoutBar from './AdminSectionLayoutBar';
import HeroOrbitalLinksManager from './HeroOrbitalLinksManager';
import CreamEditorialHeroCard from '../CreamEditorialHeroCard';
import {
  DEFAULT_HERO_PORTRAIT_URL,
  HERO_CTA_ICON_OPTIONS,
  HeroActionIconKey,
  HeroBottomLinkItem,
  HeroCtaActionType,
  HeroCtaButtonItem,
  buildDefaultHeroBottomLinks,
  buildDefaultHeroCtaButtons,
  buildDefaultHeroPatch,
  renderHeroActionIcon,
  resolveHeroSectionConfig,
} from '../../utils/heroConfig';
import { HeroOrbitalLinkItem } from '../../utils/heroOrbitalLinks';
import { saveProfilePatch } from '../../utils/profileSync';
import {
  fetchProfileFromFirestore,
  isResumeDataUrlTooLarge,
  mergeProfileRevisions,
  parseProfileTimestamp,
} from '../../services/firestoreProfileSync';
import { notifyCmsUpdate } from '../../utils/notifyCmsSync';
import { checkAndBlockDemoAction } from '../../utils/demoAuthUtils';

interface HeroProfileData {
  id: number;
  fullName: string;
  displayName: string;
  title: string;
  subtitle: string;
  typingText: string;
  shortBio: string;
  aboutDescription: string;
  shortTagline?: string;
  shortIntroduction?: string;
  heroBadge?: string;
  professionalLabel?: string;
  heroName?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroDescription?: string;
  heroAvatar?: string;
  heroBackground?: string;
  primaryCtaText?: string;
  primaryCtaUrl?: string;
  secondaryCtaText?: string;
  secondaryCtaUrl?: string;
  resumeCtaText?: string;
  resumeDownloadText?: string;
  resumeUrl?: string;
  statusBadgeText?: string;
  onlineStatus?: string;
  versionText?: string;
  updateText?: string;
  quickStats?: string;
  highlightTags?: string;
  heroVisibility?: boolean;
  // Upgraded Full CRUD Hero Fields
  heroEyebrow: string;
  heroEyebrowVisible: boolean;
  heroGreeting: string;
  heroGreetingVisible: boolean;
  heroRoleTitle: string;
  heroRoleTitleVisible: boolean;
  heroDescriptionVisible: boolean;
  heroRingText: string;
  heroRingTextVisible: boolean;
  heroPortraitUrl: string;
  heroPortraitPositionX: number;
  heroPortraitPositionY: number;
  heroPortraitScale: number;
  heroCtaButtons: HeroCtaButtonItem[];
  heroBottomLinks: HeroBottomLinkItem[];
  heroSocialLinks: HeroOrbitalLinkItem[];
  heroOrbitalLinks?: HeroOrbitalLinkItem[];
  email?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  leetcodeUrl?: string;
}

interface HeroManagementPageProps {
  onTriggerToast: (message: string, type: 'success' | 'error') => void;
  onHeroUpdated?: () => void;
}

export default function HeroManagementPage({
  onTriggerToast,
  onHeroUpdated,
}: HeroManagementPageProps) {
  const [profile, setProfile] = useState<HeroProfileData | null>(null);
  const [originalProfile, setOriginalProfile] = useState<HeroProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Live Preview Mode
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | 'hidden'>('desktop');
  const [previewTheme, setPreviewTheme] = useState<'cream' | 'dark-slate'>('cream');
  const [showAdvancedDrawer, setShowAdvancedDrawer] = useState(false);

  // History for Undo/Redo
  const [history, setHistory] = useState<HeroProfileData[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1);

  // Media Picker Modal & URL input
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [portraitUrlInput, setPortraitUrlInput] = useState('');

  // CTA Button Modal State
  const [ctaModalOpen, setCtaModalOpen] = useState(false);
  const [editingCtaId, setEditingCtaId] = useState<string | null>(null);
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [ctaActionType, setCtaActionType] = useState<HeroCtaActionType>('anchor');
  const [ctaStyle, setCtaStyle] = useState<'solid-dark' | 'outlined'>('solid-dark');
  const [ctaIcon, setCtaIcon] = useState<HeroActionIconKey>('download');
  const [ctaVisible, setCtaVisible] = useState(true);
  const [ctaError, setCtaError] = useState('');

  // Bottom Link Modal State
  const [bottomModalOpen, setBottomModalOpen] = useState(false);
  const [editingBottomId, setEditingBottomId] = useState<string | null>(null);
  const [bottomLabel, setBottomLabel] = useState('');
  const [bottomUrl, setBottomUrl] = useState('');
  const [bottomActionType, setBottomActionType] = useState<HeroCtaActionType>('anchor');
  const [bottomVariant, setBottomVariant] = useState<'play-circle' | 'text-link'>('play-circle');
  const [bottomIcon, setBottomIcon] = useState<HeroActionIconKey>('play');
  const [bottomVisible, setBottomVisible] = useState(true);
  const [bottomError, setBottomError] = useState('');

  const normalizeHeroData = (raw: any, socials: any[] = [], codings: any[] = []): HeroProfileData => {
    const resolved = resolveHeroSectionConfig(raw, socials, codings);
    return {
      id: raw?.id || 1,
      fullName: resolved.heroName,
      displayName: raw?.displayName || resolved.heroName || 'Chandru Dev',
      title: resolved.heroRoleTitle,
      subtitle: raw?.subtitle || '',
      typingText: raw?.typingText ?? '',
      shortBio: raw?.shortBio || '',
      aboutDescription: raw?.aboutDescription || '',
      shortTagline: raw?.shortTagline ?? raw?.heroSubtitle ?? '',
      shortIntroduction: resolved.heroDescription,
      heroBadge: raw?.heroBadge ?? '',
      professionalLabel: raw?.professionalLabel ?? '',
      heroName: resolved.heroName,
      heroTitle: resolved.heroRoleTitle,
      heroSubtitle: raw?.heroSubtitle ?? raw?.shortTagline ?? '',
      heroDescription: resolved.heroDescription,
      heroAvatar: resolved.heroPortraitUrl,
      heroBackground: raw?.heroBackground ?? '',
      primaryCtaText: raw?.primaryCtaText ?? 'Explore Engineering',
      primaryCtaUrl: raw?.primaryCtaUrl ?? '#projects',
      secondaryCtaText: raw?.secondaryCtaText ?? 'Get in Touch',
      secondaryCtaUrl: raw?.secondaryCtaUrl ?? '#contact',
      resumeCtaText: raw?.resumeCtaText ?? 'View Resume',
      resumeDownloadText: raw?.resumeDownloadText ?? raw?.downloadCtaText ?? 'Download CV',
      resumeUrl: raw?.resumeUrl ?? '/api/resume/download',
      statusBadgeText: raw?.statusBadgeText ?? '',
      onlineStatus: raw?.onlineStatus ?? 'Online',
      versionText: raw?.versionText ?? '',
      updateText: raw?.updateText ?? '',
      quickStats: raw?.quickStats ?? '',
      highlightTags: raw?.highlightTags ?? '',
      heroVisibility: raw?.heroVisibility !== false,
      email: raw?.email,
      linkedinUrl: raw?.linkedinUrl,
      githubUrl: raw?.githubUrl,
      leetcodeUrl: raw?.leetcodeUrl,
      // Canonical Hero CRUD fields
      heroEyebrow: resolved.heroEyebrow,
      heroEyebrowVisible: resolved.heroEyebrowVisible,
      heroGreeting: resolved.heroGreeting,
      heroGreetingVisible: resolved.heroGreetingVisible,
      heroRoleTitle: resolved.heroRoleTitle,
      heroRoleTitleVisible: resolved.heroRoleTitleVisible,
      heroDescriptionVisible: resolved.heroDescriptionVisible,
      heroRingText: resolved.heroRingText,
      heroRingTextVisible: resolved.heroRingTextVisible,
      heroPortraitUrl: resolved.heroPortraitUrl,
      heroPortraitPositionX: resolved.heroPortraitPositionX,
      heroPortraitPositionY: resolved.heroPortraitPositionY,
      heroPortraitScale: resolved.heroPortraitScale,
      heroCtaButtons: resolved.heroCtaButtons,
      heroBottomLinks: resolved.heroBottomLinks,
      heroSocialLinks: resolved.heroSocialLinks,
      heroOrbitalLinks: resolved.heroSocialLinks,
    };
  };

  const fetchHeroData = async () => {
    setLoading(true);
    try {
      const cacheBuster = `t=${Date.now()}`;
      const [profileRes, socialRes, codingRes, cloudProfile] = await Promise.all([
        fetch(`/api/profile?${cacheBuster}`),
        fetch(`/api/social-links?${cacheBuster}`).catch(() => null),
        fetch(`/api/coding-profiles?${cacheBuster}`).catch(() => null),
        fetchProfileFromFirestore().catch(() => null),
      ]);

      if (profileRes.ok || cloudProfile) {
        let raw: any = profileRes.ok ? await profileRes.json() : {};
        if (cloudProfile) {
          raw = mergeProfileRevisions(raw, cloudProfile, true);
        }
        const socials = socialRes && socialRes.ok ? await socialRes.json().catch(() => []) : [];
        const codings = codingRes && codingRes.ok ? await codingRes.json().catch(() => []) : [];

        try {
          const overridesStr = localStorage.getItem('cms_profile_overrides');
          if (overridesStr) {
            const overrides = JSON.parse(overridesStr);
            const serverUpdatedAt = parseProfileTimestamp(raw);
            const localUpdatedAt = parseProfileTimestamp(overrides);
            const shouldOverlayLocal =
              (!cloudProfile && localUpdatedAt > serverUpdatedAt) ||
              (Boolean(overrides?.__unsyncedLocalEdit) && localUpdatedAt > serverUpdatedAt);
            if (shouldOverlayLocal) {
              raw = mergeProfileRevisions(raw, overrides, true);
            }
          }
          const deletedStr = localStorage.getItem('cms_deleted_hero_assets');
          if (deletedStr) {
            const deleted = JSON.parse(deletedStr);
            if (deleted.heroAvatar || deleted.heroPortraitUrl) {
              raw.heroAvatar = '';
              raw.heroPortraitUrl = '';
            }
          }
        } catch {
          // Ignore malformed localStorage cache
        }

        const data = normalizeHeroData(raw, Array.isArray(socials) ? socials : [], Array.isArray(codings) ? codings : []);
        setProfile(data);
        setPreviewTheme(raw?.sectionLayouts?.aboutHero === 'dark-half-arc' ? 'dark-slate' : 'cream');
        setPortraitUrlInput(data.heroPortraitUrl || '');
        setOriginalProfile(JSON.parse(JSON.stringify(data)));
        setHistory([JSON.parse(JSON.stringify(data))]);
        setCurrentHistoryIndex(0);
      } else {
        onTriggerToast('Failed to load Hero section settings.', 'error');
      }
    } catch {
      onTriggerToast('Network error loading Hero settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHeroData();
  }, []);

  const pushDraftUpdate = (patch: Partial<HeroProfileData>) => {
    if (!profile) return;
    const merged: HeroProfileData = {
      ...profile,
      ...patch,
    };
    // Keep synced aliases consistent
    if (patch.heroName !== undefined) {
      merged.fullName = patch.heroName;
    }
    if (patch.heroRoleTitle !== undefined) {
      merged.heroTitle = patch.heroRoleTitle;
      merged.title = patch.heroRoleTitle;
    }
    if (patch.heroDescription !== undefined) {
      merged.shortIntroduction = patch.heroDescription;
    }
    if (patch.heroPortraitUrl !== undefined) {
      merged.heroAvatar = patch.heroPortraitUrl;
    }
    if (patch.heroSocialLinks !== undefined) {
      merged.heroOrbitalLinks = patch.heroSocialLinks;
    }

    setProfile(merged);
    const nextHistory = history.slice(0, currentHistoryIndex + 1);
    setHistory([...nextHistory, JSON.parse(JSON.stringify(merged))]);
    setCurrentHistoryIndex(nextHistory.length);
  };

  const persistPatchImmediately = async (
    patch: Partial<HeroProfileData>,
    successMessage: string
  ) => {
    if (!profile) return;
    if (checkAndBlockDemoAction(onTriggerToast)) return;

    const syncedPatch: Record<string, any> = { ...patch };
    if (patch.heroName !== undefined) syncedPatch.fullName = patch.heroName;
    if (patch.heroRoleTitle !== undefined) {
      syncedPatch.heroTitle = patch.heroRoleTitle;
      syncedPatch.title = patch.heroRoleTitle;
    }
    if (patch.heroDescription !== undefined) syncedPatch.shortIntroduction = patch.heroDescription;
    if (patch.heroPortraitUrl !== undefined) syncedPatch.heroAvatar = patch.heroPortraitUrl;
    if (patch.heroSocialLinks !== undefined) syncedPatch.heroOrbitalLinks = patch.heroSocialLinks;

    const nextLocal: HeroProfileData = {
      ...profile,
      ...syncedPatch,
    };

    setProfile(nextLocal);
    if (patch.heroPortraitUrl !== undefined) {
      setPortraitUrlInput(patch.heroPortraitUrl);
    }

    setSaving(true);
    try {
      const res = await saveProfilePatch(syncedPatch);
      if (res.ok) {
        try {
          const deletedStr = localStorage.getItem('cms_deleted_hero_assets');
          const deleted = deletedStr ? JSON.parse(deletedStr) : {};
          if (patch.heroPortraitUrl === '') {
            deleted.heroAvatar = true;
            deleted.heroPortraitUrl = true;
          } else if (patch.heroPortraitUrl) {
            delete deleted.heroAvatar;
            delete deleted.heroPortraitUrl;
          }
          localStorage.setItem('cms_deleted_hero_assets', JSON.stringify(deleted));
        } catch {
          // Ignore storage errors
        }

        setOriginalProfile(JSON.parse(JSON.stringify(nextLocal)));
        setHistory([JSON.parse(JSON.stringify(nextLocal))]);
        setCurrentHistoryIndex(0);
        notifyCmsUpdate();
        onHeroUpdated?.();
        onTriggerToast(successMessage, 'success');
      } else {
        onTriggerToast('Failed to save Hero changes to database.', 'error');
      }
    } catch {
      onTriggerToast('Network error saving Hero changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishAll = async () => {
    if (!profile) return;
    await persistPatchImmediately(
      {
        heroEyebrow: profile.heroEyebrow,
        heroEyebrowVisible: profile.heroEyebrowVisible,
        heroGreeting: profile.heroGreeting,
        heroGreetingVisible: profile.heroGreetingVisible,
        heroName: profile.heroName,
        fullName: profile.heroName,
        heroRoleTitle: profile.heroRoleTitle,
        heroRoleTitleVisible: profile.heroRoleTitleVisible,
        heroTitle: profile.heroRoleTitle,
        title: profile.heroRoleTitle,
        heroDescription: profile.heroDescription,
        heroDescriptionVisible: profile.heroDescriptionVisible,
        shortIntroduction: profile.heroDescription,
        heroRingText: profile.heroRingText,
        heroRingTextVisible: profile.heroRingTextVisible,
        heroPortraitUrl: profile.heroPortraitUrl,
        heroAvatar: profile.heroPortraitUrl,
        heroPortraitPositionX: profile.heroPortraitPositionX,
        heroPortraitPositionY: profile.heroPortraitPositionY,
        heroPortraitScale: profile.heroPortraitScale,
        heroCtaButtons: profile.heroCtaButtons,
        heroBottomLinks: profile.heroBottomLinks,
        heroSocialLinks: profile.heroSocialLinks,
        heroOrbitalLinks: profile.heroSocialLinks,
        heroVisibility: profile.heroVisibility !== false,
        typingText: profile.typingText,
        highlightTags: profile.highlightTags,
        quickStats: profile.quickStats,
      },
      'Hero changes published live across desktop & mobile!'
    );
  };

  const handleResetToDefaults = async () => {
    if (!profile) return;
    if (checkAndBlockDemoAction(onTriggerToast)) return;
    const defaults = buildDefaultHeroPatch(profile);
    await persistPatchImmediately(
      {
        ...defaults,
        heroVisibility: true,
      },
      'Hero section restored to default configuration and synced live.'
    );
  };

  const handleUndo = () => {
    if (currentHistoryIndex > 0) {
      const prevIndex = currentHistoryIndex - 1;
      const prev = JSON.parse(JSON.stringify(history[prevIndex]));
      setProfile(prev);
      setPortraitUrlInput(prev.heroPortraitUrl || '');
      setCurrentHistoryIndex(prevIndex);
    }
  };

  const handleRedo = () => {
    if (currentHistoryIndex < history.length - 1) {
      const nextIndex = currentHistoryIndex + 1;
      const next = JSON.parse(JSON.stringify(history[nextIndex]));
      setProfile(next);
      setPortraitUrlInput(next.heroPortraitUrl || '');
      setCurrentHistoryIndex(nextIndex);
    }
  };

  // Portrait Upload / Replace / Delete
  const handlePortraitFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      onTriggerToast('Please upload an image under 6 MB.', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        persistPatchImmediately(
          {
            heroPortraitUrl: reader.result,
            heroPortraitPositionX: 50,
            heroPortraitPositionY: 16,
            heroPortraitScale: 1,
          },
          'Portrait photo uploaded and applied live!'
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApplyPortraitUrl = async () => {
    const trimmed = portraitUrlInput.trim();
    await persistPatchImmediately(
      { heroPortraitUrl: trimmed },
      trimmed ? 'Portrait photo URL updated live!' : 'Portrait photo removed.'
    );
  };

  const handleDeletePortrait = async () => {
    await persistPatchImmediately(
      { heroPortraitUrl: '' },
      'Portrait photo removed. Monogram fallback active.'
    );
  };

  const handleRestoreDefaultPortrait = async () => {
    await persistPatchImmediately(
      {
        heroPortraitUrl: DEFAULT_HERO_PORTRAIT_URL,
        heroPortraitPositionX: 50,
        heroPortraitPositionY: 16,
        heroPortraitScale: 1,
      },
      'Default portrait restored!'
    );
  };

  // --- CTA BUTTONS CRUD ---
  const openAddCtaModal = () => {
    setEditingCtaId(null);
    setCtaLabel('');
    setCtaUrl('#contact');
    setCtaActionType('anchor');
    setCtaStyle('outlined');
    setCtaIcon('arrow-right');
    setCtaVisible(true);
    setCtaError('');
    setCtaModalOpen(true);
  };

  const openEditCtaModal = (btn: HeroCtaButtonItem) => {
    setEditingCtaId(btn.id);
    setCtaLabel(btn.label);
    setCtaUrl(btn.url);
    setCtaActionType(btn.actionType || 'anchor');
    setCtaStyle(btn.style || 'solid-dark');
    setCtaIcon(btn.icon || 'none');
    setCtaVisible(btn.isVisible !== false);
    setCtaError('');
    setCtaModalOpen(true);
  };

  const handleSaveCtaModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!ctaLabel.trim()) {
      setCtaError('Button label is required.');
      return;
    }
    const isResumeAction = ctaActionType === 'resume-download' || ctaActionType === 'resume-view';
    if (isResumeAction && isResumeDataUrlTooLarge(ctaUrl)) {
      setCtaError('Raw base64 PDF exceeds 500 KB (Firestore 1 MiB limit). Please paste a direct PDF URL or Google Drive share link instead.');
      return;
    }

    const resolvedUrl =
      isResumeAction
        ? ctaUrl.trim() || profile.resumeUrl || '/api/resume/download'
        : ctaUrl.trim() || '#contact';

    const nextBtn: HeroCtaButtonItem = {
      id: editingCtaId || `cta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: ctaLabel.trim(),
      url: resolvedUrl,
      actionType: ctaActionType,
      style: ctaStyle,
      icon: ctaIcon,
      isVisible: ctaVisible,
    };

    const nextList = editingCtaId
      ? profile.heroCtaButtons.map((b) => (b.id === editingCtaId ? nextBtn : b))
      : [...profile.heroCtaButtons, nextBtn];

    setCtaModalOpen(false);
    const resumeSyncFields: Partial<HeroProfileData> =
      isResumeAction && ctaUrl.trim()
        ? { resumeUrl: ctaUrl.trim(), ...( { resumeUpdatedAt: new Date().toISOString() } as any ) }
        : {};
    await persistPatchImmediately(
      { heroCtaButtons: nextList, ...resumeSyncFields },
      editingCtaId ? `Updated CTA "${nextBtn.label}"` : `Added CTA "${nextBtn.label}"`
    );
  };

  const handleDeleteCta = async (btn: HeroCtaButtonItem) => {
    if (!profile) return;
    const nextList = profile.heroCtaButtons.filter((b) => b.id !== btn.id);
    await persistPatchImmediately({ heroCtaButtons: nextList }, `Deleted CTA "${btn.label}"`);
  };

  const handleToggleCtaVisible = async (btn: HeroCtaButtonItem) => {
    if (!profile) return;
    const nextList = profile.heroCtaButtons.map((b) =>
      b.id === btn.id ? { ...b, isVisible: b.isVisible === false ? true : false } : b
    );
    await persistPatchImmediately(
      { heroCtaButtons: nextList },
      btn.isVisible === false ? `Shown CTA "${btn.label}"` : `Hidden CTA "${btn.label}"`
    );
  };

  const handleMoveCta = async (idx: number, dir: -1 | 1) => {
    if (!profile) return;
    const target = idx + dir;
    if (target < 0 || target >= profile.heroCtaButtons.length) return;
    const nextList = [...profile.heroCtaButtons];
    const [moved] = nextList.splice(idx, 1);
    nextList.splice(target, 0, moved);
    await persistPatchImmediately({ heroCtaButtons: nextList }, `Reordered CTA "${moved.label}"`);
  };

  const handleResetCtas = async () => {
    if (!profile) return;
    await persistPatchImmediately(
      { heroCtaButtons: buildDefaultHeroCtaButtons(profile) },
      'Restored default Hero CTA buttons.'
    );
  };

  // --- BOTTOM ACTION LINKS CRUD ---
  const openAddBottomModal = () => {
    setEditingBottomId(null);
    setBottomLabel('');
    setBottomUrl('#projects');
    setBottomActionType('anchor');
    setBottomVariant('text-link');
    setBottomIcon('arrow-right');
    setBottomVisible(true);
    setBottomError('');
    setBottomModalOpen(true);
  };

  const openEditBottomModal = (lnk: HeroBottomLinkItem) => {
    setEditingBottomId(lnk.id);
    setBottomLabel(lnk.label);
    setBottomUrl(lnk.url);
    setBottomActionType(lnk.actionType || 'anchor');
    setBottomVariant(lnk.variant || 'text-link');
    setBottomIcon(lnk.icon || 'eye');
    setBottomVisible(lnk.isVisible !== false);
    setBottomError('');
    setBottomModalOpen(true);
  };

  const handleSaveBottomModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!bottomLabel.trim()) {
      setBottomError('Link label is required.');
      return;
    }
    const isResumeAction = bottomActionType === 'resume-download' || bottomActionType === 'resume-view';
    if (isResumeAction && isResumeDataUrlTooLarge(bottomUrl)) {
      setBottomError('Raw base64 PDF exceeds 500 KB (Firestore 1 MiB limit). Please paste a direct PDF URL or Google Drive share link instead.');
      return;
    }

    const resolvedUrl =
      isResumeAction
        ? bottomUrl.trim() || profile.resumeUrl || '/api/resume/download'
        : bottomUrl.trim() || '#projects';

    const nextLink: HeroBottomLinkItem = {
      id: editingBottomId || `bottom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: bottomLabel.trim(),
      url: resolvedUrl,
      actionType: bottomActionType,
      variant: bottomVariant,
      icon: bottomIcon,
      isVisible: bottomVisible,
    };

    const nextList = editingBottomId
      ? profile.heroBottomLinks.map((l) => (l.id === editingBottomId ? nextLink : l))
      : [...profile.heroBottomLinks, nextLink];

    setBottomModalOpen(false);
    const resumeSyncFields: Partial<HeroProfileData> =
      isResumeAction && bottomUrl.trim()
        ? { resumeUrl: bottomUrl.trim(), ...( { resumeUpdatedAt: new Date().toISOString() } as any ) }
        : {};
    await persistPatchImmediately(
      { heroBottomLinks: nextList, ...resumeSyncFields },
      editingBottomId
        ? `Updated bottom link "${nextLink.label}"`
        : `Added bottom link "${nextLink.label}"`
    );
  };

  const handleDeleteBottomLink = async (lnk: HeroBottomLinkItem) => {
    if (!profile) return;
    const nextList = profile.heroBottomLinks.filter((l) => l.id !== lnk.id);
    await persistPatchImmediately(
      { heroBottomLinks: nextList },
      `Deleted bottom link "${lnk.label}"`
    );
  };

  const handleToggleBottomVisible = async (lnk: HeroBottomLinkItem) => {
    if (!profile) return;
    const nextList = profile.heroBottomLinks.map((l) =>
      l.id === lnk.id ? { ...l, isVisible: l.isVisible === false ? true : false } : l
    );
    await persistPatchImmediately(
      { heroBottomLinks: nextList },
      lnk.isVisible === false ? `Shown "${lnk.label}"` : `Hidden "${lnk.label}"`
    );
  };

  const handleMoveBottomLink = async (idx: number, dir: -1 | 1) => {
    if (!profile) return;
    const target = idx + dir;
    if (target < 0 || target >= profile.heroBottomLinks.length) return;
    const nextList = [...profile.heroBottomLinks];
    const [moved] = nextList.splice(idx, 1);
    nextList.splice(target, 0, moved);
    await persistPatchImmediately(
      { heroBottomLinks: nextList },
      `Reordered bottom link "${moved.label}"`
    );
  };

  const handleResetBottomLinks = async () => {
    if (!profile) return;
    await persistPatchImmediately(
      { heroBottomLinks: buildDefaultHeroBottomLinks(profile) },
      'Restored default bottom action links.'
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
        <RefreshCw className="w-7 h-7 text-emerald-400 animate-spin" />
        <p className="font-mono text-xs text-slate-400">Loading Hero Section Manager...</p>
      </div>
    );
  }

  if (!profile) return null;

  const isDirty = JSON.stringify(profile) !== JSON.stringify(originalProfile);

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-1.5" id="hero-management-container">
      {/* Top Sticky Action Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900/60 border border-white/[0.08] p-5 sm:p-6 rounded-3xl">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Hero Section Manager
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {saving ? 'Saving...' : isDirty ? 'Unsaved text edits' : 'Synced live'}
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Full Add, Edit, Delete, Reorder, and Live Update controls for every element on the warm cream desktop and mobile hero card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={currentHistoryIndex <= 0}
            className="min-h-[40px] min-w-[40px] p-2 border border-slate-800 hover:border-slate-700 bg-slate-950 disabled:opacity-30 rounded-xl text-slate-300 hover:text-white transition cursor-pointer flex items-center justify-center"
            title="Undo"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={currentHistoryIndex >= history.length - 1}
            className="min-h-[40px] min-w-[40px] p-2 border border-slate-800 hover:border-slate-700 bg-slate-950 disabled:opacity-30 rounded-xl text-slate-300 hover:text-white transition cursor-pointer flex items-center justify-center"
            title="Redo"
          >
            <RotateCcw className="w-4 h-4 scale-x-[-1]" />
          </button>

          <button
            type="button"
            onClick={handleResetToDefaults}
            disabled={saving}
            className="min-h-[40px] px-3.5 py-2 border border-amber-500/25 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-semibold rounded-xl transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>

          <button
            type="button"
            onClick={handlePublishAll}
            disabled={!isDirty || saving}
            className={`min-h-[40px] px-4 py-2 text-xs font-bold rounded-xl transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              isDirty
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 cursor-pointer'
                : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {saving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save &amp; Publish</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Interactive WYSIWYG Preview (Desktop / Mobile Toggle) */}
      <div className="rounded-3xl bg-slate-900/50 border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Live Hero Preview</h3>
            <p className="text-xs text-slate-400">
              Updates instantaneously as you edit copy, portrait framing, buttons, bottom links, and orbital icons.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewTheme('cream')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  previewTheme === 'cream'
                    ? 'bg-[#F8F6F0] text-[#18181B]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Cream Arc
              </button>
              <button
                type="button"
                onClick={() => setPreviewTheme('dark-slate')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  previewTheme === 'dark-slate'
                    ? 'bg-[#232635] text-white border border-white/15'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Dark Arc
              </button>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  previewMode === 'desktop'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  previewMode === 'mobile'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(previewMode === 'hidden' ? 'desktop' : 'hidden')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  previewMode === 'hidden'
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {previewMode === 'hidden' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{previewMode === 'hidden' ? 'Show' : 'Hide'}</span>
              </button>
            </div>
          </div>
        </div>

        {previewMode !== 'hidden' && (
          <div
            className={
              previewMode === 'mobile'
                ? 'max-w-[400px] mx-auto'
                : 'w-full'
            }
          >
            <CreamEditorialHeroCard
              themeVariant={previewTheme}
              profile={profile}
              previewMode={previewMode}
              isAdminPreview
            />
          </div>
        )}
      </div>

      {/* SECTION 1 & 2: Typography Copy Controls + Portrait Photo Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. Hero Copy & Typography Controls (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl bg-slate-900/50 border border-white/[0.08] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                <Type className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Hero Copy &amp; Typography
                </h3>
                <p className="text-xs text-slate-400">
                  Edit, hide, or clear each typographic element on the hero card.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePublishAll}
              disabled={!isDirty || saving}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isDirty
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-950 border border-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Copy</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Eyebrow Label */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  Eyebrow Label
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately(
                        { heroEyebrowVisible: !profile.heroEyebrowVisible },
                        profile.heroEyebrowVisible ? 'Eyebrow label hidden' : 'Eyebrow label visible'
                      )
                    }
                    title={profile.heroEyebrowVisible ? 'Hide eyebrow' : 'Show eyebrow'}
                    className={`p-1 rounded-md text-xs cursor-pointer ${
                      profile.heroEyebrowVisible
                        ? 'text-emerald-400 hover:bg-white/5'
                        : 'text-slate-500 hover:bg-white/5'
                    }`}
                  >
                    {profile.heroEyebrowVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately({ heroEyebrow: '' }, 'Cleared eyebrow label')
                    }
                    title="Clear eyebrow label"
                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={profile.heroEyebrow}
                onChange={(e) => pushDraftUpdate({ heroEyebrow: e.target.value })}
                placeholder="PORTFOLIO"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
              />
            </div>

            {/* Greeting */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  Editorial Serif Greeting
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately(
                        { heroGreetingVisible: !profile.heroGreetingVisible },
                        profile.heroGreetingVisible ? 'Greeting hidden' : 'Greeting visible'
                      )
                    }
                    title={profile.heroGreetingVisible ? 'Hide greeting' : 'Show greeting'}
                    className={`p-1 rounded-md text-xs cursor-pointer ${
                      profile.heroGreetingVisible
                        ? 'text-emerald-400 hover:bg-white/5'
                        : 'text-slate-500 hover:bg-white/5'
                    }`}
                  >
                    {profile.heroGreetingVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately({ heroGreeting: '' }, 'Cleared greeting')
                    }
                    title="Clear greeting"
                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={profile.heroGreeting}
                onChange={(e) => pushDraftUpdate({ heroGreeting: e.target.value })}
                placeholder="Hello! I’m"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
              />
            </div>

            {/* Primary Name H1 */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-200">
                Primary Name (&lt;h1&gt;)
              </label>
              <input
                type="text"
                value={profile.heroName || ''}
                onChange={(e) => pushDraftUpdate({ heroName: e.target.value })}
                placeholder="CHANDRU M"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none"
              />
            </div>

            {/* Outlined Role Title */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  Outlined Role Title <span className="text-slate-500 font-normal">(hollow stroke typography)</span>
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately(
                        { heroRoleTitleVisible: !profile.heroRoleTitleVisible },
                        profile.heroRoleTitleVisible ? 'Outlined role hidden' : 'Outlined role visible'
                      )
                    }
                    title={profile.heroRoleTitleVisible ? 'Hide role title' : 'Show role title'}
                    className={`p-1 rounded-md cursor-pointer ${
                      profile.heroRoleTitleVisible
                        ? 'text-emerald-400 hover:bg-white/5'
                        : 'text-slate-500 hover:bg-white/5'
                    }`}
                  >
                    {profile.heroRoleTitleVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately({ heroRoleTitle: '' }, 'Cleared outlined role title')
                    }
                    title="Clear role title"
                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={profile.heroRoleTitle}
                onChange={(e) => pushDraftUpdate({ heroRoleTitle: e.target.value })}
                placeholder="PRINCIPAL SYSTEMS ARCHITECT"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono uppercase text-white focus:outline-none"
              />
            </div>

            {/* Hero Summary */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  Hero Summary Paragraph
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately(
                        { heroDescriptionVisible: !profile.heroDescriptionVisible },
                        profile.heroDescriptionVisible ? 'Hero summary hidden' : 'Hero summary visible'
                      )
                    }
                    title={profile.heroDescriptionVisible ? 'Hide summary' : 'Show summary'}
                    className={`p-1 rounded-md cursor-pointer ${
                      profile.heroDescriptionVisible
                        ? 'text-emerald-400 hover:bg-white/5'
                        : 'text-slate-500 hover:bg-white/5'
                    }`}
                  >
                    {profile.heroDescriptionVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately({ heroDescription: '' }, 'Cleared hero summary')
                    }
                    title="Clear summary"
                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={profile.heroDescription || ''}
                onChange={(e) => pushDraftUpdate({ heroDescription: e.target.value })}
                placeholder="I design and build resilient cloud systems..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed focus:outline-none resize-none"
              />
            </div>

            {/* Curved Orbital Ring Text */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  Orbital Ring Text <span className="text-slate-500 font-normal">(curved SVG arc behind portrait)</span>
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately(
                        { heroRingTextVisible: !profile.heroRingTextVisible },
                        profile.heroRingTextVisible ? 'Orbital ring text hidden' : 'Orbital ring text visible'
                      )
                    }
                    title={profile.heroRingTextVisible ? 'Hide ring text' : 'Show ring text'}
                    className={`p-1 rounded-md cursor-pointer ${
                      profile.heroRingTextVisible
                        ? 'text-emerald-400 hover:bg-white/5'
                        : 'text-slate-500 hover:bg-white/5'
                    }`}
                  >
                    {profile.heroRingTextVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistPatchImmediately({ heroRingText: '' }, 'Cleared orbital ring text')
                    }
                    title="Clear ring text"
                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={profile.heroRingText}
                onChange={(e) => pushDraftUpdate({ heroRingText: e.target.value })}
                placeholder="SYSTEMS • ARCHITECTURE"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono uppercase text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Portrait Photo Manager & Framing Sliders (5 cols) */}
        <div className="lg:col-span-5 rounded-3xl bg-slate-900/50 border border-white/[0.08] p-5 sm:p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-white/[0.07]">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                <ImageIcon className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Portrait Photo &amp; Framing
                </h3>
                <p className="text-xs text-slate-400">
                  Upload, replace, delete, or frame inside the circular #E6D7C6 backdrop.
                </p>
              </div>
            </div>

            {/* Compact Live Framed Thumbnail + Upload/Replace/Delete Controls */}
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 rounded-2xl bg-[#F8F6F0] border border-[#E6DACB] overflow-hidden shrink-0 flex items-end justify-center">
                <div className="absolute inset-3 rounded-full bg-[#E6D7C6]" />
                {profile.heroPortraitUrl ? (
                  <>
                    <img
                      src={profile.heroPortraitUrl}
                      alt="Hero Portrait Preview"
                      referrerPolicy="no-referrer"
                      style={{
                        objectPosition: `${profile.heroPortraitPositionX}% ${profile.heroPortraitPositionY}%`,
                        transform: `scale(${profile.heroPortraitScale})`,
                        transformOrigin: '50% 34%',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 78% 86% at 50% 44%, #000 62%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 78% 86% at 50% 44%, #000 62%, transparent 100%)',
                      }}
                      className="relative z-10 w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 z-20 bg-gradient-to-t from-[#F8F6F0] to-transparent" />
                  </>
                ) : (
                  <span className="relative z-10 m-auto text-lg font-black text-[#18181B]/35">
                    CM
                  </span>
                )}
              </div>

              <div className="flex-1 flex flex-wrap gap-2">
                <label className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{profile.heroPortraitUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePortraitFileSelect}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setMediaModalOpen(true)}
                  className="min-h-[38px] px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Folder className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Library</span>
                </button>

                {profile.heroPortraitUrl ? (
                  <button
                    type="button"
                    onClick={handleDeletePortrait}
                    className="min-h-[38px] px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRestoreDefaultPortrait}
                    className="min-h-[38px] px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Default</span>
                  </button>
                )}
              </div>
            </div>

            {/* Paste Image URL */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Portrait Image URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={portraitUrlInput}
                  onChange={(e) => {
                    setPortraitUrlInput(e.target.value);
                    pushDraftUpdate({ heroPortraitUrl: e.target.value });
                  }}
                  placeholder="/assets/aistudio/chandru_portrait_cutout.png or https://..."
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyPortraitUrl}
                  className="min-h-[36px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500 text-slate-200 hover:text-slate-950 border border-white/[0.1] text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Position X, Y & Scale Framing Sliders */}
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  Crop &amp; Framing Controls
                </span>
                <button
                  type="button"
                  onClick={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: 50,
                        heroPortraitPositionY: 16,
                        heroPortraitScale: 1,
                      },
                      'Portrait framing reset to defaults.'
                    )
                  }
                  className="text-[11px] font-mono text-slate-400 hover:text-emerald-400 cursor-pointer"
                >
                  Reset framing
                </button>
              </div>

              {/* Horizontal X */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>Horizontal Position (X)</span>
                  <span className="text-slate-200">{profile.heroPortraitPositionX}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={profile.heroPortraitPositionX}
                  onChange={(e) =>
                    pushDraftUpdate({ heroPortraitPositionX: Number(e.target.value) })
                  }
                  onMouseUp={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: profile.heroPortraitPositionX,
                        heroPortraitPositionY: profile.heroPortraitPositionY,
                        heroPortraitScale: profile.heroPortraitScale,
                      },
                      'Portrait framing saved!'
                    )
                  }
                  onTouchEnd={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: profile.heroPortraitPositionX,
                        heroPortraitPositionY: profile.heroPortraitPositionY,
                        heroPortraitScale: profile.heroPortraitScale,
                      },
                      'Portrait framing saved!'
                    )
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Vertical Y */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>Vertical Position (Y)</span>
                  <span className="text-slate-200">{profile.heroPortraitPositionY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={profile.heroPortraitPositionY}
                  onChange={(e) =>
                    pushDraftUpdate({ heroPortraitPositionY: Number(e.target.value) })
                  }
                  onMouseUp={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: profile.heroPortraitPositionX,
                        heroPortraitPositionY: profile.heroPortraitPositionY,
                        heroPortraitScale: profile.heroPortraitScale,
                      },
                      'Portrait framing saved!'
                    )
                  }
                  onTouchEnd={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: profile.heroPortraitPositionX,
                        heroPortraitPositionY: profile.heroPortraitPositionY,
                        heroPortraitScale: profile.heroPortraitScale,
                      },
                      'Portrait framing saved!'
                    )
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Scale / Zoom */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>Zoom / Scale</span>
                  <span className="text-slate-200">{profile.heroPortraitScale.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.6}
                  step={0.02}
                  value={profile.heroPortraitScale}
                  onChange={(e) =>
                    pushDraftUpdate({ heroPortraitScale: Number(e.target.value) })
                  }
                  onMouseUp={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: profile.heroPortraitPositionX,
                        heroPortraitPositionY: profile.heroPortraitPositionY,
                        heroPortraitScale: profile.heroPortraitScale,
                      },
                      'Portrait zoom saved!'
                    )
                  }
                  onTouchEnd={() =>
                    persistPatchImmediately(
                      {
                        heroPortraitPositionX: profile.heroPortraitPositionX,
                        heroPortraitPositionY: profile.heroPortraitPositionY,
                        heroPortraitScale: profile.heroPortraitScale,
                      },
                      'Portrait zoom saved!'
                    )
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Edge feathering mask and warm <span className="font-mono text-slate-300">#F8F6F0</span> bottom cream fade stay applied automatically to every uploaded photo so shoulders blend smoothly with zero hard cutouts.
          </p>
        </div>
      </div>

      {/* SECTION 3: CTA BUTTONS MANAGER (Full CRUD + Reorder) */}
      <div className="rounded-3xl bg-slate-900/50 border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Hero CTA Buttons
                </h3>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {profile.heroCtaButtons.filter((b) => b.isVisible !== false).length} visible
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Add, edit, delete, or reorder hero pill buttons (solid dark <span className="font-mono">#18181B</span> or outlined). Changes save immediately.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAddCtaModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add CTA Button</span>
            </button>
            <button
              type="button"
              onClick={handleResetCtas}
              title="Restore default CTA buttons"
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-950 text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {profile.heroCtaButtons.length === 0 ? (
          <div className="py-8 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
            No CTA buttons configured. Click &ldquo;Add CTA Button&rdquo; above to add one.
          </div>
        ) : (
          <div className="space-y-2.5">
            {profile.heroCtaButtons.map((btn, idx) => (
              <div
                key={btn.id}
                className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  btn.isVisible === false
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                    : 'bg-slate-950/80 border-white/[0.08]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                  {/* Live Pill Preview */}
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold shrink-0 ${
                      btn.style === 'solid-dark'
                        ? 'bg-[#18181B] text-white border border-white/15'
                        : 'bg-[#F8F6F0] text-[#18181B] border border-[#18181B]'
                    }`}
                  >
                    <span>{btn.label}</span>
                    {btn.icon !== 'none' && renderHeroActionIcon(btn.icon, 'w-3.5 h-3.5')}
                  </span>

                  <div className="min-w-0 text-xs text-slate-400 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-slate-300 truncate max-w-[240px]">
                      {btn.url}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{btn.actionType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{btn.style === 'solid-dark' ? 'Solid Dark' : 'Outlined'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleMoveCta(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveCta(idx, 1)}
                    disabled={idx === profile.heroCtaButtons.length - 1}
                    title="Move down"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCtaVisible(btn)}
                    title={btn.isVisible === false ? 'Show button' : 'Hide button'}
                    className={`w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center cursor-pointer ${
                      btn.isVisible === false ? 'text-slate-500' : 'text-emerald-400'
                    }`}
                  >
                    {btn.isVisible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditCtaModal(btn)}
                    title="Edit CTA button"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-300 hover:text-emerald-300 flex items-center justify-center cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCta(btn)}
                    title="Delete CTA button"
                    className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 4: BOTTOM ACTION LINKS MANAGER (Full CRUD + Reorder) */}
      <div className="rounded-3xl bg-slate-900/50 border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Bottom Action Links
                </h3>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {profile.heroBottomLinks.filter((b) => b.isVisible !== false).length} visible
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage the circular play button (&ldquo;Explore Engineering&rdquo;), &ldquo;View Resume&rdquo; link, or any custom bottom-row hero links.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAddBottomModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Bottom Link</span>
            </button>
            <button
              type="button"
              onClick={handleResetBottomLinks}
              title="Restore default bottom links"
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-950 text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {profile.heroBottomLinks.length === 0 ? (
          <div className="py-8 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
            No bottom links configured. Click &ldquo;Add Bottom Link&rdquo; above to add one.
          </div>
        ) : (
          <div className="space-y-2.5">
            {profile.heroBottomLinks.map((lnk, idx) => (
              <div
                key={lnk.id}
                className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  lnk.isVisible === false
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                    : 'bg-slate-950/80 border-white/[0.08]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                  <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#F8F6F0] text-[#18181B] shrink-0">
                    {lnk.variant === 'play-circle' ? (
                      <span className="w-7 h-7 rounded-full border border-[#18181B]/70 flex items-center justify-center">
                        {renderHeroActionIcon(lnk.icon || 'play', 'w-3 h-3')}
                      </span>
                    ) : (
                      lnk.icon !== 'none' && renderHeroActionIcon(lnk.icon, 'w-3.5 h-3.5')
                    )}
                    <span className="text-xs font-semibold">{lnk.label}</span>
                  </div>

                  <div className="min-w-0 text-xs text-slate-400 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-slate-300 truncate max-w-[240px]">
                      {lnk.url}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lnk.variant === 'play-circle' ? 'Circular Play Button' : 'Icon Text Link'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lnk.actionType}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleMoveBottomLink(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveBottomLink(idx, 1)}
                    disabled={idx === profile.heroBottomLinks.length - 1}
                    title="Move down"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-400 hover:text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBottomVisible(lnk)}
                    title={lnk.isVisible === false ? 'Show link' : 'Hide link'}
                    className={`w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center cursor-pointer ${
                      lnk.isVisible === false ? 'text-slate-500' : 'text-emerald-400'
                    }`}
                  >
                    {lnk.isVisible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditBottomModal(lnk)}
                    title="Edit bottom link"
                    className="w-8 h-8 rounded-lg hover:bg-white/[0.06] text-slate-300 hover:text-emerald-300 flex items-center justify-center cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBottomLink(lnk)}
                    title="Delete bottom link"
                    className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 5: ORBITAL SOCIAL ICONS MANAGER (Full CRUD + Reorder) */}
      <HeroOrbitalLinksManager
        externalLinks={profile.heroSocialLinks}
        onTriggerToast={onTriggerToast}
        onLinksSaved={(savedLinks) => {
          setProfile((prev) =>
            prev
              ? { ...prev, heroSocialLinks: savedLinks, heroOrbitalLinks: savedLinks }
              : prev
          );
          setOriginalProfile((prev) =>
            prev
              ? { ...prev, heroSocialLinks: savedLinks, heroOrbitalLinks: savedLinks }
              : prev
          );
          onHeroUpdated?.();
        }}
      />

      {/* SECTION 6: Advanced Layout & Visibility Controls (Collapsible) */}
      <div className="rounded-3xl bg-slate-900/40 border border-white/[0.07] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedDrawer((prev) => !prev)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-200">
              Section Layout &amp; Visibility Options
            </h3>
            <p className="text-xs text-slate-500">
              Toggle overall hero visibility or switch between alternate Hero section layouts.
            </p>
          </div>
          {showAdvancedDrawer ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showAdvancedDrawer && (
          <div className="px-5 sm:px-6 pb-6 pt-2 space-y-5 border-t border-white/[0.06]">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
              <div>
                <span className="text-xs font-bold text-white block">Hero Section Visibility</span>
                <span className="text-[11px] text-slate-400 block">
                  Show or hide the Hero section on the public portfolio.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  persistPatchImmediately(
                    { heroVisibility: profile.heroVisibility === false ? true : false },
                    profile.heroVisibility === false
                      ? 'Hero section is now visible'
                      : 'Hero section is now hidden'
                  )
                }
                className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  profile.heroVisibility !== false
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                }`}
              >
                {profile.heroVisibility !== false ? 'Visible' : 'Hidden'}
              </button>
            </div>

            <AdminSectionLayoutBar
              sectionKey="aboutHero"
              title="About & Hero"
              onSaved={(msg) => onTriggerToast(msg, 'success')}
            />
          </div>
        )}
      </div>

      {/* MODAL: Add / Edit CTA Button */}
      {ctaModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCtaModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-slate-900 border border-white/[0.12] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">
                {editingCtaId ? 'Edit CTA Button' : 'Add CTA Button'}
              </h4>
              <button
                type="button"
                onClick={() => setCtaModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCtaModal} className="p-6 space-y-4">
              {ctaError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {ctaError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Button Label *
                </label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="e.g. Download CV or Get in Touch"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Action Type
                  </label>
                  <select
                    value={ctaActionType}
                    onChange={(e) => {
                      const nextType = e.target.value as HeroCtaActionType;
                      setCtaActionType(nextType);
                      if (nextType === 'resume-download' || nextType === 'resume-view') {
                        setCtaUrl(profile.resumeUrl || '/api/resume/download');
                      } else if (nextType === 'anchor' && !ctaUrl.startsWith('#')) {
                        setCtaUrl('#contact');
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="resume-download">Resume Download</option>
                    <option value="resume-view">View Resume</option>
                    <option value="anchor">Section Anchor (#contact, #projects)</option>
                    <option value="link">External / Custom URL</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Pill Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCtaStyle('solid-dark')}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        ctaStyle === 'solid-dark'
                          ? 'bg-[#18181B] border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Solid Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => setCtaStyle('outlined')}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        ctaStyle === 'outlined'
                          ? 'bg-[#F8F6F0] border-emerald-400 text-[#18181B]'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Outlined
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Target URL / Anchor
                </label>
                <input
                  type="text"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="#contact, #projects, /api/resume/download, or https://..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Button Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                  {HERO_CTA_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setCtaIcon(opt.key)}
                      className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        ctaIcon === opt.key
                          ? 'bg-emerald-500/15 border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.key !== 'none' && renderHeroActionIcon(opt.key, 'w-3.5 h-3.5')}
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setCtaModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{editingCtaId ? 'Update Button' : 'Add Button'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add / Edit Bottom Action Link */}
      {bottomModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBottomModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-slate-900 border border-white/[0.12] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">
                {editingBottomId ? 'Edit Bottom Action Link' : 'Add Bottom Action Link'}
              </h4>
              <button
                type="button"
                onClick={() => setBottomModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBottomModal} className="p-6 space-y-4">
              {bottomError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {bottomError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Link Label *
                </label>
                <input
                  type="text"
                  value={bottomLabel}
                  onChange={(e) => setBottomLabel(e.target.value)}
                  placeholder="e.g. Explore Engineering or View Resume"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Action Type
                  </label>
                  <select
                    value={bottomActionType}
                    onChange={(e) => {
                      const nextType = e.target.value as HeroCtaActionType;
                      setBottomActionType(nextType);
                      if (nextType === 'resume-view' || nextType === 'resume-download') {
                        setBottomUrl(profile.resumeUrl || '/api/resume/download');
                      } else if (nextType === 'anchor' && !bottomUrl.startsWith('#')) {
                        setBottomUrl('#projects');
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="anchor">Section Anchor (#projects, #contact)</option>
                    <option value="resume-view">View Resume</option>
                    <option value="resume-download">Download Resume</option>
                    <option value="link">External / Custom URL</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Display Variant
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBottomVariant('play-circle');
                        if (bottomIcon === 'none') setBottomIcon('play');
                      }}
                      className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        bottomVariant === 'play-circle'
                          ? 'bg-emerald-500/15 border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Play Circle
                    </button>
                    <button
                      type="button"
                      onClick={() => setBottomVariant('text-link')}
                      className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        bottomVariant === 'text-link'
                          ? 'bg-emerald-500/15 border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Text Link
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Target URL / Anchor
                </label>
                <input
                  type="text"
                  value={bottomUrl}
                  onChange={(e) => setBottomUrl(e.target.value)}
                  placeholder="#projects, /api/resume/download, or https://..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                  {HERO_CTA_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setBottomIcon(opt.key)}
                      className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        bottomIcon === opt.key
                          ? 'bg-emerald-500/15 border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.key !== 'none' && renderHeroActionIcon(opt.key, 'w-3.5 h-3.5')}
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setBottomModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{editingBottomId ? 'Update Link' : 'Add Link'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Media Library Picker for Portrait Photo */}
      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        allowedTypes={['image']}
        title="Select Hero Portrait"
        onSelectMedia={(item) => {
          setMediaModalOpen(false);
          persistPatchImmediately(
            { heroPortraitUrl: item.url },
            'Portrait updated from Media Library!'
          );
        }}
      />
    </div>
  );
}
