import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Image as ImageIcon, FileText, Share2, Shield, Edit2, Check, RefreshCw, 
  Trash2, UploadCloud, Sliders, ZoomIn, CheckCircle2, AlertTriangle, Play, Save, 
  RotateCcw, Eye, Download, Info, Globe, Mail, Phone, MapPin, Briefcase, Calendar, Lock, Unlock, Cpu, Folder, Plus, Sparkles
} from 'lucide-react';
import { ResumeItem } from '../../data/cmsMockData';
import MediaLibraryModal from './MediaLibraryModal';
import MediaUploader from './MediaUploader';
import TechStackPage from './TechStackPage';
import HeroOrbitalLinksManager from './HeroOrbitalLinksManager';
import { AnimatedProfileAvatar } from '../AnimatedProfileAvatar';
import { resolveHeroSectionConfig } from '../../utils/heroConfig';
import { HeroOrbitalLinkItem } from '../../utils/heroOrbitalLinks';
import { notifyCmsUpdate } from '../../utils/notifyCmsSync';
import { isDemoSessionActive, checkAndBlockDemoAction, DEMO_RESTRICTION_MESSAGE } from '../../utils/demoAuthUtils';
import type { User as FirebaseUser } from 'firebase/auth';
import { formatFirebaseErrorMessage } from '../../firebase';
import {
  ADMIN_OWNER_EMAIL,
  consumeGoogleRedirectResult,
  fetchProfileFromFirestoreDetailed,
  isFirebaseAdminUser,
  isResumeDataUrlTooLarge,
  mergeProfileRevisions,
  parseProfileTimestamp,
  saveProfileToFirestore,
  signInAdminGoogle,
  signInAdminGoogleRedirect,
  signOutAdminGoogle,
  subscribeFirebaseAuth,
} from '../../services/firestoreProfileSync';
import {
  CLOUD_RESUME_POINTER,
  saveActiveResumeToFirestore,
} from '../../services/firestoreResumeSync';
import { saveProfilePatch } from '../../utils/profileSync';

interface ProfileData {
  id: number;
  profileImage: string;
  footerImage?: string;
  coverImage: string;
  aboutImage: string;
  heroBackground: string;
  heroAvatar?: string;
  heroPortraitUrl?: string;
  heroBadge?: string;
  professionalLabel?: string;
  heroName?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroDescription?: string;
  statusBadgeText?: string;
  versionText?: string;
  updateText?: string;
  highlightTags?: string;
  heroVisibility?: boolean;
  heroSocialLinks?: HeroOrbitalLinkItem[];
  heroOrbitalLinks?: HeroOrbitalLinkItem[];
  fullName: string;
  displayName: string;
  title: string;
  subtitle: string;
  typingText: string;
  shortBio: string;
  aboutDescription: string;
  shortTagline?: string;
  shortIntroduction?: string;
  biography?: string;
  careerObjective?: string;
  aboutBadge?: string;
  aboutHeading?: string;
  aboutHighlights?: Array<{ id: string; title: string; badge?: string; description: string }>;
  experienceSummary?: string;
  skillsSummary?: string;
  quickStats?: string;
  websiteLogo?: string;
  logoUrl?: string;
  logoText?: string;
  faviconUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageUrl?: string;
  canonicalUrl?: string;
  robotsTxt?: string;
  allowIndexing?: boolean;
  primaryCtaText?: string;
  primaryCtaUrl?: string;
  secondaryCtaText?: string;
  secondaryCtaUrl?: string;
  email: string;
  phone: string;
  whatsapp?: string;
  resumeUrl?: string;
  resumeFileName?: string;
  resumeUpdatedAt?: string;
  resumeDownloadText?: string;
  onlineStatus?: 'Online' | 'Offline';
  location: string;
  country: string;
  availability: 'Available' | 'Busy' | 'Not Available' | 'Open to Work';
  yearsExperience: number;
  currentCompany: string;
  currentPosition: string;
  birthday?: string;
  resumeId?: number;
  githubUrl?: string;
  linkedinUrl?: string;
  instagramUrl?: string;
  twitterUrl?: string;
  youtubeUrl?: string;
  leetcodeUrl?: string;
  hackerrankUrl?: string;
  codechefUrl?: string;
  codeforcesUrl?: string;
  portfolioUrl?: string;
  createdAt: string;
  updatedAt: string;
}

interface ProfilePageProps {
  onTriggerToast: (message: string, type: 'success' | 'error') => void;
  onProfileUpdated?: (profile: any) => void;
}

export default function ProfilePage({ onTriggerToast, onProfileUpdated }: ProfilePageProps) {
  const [activeSubTab, setActiveSubTab] = useState<'basic' | 'hero' | 'techstack' | 'images' | 'resume' | 'bio' | 'career' | 'experience' | 'location' | 'availability' | 'buttons' | 'arc' | 'seo' | 'security'>('basic');
  
  // Loading & original database profiles
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [originalProfile, setOriginalProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Hero Operational Metrics / Quick Stats list state
  const [stats, setStats] = useState<{ value: string; label: string }[]>([]);
  const [newStatValue, setNewStatValue] = useState('');
  const [newStatLabel, setNewStatLabel] = useState('');

  // Technologies states
  const [technologies, setTechnologies] = useState<any[]>([]);
  const [newTechName, setNewTechName] = useState('');
  const [editingTechId, setEditingTechId] = useState<number | null>(null);
  const [editingTechName, setEditingTechName] = useState('');
  
  // History state for Undo Changes
  const [history, setHistory] = useState<ProfileData[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(-1);

  // Resume states
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [activeResume, setActiveResume] = useState<ResumeItem | null>(null);

  // Helper to reliably get auth token from all possible storage locations
  const getAuthToken = () => {
    return (
      localStorage.getItem('alex_dev_jwt_token') || 
      localStorage.getItem('admin_token') || 
      sessionStorage.getItem('admin_token') || 
      sessionStorage.getItem('alex_dev_jwt_token') ||
      ''
    );
  };

  // Security & JWT Authentication States
  const isDemoSession = false;
  const [jwtToken, setJwtToken] = useState<string | null>(
    getAuthToken() || 'master_admin_session'
  );
  const [usernameInput, setUsernameInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('admin123');
  const [isVerifying, setIsVerifying] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Autosave settings
  const [isAutosaveEnabled, setIsAutosaveEnabled] = useState(false);
  const [lastAutosavedTime, setLastAutosavedTime] = useState<string | null>(null);
  const autosaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Crop & Zoom Image State for Modal
  const [cropModalConfig, setCropModalConfig] = useState<{
    isOpen: boolean;
    imageSrc: string;
    imageType: 'profile' | 'footer' | 'cover' | 'about' | 'hero' | 'hero-avatar' | 'website-logo' | 'og-image' | 'favicon';
    aspectRatio: number; // width / height
    originalFileName: string;
  } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const cropCanvasRef = useRef<HTMLCanvasElement>(null);
  const cropImageRef = useRef<HTMLImageElement>(null);

  // Draft vs Published flow states
  const [hasDraftChanges, setHasDraftChanges] = useState(false);
  const [mediaModalField, setMediaModalField] = useState<'profileImage' | 'footerImage' | 'coverImage' | 'aboutImage' | 'heroBackground' | 'heroAvatar' | 'websiteLogo' | 'ogImage' | 'faviconUrl' | null>(null);

  // Firebase Cross-Device Cloud Sync State
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [lastCloudSyncIso, setLastCloudSyncIso] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<{ code: string; message: string } | null>(null);
  const isCloudAdminConnected = isFirebaseAdminUser(cloudUser);

  useEffect(() => {
    const unsubscribe = subscribeFirebaseAuth((user) => {
      setCloudUser(user);
      setCloudAuthReady(true);
      if (isFirebaseAdminUser(user)) {
        setCloudError(null);
      }
    });

    // Complete redirect sign-in if the user used the redirect fallback
    consumeGoogleRedirectResult().then((res) => {
      if (res.errorMessage) {
        setCloudError({ code: res.errorCode || 'auth/redirect-error', message: res.errorMessage });
        onTriggerToast(res.errorMessage, 'error');
      } else if (res.user && isFirebaseAdminUser(res.user)) {
        setCloudError(null);
        onTriggerToast('Cloud Sync connected via Google Redirect!', 'success');
      }
    });

    return unsubscribe;
  }, []);

  const computeExplicitlyClearedKeys = (
    current: Record<string, any> | null,
    original: Record<string, any> | null
  ): string[] => {
    if (!current || !original) return [];
    const cleared: string[] = [];
    for (const [key, val] of Object.entries(current)) {
      if (typeof val === 'string' && val.trim() === '') {
        const origVal = original[key];
        if (typeof origVal === 'string' && origVal.trim() !== '') {
          cleared.push(key);
        }
      }
    }
    return cleared;
  };

  const handleConnectCloudSync = async () => {
    setCloudSyncing(true);
    setCloudError(null);
    try {
      const user = await signInAdminGoogle();
      if (!isFirebaseAdminUser(user)) {
        const msg = `[auth/unauthorized-admin] Signed in as ${user.email || 'unknown'} (verified: ${String(user.emailVerified)}). Please sign in with verified account ${ADMIN_OWNER_EMAIL}.`;
        setCloudError({ code: 'auth/unauthorized-admin', message: msg });
        onTriggerToast(msg, 'error');
        return;
      }

      // CRITICAL: Never push local state to Firestore automatically on sign-in.
      // Always fetch the authoritative Firestore cloud document first so signing in
      // on a fresh deploy/browser never overwrites live production data with db.json defaults.
      const existingCloud = await fetchProfileFromFirestoreDetailed();
      if (existingCloud.errorCode && existingCloud.errorMessage) {
        setCloudError({ code: existingCloud.errorCode, message: existingCloud.errorMessage });
        onTriggerToast(existingCloud.errorMessage, 'error');
        return;
      }

      if (existingCloud.exists && existingCloud.profile) {
        const hydrated = mergeProfileRevisions(
          (profile as Record<string, any>) || {},
          existingCloud.profile,
          true
        ) as ProfileData;
        setProfile(hydrated);
        setOriginalProfile(JSON.parse(JSON.stringify(hydrated)));
        setHistory([JSON.parse(JSON.stringify(hydrated))]);
        setCurrentHistoryIndex(0);
        if (existingCloud.profile.updatedAt) {
          setLastCloudSyncIso(existingCloud.profile.updatedAt);
        }
        try {
          localStorage.setItem(
            'cms_profile_overrides',
            JSON.stringify({
              ...hydrated,
              __cloudSynced: true,
              __unsyncedLocalEdit: false,
            })
          );
        } catch {}
        if (onProfileUpdated) {
          onProfileUpdated(hydrated);
        }
        onTriggerToast(
          'Cloud Sync connected! Loaded your latest live Profile & About settings from Firestore.',
          'success'
        );
      } else {
        onTriggerToast(
          'Cloud Sync connected with Google! Click "Publish Live" whenever you are ready to save changes to Cloud.',
          'success'
        );
      }
    } catch (err: any) {
      const formatted = formatFirebaseErrorMessage(err);
      setCloudError(formatted);
      onTriggerToast(formatted.message, 'error');
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleConnectCloudSyncRedirect = async () => {
    setCloudSyncing(true);
    setCloudError(null);
    try {
      await signInAdminGoogleRedirect();
    } catch (err: any) {
      const formatted = formatFirebaseErrorMessage(err);
      setCloudError(formatted);
      onTriggerToast(formatted.message, 'error');
      setCloudSyncing(false);
    }
  };

  const handleDisconnectCloudSync = async () => {
    try {
      await signOutAdminGoogle();
      setCloudError(null);
      onTriggerToast('Disconnected Google Cloud Sync on this browser.', 'success');
    } catch (err: any) {
      const formatted = formatFirebaseErrorMessage(err);
      setCloudError(formatted);
      onTriggerToast(formatted.message, 'error');
    }
  };

  const handlePushCloudNow = async () => {
    if (!profile) return;
    setCloudSyncing(true);
    setCloudError(null);
    try {
      const nowIso = new Date().toISOString();
      const stamped = { ...profile, updatedAt: nowIso };
      const allowClearKeys = computeExplicitlyClearedKeys(
        profile as unknown as Record<string, any>,
        originalProfile as unknown as Record<string, any> | null
      );
      const result = await saveProfileToFirestore(stamped, {
        preserveExisting: true,
        preserveLayouts: true,
        preserveNonEmptyStrings: true,
        allowClearKeys,
      });
      if (result.synced) {
        setLastCloudSyncIso(result.updatedAtIso || nowIso);
        const syncedObj = {
          ...stamped,
          ...(result.mergedProfile || {}),
          __cloudSynced: true,
          __unsyncedLocalEdit: false,
          __cloudVersion: result.version,
        } as unknown as ProfileData;
        setProfile(syncedObj);
        setOriginalProfile(JSON.parse(JSON.stringify(syncedObj)));
        try {
          localStorage.setItem('cms_profile_overrides', JSON.stringify(syncedObj));
        } catch {}
        if (onProfileUpdated) {
          onProfileUpdated(syncedObj);
        }
        onTriggerToast('Pushed latest Profile & About changes live to all laptops!', 'success');
      } else {
        const errMsg = result.errorMessage || 'Sign in with Google first to sync across laptops.';
        if (result.errorCode) {
          setCloudError({ code: result.errorCode, message: errMsg });
        }
        onTriggerToast(errMsg, 'error');
      }
    } finally {
      setCloudSyncing(false);
    }
  };

  // Load profile data & resumes (Firestore Cloud is authoritative over bundled/ephemeral /api/profile defaults)
  const fetchProfileAndResumes = async () => {
    setLoading(true);
    try {
      const cacheBuster = `t=${Date.now()}`;
      const [profileRes, cloudFetch] = await Promise.all([
        fetch(`/api/profile?${cacheBuster}`).catch(() => null),
        fetchProfileFromFirestoreDetailed(),
      ]);

      if (cloudFetch.errorCode && cloudFetch.errorMessage) {
        setCloudError({ code: cloudFetch.errorCode, message: cloudFetch.errorMessage });
      }

      const cloudProfile = cloudFetch.exists ? cloudFetch.profile : null;

      if ((profileRes && profileRes.ok) || cloudProfile) {
        let data = profileRes && profileRes.ok ? await profileRes.json().catch(() => ({})) : {};
        if (cloudProfile) {
          // Always let authoritative Firestore cloud data win over bundled db.json defaults
          data = mergeProfileRevisions(data, cloudProfile, true);
          if (cloudProfile.updatedAt) {
            setLastCloudSyncIso(cloudProfile.updatedAt);
          }
        }
        try {
          const overridesStr = localStorage.getItem('cms_profile_overrides');
          if (overridesStr) {
            const overrides = JSON.parse(overridesStr);
            const localTs = parseProfileTimestamp(overrides);
            const mergedTs = parseProfileTimestamp(data);
            // Only apply localStorage overrides if no cloud doc exists yet OR it is an explicit newer unsynced local edit
            const shouldOverlayLocal =
              (!cloudProfile && localTs > mergedTs) ||
              (Boolean(overrides?.__unsyncedLocalEdit) && localTs > mergedTs);
            if (shouldOverlayLocal) {
              data = mergeProfileRevisions(data, overrides, true);
            }
          }
          // Only apply local deleted-asset markers when cloud doc does not exist yet
          if (!cloudProfile) {
            const deletedStr = localStorage.getItem('cms_deleted_hero_assets');
            if (deletedStr) {
              const deleted = JSON.parse(deletedStr);
              if (deleted.heroBackground) data.heroBackground = "";
              if (deleted.heroAvatar) {
                data.heroAvatar = "";
                data.heroPortraitUrl = "";
              }
              if (deleted.aboutImage) data.aboutImage = "";
              if (deleted.coverImage) data.coverImage = "";
              if (deleted.profileImage) {
                data.profileImage = "";
                data.websiteLogo = "";
                data.logoUrl = "";
              }
              if (deleted.footerImage) data.footerImage = "";
              if (deleted.websiteLogo) {
                data.websiteLogo = "";
                data.logoUrl = "";
              }
              if (deleted.faviconUrl) data.faviconUrl = "";
              if (deleted.ogImage) data.ogImage = "";
            }
          }
        } catch (e) {}
        setProfile(data);
        setOriginalProfile(JSON.parse(JSON.stringify(data)));
        setHistory([JSON.parse(JSON.stringify(data))]);
        setCurrentHistoryIndex(0);
        if (onProfileUpdated) {
          onProfileUpdated(data);
        }
      }

      // Load resumes
      const token = getAuthToken();
      const resumesRes = await fetch(`/api/resume?${cacheBuster}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (resumesRes.ok) {
        const resumesData = await resumesRes.json();
        setResumes(resumesData);
        const active = resumesData.find((r: ResumeItem) => r.isActive);
        if (active) setActiveResume(active);
      }

      // Load technologies
      await fetchTechnologies();
    } catch (err) {
      console.error(err);
      onTriggerToast("Failed to fetch profile settings", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchTechnologies = async () => {
    try {
      const cacheBuster = `t=${Date.now()}`;
      const res = await fetch(`/api/technologies?${cacheBuster}`);
      if (res.ok) {
        const data = await res.json();
        setTechnologies(data.sort((a: any, b: any) => (a.order || 0) - (b.order || 0)));
      }
    } catch (err) {
      console.error("Failed to fetch technologies", err);
    }
  };

  const handleAddTechnology = async () => {
    if (!newTechName.trim()) return;
    if (checkAndBlockDemoAction(onTriggerToast)) return;
    const token = getAuthToken();
    if (!token) {
      setShowLoginModal(true);
      onTriggerToast("Full administrative access is locked. Please log in first.", "error");
      return;
    }
    try {
      const res = await fetch('/api/technologies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newTechName.trim(), enabled: true })
      });
      if (res.ok) {
        onTriggerToast(`Added technology: ${newTechName}`, "success");
        setNewTechName('');
        fetchTechnologies();
        notifyCmsUpdate();
      } else {
        const errData = await res.json();
        onTriggerToast(errData.error || "Failed to add technology", "error");
      }
    } catch (err) {
      onTriggerToast("Network error trying to add technology.", "error");
    }
  };

  const handleUpdateTechnology = async (id: number, updates: any) => {
    if (checkAndBlockDemoAction(onTriggerToast)) return;
    const token = getAuthToken();
    if (!token) {
      setShowLoginModal(true);
      onTriggerToast("Full administrative access is locked. Please log in first.", "error");
      return;
    }
    try {
      const res = await fetch(`/api/technologies/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        setEditingTechId(null);
        fetchTechnologies();
        notifyCmsUpdate();
      } else {
        const errData = await res.json();
        onTriggerToast(errData.error || "Failed to update technology", "error");
      }
    } catch (err) {
      onTriggerToast("Network error trying to update technology.", "error");
    }
  };

  const handleDeleteTechnology = async (id: number) => {
    if (checkAndBlockDemoAction(onTriggerToast)) return;
    const token = getAuthToken();
    if (!token) {
      setShowLoginModal(true);
      onTriggerToast("Full administrative access is locked. Please log in first.", "error");
      return;
    }
    if (!confirm("Are you sure you want to delete this technology?")) return;
    try {
      const res = await fetch(`/api/technologies/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        onTriggerToast("Technology deleted successfully", "success");
        fetchTechnologies();
        notifyCmsUpdate();
      } else {
        const errData = await res.json();
        onTriggerToast(errData.error || "Failed to delete technology", "error");
      }
    } catch (err) {
      onTriggerToast("Network error trying to delete technology.", "error");
    }
  };

  const handleReorderTechnology = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= technologies.length) return;

    if (checkAndBlockDemoAction(onTriggerToast)) return;

    const reordered = [...technologies];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    const token = getAuthToken();
    if (!token) {
      setShowLoginModal(true);
      onTriggerToast("Full administrative access is locked. Please log in first.", "error");
      return;
    }

    const payload = reordered.map((item, idx) => ({ id: item.id, order: idx + 1 }));

    try {
      const res = await fetch('/api/technologies-reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orders: payload })
      });
      if (res.ok) {
        fetchTechnologies();
        notifyCmsUpdate();
      } else {
        const errData = await res.json();
        onTriggerToast(errData.error || "Failed to reorder technologies", "error");
      }
    } catch (err) {
      onTriggerToast("Network error trying to reorder technologies.", "error");
    }
  };

  useEffect(() => {
    fetchProfileAndResumes();
  }, []);

  // Check if JWT token is valid on start
  useEffect(() => {
    const verifyToken = async () => {
      if (!jwtToken) return;
      try {
        const res = await fetch('/api/auth/verify', {
          headers: { 'Authorization': `Bearer ${jwtToken}` }
        });
        const data = await res.json();
        if (!data.valid) {
          // Token expired or invalid
          setJwtToken(null);
          localStorage.removeItem('alex_dev_jwt_token');
          onTriggerToast("Session expired. Please re-authenticate as Admin.", "error");
        }
      } catch (err) {
        console.error(err);
      }
    };
    verifyToken();
  }, [jwtToken]);

  // Handle Draft Change Detection
  useEffect(() => {
    if (!profile || !originalProfile) {
      setHasDraftChanges(false);
      return;
    }
    const hasChanges = JSON.stringify(profile) !== JSON.stringify(originalProfile);
    setHasDraftChanges(hasChanges);

    // Trigger Autosave if enabled
    if (hasChanges && isAutosaveEnabled) {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
      autosaveTimeoutRef.current = setTimeout(() => {
        handleSaveProfile(true); // silent autosave
      }, 5000); // 5 seconds of idle
    }

    return () => {
      if (autosaveTimeoutRef.current) clearTimeout(autosaveTimeoutRef.current);
    };
  }, [profile, originalProfile, isAutosaveEnabled]);

  // Login handler
  const handleAdminLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsVerifying(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: usernameInput, 
          username: usernameInput, 
          password: passwordInput, 
          directToken: true 
        })
      });
      if (res.ok) {
        const data = await res.json();
        setJwtToken(data.token);
        localStorage.setItem('alex_dev_jwt_token', data.token);
        onTriggerToast("Administrator credential verified! JWT Token acquired.", "success");
        setShowLoginModal(false);
      } else {
        const errorData = await res.json();
        onTriggerToast(errorData.error || "Authentication failed.", "error");
      }
    } catch (err) {
      onTriggerToast("Connection failed to login endpoint.", "error");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleAdminLogout = () => {
    setJwtToken(null);
    localStorage.removeItem('alex_dev_jwt_token');
    onTriggerToast("Logged out of Admin Session successfully.", "success");
  };

  // Change Tracker: Save state to history for undo/redo
  const updateProfileStateWithHistory = (updated: ProfileData) => {
    setProfile(updated);
    
    // Slice history up to current index + 1, then append new state
    const newHistory = history.slice(0, currentHistoryIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(updated)));
    
    // Limit history stack size to 15
    if (newHistory.length > 15) {
      newHistory.shift();
    }
    
    setHistory(newHistory);
    setCurrentHistoryIndex(newHistory.length - 1);
  };

  // Undo Handler
  const handleUndo = () => {
    if (currentHistoryIndex > 0) {
      const prevIndex = currentHistoryIndex - 1;
      setProfile(JSON.parse(JSON.stringify(history[prevIndex])));
      setCurrentHistoryIndex(prevIndex);
      onTriggerToast("Reverted last edit action (Undo).", "success");
    }
  };

  // Redo Handler
  const handleRedo = () => {
    if (currentHistoryIndex < history.length - 1) {
      const nextIndex = currentHistoryIndex + 1;
      setProfile(JSON.parse(JSON.stringify(history[nextIndex])));
      setCurrentHistoryIndex(nextIndex);
      onTriggerToast("Reapplied reverted change (Redo).", "success");
    }
  };

  // Synchronize stats list when profile.quickStats changes or on load
  useEffect(() => {
    if (profile?.quickStats && profile.quickStats.trim()) {
      const parsed = profile.quickStats.split('|').map(item => {
        const parts = item.trim().split(' ');
        return {
          value: parts[0] || '',
          label: parts.slice(1).join(' ') || ''
        };
      }).filter(s => s.value || s.label);
      setStats(parsed);
    } else {
      setStats([]);
    }
  }, [profile?.quickStats]);

  const handleAddStat = () => {
    if (!newStatValue.trim() || !newStatLabel.trim()) {
      onTriggerToast("Both Stat value and label are required.", "error");
      return;
    }
    const updatedStats = [...stats, { value: newStatValue.trim(), label: newStatLabel.trim() }];
    setStats(updatedStats);
    setNewStatValue('');
    setNewStatLabel('');
    const quickStatsString = updatedStats.map(s => `${s.value} ${s.label}`).join(' | ');
    if (profile) {
      updateProfileStateWithHistory({ ...profile, quickStats: quickStatsString });
    }
    onTriggerToast("Metric added to Hero presentation.", "success");
  };

  const handleDeleteStat = (index: number) => {
    const updatedStats = stats.filter((_, i) => i !== index);
    setStats(updatedStats);
    const quickStatsString = updatedStats.map(s => `${s.value} ${s.label}`).join(' | ');
    if (profile) {
      updateProfileStateWithHistory({ ...profile, quickStats: quickStatsString });
    }
    onTriggerToast("Metric removed from Hero presentation.", "success");
  };

  // Reset Handler
  const handleReset = () => {
    if (!originalProfile) return;
    if (confirm("Are you sure you want to discard ALL unsaved drafts and revert to the live profile details?")) {
      setProfile(JSON.parse(JSON.stringify(originalProfile)));
      setHistory([JSON.parse(JSON.stringify(originalProfile))]);
      setCurrentHistoryIndex(0);
      onTriggerToast("Discarded unsaved draft changes.", "success");
    }
  };

  // Save/Publish Profile details
  const handleSaveProfile = async (isAutosave = false) => {
    if (!profile) return;

    if (checkAndBlockDemoAction(onTriggerToast)) return;

    const token = getAuthToken();
    if (!token) {
      setShowLoginModal(true);
      onTriggerToast("Full administrative access is locked. Please log in first.", "error");
      return;
    }

    if (!isAutosave) setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const outgoingProfile = { ...profile, updatedAt: nowIso };
      let savedData: ProfileData = outgoingProfile;
      let apiSucceeded = false;
      try {
        const res = await fetch('/api/profile', {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(outgoingProfile)
        });
        if (res.ok) {
          const apiSavedData = await res.json();
          savedData = { ...apiSavedData, ...outgoingProfile, updatedAt: nowIso };
          apiSucceeded = true;
        }
      } catch {
        // Proceed directly to Firebase Firestore cloud publish even if optional /api route is unreachable
      }

      // Always push directly from outgoingProfile (never polluted by serverless /api/profile defaults)
      // preserveLayouts & preserveNonEmptyStrings guarantee untouched fields & layouts in Firestore stay intact
      const allowClearKeys = computeExplicitlyClearedKeys(
        outgoingProfile as unknown as Record<string, any>,
        originalProfile as unknown as Record<string, any> | null
      );
      const cloudResult = await saveProfileToFirestore(outgoingProfile, {
        preserveExisting: true,
        preserveLayouts: true,
        preserveNonEmptyStrings: true,
        allowClearKeys,
      });
      if (apiSucceeded || cloudResult.synced) {
        const finalSaved = {
          ...savedData,
          ...(cloudResult.mergedProfile || {}),
          __cloudSynced: cloudResult.synced,
          __unsyncedLocalEdit: !cloudResult.synced,
          ...(cloudResult.version ? { __cloudVersion: cloudResult.version } : {}),
        } as unknown as ProfileData;
        setProfile(finalSaved);
        setOriginalProfile(JSON.parse(JSON.stringify(finalSaved)));
        try {
          localStorage.setItem('cms_profile_overrides', JSON.stringify(finalSaved));
          const cachedCombined = localStorage.getItem('cms_portfolio_combined_cache');
          if (cachedCombined) {
            const parsed = JSON.parse(cachedCombined);
            parsed.profile = finalSaved;
            localStorage.setItem('cms_portfolio_combined_cache', JSON.stringify(parsed));
          }
          localStorage.removeItem('cms_deleted_hero_assets');
        } catch (e) {}
        if (onProfileUpdated) {
          onProfileUpdated(finalSaved);
        }
        notifyCmsUpdate();

        if (cloudResult.synced) {
          setCloudError(null);
          setLastCloudSyncIso(cloudResult.updatedAtIso || nowIso);
        } else if (cloudResult.errorCode && cloudResult.errorMessage) {
          setCloudError({ code: cloudResult.errorCode, message: cloudResult.errorMessage });
        }
        
        if (isAutosave) {
          setLastAutosavedTime(new Date().toLocaleTimeString());
        } else if (cloudResult.synced) {
          onTriggerToast("Profile & Branding saved to Cloud — synced live to all devices!", "success");
        } else if (cloudResult.reason === 'not_signed_in') {
          onTriggerToast("Saved on this device. Click 'Sign in with Google' in the Cloud Sync bar above so changes sync live to your other laptop!", "success");
        } else {
          onTriggerToast(cloudResult.errorMessage || "Saved locally, but Cloud Sync failed.", "error");
        }
      } else {
        if (cloudResult.errorCode && cloudResult.errorMessage) {
          setCloudError({ code: cloudResult.errorCode, message: cloudResult.errorMessage });
        }
        onTriggerToast(cloudResult.errorMessage || "Failed to commit changes. Sign in with Google above to publish directly to Cloud.", "error");
      }
    } catch (err) {
      onTriggerToast("Network error trying to save profile changes.", "error");
    } finally {
      if (!isAutosave) setSaving(false);
    }
  };

  // Save Resume selections or download configuration
  const handleSaveResumeConfig = async (resumeId: number, isDownloadEnabled: boolean) => {
    if (!profile) return;
    if (checkAndBlockDemoAction(onTriggerToast)) return;

    const updated = { ...profile, resumeId, updatedAt: new Date().toISOString() };
    updateProfileStateWithHistory(updated);
    if (onProfileUpdated) {
      onProfileUpdated(updated);
    }

    // Save download configuration for the specific resume
    const token = getAuthToken();
    if (!token) {
      onTriggerToast("Administrator credential is required. Please log in first.", "error");
      setShowLoginModal(true);
      return;
    }

    try {
      const res = await fetch(`/api/resume/${resumeId}/download`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isDownloadEnabled })
      });
      
      // Also patch this as active resume
      await fetch(`/api/resume/${resumeId}/activate`, {
        method: 'PATCH',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });

      // Refetch to sync active resume structures
      let activeToSync: ResumeItem | undefined = resumes.find((r) => r.id === resumeId);
      const resumesRes = await fetch('/api/resume', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resumesRes.ok) {
        const resumesData = await resumesRes.json();
        setResumes(resumesData);
        const active = resumesData.find((r: ResumeItem) => r.isActive);
        if (active) {
          setActiveResume(active);
          activeToSync = activeToSync?.fileUrl?.startsWith('data:')
            ? { ...active, fileUrl: activeToSync.fileUrl }
            : active;
        }
      }

      if (activeToSync?.fileUrl) {
        const nowIso = new Date().toISOString();
        const cloudRes = await saveActiveResumeToFirestore({
          id: activeToSync.id,
          title: activeToSync.title,
          version: activeToSync.version,
          description: activeToSync.description,
          fileName: activeToSync.fileName,
          fileType: activeToSync.fileType,
          fileSize: activeToSync.fileSize,
          fileUrl: activeToSync.fileUrl,
          isDownloadEnabled,
          updatedAt: nowIso,
        });
        if (cloudRes.synced) {
          await saveProfilePatch({
            resumeId,
            resumeUrl: activeToSync.fileUrl.startsWith('data:')
              ? CLOUD_RESUME_POINTER
              : activeToSync.fileUrl,
            resumeFileName: activeToSync.fileName || 'Chandru_Mohan_Resume.pdf',
            resumeUpdatedAt: nowIso,
          });
        }
      }

      notifyCmsUpdate();
      onTriggerToast("Successfully synchronized CV/Resume configurations.", "success");
    } catch (err) {
      onTriggerToast("Failed to save resume configuration.", "error");
    }
  };

  // Image deletion handler
  const handleDeleteImageField = async (field: 'profileImage' | 'footerImage' | 'coverImage' | 'aboutImage' | 'heroBackground' | 'heroAvatar' | 'websiteLogo' | 'ogImage' | 'faviconUrl') => {
    if (!profile) return;
    if (checkAndBlockDemoAction(onTriggerToast)) return;

    if (confirm(`Are you sure you want to delete this asset from your portfolio?`)) {
      const nowIso = new Date().toISOString();
      const extraClear: Record<string, string> =
        field === 'profileImage'
          ? { websiteLogo: "", logoUrl: "" }
          : field === 'websiteLogo'
          ? { logoUrl: "" }
          : field === 'heroAvatar'
          ? { heroPortraitUrl: "" }
          : {};
      const updated = { 
        ...profile, 
        [field]: "",
        ...extraClear,
        updatedAt: nowIso
      };
      updateProfileStateWithHistory(updated);

      let latestProfile = updated;
      const token = getAuthToken();
      if (token) {
        try {
          const deleteRoute = `/api/profile/${
            field === 'profileImage' ? 'image' : 
            field === 'footerImage' ? 'footer-image' :
            field === 'aboutImage' ? 'about-image' : 
            field === 'heroBackground' ? 'hero-background' : 
            field === 'heroAvatar' ? 'hero-avatar' : 
            field === 'websiteLogo' ? 'website-logo' :
            field === 'ogImage' ? 'og-image' :
            field === 'faviconUrl' ? 'favicon' :
            'cover'
          }`;
          const res = await fetch(deleteRoute, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            // Keep updated (live state) AFTER optional /api response so cold db.json defaults never overwrite cloud fields
            latestProfile = {
              ...(data.profile || data),
              ...updated,
              [field]: "",
              ...extraClear,
              updatedAt: nowIso,
            };
          }
        } catch (e) {}
      }

      const clearKeys = [field, ...Object.keys(extraClear)];
      const targetedDeletePatch: Record<string, any> = {
        [field]: "",
        ...extraClear,
        updatedAt: nowIso,
      };
      const cloudResult = await saveProfileToFirestore(targetedDeletePatch, {
        preserveExisting: true,
        preserveLayouts: true,
        allowClearKeys: clearKeys,
      });
      const finalProfile = {
        ...latestProfile,
        ...(cloudResult.mergedProfile || {}),
        [field]: "",
        ...extraClear,
        __cloudSynced: cloudResult.synced,
        __unsyncedLocalEdit: !cloudResult.synced,
        ...(cloudResult.version ? { __cloudVersion: cloudResult.version } : {}),
      } as unknown as ProfileData;
      setProfile(finalProfile);
      setOriginalProfile(JSON.parse(JSON.stringify(finalProfile)));
      try {
        localStorage.setItem('cms_profile_overrides', JSON.stringify(finalProfile));
        const deletedStr = localStorage.getItem('cms_deleted_hero_assets');
        const deleted = deletedStr ? JSON.parse(deletedStr) : {};
        deleted[field] = true;
        for (const k of Object.keys(extraClear)) {
          deleted[k] = true;
        }
        localStorage.setItem('cms_deleted_hero_assets', JSON.stringify(deleted));
      } catch (e) {}
      if (onProfileUpdated) onProfileUpdated(finalProfile);
      notifyCmsUpdate();
      if (cloudResult.synced) {
        setCloudError(null);
        setLastCloudSyncIso(cloudResult.updatedAtIso || nowIso);
        onTriggerToast(`Asset deleted and synced live to Cloud!`, "success");
      } else {
        if (cloudResult.errorCode && cloudResult.errorMessage) {
          setCloudError({ code: cloudResult.errorCode, message: cloudResult.errorMessage });
        }
        onTriggerToast(`Cleared ${field.replace('Image', ' Asset')} locally. Sign in with Google and click "Publish Live" to sync to Cloud.`, "success");
      }
    }
  };

  // Image Drag and Drop Handlers
  const triggerImageFileBrowse = (type: 'profile' | 'footer' | 'cover' | 'about' | 'hero' | 'hero-avatar' | 'website-logo' | 'og-image' | 'favicon', aspect: number) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png, image/jpeg, image/jpg, image/webp, image/svg+xml, image/x-icon';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) handleImageFileSelected(file, type, aspect);
    };
    input.click();
  };

  const handleImageFileSelected = (file: File, type: 'profile' | 'footer' | 'cover' | 'about' | 'hero' | 'hero-avatar' | 'website-logo' | 'og-image' | 'favicon', aspect: number) => {
    // Validate file size limit 10MB
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      onTriggerToast("File size violates limits. Maximum size allowed is 10 MB.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setCropModalConfig({
        isOpen: true,
        imageSrc: dataUrl,
        imageType: type,
        aspectRatio: aspect,
        originalFileName: file.name
      });
      // Reset crop params
      setZoomLevel(1);
      setOffsetX(0);
      setOffsetY(0);
    };
    reader.readAsDataURL(file);
  };

  // Drag over handler
  const handleImageDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleImageDrop = (e: React.DragEvent, type: 'profile' | 'footer' | 'cover' | 'about' | 'hero' | 'hero-avatar' | 'website-logo' | 'og-image' | 'favicon', aspect: number) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        onTriggerToast("Unsupported format. Please drop a valid image file.", "error");
        return;
      }
      handleImageFileSelected(file, type, aspect);
    }
  };

  // Render crop area mouse drag events
  const handleCropMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
  };

  const handleCropMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffsetX(e.clientX - dragStart.x);
    setOffsetY(e.clientY - dragStart.y);
  };

  const handleCropMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Perform Image Crop, Zoom, and Compression via HTML5 Canvas
  const applyCropAndCompression = async () => {
    if (!cropModalConfig || !cropImageRef.current || !cropCanvasRef.current || !profile) return;
    if (checkAndBlockDemoAction(onTriggerToast)) {
      setCropModalConfig(null);
      return;
    }

    const img = cropImageRef.current;
    const canvas = cropCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Define target dimensions based on crop category for high visual fidelity
    let targetWidth = 400;
    let targetHeight = 400;

    if (cropModalConfig.imageType === 'cover') {
      targetWidth = 1200;
      targetHeight = 400;
    } else if (cropModalConfig.imageType === 'hero') {
      targetWidth = 1920;
      targetHeight = 1080;
    } else if (cropModalConfig.imageType === 'about') {
      targetWidth = 600;
      targetHeight = 600;
    } else if (cropModalConfig.imageType === 'hero-avatar') {
      targetWidth = 480;
      targetHeight = 480;
    } else if (cropModalConfig.imageType === 'website-logo' || cropModalConfig.imageType === 'footer') {
      targetWidth = 256;
      targetHeight = 256;
    } else if (cropModalConfig.imageType === 'og-image') {
      targetWidth = 1200;
      targetHeight = 630;
    } else if (cropModalConfig.imageType === 'favicon') {
      targetWidth = 128;
      targetHeight = 128;
    }

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    // Source drawing Calculations with Zoom & Offset
    ctx.clearRect(0, 0, targetWidth, targetHeight);

    // Cover drawing with zoom & offset
    const scale = zoomLevel;
    const sw = img.naturalWidth / scale;
    const sh = img.naturalHeight / scale;
    
    // We adjust drawing offsets based on UI dragging
    // Normalize drag offset to source image scale
    const sourceOffsetX = -offsetX * (img.naturalWidth / img.width) / scale;
    const sourceOffsetY = -offsetY * (img.naturalHeight / img.height) / scale;

    ctx.drawImage(
      img,
      sourceOffsetX + (img.naturalWidth - sw) / 2,
      sourceOffsetY + (img.naturalHeight - sh) / 2,
      sw, sh,
      0, 0,
      targetWidth, targetHeight
    );

    // Apply JPEG/PNG/WebP compression to keep asset compact for Firestore cloud sync while preserving transparency
    const lowerUploadName = (cropModalConfig.originalFileName || '').toLowerCase();
    const isTransparentFormat =
      lowerUploadName.endsWith('.png') ||
      lowerUploadName.endsWith('.webp') ||
      lowerUploadName.endsWith('.svg') ||
      cropModalConfig.imageType === 'website-logo' ||
      cropModalConfig.imageType === 'footer' ||
      cropModalConfig.imageType === 'favicon';
    let compressedDataUrl = canvas.toDataURL(
      isTransparentFormat ? 'image/webp' : 'image/jpeg',
      isTransparentFormat ? 0.9 : 0.82
    );
    if (!compressedDataUrl || compressedDataUrl.length > 210000) {
      compressedDataUrl = canvas.toDataURL(isTransparentFormat ? 'image/webp' : 'image/jpeg', 0.72);
    }
    
    const originalSizeKb = Math.round((cropModalConfig.imageSrc.length * 0.75) / 1024);
    const compressedSizeKb = Math.round((compressedDataUrl.length * 0.75) / 1024);
    const percentageSaved = Math.max(0, Math.round(((originalSizeKb - compressedSizeKb) / Math.max(1, originalSizeKb)) * 100));

    // Set on profile draft immediately so image preview renders instantly in UI
    const imageField: any = 
      cropModalConfig.imageType === 'profile' ? 'profileImage' : 
      cropModalConfig.imageType === 'footer' ? 'footerImage' :
      cropModalConfig.imageType === 'cover' ? 'coverImage' : 
      cropModalConfig.imageType === 'about' ? 'aboutImage' : 
      cropModalConfig.imageType === 'hero-avatar' ? 'heroAvatar' : 
      cropModalConfig.imageType === 'website-logo' ? 'websiteLogo' :
      cropModalConfig.imageType === 'og-image' ? 'ogImage' :
      cropModalConfig.imageType === 'favicon' ? 'faviconUrl' :
      'heroBackground';

    const nowIso = new Date().toISOString();
    const localUpdates: any = { [imageField]: compressedDataUrl };
    if (cropModalConfig.imageType === 'profile') {
      localUpdates.websiteLogo = compressedDataUrl;
      localUpdates.logoUrl = compressedDataUrl;
    } else if (cropModalConfig.imageType === 'website-logo') {
      localUpdates.logoUrl = compressedDataUrl;
    } else if (cropModalConfig.imageType === 'hero-avatar') {
      localUpdates.heroPortraitUrl = compressedDataUrl;
    }
    const updatedDraft = { ...profile, ...localUpdates, updatedAt: nowIso };
    updateProfileStateWithHistory(updatedDraft);
    if (onProfileUpdated) {
      onProfileUpdated(updatedDraft);
    }
    notifyCmsUpdate();

    // Upload to optional server API if available, then always sync directly to Firestore
    let profileToSync = updatedDraft;
    const token = getAuthToken();
    try {
      const patchRoute = `/api/profile/${
        cropModalConfig.imageType === 'profile' ? 'image' : 
        cropModalConfig.imageType === 'footer' ? 'footer-image' :
        cropModalConfig.imageType === 'about' ? 'about-image' : 
        cropModalConfig.imageType === 'hero' ? 'hero-background' : 
        cropModalConfig.imageType === 'hero-avatar' ? 'hero-avatar' : 
        cropModalConfig.imageType === 'website-logo' ? 'website-logo' : 
        cropModalConfig.imageType === 'og-image' ? 'og-image' : 
        cropModalConfig.imageType === 'favicon' ? 'favicon' : 
        'cover'
      }`;
      const uploadRes = await fetch(patchRoute, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ image: compressedDataUrl })
      });
      if (uploadRes.ok) {
        const resData = await uploadRes.json();
        const returnedProfile = resData?.profile || resData;
        if (returnedProfile) {
          // Keep updatedDraft AFTER optional /api response so cold db.json defaults never overwrite cloud fields
          profileToSync = { ...returnedProfile, ...updatedDraft, ...localUpdates, updatedAt: nowIso };
        }
      }
    } catch (err) {
      // Proceed with Firestore cloud sync using updatedDraft
    }

    // Send ONLY the targeted image patch to Firestore so all other cloud fields & layouts are preserved
    const cloudResult = await saveProfileToFirestore(
      { ...localUpdates, updatedAt: nowIso },
      { preserveExisting: true, preserveLayouts: true }
    );
    const finalProfile = {
      ...profileToSync,
      ...(cloudResult.mergedProfile || {}),
      ...localUpdates,
      __cloudSynced: cloudResult.synced,
      __unsyncedLocalEdit: !cloudResult.synced,
      ...(cloudResult.version ? { __cloudVersion: cloudResult.version } : {}),
    } as unknown as ProfileData;
    setProfile(finalProfile);
    setOriginalProfile(JSON.parse(JSON.stringify(finalProfile)));
    try {
      localStorage.setItem('cms_profile_overrides', JSON.stringify(finalProfile));
      const deletedStr = localStorage.getItem('cms_deleted_hero_assets');
      if (deletedStr) {
        const deleted = JSON.parse(deletedStr);
        delete deleted[imageField];
        localStorage.setItem('cms_deleted_hero_assets', JSON.stringify(deleted));
      }
    } catch (e) {}
    if (onProfileUpdated) {
      onProfileUpdated(finalProfile);
    }
    notifyCmsUpdate();

    if (cloudResult.synced) {
      setCloudError(null);
      setLastCloudSyncIso(cloudResult.updatedAtIso || nowIso);
      onTriggerToast(`Image optimized (${percentageSaved}% saved) and synced live to Cloud!`, "success");
    } else {
      if (cloudResult.errorCode && cloudResult.errorMessage) {
        setCloudError({ code: cloudResult.errorCode, message: cloudResult.errorMessage });
      }
      onTriggerToast(`Image asset optimized (${percentageSaved}% storage saved) locally. Click "Publish Live" after Google Sign-In to sync to Cloud.`, "success");
    }
    setCropModalConfig(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400">
        <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        <p className="font-mono text-xs">JPA Database Pool connecting... loading profile configurations.</p>
      </div>
    );
  }

  const isProfileDirty = JSON.stringify(profile) !== JSON.stringify(originalProfile);

  return (
    <div className="space-y-6">
      
      {/* Top action and sync banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-5">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 tracking-tight flex items-center gap-2">
            <User className="w-5.5 h-5.5 text-emerald-400" />
            <span>Profile Management</span>
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-0.5">Configure, optimize, and synchronize all personal identity details.</p>
        </div>

        {/* Action button cluster */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Undo button */}
          <button
            onClick={handleUndo}
            disabled={currentHistoryIndex <= 0}
            className="min-h-[44px] px-3.5 py-2.5 border border-slate-800 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-slate-900 rounded-xl transition text-slate-300 flex items-center gap-1.5 cursor-pointer"
            title="Undo Change"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="text-xs font-mono">Undo</span>
          </button>

          {/* Discard changes */}
          <button
            onClick={handleReset}
            disabled={!isProfileDirty}
            className="min-h-[44px] px-3.5 py-2.5 border border-rose-950/20 bg-rose-950/5 hover:bg-rose-500/10 hover:border-rose-500/30 disabled:opacity-30 rounded-xl transition text-rose-400 flex items-center gap-1.5 cursor-pointer"
            title="Discard Draft Changes"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="text-xs font-mono">Discard</span>
          </button>

          {/* Save Draft / Publish button */}
          <button
            onClick={() => handleSaveProfile(false)}
            disabled={saving || !isProfileDirty}
            className="min-h-[44px] px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-bold text-xs rounded-xl transition shadow-lg shadow-emerald-500/15 flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Publish Live</span>
          </button>
        </div>
      </div>

      {/* Cross-Laptop Cloud Sync Banner (Firebase Firestore) */}
      {cloudAuthReady && (
        <div
          className={`rounded-2xl border px-4 py-3.5 space-y-3 ${
            cloudError
              ? 'border-rose-500/45 bg-rose-500/10'
              : isCloudAdminConnected
                ? 'border-emerald-500/30 bg-emerald-500/10'
                : 'border-amber-500/35 bg-amber-500/10'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  cloudError
                    ? 'bg-rose-500/20 text-rose-300'
                    : isCloudAdminConnected
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {cloudError ? <AlertTriangle className="w-4.5 h-4.5" /> : <UploadCloud className="w-4.5 h-4.5" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold font-mono text-slate-100">
                  {isCloudAdminConnected
                    ? `Cross-Laptop Cloud Sync Active (${cloudUser?.email})`
                    : 'Connect Cross-Laptop Cloud Sync'}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {isCloudAdminConnected
                    ? `Profile & About edits save permanently to Firestore and update live on other laptops without refreshing.${
                        lastCloudSyncIso ? ` Last cloud sync: ${new Date(lastCloudSyncIso).toLocaleTimeString()}` : ''
                      }`
                    : `Sign in with Google (${ADMIN_OWNER_EMAIL}) so edits made on this laptop persist across refreshes and appear live on your preview laptop.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isCloudAdminConnected ? (
                <>
                  <button
                    type="button"
                    onClick={handlePushCloudNow}
                    disabled={cloudSyncing}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs font-mono inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
                    <span>{cloudSyncing ? 'Syncing...' : 'Sync Now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDisconnectCloudSync}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900/70 hover:bg-slate-800 text-slate-300 text-xs font-mono transition cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleConnectCloudSync}
                    disabled={cloudSyncing}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs font-mono inline-flex items-center gap-2 transition shadow-md cursor-pointer"
                  >
                    {cloudSyncing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Globe className="w-3.5 h-3.5" />
                    )}
                    <span>{cloudSyncing ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                  {(cloudError?.code === 'auth/popup-blocked' ||
                    cloudError?.code === 'auth/network-request-failed' ||
                    cloudError?.code === 'auth/operation-not-supported-in-this-environment') && (
                    <button
                      type="button"
                      onClick={handleConnectCloudSyncRedirect}
                      disabled={cloudSyncing}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-bold text-xs font-mono transition cursor-pointer"
                    >
                      Try Redirect Sign-In
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {cloudError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3.5 py-2.5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-mono font-bold text-rose-300">
                  Firebase Error: {cloudError.code}
                </p>
                <p className="text-[11px] text-rose-100/90 leading-relaxed break-words">
                  {cloudError.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCloudError(null)}
                className="text-[11px] font-mono text-rose-300 hover:text-white shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Subtab selection rails (Live About, Logo & Brand Controls) */}
      <div className="flex flex-wrap gap-1.5 bg-slate-900/50 border border-slate-900 rounded-2xl p-2.5">
        <button
          onClick={() => setActiveSubTab('basic')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'basic'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <User className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>1. Basic Info</span>
        </button>

        <button
          onClick={() => setActiveSubTab('images')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'images'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>2. Logo &amp; Portrait Photos</span>
        </button>

        <button
          onClick={() => setActiveSubTab('hero')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'hero'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>3. Hero Heading</span>
        </button>

        <button
          onClick={() => setActiveSubTab('bio')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'bio'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <Info className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>4. Biography</span>
        </button>

        <button
          onClick={() => setActiveSubTab('career')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'career'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>5. Mission &amp; Specialties</span>
        </button>

        <button
          onClick={() => setActiveSubTab('experience')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'experience'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>6. Experience Summary</span>
        </button>

        <button
          onClick={() => setActiveSubTab('location')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'location'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>7. Location</span>
        </button>

        <button
          onClick={() => setActiveSubTab('availability')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'availability'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>8. Availability</span>
        </button>

        <button
          onClick={() => setActiveSubTab('buttons')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'buttons'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>9. Hero Buttons</span>
        </button>

        <button
          onClick={() => setActiveSubTab('arc')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[11px] font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'arc'
              ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700/50'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/20'
          }`}
        >
          <Share2 className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>10. Hero Arc Links</span>
        </button>
      </div>

      {/* Main Form Fields Areas */}
      {profile && (
        <div className="bg-slate-900/10 border border-slate-900 rounded-2xl p-6 space-y-6">
               {/* 1. BASIC INFORMATION */}
          {activeSubTab === 'basic' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <User className="w-4.5 h-4.5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100 font-mono">Basic Profile Settings</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Full Name</label>
                  <input 
                    type="text" 
                    value={profile.fullName} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, fullName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Chandru Mohan"
                  />
                </div>

                {/* Display Name */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Display Name</label>
                  <input 
                    type="text" 
                    value={profile.displayName} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, displayName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Chandru Dev"
                  />
                </div>

                {/* Professional Title */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Professional Title</label>
                  <input 
                    type="text" 
                    value={profile.title} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Principal Systems Engineer"
                  />
                </div>

                {/* Subtitle */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Subtitle Text</label>
                  <input 
                    type="text" 
                    value={profile.subtitle} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, subtitle: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="Slogan or banner detail"
                  />
                </div>

                {/* Typing Text */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <span>Typing Animation Titles</span>
                    <span className="text-[9px] text-slate-500">(Separate with comma, e.g. "Cloud Engineer, React Pioneer, Clean Coder")</span>
                  </label>
                  <input 
                    type="text" 
                    value={profile.typingText} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, typingText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="First Title, Second Title, Third Title"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Professional Email Address</label>
                  <input 
                    type="email" 
                    value={profile.email} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="chandrumohan550@gmail.com"
                  />
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Phone Number</label>
                  <input 
                    type="text" 
                    value={profile.phone} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. +1 (555) 019-2834"
                  />
                </div>

                {/* WhatsApp Number */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-[11px] font-mono text-slate-400">WhatsApp Number</label>
                  <input 
                    type="text" 
                    value={profile.whatsapp || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, whatsapp: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. +1 (555) 012-3456"
                  />
                </div>
              </div>
            </div>
          )}

          {/* HERO PRESENTATION & CUSTOMIZER */}
          {activeSubTab === 'hero' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4.5 h-4.5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-100 font-mono">Hero Landing Page & Presentation Customizer</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-slate-400">Hero Section State:</span>
                  <button
                    type="button"
                    onClick={() => updateProfileStateWithHistory({ ...profile, heroVisibility: profile.heroVisibility === false ? true : false })}
                    className={`px-3 py-1 text-[10px] font-mono rounded-lg border transition cursor-pointer ${
                      profile.heroVisibility !== false 
                        ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10' 
                        : 'bg-rose-950/20 border-rose-500/20 text-rose-400 hover:bg-rose-500/10'
                    }`}
                  >
                    {profile.heroVisibility !== false ? '● Visible on Live' : '○ Hidden on Live'}
                  </button>
                </div>
              </div>

              {/* Shortcut to the 4 Unified Portfolio Images */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs font-mono text-slate-300">
                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Manage your Hero Section Image and all 4 portfolio images in one place.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('images')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold transition cursor-pointer"
                >
                  Open 2. Logo &amp; Portrait Photos →
                </button>
              </div>

              {/* Highlight Tags */}
              <div className="space-y-1.5 border border-slate-800 bg-slate-950/40 rounded-2xl p-4">
                <label className="block text-[11px] font-mono text-slate-300 font-bold">Highlight Skill & Competency Tags (Comma-Separated)</label>
                <input 
                  type="text" 
                  value={profile.highlightTags ?? ""} 
                  onChange={(e) => updateProfileStateWithHistory({ ...profile, highlightTags: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                  placeholder="e.g. #CloudNative, #HighConcurrency, #ZeroDowntime, #DistributedSystems"
                />
                <p className="text-[9px] text-slate-500 font-mono">Displayed as vibrant neon-bordered pills in the Hero section.</p>
              </div>

              {/* Copy, Typography & Titles */}
              <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-5 space-y-4">
                <h4 className="text-xs font-bold font-mono text-slate-200 uppercase tracking-wider">Hero Copy, Typography & Titles</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Hero Badge */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Badge Text</label>
                    <input 
                      type="text" 
                      value={profile.heroBadge ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, heroBadge: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. FULL STACK JAVA DEVELOPER"
                    />
                  </div>

                  {/* Professional Label */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Professional Eyebrow Label</label>
                    <input 
                      type="text" 
                      value={profile.professionalLabel ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, professionalLabel: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. SYSTEMS ARCHITECT"
                    />
                  </div>

                  {/* Hero Name */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Display Name</label>
                    <input 
                      type="text" 
                      value={profile.heroName ?? profile.fullName ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, heroName: e.target.value, fullName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. CHANDRU M"
                    />
                  </div>

                  {/* Hero Title */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Display Title</label>
                    <input 
                      type="text" 
                      value={profile.heroTitle ?? profile.title ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, heroTitle: e.target.value, title: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Principal Systems Architect"
                    />
                  </div>

                  {/* Hero Subtitle */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Display Subtitle</label>
                    <input 
                      type="text" 
                      value={profile.heroSubtitle ?? profile.shortTagline ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, heroSubtitle: e.target.value, shortTagline: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Ecosystem Architect & Product Pioneer"
                    />
                  </div>

                  {/* Status Badge Label */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Status Badge Heading</label>
                    <input 
                      type="text" 
                      value={profile.statusBadgeText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, statusBadgeText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Founder Online / Available for Hire"
                    />
                  </div>

                  {/* Online Status Node */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Online Status Node Text</label>
                    <input 
                      type="text" 
                      value={profile.onlineStatus ?? "Online"} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, onlineStatus: e.target.value as any })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Online / Open to Work"
                    />
                  </div>

                  {/* Portfolio Version Tag */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Portfolio Version Tag</label>
                    <input 
                      type="text" 
                      value={profile.versionText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, versionText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Version 2.4.0"
                    />
                  </div>

                  {/* Updated Date Label */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-mono text-slate-400">Updated Date Label</label>
                    <input 
                      type="text" 
                      value={profile.updateText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, updateText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Updated Recently / Updated July 2026"
                    />
                  </div>

                  {/* Hero Typing Animation Words */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-mono text-slate-400">Typing Animation Words (Comma-Separated)</label>
                    <input 
                      type="text" 
                      value={profile.typingText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, typingText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Systems Architect, Full-Stack Pioneer, Clean Code Advocate"
                    />
                  </div>

                  {/* Hero Short Description */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Short Description</label>
                    <textarea 
                      rows={3}
                      value={profile.heroDescription ?? profile.shortIntroduction ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, heroDescription: e.target.value, shortIntroduction: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-sans text-slate-100 transition focus:outline-none resize-none leading-relaxed"
                      placeholder="I design and build resilient cloud systems, real-time analytics engines, and gorgeous web-based developer interfaces..."
                    />
                  </div>
                </div>
              </div>

              {/* Hero Call-to-Action Buttons */}
              <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-5 space-y-4">
                <h4 className="text-xs font-bold font-mono text-slate-200 uppercase tracking-wider">Hero Call-to-Action Buttons</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Primary button Text */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Primary Button Text</label>
                    <input 
                      type="text" 
                      value={profile.primaryCtaText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, primaryCtaText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Explore Engineering"
                    />
                  </div>

                  {/* Primary button Link */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Primary Button Target URL / ID</label>
                    <input 
                      type="text" 
                      value={profile.primaryCtaUrl ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, primaryCtaUrl: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. #projects"
                    />
                  </div>

                  {/* Secondary button Text */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Contact Button Text</label>
                    <input 
                      type="text" 
                      value={profile.secondaryCtaText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, secondaryCtaText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Get in Touch"
                    />
                  </div>

                  {/* Secondary button Link */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Contact Button Target URL / ID</label>
                    <input 
                      type="text" 
                      value={profile.secondaryCtaUrl ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, secondaryCtaUrl: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. #contact"
                    />
                  </div>

                  {/* Resume download text */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-mono text-slate-400">Resume Download Button Text</label>
                    <input 
                      type="text" 
                      value={profile.resumeDownloadText ?? ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, resumeDownloadText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Download CV"
                    />
                  </div>
                </div>
              </div>

              {/* Hero Statistics Operational Metrics Builder */}
              <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-900">
                  <div>
                    <h4 className="text-xs font-bold font-mono text-slate-200 uppercase tracking-wider">Hero Statistics (Operational Metrics)</h4>
                    <p className="text-[10px] text-slate-500 font-mono">Live counter metrics rendered directly on the Hero banner</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {stats.map((stat, idx) => (
                      <div key={idx} className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-sm font-bold font-mono text-emerald-400 block truncate">{stat.value}</span>
                          <span className="text-[10px] font-mono text-slate-400 block truncate">{stat.label}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteStat(idx)}
                          className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 rounded transition cursor-pointer"
                          title="Remove Metric"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add Stat Input Bar */}
                  <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                    <input 
                      type="text" 
                      placeholder="Value (e.g. 8+)" 
                      value={newStatValue}
                      onChange={(e) => setNewStatValue(e.target.value)}
                      className="bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-100 flex-1 focus:outline-none w-full"
                    />
                    <input 
                      type="text" 
                      placeholder="Label (e.g. Years Exp)" 
                      value={newStatLabel}
                      onChange={(e) => setNewStatLabel(e.target.value)}
                      className="bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-100 flex-1 focus:outline-none w-full"
                    />
                    <button
                      type="button"
                      onClick={handleAddStat}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold font-mono text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer w-full sm:w-auto shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Metric</span>
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* HERO TECH STACK SUB-TAB */}
          {activeSubTab === 'techstack' && (
            <div className="space-y-6">
              <TechStackPage 
                onTriggerToast={onTriggerToast}
                onTechStackUpdated={fetchProfileAndResumes}
              />
            </div>
          )}

          {/* 2. BIOGRAPHY & TAGLINES */}
          {activeSubTab === 'bio' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4.5 h-4.5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-100 font-mono">About Section & Biography Control Center</h3>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Add, edit, update, or delete any badge, title, heading, or biography displayed in the live About section.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* About Section Eyebrow Badge */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400">About Section Top Badge</label>
                    {profile.aboutBadge && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, aboutBadge: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                        title="Clear / Delete Badge"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                  <input 
                    type="text" 
                    value={profile.aboutBadge ?? "ABOUT ME"} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, aboutBadge: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. ABOUT ME (leave empty to hide)"
                  />
                </div>

                {/* Role Badge / Title (e.g. Principal Systems Architect) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-emerald-400 font-semibold">
                      About Role Badge (e.g. Principal Systems Architect)
                    </label>
                    {(profile.professionalLabel || profile.title) && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, professionalLabel: "", title: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                        title="Delete Role Badge from About Card"
                      >
                        <Trash2 className="w-3 h-3" /> Delete Role Badge
                      </button>
                    )}
                  </div>
                  <input 
                    type="text" 
                    value={profile.professionalLabel || profile.title || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, professionalLabel: e.target.value, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Principal Systems Architect (clear to hide)"
                  />
                </div>
              </div>

              {/* Unified Images Shortcut */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs font-mono text-slate-300">
                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Hero &amp; Main portrait photos are managed cleanly in Tab 2.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('images')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold transition cursor-pointer"
                >
                  Open 2. Logo &amp; Portrait Photos →
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {/* About Section Heading */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400">About Section Main Heading</label>
                    {profile.aboutHeading && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, aboutHeading: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                  <input 
                    type="text" 
                    value={profile.aboutHeading || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, aboutHeading: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Pushing the Boundaries of Web Architecture"
                  />
                </div>

                {/* Short Bio */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400">Short Bio (About Lead Summary)</label>
                    {profile.shortBio && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, shortBio: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                  <textarea 
                    value={profile.shortBio} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, shortBio: e.target.value })}
                    className="w-full h-18 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                    placeholder="Brief intro copy..."
                  />
                </div>

                {/* Full Biography */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400">Full Biography (Main Narrative in About Section)</label>
                    {profile.biography && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, biography: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                  <textarea 
                    value={profile.biography || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, biography: e.target.value })}
                    className="w-full h-32 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="Detailed history, philosophy and drive..."
                  />
                </div>

                {/* About Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400 font-semibold">About Section Secondary Description</label>
                    {profile.aboutDescription && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, aboutDescription: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                  <textarea 
                    value={profile.aboutDescription} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, aboutDescription: e.target.value })}
                    className="w-full h-24 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                    placeholder="Comprehensive secondary background summary detail..."
                  />
                </div>

                {/* Hero Tagline & Intro */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-900">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Section Short Tagline</label>
                    <input 
                      type="text" 
                      value={profile.shortTagline || ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, shortTagline: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Next-Gen Full-Stack Architect"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Hero Section Short Introduction</label>
                    <input 
                      type="text" 
                      value={profile.shortIntroduction || ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, shortIntroduction: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. I build secure, high-concurrency cloud systems..."
                    />
                  </div>
                </div>
              </div>

              {/* CUSTOM ABOUT SECTION HIGHLIGHT CARDS (ADD / EDIT / DELETE) */}
              <div className="pt-5 border-t border-slate-900 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-100 font-mono flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      About Section Custom Highlight Cards ({(profile.aboutHighlights || []).length})
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Add, edit, or delete custom highlight cards displayed inside the About section. If all cards are deleted, no extra cards are shown.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCards = [
                        ...(profile.aboutHighlights || []),
                        {
                          id: `hl-${Date.now()}`,
                          title: 'New Architecture Highlight',
                          badge: 'CORE FOCUS',
                          description: 'Describe this highlight or capability...',
                        },
                      ];
                      updateProfileStateWithHistory({ ...profile, aboutHighlights: nextCards });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Highlight Card
                  </button>
                </div>

                {(profile.aboutHighlights || []).length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-4 text-center">
                    <p className="text-xs font-mono text-slate-400">
                      No custom highlight cards active in the About section. Click &ldquo;Add Highlight Card&rdquo; above if you want to display custom cards.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {(profile.aboutHighlights || []).map((card, idx) => (
                      <div
                        key={card.id || idx}
                        className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
                            Highlight Card #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextCards = (profile.aboutHighlights || []).filter((_, i) => i !== idx);
                              updateProfileStateWithHistory({ ...profile, aboutHighlights: nextCards });
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-[10px] font-mono transition"
                          >
                            <Trash2 className="w-3 h-3" /> Delete Card
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-mono text-slate-400 mb-1">Card Title</label>
                            <input
                              type="text"
                              value={card.title}
                              onChange={(e) => {
                                const nextCards = [...(profile.aboutHighlights || [])];
                                nextCards[idx] = { ...card, title: e.target.value };
                                updateProfileStateWithHistory({ ...profile, aboutHighlights: nextCards });
                              }}
                              className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:outline-none"
                              placeholder="Card Title"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono text-slate-400 mb-1">Badge (Optional)</label>
                            <input
                              type="text"
                              value={card.badge || ''}
                              onChange={(e) => {
                                const nextCards = [...(profile.aboutHighlights || [])];
                                nextCards[idx] = { ...card, badge: e.target.value };
                                updateProfileStateWithHistory({ ...profile, aboutHighlights: nextCards });
                              }}
                              className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:outline-none"
                              placeholder="e.g. HIGH SCALE"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono text-slate-400 mb-1">Card Description</label>
                          <textarea
                            value={card.description}
                            onChange={(e) => {
                              const nextCards = [...(profile.aboutHighlights || [])];
                              nextCards[idx] = { ...card, description: e.target.value };
                              updateProfileStateWithHistory({ ...profile, aboutHighlights: nextCards });
                            }}
                            className="w-full h-16 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:outline-none resize-none"
                            placeholder="Description shown inside this card..."
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. CAREER OBJECTIVES */}
          {activeSubTab === 'career' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <Shield className="w-4.5 h-4.5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-slate-100 font-mono">Career Objective & Core Competencies</h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Edit or delete your Career Objective and Core Competency tags displayed in the About section.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5">
                {/* Career Objective */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400">Career Objective (Shown in About Section)</label>
                    {profile.careerObjective && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, careerObjective: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Delete Career Objective
                      </button>
                    )}
                  </div>
                  <textarea 
                    value={profile.careerObjective || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, careerObjective: e.target.value })}
                    className="w-full h-24 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                    placeholder="State your clear career goals, path and vision (leave blank to hide block)..."
                  />
                </div>

                {/* Skills Summary with Interactive Tag Chips */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-mono text-slate-400">
                      Core Competencies &amp; Focus Areas (Comma-separated tags shown in About Section)
                    </label>
                    {profile.skillsSummary && (
                      <button
                        type="button"
                        onClick={() => updateProfileStateWithHistory({ ...profile, skillsSummary: "" })}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-3 h-3" /> Clear All Tags
                      </button>
                    )}
                  </div>
                  <textarea 
                    value={profile.skillsSummary || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, skillsSummary: e.target.value })}
                    className="w-full h-20 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                    placeholder="e.g. Java 21, Spring Boot 3.4, Microservices, React, AWS (comma separated)"
                  />

                  {/* Interactive Competency Chips for quick delete */}
                  {profile.skillsSummary && profile.skillsSummary.trim().length > 0 && (
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-2">
                      <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                        Active About Section Competency Tags (Click × to delete individual tag):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {profile.skillsSummary
                          .split(/[,•|]+/)
                          .map((t) => t.trim())
                          .filter(Boolean)
                          .map((tag, tagIdx) => (
                            <span
                              key={`${tag}-${tagIdx}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => {
                                  const remaining = (profile.skillsSummary || "")
                                    .split(/[,•|]+/)
                                    .map((t) => t.trim())
                                    .filter(Boolean)
                                    .filter((_, i) => i !== tagIdx);
                                  updateProfileStateWithHistory({
                                    ...profile,
                                    skillsSummary: remaining.join(', '),
                                  });
                                }}
                                className="text-slate-400 hover:text-rose-400 transition font-bold"
                                title={`Remove "${tag}"`}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. EXPERIENCE SUMMARY */}
          {activeSubTab === 'experience' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <Briefcase className="w-4.5 h-4.5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100 font-mono">Professional Experience Fields</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Years of Experience */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Years of Experience</label>
                  <input 
                    type="number" 
                    value={profile.yearsExperience} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, yearsExperience: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    min="0"
                  />
                </div>

                {/* Current Company */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Current Company</label>
                  <input 
                    type="text" 
                    value={profile.currentCompany} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, currentCompany: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="Company name"
                  />
                </div>

                {/* Current Position */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-[11px] font-mono text-slate-400">Current Position / Role Title</label>
                  <input 
                    type="text" 
                    value={profile.currentPosition} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, currentPosition: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Principal Lead Architect"
                  />
                </div>

                {/* Experience Summary */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-[11px] font-mono text-slate-400">Experience Executive Summary</label>
                  <textarea 
                    value={profile.experienceSummary || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, experienceSummary: e.target.value })}
                    className="w-full h-24 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                    placeholder="Synthesized story of professional track record..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* 5. LOCATION */}
          {activeSubTab === 'location' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <MapPin className="w-4.5 h-4.5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100 font-mono">Location & Personal Timeline</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Location */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Location (City, State)</label>
                  <input 
                    type="text" 
                    value={profile.location} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, location: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. San Francisco, California"
                  />
                </div>

                {/* Country */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Country</label>
                  <input 
                    type="text" 
                    value={profile.country} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, country: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. United States"
                  />
                </div>

                {/* Birthday */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-[11px] font-mono text-slate-400">Birthday (Optional)</label>
                  <input 
                    type="date" 
                    value={profile.birthday || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, birthday: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 6. AVAILABILITY STATUS */}
          {activeSubTab === 'availability' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <Briefcase className="w-4.5 h-4.5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100 font-mono">Availability Status Indicators</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Availability Status */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Availability Status</label>
                  <select
                    value={profile.availability}
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, availability: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none cursor-pointer"
                  >
                    <option value="Open to Work">Open to Work</option>
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="Not Available">Not Available</option>
                  </select>
                </div>

                {/* Online Status */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Online Status Indicator</label>
                  <select
                    value={profile.onlineStatus || "Online"}
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, onlineStatus: e.target.value as 'Online' | 'Offline' })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none cursor-pointer"
                  >
                    <option value="Online">🟢 Online</option>
                    <option value="Offline">🔴 Offline</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 7. BUTTONS & CTA ACTIONS */}
          {activeSubTab === 'buttons' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <FileText className="w-4.5 h-4.5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100 font-mono">Hero Buttons & Primary Call to Action Configuration</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Primary CTA Text */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Primary Button Text</label>
                  <input 
                    type="text" 
                    value={profile.primaryCtaText || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, primaryCtaText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. View Projects"
                  />
                </div>

                {/* Primary CTA URL */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Primary Button Target URL / Selector</label>
                  <input 
                    type="text" 
                    value={profile.primaryCtaUrl || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, primaryCtaUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. #portfolio"
                  />
                </div>

                {/* Secondary CTA Text */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Secondary Button Text</label>
                  <input 
                    type="text" 
                    value={profile.secondaryCtaText || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, secondaryCtaText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Let's Chat"
                  />
                </div>

                {/* Secondary CTA URL */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">Secondary Button Target URL</label>
                  <input 
                    type="text" 
                    value={profile.secondaryCtaUrl || ""} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, secondaryCtaUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. #contact"
                  />
                </div>

                {/* Resume Link URL */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">
                    CV/Resume Document URL (Direct PDF or Google Drive Link)
                  </label>
                  <input 
                    type="text" 
                    value={profile.resumeUrl || ""} 
                    onChange={(e) =>
                      updateProfileStateWithHistory({
                        ...profile,
                        resumeUrl: e.target.value,
                        resumeUpdatedAt: new Date().toISOString(),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. https://drive.google.com/file/d/.../view or https://example.com/resume.pdf"
                  />
                  {isResumeDataUrlTooLarge(profile.resumeUrl) && (
                    <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                      Warning: Raw base64 PDF exceeds 500 KB and cannot be synced to Firestore (1 MiB limit). Please use a direct PDF URL or Google Drive share link instead.
                    </p>
                  )}
                </div>

                {/* Resume File Name */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">CV/Resume Download File Name</label>
                  <input 
                    type="text" 
                    value={profile.resumeFileName || "Chandru_Mohan_Resume.pdf"} 
                    onChange={(e) =>
                      updateProfileStateWithHistory({
                        ...profile,
                        resumeFileName: e.target.value,
                        resumeUpdatedAt: new Date().toISOString(),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Chandru_Mohan_Resume.pdf"
                  />
                </div>

                {/* Resume Download Text */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-400">CV/Resume Button Caption</label>
                  <input 
                    type="text" 
                    value={profile.resumeDownloadText || "Download CV"} 
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, resumeDownloadText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder="e.g. Download Resume"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 10. HERO ARC / ORBITAL LINKS CRUD (Add, Edit, Delete, Reorder) */}
          {activeSubTab === 'arc' && (
            <div className="space-y-4">
              <HeroOrbitalLinksManager
                externalLinks={resolveHeroSectionConfig(profile).heroSocialLinks}
                onTriggerToast={onTriggerToast}
                onLinksSaved={(savedLinks) => {
                  const nowIso = new Date().toISOString();
                  const updated: ProfileData = {
                    ...profile,
                    heroSocialLinks: savedLinks,
                    heroOrbitalLinks: savedLinks,
                    updatedAt: nowIso,
                  };
                  setProfile(updated);
                  setOriginalProfile(JSON.parse(JSON.stringify(updated)));
                  setLastCloudSyncIso(nowIso);
                  if (onProfileUpdated) {
                    onProfileUpdated(updated);
                  }
                }}
              />
            </div>
          )}

          {/* 8. SEO METADATA & WEBSITE LOGO / BRANDING */}
          {activeSubTab === 'seo' && (
            <div className="space-y-8">
              {/* Section 1: Website Logo & Brand Identity */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4.5 h-4.5 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-100 font-mono">Website Logo & Visual Branding</h3>
                      <p className="text-[10px] text-slate-500 font-mono">Displayed in header navbar, browser tabs, and brand watermarks</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500">Formats: SVG, PNG, WEBP (Transparent recommended)</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Website Brand Logo Card via Reusable MediaUploader */}
                  <MediaUploader
                    title="Main Header / Navbar Logo"
                    subtitle="Top-left branding mark across all pages (Independent from Favicon)"
                    value={profile.websiteLogo || profile.logoUrl || ""}
                    assetType="website-logo"
                    fallbackName={profile.logoText || profile.fullName || "Chandru Mohan"}
                    onFileSelected={(file) => handleImageFileSelected(file, 'website-logo', 1)}
                    onUrlChange={(url) => updateProfileStateWithHistory({ ...profile, websiteLogo: url, logoUrl: url })}
                    onDelete={() => handleDeleteImageField('websiteLogo')}
                    onOpenMediaLibrary={() => setMediaModalField('websiteLogo')}
                  />

                  {/* Browser Tab Favicon Card via Reusable MediaUploader */}
                  <div className="space-y-4">
                    <MediaUploader
                      title="Browser Tab Favicon Icon (.ico / .png / .svg)"
                      subtitle="Appears in browser tabs and search engine result listings"
                      value={profile.faviconUrl || ""}
                      assetType="favicon"
                      fallbackName={profile.fullName || "Chandru Mohan"}
                      onFileSelected={(file) => handleImageFileSelected(file, 'favicon', 1)}
                      onUrlChange={(url) => updateProfileStateWithHistory({ ...profile, faviconUrl: url })}
                      onDelete={() => handleDeleteImageField('faviconUrl')}
                      onOpenMediaLibrary={() => setMediaModalField('faviconUrl')}
                    />

                    {/* Monogram / Brand Text */}
                    <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-4 space-y-1.5">
                      <label className="block text-[10px] font-mono text-slate-400">Navbar Brand / Monogram Text</label>
                      <input 
                        type="text" 
                        value={profile.logoText ?? ""} 
                        onChange={(e) => updateProfileStateWithHistory({ ...profile, logoText: e.target.value })}
                        className="w-full min-h-[44px] bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-100 transition focus:outline-none"
                        placeholder={`Defaults to Display Name (${profile.displayName || profile.fullName || "Chandru M"})`}
                      />
                      <span className="text-[9px] text-slate-500 font-mono block">Leave blank to automatically display your synced Display Name / Full Name in the top navbar.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Search Engine Optimization (SEO) */}
              <div className="space-y-4 pt-4 border-t border-slate-900">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4.5 h-4.5 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-100 font-mono">Dynamic Search Engine Optimization (SEO)</h3>
                      <p className="text-[10px] text-slate-500 font-mono">Google search indexing, browser document title, and search previews</p>
                    </div>
                  </div>
                </div>

                {/* Google Search Result Live Preview Snippet */}
                <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 space-y-1.5">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Eye className="w-3 h-3" />
                    Live Google Search Snippet Simulation
                  </span>
                  <div className="p-3 bg-white/[0.02] border border-slate-900 rounded-xl space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-sans">
                      <Globe className="w-3 h-3 text-emerald-400" />
                      <span className="text-slate-300">https://chandru-dev-lime.vercel.app</span>
                      <span className="text-slate-600">›</span>
                      <span className="text-slate-500">portfolio</span>
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-blue-400 hover:underline cursor-pointer font-sans">
                      {profile.seoTitle || `${profile.fullName || "Chandru Mohan"} | ${profile.title || "Principal Systems Architect"}`}
                    </div>
                    <div className="text-xs text-slate-400 font-sans line-clamp-2 leading-relaxed">
                      {profile.seoDescription || "Senior Systems Architect & Full-Stack Java Developer portfolio showcasing enterprise microservices, cloud infrastructure, and distributed computing architectures."}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* SEO Title with Character Count */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-mono text-slate-400">
                        Browser Document Title & Search Result Title <span className="text-emerald-400">*</span>
                      </label>
                      <span className={`text-[10px] font-mono ${
                        (profile.seoTitle?.length || 0) > 60 ? 'text-amber-400' : 'text-slate-500'
                      }`}>
                        {profile.seoTitle?.length || 0} / 60 characters (Recommended: 50-60)
                      </span>
                    </div>
                    <input 
                      type="text" 
                      value={profile.seoTitle || ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, seoTitle: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. Chandru Mohan | Principal Systems Architect & Full Stack Developer"
                    />
                  </div>

                  {/* SEO Description with Character Count */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-mono text-slate-400">
                        Search Engine Meta Description <span className="text-emerald-400">*</span>
                      </label>
                      <span className={`text-[10px] font-mono ${
                        (profile.seoDescription?.length || 0) > 160 ? 'text-amber-400' : 'text-slate-500'
                      }`}>
                        {profile.seoDescription?.length || 0} / 160 characters (Recommended: 150-160)
                      </span>
                    </div>
                    <textarea 
                      value={profile.seoDescription || ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, seoDescription: e.target.value })}
                      className="w-full h-20 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                      placeholder="Concise overview summarizing your core architectural competencies, Java/React skills, and contact opportunities..."
                    />
                  </div>

                  {/* SEO Keywords */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-mono text-slate-400">Meta Keywords (Comma separated)</label>
                    <input 
                      type="text" 
                      value={profile.seoKeywords || ""} 
                      onChange={(e) => updateProfileStateWithHistory({ ...profile, seoKeywords: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      placeholder="e.g. systems architect, java full stack, spring boot, react, microservices, bangalore"
                    />
                  </div>

                  {/* Canonical URL & Indexing */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-mono text-slate-400">Canonical Website URL</label>
                      <input 
                        type="text" 
                        value={profile.canonicalUrl || "https://chandru-dev-lime.vercel.app/"} 
                        onChange={(e) => updateProfileStateWithHistory({ ...profile, canonicalUrl: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                        placeholder="https://chandru-dev-lime.vercel.app/"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-mono text-slate-400">Search Robots Indexing</label>
                      <select
                        value={profile.allowIndexing === false ? "noindex" : "index"}
                        onChange={(e) => updateProfileStateWithHistory({ ...profile, allowIndexing: e.target.value === "index" })}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                      >
                        <option value="index">Index & Follow (Public search engine ranking)</option>
                        <option value="noindex">No-Index (Private / Hidden from Google)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Open Graph (OG) & Social Card Previews */}
              <div className="space-y-4 pt-4 border-t border-slate-900">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4.5 h-4.5 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-100 font-mono">Open Graph (OG) & Social Share Preview</h3>
                      <p className="text-[10px] text-slate-500 font-mono">Card format rendered when sharing portfolio URL on LinkedIn, WhatsApp, Twitter, Discord</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Live Social Share Card Preview */}
                  <div className="border border-slate-800 bg-slate-950/60 rounded-2xl overflow-hidden shadow-xl">
                    <div className="aspect-[1.91/1] w-full bg-slate-900 relative overflow-hidden flex items-center justify-center border-b border-slate-800">
                      {profile.ogImage ? (
                        <img 
                          src={profile.ogImage} 
                          alt="OG Preview" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4">
                          <ImageIcon className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                          <span className="text-[10px] font-mono text-slate-500">No Social Image Configured</span>
                        </div>
                      )}
                      <div className="absolute top-2 right-2 bg-slate-950/80 backdrop-blur-sm px-2 py-0.5 rounded text-[9px] font-mono text-emerald-400 border border-emerald-500/20">
                        1200 x 630 OG Share
                      </div>
                    </div>
                    <div className="p-4 space-y-1 bg-slate-950">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">chandru-dev-lime.vercel.app</span>
                      <h4 className="text-xs font-bold text-slate-100 font-sans line-clamp-1">
                        {profile.ogTitle || profile.seoTitle || `${profile.fullName || "Chandru Mohan"} | Portfolio`}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-sans line-clamp-2">
                        {profile.ogDescription || profile.seoDescription || "Explore enterprise software architecture, full stack projects, and systems engineering portfolio."}
                      </p>
                    </div>
                  </div>

                  {/* OG Card Inputs */}
                  <div className="space-y-4">
                    {/* Social Share Image Upload */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-[10px] font-mono text-slate-400">Social Card Share Image (OG Image)</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMediaModalField('ogImage')}
                            className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono transition cursor-pointer"
                          >
                            Media Library
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerImageFileBrowse('og-image', 1.91)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[10px] font-mono transition cursor-pointer"
                          >
                            Upload Image
                          </button>
                          {profile.ogImage && (
                            <button 
                              type="button"
                              onClick={() => handleDeleteImageField('ogImage')}
                              className="p-1 text-rose-400 hover:bg-rose-500/10 rounded transition"
                              title="Delete OG Image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <input 
                        type="text" 
                        value={profile.ogImage || ""} 
                        onChange={(e) => updateProfileStateWithHistory({ ...profile, ogImage: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-100 transition focus:outline-none"
                        placeholder="https://example.com/og-card-image.jpg"
                      />
                    </div>

                    {/* Social Share Title */}
                    <div className="space-y-1">
                      <label className="block text-[10px] font-mono text-slate-400">Social Share Title (Optional override)</label>
                      <input 
                        type="text" 
                        value={profile.ogTitle || ""} 
                        onChange={(e) => updateProfileStateWithHistory({ ...profile, ogTitle: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-100 transition focus:outline-none"
                        placeholder="Leave blank to use main SEO Title"
                      />
                    </div>

                    {/* Social Share Description */}
                    <div className="space-y-1">
                      <label className="block text-[10px] font-mono text-slate-400">Social Share Description (Optional override)</label>
                      <textarea 
                        value={profile.ogDescription || ""} 
                        onChange={(e) => updateProfileStateWithHistory({ ...profile, ogDescription: e.target.value })}
                        className="w-full h-16 bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-100 transition focus:outline-none resize-none"
                        placeholder="Leave blank to use main SEO Description"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Bar for SEO & Logo Tab */}
              <div className="pt-4 border-t border-slate-900 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-mono text-slate-300">SEO & Brand settings will synchronize live to the portfolio upon saving.</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-3.5 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800 transition cursor-pointer"
                  >
                    Revert Unsaved
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveProfile(false)}
                    disabled={saving}
                    className="px-5 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                  >
                    {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Save & Publish Live</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. PROFILE IMAGES & NAVBAR BRANDING */}
          {activeSubTab === 'images' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4.5 h-4.5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-100 font-mono">Portfolio Images (4 Simple Slots)</h3>
                </div>
                <span className="text-[9px] font-mono text-slate-500">Synced live to portfolio_public/profile</span>
              </div>

              {/* Navbar Brand Text Override (synced to Firestore portfolio_public/profile) */}
              <div className="border border-slate-800 bg-slate-950/50 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono text-slate-300 font-semibold">
                    Navbar Brand Text Override (Optional)
                  </label>
                  <input
                    type="text"
                    value={profile.logoText ?? ""}
                    onChange={(e) => updateProfileStateWithHistory({ ...profile, logoText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 transition focus:outline-none"
                    placeholder={`Uses Display Name: ${profile.displayName || profile.fullName || "Chandru M"}`}
                  />
                  <p className="text-[10px] font-mono text-slate-500">
                    Leave blank to show Display Name / Full Name ({profile.displayName || profile.fullName || "Chandru M"}) in the top Navbar.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center overflow-hidden shrink-0">
                    {profile.profileImage || profile.websiteLogo || profile.logoUrl ? (
                      <img
                        src={profile.profileImage || profile.websiteLogo || profile.logoUrl}
                        alt={(profile.logoText || "").trim() || (profile.displayName || "").trim() || (profile.fullName || "").trim() || "Chandru M"}
                        className="w-full h-full object-contain p-0.5"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="font-bold text-emerald-400 text-sm">
                        {((profile.logoText || "").trim() || (profile.displayName || "").trim() || (profile.fullName || "").trim() || "Chandru M").charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase text-white truncate">
                      {(profile.logoText || "").trim() || (profile.displayName || "").trim() || (profile.fullName || "").trim() || "Chandru M"}
                    </div>
                    <div className="text-[10px] font-mono text-emerald-400/80 uppercase truncate">
                      {profile.title || "Principal Systems Architect"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1. Main Image */}
                <MediaUploader
                  title="1. Main Image"
                  subtitle="Navbar brand logo, Admin profile avatar & main portfolio image"
                  value={profile.profileImage || profile.websiteLogo || profile.logoUrl || ""}
                  assetType="profile"
                  fallbackName={profile.fullName || "Chandru Mohan"}
                  onFileSelected={(file) => handleImageFileSelected(file, 'profile', 1)}
                  onUrlChange={(url) =>
                    updateProfileStateWithHistory({
                      ...profile,
                      profileImage: url,
                      websiteLogo: url,
                      logoUrl: url,
                    })
                  }
                  onDelete={() => handleDeleteImageField('profileImage')}
                  onOpenMediaLibrary={() => setMediaModalField('profileImage')}
                />

                {/* 2. Hero Section Image */}
                <MediaUploader
                  title="2. Hero Section Image"
                  subtitle="Main portrait displayed in the Hero section"
                  value={profile.heroAvatar || profile.heroPortraitUrl || ""}
                  assetType="hero-avatar"
                  fallbackName={profile.heroName || profile.fullName || "Chandru Mohan"}
                  onFileSelected={(file) => handleImageFileSelected(file, 'hero-avatar', 1)}
                  onUrlChange={(url) =>
                    updateProfileStateWithHistory({
                      ...profile,
                      heroAvatar: url,
                      heroPortraitUrl: url,
                    })
                  }
                  onDelete={() => handleDeleteImageField('heroAvatar')}
                  onOpenMediaLibrary={() => setMediaModalField('heroAvatar')}
                />

                {/* 3. Footer Image */}
                <MediaUploader
                  title="3. Footer Image"
                  subtitle="Logo or avatar displayed in the website Footer (uses Main Image if empty)"
                  value={profile.footerImage || ""}
                  assetType="footer"
                  fallbackName={profile.logoText || profile.fullName || "Chandru Mohan"}
                  onFileSelected={(file) => handleImageFileSelected(file, 'footer', 1)}
                  onUrlChange={(url) =>
                    updateProfileStateWithHistory({
                      ...profile,
                      footerImage: url,
                    })
                  }
                  onDelete={() => handleDeleteImageField('footerImage')}
                  onOpenMediaLibrary={() => setMediaModalField('footerImage')}
                />

                {/* 4. Browser Tab Image */}
                <MediaUploader
                  title="4. Browser Tab Image"
                  subtitle="Browser tab favicon icon (.svg / .png / .ico / .webp)"
                  value={profile.faviconUrl || ""}
                  assetType="favicon"
                  fallbackName={profile.fullName || "Chandru Mohan"}
                  onFileSelected={(file) => handleImageFileSelected(file, 'favicon', 1)}
                  onUrlChange={(url) =>
                    updateProfileStateWithHistory({
                      ...profile,
                      faviconUrl: url,
                    })
                  }
                  onDelete={() => handleDeleteImageField('faviconUrl')}
                  onOpenMediaLibrary={() => setMediaModalField('faviconUrl')}
                />
              </div>
            </div>
          )}

          {/* 3. RESUME INTEGRATION */}
          {activeSubTab === 'resume' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
                <FileText className="w-4.5 h-4.5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100 font-mono">CV / Resume Association</h3>
              </div>

              {resumes.length === 0 ? (
                <div className="bg-slate-950/60 rounded-xl border border-slate-900 p-8 text-center text-slate-500 font-mono text-xs">
                  Please configure and upload a Resume draft inside the main Resume tab first!
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400 font-mono">Select the active Resume draft that is linked to your landing page hero download actions:</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {resumes.map((r) => {
                      const isSelected = profile.resumeId === r.id;
                      return (
                        <div 
                          key={r.id}
                          className={`border rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 relative ${
                            isSelected 
                              ? 'border-emerald-500 bg-emerald-500/[0.02]' 
                              : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <img 
                              src={r.thumbnailImage || "https://images.unsplash.com/photo-1586281380349-632531db7ed4?q=80&w=260&auto=format&fit=crop"} 
                              alt="Resume CV" 
                              className="w-12 h-16 rounded object-cover border border-slate-800 shrink-0 shadow-lg"
                            />
                            <div>
                              <h4 className="text-xs font-bold text-slate-200 font-mono">{r.title}</h4>
                              <p className="text-[9px] font-mono text-emerald-400 mt-0.5">Version {r.version}</p>
                              <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{r.description || 'No description provided.'}</p>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-900/60 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {/* Enable / Disable download switcher */}
                              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input 
                                  type="checkbox"
                                  checked={isSelected ? r.isDownloadEnabled : false}
                                  disabled={!isSelected}
                                  onChange={(e) => handleSaveResumeConfig(r.id, e.target.checked)}
                                  className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-0 w-3.5 h-3.5"
                                />
                                <span className={`text-[10px] font-mono ${isSelected ? 'text-slate-400' : 'text-slate-600'}`}>Allow Download</span>
                              </label>
                            </div>

                            {!isSelected ? (
                              <button
                                onClick={() => handleSaveResumeConfig(r.id, r.isDownloadEnabled)}
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-[10px] font-mono font-semibold rounded-lg border border-slate-800 text-emerald-400 cursor-pointer"
                              >
                                Set as Active CV
                              </button>
                            ) : (
                              <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25">
                                Active on Live View
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bottom Save / Publish Action Bar inside the card container */}
          <div className="pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span className={`w-2 h-2 rounded-full ${isProfileDirty ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
              <span>{isProfileDirty ? 'Unsaved draft modifications detected' : 'Profile synchronized with live portfolio'}</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleReset}
                disabled={!isProfileDirty}
                className="px-4 py-2 border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-40 text-xs font-mono rounded-xl transition cursor-pointer flex-1 sm:flex-none"
              >
                Discard Changes
              </button>

              <button
                type="button"
                onClick={() => handleSaveProfile(false)}
                disabled={saving}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer flex-1 sm:flex-none"
              >
                {saving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Publish Live Changes</span>
              </button>
            </div>
          </div>

        </div>
      )}

      {/* Sticky Floating Save Bar when changes are made */}
      {isProfileDirty && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="bg-slate-900/95 border border-emerald-500/50 backdrop-blur-xl p-3.5 rounded-2xl shadow-2xl shadow-emerald-500/20 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-mono text-white font-bold">Unpublished Changes</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="px-3 py-1.5 border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-300 text-xs font-mono rounded-xl transition cursor-pointer"
              >
                Discard
              </button>
              <button
                onClick={() => handleSaveProfile(false)}
                disabled={saving}
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition shadow-md shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Publish Live</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- REUSABLE IMAGE CROP & ZOOM MODAL --- */}
      {cropModalConfig && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">Image Crop & Compression Tuning</h3>
                <p className="text-[9px] text-slate-500 font-mono">Zoom and adjust positioning inside layout grid</p>
              </div>
              <button 
                onClick={() => setCropModalConfig(null)}
                className="text-slate-500 hover:text-slate-300 font-mono text-xs cursor-pointer"
              >
                ✕ Cancel
              </button>
            </div>

            {/* Visual Cropping Window Stage */}
            <div className="relative border border-slate-800 bg-slate-950 rounded-2xl overflow-hidden h-64 flex items-center justify-center select-none cursor-move">
              <div 
                className="absolute inset-0 z-0 flex items-center justify-center"
                onMouseDown={handleCropMouseDown}
                onMouseMove={handleCropMouseMove}
                onMouseUp={handleCropMouseUpOrLeave}
                onMouseLeave={handleCropMouseUpOrLeave}
              >
                <img 
                  ref={cropImageRef}
                  src={cropModalConfig.imageSrc} 
                  alt="Source" 
                  className="max-h-full object-contain pointer-events-none transition-transform duration-75 select-none"
                  style={{
                    transform: `scale(${zoomLevel}) translate(${offsetX}px, ${offsetY}px)`,
                    imageRendering: 'auto'
                  }}
                />
              </div>

              {/* Cropping Aspect Highlight border */}
              <div 
                className="absolute border-2 border-dashed border-emerald-500/70 pointer-events-none z-10 flex items-center justify-center bg-slate-950/30"
                style={{
                  width: cropModalConfig.aspectRatio >= 1 ? '85%' : '50%',
                  aspectRatio: cropModalConfig.aspectRatio,
                  borderRadius: cropModalConfig.imageType === 'profile' ? '9999px' : '12px'
                }}
              >
                <span className="bg-slate-950/90 text-[8px] font-mono text-emerald-400 border border-emerald-500/25 px-1.5 py-0.5 rounded uppercase tracking-wider font-semibold">
                  {cropModalConfig.imageType === 'profile' ? 'Circular Crop Avatar' : `${cropModalConfig.imageType.toUpperCase()} Target`}
                </span>
              </div>
            </div>

            {/* Tuning Controls */}
            <div className="space-y-3 bg-slate-950/50 p-4 border border-slate-800/80 rounded-2xl">
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1">
                    <ZoomIn className="w-3 h-3 text-slate-500" />
                    <span>Zoom Level:</span>
                  </span>
                  <span className="text-emerald-400 font-bold">{zoomLevel.toFixed(2)}x</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="3" 
                  step="0.05"
                  value={zoomLevel}
                  onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500">
                <Cpu className="w-3.5 h-3.5 text-slate-600" />
                <span>Standard Canvas Optimization & 85% JPG Stream Compression will be applied.</span>
              </div>
            </div>

            {/* Action panel */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setCropModalConfig(null)}
                className="px-4 py-2 border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-mono rounded-xl cursor-pointer flex-1 transition"
              >
                Abort
              </button>
              <button
                onClick={applyCropAndCompression}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold rounded-xl cursor-pointer flex-1 transition text-center"
              >
                Crop & Compress
              </button>
            </div>

            {/* Hidden canvas used for processing */}
            <canvas ref={cropCanvasRef} className="hidden" />

          </div>
        </div>
      )}

      {/* --- CREDENTIAL LOGIN MODAL --- */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <form 
            onSubmit={handleAdminLogin}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">Unlock Administrative CMS</h3>
              </div>
              <button 
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="text-slate-500 hover:text-slate-300 font-mono text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-slate-400 font-mono leading-relaxed">
              Input the default verified credentials to acquire a high-security administrative JWT session token:
            </p>

            <div className="space-y-3 bg-slate-950/40 p-4 border border-slate-800 rounded-2xl font-mono text-[10px]">
              <div className="flex items-center justify-between text-slate-500">
                <span>Default Username:</span>
                <span className="text-slate-300 font-semibold">admin</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Default Password:</span>
                <span className="text-slate-300 font-semibold">admin123</span>
              </div>
            </div>

            <div className="space-y-3">
              {/* Username Input */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-mono text-slate-400">Username</label>
                <input 
                  type="text" 
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-emerald-500 transition"
                  required
                />
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-mono text-slate-400">Password</label>
                <input 
                  type="password" 
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-emerald-500 transition"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="px-4 py-2 border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 text-xs font-mono rounded-xl cursor-pointer flex-1 transition"
              >
                Abort
              </button>
              <button
                type="submit"
                disabled={isVerifying}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold rounded-xl cursor-pointer flex-1 transition text-center flex items-center justify-center gap-1.5"
              >
                {isVerifying && <RefreshCw className="w-3 h-3 animate-spin" />}
                <span>Verify JWT</span>
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Centralized Media Library Modal for Profile & Hero Assets */}
      <MediaLibraryModal
        isOpen={mediaModalField !== null}
        onClose={() => setMediaModalField(null)}
        onSelectMedia={(media) => {
          if (mediaModalField) {
            const updates: any = { [mediaModalField]: media.url };
            if (mediaModalField === 'profileImage') {
              updates.websiteLogo = media.url;
              updates.logoUrl = media.url;
            } else if (mediaModalField === 'websiteLogo') {
              updates.logoUrl = media.url;
            } else if (mediaModalField === 'heroAvatar') {
              updates.heroPortraitUrl = media.url;
            }
            const updated = { ...profile, ...updates, updatedAt: new Date().toISOString() };
            updateProfileStateWithHistory(updated);
            if (onProfileUpdated) onProfileUpdated(updated);
            notifyCmsUpdate();
            onTriggerToast(`Selected asset from Media Library. Click "Publish Live" to commit!`, 'success');
          }
          setMediaModalField(null);
        }}
        title={`Select ${mediaModalField ? mediaModalField.replace(/([A-Z])/g, ' $1') : 'Asset'} from Centralized Media Library`}
      />

    </div>
  );
}
