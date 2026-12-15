import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PageTransitionWrapper from './PageTransitionWrapper';
import { 
  Layout, BookOpen, Cpu, Award, Briefcase, GraduationCap, 
  BarChart3, Mail, Settings, RefreshCw, Terminal, LogOut, Code2, Database, ShieldAlert,
  Share2, FileText, User, Palette, AlertTriangle, Trophy, Shield, History,
  Menu, X, Folder, Eye, Sparkles, Search, Bell, HardDrive, ShieldCheck, Activity, Globe, Lock,
  MessageSquareQuote, BookOpenCheck, MessageSquare, Quote, KeyRound, Type
} from 'lucide-react';

// Subpages
import DashboardPage from './admin/DashboardPage';
import ProfilePage from './admin/ProfilePage';
import AdminCloudSyncBar, { CloudSyncAlert } from './admin/AdminCloudSyncBar';
import {
  fetchProfileFromFirestoreDetailed,
  mergeProfileRevisions,
  parseProfileTimestamp,
  saveProfileToFirestore,
  subscribePublicProfile,
} from '../services/firestoreProfileSync';
import { mergeProfileObjects } from '../utils/profileSync';
import {
  clearAdminSession,
  getStoredAdminToken,
  readAdminSession,
} from '../utils/adminAuthSession';
import {
  compareExperiencesChronologically,
  normalizeExperienceDateFields,
} from '../utils/experienceDates';
import {
  cleanDuplicateSectionItemsInFirestore,
  ContactSectionData,
  DEDUPLICATED_LIST_SECTIONS,
  DeduplicatableSectionDocId,
  deduplicateSectionItems,
  fetchAllPortfolioSectionsFromFirestore,
  PortfolioListSectionDocId,
  saveContactSectionToFirestore,
  saveSectionListToFirestore,
  seedMissingSectionsToFirestore,
  sortSectionItems,
  subscribeAllPortfolioSections,
} from '../services/firestoreSectionsSync';
import SectionHeadingsPage from './admin/SectionHeadingsPage';
import AdminSectionLayoutBar from './admin/AdminSectionLayoutBar';
import ProjectsPage from './admin/ProjectsPage';
import SkillsPage from './admin/SkillsPage';
import CertificatesPage from './admin/CertificatesPage';
import AchievementsPage from './admin/AchievementsPage';
import ExperiencePage from './admin/ExperiencePage';
import EducationPage from './admin/EducationPage';
import EducationExperienceManagerPage from './admin/EducationExperienceManagerPage';
import CertificationsAchievementsManagerPage from './admin/CertificationsAchievementsManagerPage';
import PlatformActivityInsights from './admin/PlatformActivityInsights';
import AnalyticsPage from './admin/AnalyticsPage';
import MessagesPage from './admin/MessagesPage';
import SettingsPage from './admin/SettingsPage';
import SocialLinksPage from './admin/SocialLinksPage';
import ResumePage from './admin/ResumePage';
import FooterManagementPage, { FooterSocialLinkItem } from './admin/FooterManagementPage';
import ThemePage from './admin/ThemePage';
import ActivityHistoryPage from './admin/ActivityHistoryPage';
import SecuritySettingsPage from './admin/SecuritySettingsPage';
import HeroManagementPage from './admin/HeroManagementPage';
import TechStackPage from './admin/TechStackPage';
import CodingProfilesPage from './admin/CodingProfilesPage';
import MediaManagerPage from './admin/MediaManagerPage';
import ToolsPage from './admin/ToolsPage';
import PortfolioMetricsPage from './admin/PortfolioMetricsPage';
import TestimonialsPage from './admin/TestimonialsPage';
import ArticlesPage from './admin/ArticlesPage';
import LivePreviewModal from './admin/LivePreviewModal';

// Enterprise Platform Subpages & Modals
import AIAssistantModal from './admin/AIAssistantModal';
import GlobalSearchModal from './admin/GlobalSearchModal';
import NotificationsDrawer, { NotificationItem } from './admin/NotificationsDrawer';
import NotificationCenterPage from './admin/NotificationCenterPage';
import BackupPage from './admin/BackupPage';
import EmailSettingsPage from './admin/EmailSettingsPage';
import RoleManagementPage from './admin/RoleManagementPage';
import SystemHealthPage from './admin/SystemHealthPage';
import SEOManagerPage from './admin/SEOManagerPage';

// Seed lists
import { 
  ProjectItem, SkillItem,
  CertificateItem, ExperienceItem, EducationItem, MessageItem, SettingsConfig, SocialLinkItem,
  ThemeSettings, initialThemeSettings, AchievementItem, CodingProfileItem, ToolItem, PortfolioMetricItem,
  TestimonialItem, ArticleItem, initialTestimonials, initialArticles, initialSettings
} from '../data/cmsMockData';

import Toast, { ToastProps } from './Toast';
import WelcomeOverlay from './WelcomeOverlay';

interface AdminDashboardProps {
  onLogout?: () => void;
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps = {}) {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [showWelcomeReplay, setShowWelcomeReplay] = useState(false);
  const [welcomeReplayKey, setWelcomeReplayKey] = useState(0);

  // Enterprise Modals & Drawer State
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Database lists
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [settings, setSettings] = useState<SettingsConfig | null>(null);
  const [footer, setFooter] = useState<any>(null);
  const [footerSocialLinks, setFooterSocialLinks] = useState<FooterSocialLinkItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [codingProfiles, setCodingProfiles] = useState<CodingProfileItem[]>([]);
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [portfolioMetrics, setPortfolioMetrics] = useState<PortfolioMetricItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings | null>(null);
  const [profile, setProfile] = useState<any>(null);

  // Global Toast State
  const [toast, setToast] = useState<Omit<ToastProps, 'onClose'> | null>(null);

  // Sync / loading status
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showTourBanner, setShowTourBanner] = useState(true);

  // Shared Firestore Cloud Sync state across all Admin tabs
  const [lastCloudSyncIso, setLastCloudSyncIso] = useState<string | null>(null);
  const [lastCloudSyncLabel, setLastCloudSyncLabel] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<CloudSyncAlert | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [isSeedingAll, setIsSeedingAll] = useState(false);
  const [cloudDuplicateCounts, setCloudDuplicateCounts] = useState<
    Record<DeduplicatableSectionDocId, number>
  >({
    projects: 0,
    experience: 0,
    certificates: 0,
    achievements: 0,
  });
  const hydratedCloudDocsRef = React.useRef<Set<string>>(new Set());

  // Detect Recruiter / Guest Demo Mode session
  const isDemoSession = React.useMemo(() => {
    const persisted = readAdminSession();
    if (persisted) {
      if (persisted.user?.isDemo === true) return true;
      if (persisted.user?.isDemo === false) return false;
      if (persisted.token.startsWith('demo_guest_token_')) return true;
    }
    try {
      const rawUser = localStorage.getItem('admin_user') || sessionStorage.getItem('admin_user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed.isDemo === true) return true;
        if (parsed.isDemo === false) return false;
      }
    } catch (e) {}
    const token = getStoredAdminToken();
    if (token.startsWith('demo_guest_token_')) return true;
    return sessionStorage.getItem('is_demo_session') === 'true';
  }, []);

  // Helper trigger Toast
  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  // Helper to trigger live frontend synchronization
  const notifyCmsUpdated = () => {
    try {
      localStorage.setItem('cms_update_timestamp', Date.now().toString());
      window.dispatchEvent(new CustomEvent('cms-data-updated'));
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'CMS_DATA_UPDATED' }, '*');
      }
    } catch (e) {}
  };

  // Helper to check Demo restrictions on write operations
  const checkDemoRestriction = (actionName = 'Modifying records') => {
    if (isDemoSession) {
      triggerToast(`🛡️ Recruiter / Demo Mode: You have read-only access in the demo tour. ${actionName} is disabled in demo mode. Please log in as Master Admin to create, edit, or delete records.`, 'error');
      return true;
    }
    return false;
  };

  // Helper to get authentication header
  const getAuthHeader = () => {
    const token = getStoredAdminToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  const getJsonHeaders = () => {
    return {
      'Content-Type': 'application/json',
      ...getAuthHeader()
    };
  };

  // Fetch all database lists from Firestore (authoritative) + optional Express /api fallbacks
  const fetchAllData = async () => {
    try {
      const cacheBuster = `t=${Date.now()}`;
      const authHeader = getAuthHeader();
      const safeFetch = (url: string) =>
        fetch(url, { headers: authHeader }).catch(() => null);
      const safeJson = async <T,>(res: Response | null, fallback: T): Promise<T> => {
        if (!res || !res.ok) return fallback;
        try {
          return (await res.json()) as T;
        } catch {
          return fallback;
        }
      };

      const [
        cloudSections,
        cloudProfileFetch,
        projectsRes,
        skillsRes,
        certsRes,
        achievementsRes,
        expRes,
        eduRes,
        msgRes,
        analyticsRes,
        settingsRes,
        footerRes,
        socialsRes,
        themeRes,
        profileRes,
        footerSocialsRes,
        codingProfilesRes,
        toolsRes,
        metricsRes,
        testimonialsRes,
        articlesRes,
      ] = await Promise.all([
        fetchAllPortfolioSectionsFromFirestore().catch(() => null),
        fetchProfileFromFirestoreDetailed().catch(() => ({
          exists: false,
          profile: null,
          errorCode: 'firestore/read-failed',
          errorMessage: 'Failed to fetch Firestore profile.',
        })),
        safeFetch(`/api/projects?${cacheBuster}`),
        safeFetch(`/api/skills?${cacheBuster}`),
        safeFetch(`/api/certificates?${cacheBuster}`),
        safeFetch(`/api/achievements?${cacheBuster}`),
        safeFetch(`/api/experiences?${cacheBuster}`),
        safeFetch(`/api/education?${cacheBuster}`),
        safeFetch(`/api/messages?${cacheBuster}`),
        safeFetch(`/api/analytics?${cacheBuster}`),
        safeFetch(`/api/settings?${cacheBuster}`),
        safeFetch(`/api/footer?${cacheBuster}`),
        safeFetch(`/api/social-links?${cacheBuster}`),
        safeFetch(`/api/theme?${cacheBuster}`),
        safeFetch(`/api/profile?${cacheBuster}`),
        safeFetch(`/api/footer/social-links?${cacheBuster}`),
        safeFetch(`/api/coding-profiles?${cacheBuster}`),
        safeFetch(`/api/tools?${cacheBuster}`),
        safeFetch(`/api/portfolio-metrics?${cacheBuster}`),
        safeFetch(`/api/testimonials?${cacheBuster}`),
        safeFetch(`/api/articles?${cacheBuster}`),
      ]);

      const [
        projectsData,
        skillsData,
        certsData,
        achievementsData,
        expData,
        eduData,
        msgData,
        analyticsData,
        settingsData,
        footerData,
        socialsData,
        themeData,
        apiProfileData,
        fsData,
        cpData,
        toolsData,
        metricsData,
        testData,
        artData,
      ] = await Promise.all([
        safeJson(projectsRes, []),
        safeJson(skillsRes, []),
        safeJson(certsRes, []),
        safeJson(achievementsRes, []),
        safeJson(expRes, []),
        safeJson(eduRes, []),
        safeJson(msgRes, []),
        safeJson(analyticsRes, null),
        safeJson(settingsRes, null),
        safeJson(footerRes, null),
        safeJson(socialsRes, []),
        safeJson(themeRes, null),
        safeJson<any>(profileRes, null),
        safeJson(footerSocialsRes, []),
        safeJson(codingProfilesRes, []),
        safeJson(toolsRes, []),
        safeJson(metricsRes, []),
        safeJson(testimonialsRes, []),
        safeJson(articlesRes, []),
      ]);

      const sortByOrder = <T extends Record<string, any>>(arr: unknown): T[] =>
        Array.isArray(arr)
          ? [...arr].sort(
              (a, b) =>
                (a?.displayOrder ?? a?.order ?? 9999) - (b?.displayOrder ?? b?.order ?? 9999)
            )
          : [];

      // Authoritative Firestore hydration: cloud documents ALWAYS win over bundled db.json / /api defaults.
      // Never overwrite an already cloud-hydrated section or overwrite on transient cloud read error.
      const applyList = <T extends Record<string, any>>(
        docId: PortfolioListSectionDocId,
        apiFallback: unknown,
        setter: React.Dispatch<React.SetStateAction<T[]>>
      ) => {
        const snap = cloudSections?.lists?.[docId];
        if (snap?.exists) {
          hydratedCloudDocsRef.current.add(docId);
          const deduped = deduplicateSectionItems<T>(docId, snap.items as T[], {
            dedupeByContent: DEDUPLICATED_LIST_SECTIONS.has(docId),
          });
          if (DEDUPLICATED_LIST_SECTIONS.has(docId)) {
            const key = docId as DeduplicatableSectionDocId;
            setCloudDuplicateCounts((prev) => ({
              ...prev,
              [key]: Math.max(snap.duplicateCount ?? 0, deduped.removedCount),
            }));
          }
          setter(sortByOrder<T>(deduped.items));
          return;
        }
        if (hydratedCloudDocsRef.current.has(docId) || snap?.errorCode) {
          return;
        }
        const rawFallback = Array.isArray(apiFallback) ? (apiFallback as T[]) : [];
        const dedupedFallback = deduplicateSectionItems<T>(docId, rawFallback, {
          dedupeByContent: DEDUPLICATED_LIST_SECTIONS.has(docId),
        });
        if (DEDUPLICATED_LIST_SECTIONS.has(docId)) {
          const key = docId as DeduplicatableSectionDocId;
          setCloudDuplicateCounts((prev) => ({
            ...prev,
            [key]: dedupedFallback.removedCount,
          }));
        }
        setter(sortByOrder<T>(dedupedFallback.items));
      };

      applyList<ProjectItem>('projects', projectsData, setProjects);
      applyList<SkillItem>('skills', skillsData, setSkills);
      applyList<CertificateItem>('certificates', certsData, setCertificates);
      applyList<AchievementItem>('achievements', achievementsData, setAchievements);
      applyList<ExperienceItem>('experience', expData, setExperiences);
      applyList<EducationItem>('education', eduData, setEducation);
      applyList<CodingProfileItem>('coding_profiles', cpData, setCodingProfiles);
      applyList<ToolItem>('tools', toolsData, setTools);
      applyList<TestimonialItem>('testimonials', testData, setTestimonials);
      applyList<ArticleItem>('articles', artData, setArticles);

      setMessages(Array.isArray(msgData) ? msgData : []);
      if (analyticsData) setAnalytics(analyticsData);

      const contactSnap = cloudSections?.contact;
      if (contactSnap?.exists && contactSnap.data) {
        hydratedCloudDocsRef.current.add('contact');
        const cloudContact = contactSnap.data;
        setSettings((cloudContact.settings as SettingsConfig) || settingsData);
        setFooter(cloudContact.footer || footerData);
        setSocialLinks(sortByOrder<SocialLinkItem>(cloudContact.socialLinks ?? socialsData));
        setThemeSettings((cloudContact.theme as ThemeSettings) || themeData);
        setPortfolioMetrics(sortByOrder<PortfolioMetricItem>(cloudContact.portfolioMetrics ?? metricsData));
        setFooterSocialLinks(sortByOrder<FooterSocialLinkItem>(cloudContact.footerSocialLinks ?? fsData));
      } else if (!hydratedCloudDocsRef.current.has('contact') && !contactSnap?.errorCode) {
        setSettings(settingsData);
        setFooter(footerData);
        setSocialLinks(sortByOrder<SocialLinkItem>(socialsData));
        setThemeSettings(themeData);
        setPortfolioMetrics(sortByOrder<PortfolioMetricItem>(metricsData));
        setFooterSocialLinks(sortByOrder<FooterSocialLinkItem>(fsData));
      }

      const cloudProfile = cloudProfileFetch.exists ? cloudProfileFetch.profile : null;
      if (cloudProfile) {
        hydratedCloudDocsRef.current.add('profile');
        let mergedProfile = mergeProfileRevisions(apiProfileData || {}, cloudProfile, true);
        try {
          const localRaw = localStorage.getItem('cms_profile_overrides');
          if (localRaw) {
            const localParsed = JSON.parse(localRaw);
            if (
              Boolean(localParsed?.__unsyncedLocalEdit) &&
              parseProfileTimestamp(localParsed) > parseProfileTimestamp(mergedProfile)
            ) {
              mergedProfile = mergeProfileRevisions(mergedProfile, localParsed, true);
            }
          }
        } catch {}
        setProfile((prev: any) =>
          prev?.__cloudSynced &&
          Number(prev?.__cloudVersion || 0) > Number(mergedProfile?.__cloudVersion || 0)
            ? mergeProfileRevisions(mergedProfile, prev, true)
            : mergedProfile
        );
      } else if (
        apiProfileData &&
        !hydratedCloudDocsRef.current.has('profile') &&
        !cloudProfileFetch.errorCode
      ) {
        let fallbackProfile = apiProfileData;
        try {
          const localRaw = localStorage.getItem('cms_profile_overrides');
          if (localRaw) {
            const localParsed = JSON.parse(localRaw);
            if (parseProfileTimestamp(localParsed) > parseProfileTimestamp(fallbackProfile)) {
              fallbackProfile = mergeProfileRevisions(fallbackProfile, localParsed, true);
            }
          }
        } catch {}
        setProfile(fallbackProfile);
      }
    } catch (error) {
      console.error('Error fetching CMS tables:', error);
      triggerToast('Failed to connect to full-stack API pool.', 'error');
    }
  };

  // Unified Cloud Sync helper for list sections (projects, articles, coding_profiles, skills, tools, experience, education, certificates, achievements, testimonials)
  const publishListSection = async <T extends Record<string, any>>(
    docId: PortfolioListSectionDocId,
    nextItems: T[],
    sectionLabel: string,
    successMessage: string
  ) => {
    setIsSyncingCloud(true);
    try {
      const normalized = nextItems.map((item, idx) => ({
        ...item,
        displayOrder: item.displayOrder ?? item.order ?? idx + 1,
      }));
      const cloudRes = await saveSectionListToFirestore(docId, normalized);
      notifyCmsUpdated();
      if (cloudRes.synced) {
        hydratedCloudDocsRef.current.add(docId);
        setCloudError(null);
        setLastCloudSyncIso(cloudRes.updatedAtIso || new Date().toISOString());
        setLastCloudSyncLabel(sectionLabel);
        triggerToast(`${successMessage} (Synced to Cloud)`, 'success');
      } else if (cloudRes.reason === 'not_signed_in') {
        triggerToast(
          `${successMessage} Saved locally — click "Sign in with Google" in the Cloud Sync bar above to sync across laptops!`,
          'success'
        );
      } else {
        const errCode = cloudRes.errorCode || 'unknown';
        const errMsg = cloudRes.errorMessage || `Failed to sync ${sectionLabel} to Firestore.`;
        setCloudError({ code: errCode, message: errMsg, section: sectionLabel });
        triggerToast(`[${errCode}] ${errMsg}`, 'error');
      }
      return cloudRes;
    } catch (err: any) {
      const errCode = err?.code || 'save-error';
      const errMsg = err?.message || `Failed to save ${sectionLabel}. Your admin session remains active.`;
      setCloudError({ code: errCode, message: errMsg, section: sectionLabel });
      triggerToast(`Save failed for ${sectionLabel}: ${errMsg}`, 'error');
      return { synced: false, reason: 'error', errorCode: errCode, errorMessage: errMsg };
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Unified Cloud Sync helper for contact/footer/socialLinks/settings/theme/metrics
  const publishContactSection = async (
    partialData: Partial<ContactSectionData>,
    sectionLabel: string,
    successMessage: string
  ) => {
    setIsSyncingCloud(true);
    try {
      const cloudRes = await saveContactSectionToFirestore(partialData);
      notifyCmsUpdated();
      if (cloudRes.synced) {
        hydratedCloudDocsRef.current.add('contact');
        setCloudError(null);
        setLastCloudSyncIso(cloudRes.updatedAtIso || new Date().toISOString());
        setLastCloudSyncLabel(sectionLabel);
        triggerToast(`${successMessage} (Synced to Cloud)`, 'success');
      } else if (cloudRes.reason === 'not_signed_in') {
        triggerToast(
          `${successMessage} Saved locally — click "Sign in with Google" above to sync across laptops!`,
          'success'
        );
      } else {
        const errCode = cloudRes.errorCode || 'unknown';
        const errMsg = cloudRes.errorMessage || `Failed to sync ${sectionLabel} to Firestore.`;
        setCloudError({ code: errCode, message: errMsg, section: sectionLabel });
        triggerToast(`[${errCode}] ${errMsg}`, 'error');
      }
      return cloudRes;
    } catch (err: any) {
      const errCode = err?.code || 'save-error';
      const errMsg = err?.message || `Failed to save ${sectionLabel}. Your admin session remains active.`;
      setCloudError({ code: errCode, message: errMsg, section: sectionLabel });
      triggerToast(`Save failed for ${sectionLabel}: ${errMsg}`, 'error');
      return { synced: false, reason: 'error', errorCode: errCode, errorMessage: errMsg };
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Explicit admin action: seed ONLY missing portfolio_public/* documents from current Admin state
  const handleSeedMissingSections = async () => {
    if (checkDemoRestriction('Sync Missing Sections')) return;
    setIsSeedingAll(true);
    setCloudError(null);
    try {
      if (profile) {
        // Strictly check existence AND absence of read error before initializing missing profile doc
        const profileCheck = await fetchProfileFromFirestoreDetailed();
        if (profileCheck.errorCode && profileCheck.errorMessage) {
          setCloudError({
            code: profileCheck.errorCode,
            message: profileCheck.errorMessage,
            section: 'Profile',
          });
          triggerToast(
            `Skipped profile seed because Firestore pre-read failed: [${profileCheck.errorCode}] ${profileCheck.errorMessage}`,
            'error'
          );
          return;
        }
        if (!profileCheck.exists) {
          await saveProfileToFirestore(profile, { preserveExisting: true, preserveLayouts: true });
        }
      }
      const result = await seedMissingSectionsToFirestore({
        lists: {
          projects,
          articles,
          coding_profiles: codingProfiles,
          skills,
          tools,
          experience: experiences,
          education,
          certificates,
          achievements,
          testimonials,
        },
        contact: {
          footer,
          footerSocialLinks,
          socialLinks,
          settings: settings || initialSettings,
          theme: themeSettings || initialThemeSettings,
          portfolioMetrics,
        },
      });
      if (result.failed.length > 0) {
        const first = result.failed[0];
        setCloudError({ code: first.code, message: first.message, section: first.docId });
        triggerToast(`Cloud sync error on ${first.docId}: [${first.code}] ${first.message}`, 'error');
      } else {
        setLastCloudSyncIso(result.updatedAtIso);
        setLastCloudSyncLabel(
          result.seededDocs.length > 0
            ? `${result.seededDocs.length} sections initialized`
            : 'All sections up to date'
        );
        triggerToast(
          result.seededDocs.length > 0
            ? `Published ${result.seededDocs.length} missing section(s) to Firestore Cloud!`
            : 'All portfolio sections are already synced in Firestore Cloud!',
          'success'
        );
      }
    } catch (e: any) {
      setCloudError({
        code: 'unknown',
        message: e?.message || 'Unexpected error initializing sections in Firestore.',
        section: 'Cloud Sync',
      });
    } finally {
      setIsSeedingAll(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    fetchNotifications();

    // Real-time Firestore listeners so Admin stays live across multiple browsers/laptops
    const unsubProfile = subscribePublicProfile(
      (cloudProfile) => {
        hydratedCloudDocsRef.current.add('profile');
        setProfile((prev: any) => mergeProfileRevisions(prev || {}, cloudProfile, false));
      },
      (err) => {
        setCloudError({ code: err.code, message: err.message, section: 'Profile' });
      }
    );

    const unsubSections = subscribeAllPortfolioSections({
      onListSection: (docId, items, meta) => {
        hydratedCloudDocsRef.current.add(docId);
        const deduped = deduplicateSectionItems(docId, items, {
          dedupeByContent: DEDUPLICATED_LIST_SECTIONS.has(docId),
        });
        if (DEDUPLICATED_LIST_SECTIONS.has(docId)) {
          const key = docId as DeduplicatableSectionDocId;
          setCloudDuplicateCounts((prev) => ({
            ...prev,
            [key]: Math.max(meta.duplicateCount ?? 0, deduped.removedCount),
          }));
        }
        const sorted = sortSectionItems(deduped.items);
        switch (docId) {
          case 'projects': setProjects(sorted as ProjectItem[]); break;
          case 'articles': setArticles(sorted as ArticleItem[]); break;
          case 'coding_profiles': setCodingProfiles(sorted as CodingProfileItem[]); break;
          case 'skills': setSkills(sorted as SkillItem[]); break;
          case 'tools': setTools(sorted as ToolItem[]); break;
          case 'experience': setExperiences(sorted as ExperienceItem[]); break;
          case 'education': setEducation(sorted as EducationItem[]); break;
          case 'certificates': setCertificates(sorted as CertificateItem[]); break;
          case 'achievements': setAchievements(sorted as AchievementItem[]); break;
          case 'testimonials': setTestimonials(sorted as TestimonialItem[]); break;
        }
        if (meta.updatedAtIso) {
          setLastCloudSyncIso((prev) => (!prev || meta.updatedAtIso > prev ? meta.updatedAtIso : prev));
        }
      },
      onContactSection: (data, meta) => {
        hydratedCloudDocsRef.current.add('contact');
        if (data.footer) setFooter(data.footer);
        if (Array.isArray(data.footerSocialLinks)) setFooterSocialLinks(sortSectionItems(data.footerSocialLinks) as FooterSocialLinkItem[]);
        if (Array.isArray(data.socialLinks)) setSocialLinks(sortSectionItems(data.socialLinks) as SocialLinkItem[]);
        if (data.settings) setSettings(data.settings as SettingsConfig);
        if (data.theme) setThemeSettings(data.theme as ThemeSettings);
        if (Array.isArray(data.portfolioMetrics)) setPortfolioMetrics(sortSectionItems(data.portfolioMetrics) as PortfolioMetricItem[]);
        if (meta.updatedAtIso) {
          setLastCloudSyncIso((prev) => (!prev || meta.updatedAtIso > prev ? meta.updatedAtIso : prev));
        }
      },
      onError: (docId, err) => {
        setCloudError({ code: err.code, message: err.message, section: docId });
      },
    });

    const handleDataUpdate = () => {
      fetchNotifications();
    };

    window.addEventListener('cms-data-updated', handleDataUpdate);
    window.addEventListener('storage', handleDataUpdate);
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'CMS_DATA_UPDATED') {
        handleDataUpdate();
      }
    };
    window.addEventListener('message', handleMessage);

    // Trigger Welcome notification on dashboard mount
    const isFresh = sessionStorage.getItem('is_fresh_login');
    if (isFresh === 'true' || !sessionStorage.getItem('dashboard_welcomed')) {
      sessionStorage.removeItem('is_fresh_login');
      sessionStorage.setItem('dashboard_welcomed', 'true');
      setTimeout(() => {
        if (isDemoSession) {
          triggerToast('👋 Welcome to the Demo Tour! Explore the architecture in read-only sandbox mode.', 'success');
        } else {
          triggerToast('👋 Welcome Chandru! CMS Dashboard operational.', 'success');
        }
      }, 300);
    }

    return () => {
      unsubProfile();
      unsubSections();
      window.removeEventListener('cms-data-updated', handleDataUpdate);
      window.removeEventListener('storage', handleDataUpdate);
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data || []);
      }
    } catch (e) {
      // transient
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      const res = await fetch('/api/notifications/mark-read', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({}) 
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (e) {
      triggerToast('Error updating notifications', 'error');
    }
  };

  const handleClearNotifications = async () => {
    try {
      const res = await fetch('/api/notifications/clear', { method: 'POST' });
      if (res.ok) {
        setNotifications([]);
      }
    } catch (e) {
      triggerToast('Error clearing notifications', 'error');
    }
  };

  // Helper to generate guaranteed-unique numeric IDs that never collide with existing items
  const nextItemId = (list: { id?: number | string }[]) => {
    const existingKeys = new Set(list.map((item) => String(item?.id ?? '').trim()));
    const maxId = list.reduce((acc, item) => {
      const n = Number(item?.id || 0);
      return Number.isFinite(n) && n > acc ? n : acc;
    }, 0);
    let candidate = Math.max(maxId + 1, Date.now());
    while (existingKeys.has(String(candidate))) {
      candidate += 1;
    }
    return candidate;
  };

  // Unified Firestore + local duplicate cleanup utility for Projects, Experience, Certificates, Achievements
  const handleCleanDuplicates = async (docId: DeduplicatableSectionDocId) => {
    const metaByDoc: Record<
      DeduplicatableSectionDocId,
      { label: string; singular: string; apiBase: string; items: any[]; setter: (next: any[]) => void }
    > = {
      projects: {
        label: 'Projects',
        singular: 'project',
        apiBase: '/api/projects',
        items: projects,
        setter: (next) => setProjects(next as ProjectItem[]),
      },
      experience: {
        label: 'Experience',
        singular: 'experience entry',
        apiBase: '/api/experiences',
        items: experiences,
        setter: (next) => setExperiences(next as ExperienceItem[]),
      },
      certificates: {
        label: 'Certificates',
        singular: 'certificate',
        apiBase: '/api/certificates',
        items: certificates,
        setter: (next) => setCertificates(next as CertificateItem[]),
      },
      achievements: {
        label: 'Achievements',
        singular: 'achievement',
        apiBase: '/api/achievements',
        items: achievements,
        setter: (next) => setAchievements(next as AchievementItem[]),
      },
    };

    const config = metaByDoc[docId];
    if (checkDemoRestriction(`Clean Duplicate ${config.label}`)) return;

    setIsSyncingCloud(true);
    try {
      const result = await cleanDuplicateSectionItemsInFirestore(docId, config.items);

      // Best-effort cleanup of duplicate IDs from local Express db.json
      if (result.removedIds.length > 0) {
        await Promise.allSettled(
          result.removedIds.map((dupId) =>
            fetch(`${config.apiBase}/${dupId}`, {
              method: 'DELETE',
              headers: getAuthHeader(),
            })
          )
        );
      }

      config.setter(result.cleanedItems);
      setCloudDuplicateCounts((prev) => ({ ...prev, [docId]: 0 }));
      notifyCmsUpdated();

      if (result.removedCount === 0) {
        triggerToast(
          `No duplicate ${config.label.toLowerCase()} found — all ${result.cleanedItems.length} record(s) are unique.`,
          'success'
        );
        return;
      }

      if (result.syncResult?.synced) {
        hydratedCloudDocsRef.current.add(docId);
        setCloudError(null);
        setLastCloudSyncIso(result.syncResult.updatedAtIso || new Date().toISOString());
        setLastCloudSyncLabel(`${config.label} Cleaned`);
        triggerToast(
          `Removed ${result.removedCount} duplicate ${config.singular}${result.removedCount === 1 ? '' : 's'} & synced to Cloud!`,
          'success'
        );
      } else if (result.syncResult?.reason === 'not_signed_in') {
        triggerToast(
          `Removed ${result.removedCount} duplicate ${config.singular}${result.removedCount === 1 ? '' : 's'} locally — sign in with Google in the Cloud Sync bar to sync cleanup.`,
          'success'
        );
      } else if (result.syncResult) {
        const errCode = result.syncResult.errorCode || 'unknown';
        const errMsg = result.syncResult.errorMessage || `Failed to sync cleaned ${config.label} to Firestore.`;
        setCloudError({ code: errCode, message: errMsg, section: config.label });
        triggerToast(`[${errCode}] ${errMsg}`, 'error');
      }
    } catch (error: any) {
      triggerToast(error?.message || `Failed to clean duplicate ${config.label.toLowerCase()}.`, 'error');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Project CRUD
  const handleAddProject = async (proj: Omit<ProjectItem, 'id'>) => {
    if (checkDemoRestriction('Add Project')) return;
    const nowIso = new Date().toISOString();
    const safeNextId = nextItemId(projects);
    let created: ProjectItem = {
      ...proj,
      id: safeNextId,
      displayOrder: proj.displayOrder ?? projects.length + 1,
      createdAt: (proj as any).createdAt || nowIso,
      updatedAt: nowIso,
    } as ProjectItem;
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(proj)
      });
      if (res.ok) {
        const apiCreated = await res.json();
        const collides = projects.some((p) => String(p.id) === String(apiCreated?.id));
        const hasValidApiId =
          apiCreated?.id !== undefined &&
          apiCreated?.id !== null &&
          String(apiCreated.id).trim() !== '';
        created = {
          ...apiCreated,
          ...proj,
          id: collides || !hasValidApiId ? safeNextId : apiCreated.id,
          displayOrder: proj.displayOrder ?? apiCreated?.displayOrder ?? projects.length + 1,
          createdAt: apiCreated?.createdAt || nowIso,
          updatedAt: nowIso,
        };
      }
    } catch {}
    const nextList = deduplicateSectionItems<ProjectItem>('projects', [...projects, created], {
      dedupeByContent: false,
    }).items;
    setProjects(nextList);
    await publishListSection('projects', nextList, 'Projects', `Added project "${proj.title}"`);
  };

  const handleUpdateProject = async (proj: ProjectItem) => {
    if (checkDemoRestriction('Update Project')) return;
    const nowIso = new Date().toISOString();
    const updatedProj: ProjectItem = {
      ...proj,
      id: proj.id,
      updatedAt: nowIso,
    } as ProjectItem;
    try {
      await fetch(`/api/projects/${updatedProj.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(updatedProj)
      });
    } catch {}
    const targetKey = String(updatedProj.id);
    const updatedList = projects.map((p) =>
      String(p.id) === targetKey ? { ...p, ...updatedProj, id: p.id } : p
    );
    const nextList = deduplicateSectionItems<ProjectItem>('projects', updatedList, {
      dedupeByContent: false,
    }).items;
    setProjects(nextList);
    await publishListSection('projects', nextList, 'Projects', `Updated project "${updatedProj.title}"`);
  };

  const handleDeleteProject = async (id: number) => {
    const targetKey = String(id);
    const target = projects.find((p) => String(p.id) === targetKey);
    if (checkDemoRestriction('Delete Project')) return;
    const nextList = projects.filter((p) => String(p.id) !== targetKey);
    setProjects(nextList);
    try {
      await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    await publishListSection('projects', nextList, 'Projects', `Deleted project "${target?.title || id}"`);
  };

  const handleReorderProjects = async (reordered: ProjectItem[]) => {
    if (checkDemoRestriction('Reorder Projects')) return;
    const normalized = reordered.map((item, index) => ({ ...item, displayOrder: index + 1 }));
    setProjects(normalized);
    try {
      await fetch('/api/projects/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item, index) => ({
            id: item.id,
            displayOrder: index + 1
          }))
        })
      });
    } catch {}
    await publishListSection('projects', normalized, 'Projects', 'Saved project display order');
  };

  // Skills CRUD
  const handleAddSkill = async (skill: Omit<SkillItem, 'id'>) => {
    if (checkDemoRestriction('Add Skill')) return;
    let created: SkillItem = { ...skill, id: nextItemId(skills), displayOrder: skills.length + 1 } as SkillItem;
    try {
      const res = await fetch('/api/skills', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(skill)
      });
      if (res.ok) {
        created = await res.json();
      }
    } catch {}
    const nextList = [...skills, created];
    setSkills(nextList);
    await publishListSection('skills', nextList, 'Skills', `Added skill "${skill.name}"`);
  };

  const handleUpdateSkill = async (skill: SkillItem) => {
    if (checkDemoRestriction('Update Skill')) return;
    try {
      await fetch(`/api/skills/${skill.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(skill)
      });
    } catch {}
    const nextList = skills.map(s => s.id === skill.id ? skill : s);
    setSkills(nextList);
    await publishListSection('skills', nextList, 'Skills', `Updated skill "${skill.name}"`);
  };

  const handleDeleteSkill = async (id: number) => {
    const target = skills.find(s => s.id === id);
    if (checkDemoRestriction('Delete Skill')) return;
    try {
      await fetch(`/api/skills/${id}`, { 
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    const nextList = skills.filter(s => s.id !== id);
    setSkills(nextList);
    await publishListSection('skills', nextList, 'Skills', `Removed skill "${target?.name || id}"`);
  };

  const handleReorderSkills = async (reordered: SkillItem[]) => {
    if (checkDemoRestriction('Reorder Skills')) return;
    const normalized = reordered.map((s, idx) => ({ ...s, displayOrder: idx + 1 }));
    setSkills(normalized);
    try {
      await fetch('/api/skills/order', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          orderedIds: normalized.map(s => s.id),
          orders: normalized.map((s, idx) => ({ id: s.id, displayOrder: idx + 1 }))
        })
      });
    } catch {}
    await publishListSection('skills', normalized, 'Skills', 'Saved skills display order');
  };

  // Certificates CRUD
  const handleAddCertificate = async (cert: Omit<CertificateItem, 'id'>) => {
    if (checkDemoRestriction('Add Certificate')) return;
    const nowIso = new Date().toISOString();
    const safeNextId = nextItemId(certificates);
    let created: CertificateItem = {
      ...cert,
      id: safeNextId,
      displayOrder: cert.displayOrder ?? certificates.length + 1,
      createdAt: (cert as any).createdAt || nowIso,
      updatedAt: nowIso,
    } as CertificateItem;
    try {
      const res = await fetch('/api/certificates', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(cert)
      });
      if (res.ok) {
        const apiCreated = await res.json();
        const collides = certificates.some((c) => String(c.id) === String(apiCreated?.id));
        const hasValidApiId =
          apiCreated?.id !== undefined &&
          apiCreated?.id !== null &&
          String(apiCreated.id).trim() !== '';
        created = {
          ...apiCreated,
          ...cert,
          id: collides || !hasValidApiId ? safeNextId : apiCreated.id,
          displayOrder: cert.displayOrder ?? apiCreated?.displayOrder ?? certificates.length + 1,
          createdAt: apiCreated?.createdAt || nowIso,
          updatedAt: nowIso,
        };
      }
    } catch {}
    const nextList = deduplicateSectionItems<CertificateItem>('certificates', [...certificates, created], {
      dedupeByContent: false,
    }).items;
    setCertificates(nextList);
    await publishListSection('certificates', nextList, 'Certificates', `Added certification "${cert.name}"`);
  };

  const handleUpdateCertificate = async (cert: CertificateItem) => {
    if (checkDemoRestriction('Update Certificate')) return;
    const nowIso = new Date().toISOString();
    const updatedCert: CertificateItem = {
      ...cert,
      id: cert.id,
      updatedAt: nowIso,
    } as CertificateItem;
    try {
      await fetch(`/api/certificates/${updatedCert.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(updatedCert)
      });
    } catch {}
    const targetKey = String(updatedCert.id);
    const updatedList = certificates.map((c) =>
      String(c.id) === targetKey ? { ...c, ...updatedCert, id: c.id } : c
    );
    const nextList = deduplicateSectionItems<CertificateItem>('certificates', updatedList, {
      dedupeByContent: false,
    }).items;
    setCertificates(nextList);
    await publishListSection('certificates', nextList, 'Certificates', `Updated certificate "${updatedCert.name}"`);
  };

  const handleDeleteCertificate = async (id: number) => {
    const targetKey = String(id);
    const target = certificates.find((c) => String(c.id) === targetKey);
    if (checkDemoRestriction('Delete Certificate')) return;
    const nextList = certificates.filter((c) => String(c.id) !== targetKey);
    setCertificates(nextList);
    try {
      await fetch(`/api/certificates/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    await publishListSection('certificates', nextList, 'Certificates', `Removed certificate "${target?.name || id}"`);
  };

  const handleReorderCertificates = async (reordered: CertificateItem[]) => {
    if (checkDemoRestriction('Reorder Certificates')) return;
    const normalized = reordered.map((item, index) => ({ ...item, displayOrder: index + 1 }));
    setCertificates(normalized);
    try {
      await fetch('/api/certificates/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item, index) => ({
            id: item.id,
            displayOrder: index + 1
          }))
        })
      });
    } catch {}
    await publishListSection('certificates', normalized, 'Certificates', 'Saved certificates display order');
  };

  // Tools & Technologies CRUD
  const handleAddTool = async (tool: Omit<ToolItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (checkDemoRestriction('Add Tool')) return;
    const nowIso = new Date().toISOString();
    let created: ToolItem = { ...tool, id: nextItemId(tools), displayOrder: tools.length + 1, createdAt: nowIso, updatedAt: nowIso } as ToolItem;
    try {
      const res = await fetch('/api/tools', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(tool)
      });
      if (res.ok) {
        created = await res.json();
      }
    } catch {}
    const nextList = [...tools, created];
    setTools(nextList);
    await publishListSection('tools', nextList, 'Tools & Technologies', `Added tool "${tool.name}"`);
  };

  const handleUpdateTool = async (tool: ToolItem) => {
    if (checkDemoRestriction('Update Tool')) return;
    try {
      await fetch(`/api/tools/${tool.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(tool)
      });
    } catch {}
    const nextList = tools.map(t => t.id === tool.id ? tool : t);
    setTools(nextList);
    await publishListSection('tools', nextList, 'Tools & Technologies', `Updated tool "${tool.name}"`);
  };

  const handleDeleteTool = async (id: number) => {
    const target = tools.find(t => t.id === id);
    if (checkDemoRestriction('Delete Tool')) return;
    try {
      await fetch(`/api/tools/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    const nextList = tools.filter(t => t.id !== id);
    setTools(nextList);
    await publishListSection('tools', nextList, 'Tools & Technologies', `Deleted tool "${target?.name || id}"`);
  };

  const handleToggleToolVisibility = async (id: number, isVisible: boolean) => {
    if (checkDemoRestriction('Toggle Tool Visibility')) return;
    try {
      await fetch(`/api/tools/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ isVisible })
      });
    } catch {}
    const nextList = tools.map(t => t.id === id ? { ...t, isVisible } : t);
    setTools(nextList);
    await publishListSection('tools', nextList, 'Tools & Technologies', 'Updated tool visibility');
  };

  const handleToggleToolFeatured = async (id: number, isFeatured: boolean) => {
    if (checkDemoRestriction('Toggle Tool Featured')) return;
    try {
      await fetch(`/api/tools/${id}/featured`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ isFeatured })
      });
    } catch {}
    const nextList = tools.map(t => t.id === id ? { ...t, isFeatured } : t);
    setTools(nextList);
    await publishListSection('tools', nextList, 'Tools & Technologies', 'Updated tool featured status');
  };

  const handleReorderTools = async (reordered: ToolItem[]) => {
    if (checkDemoRestriction('Reorder Tools')) return;
    const normalized = reordered.map((item, idx) => ({ ...item, displayOrder: idx + 1 }));
    setTools(normalized);
    try {
      await fetch('/api/tools/order', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({ orderedIds: normalized.map(t => t.id) })
      });
    } catch {}
    await publishListSection('tools', normalized, 'Tools & Technologies', 'Saved tools display order');
  };

  const handleAddAchievement = async (achievement: Omit<AchievementItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (checkDemoRestriction('Add Achievement')) return;
    const nowIso = new Date().toISOString();
    const safeNextId = nextItemId(achievements);
    let created: AchievementItem = {
      ...achievement,
      id: safeNextId,
      displayOrder: achievement.displayOrder ?? achievements.length + 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    } as AchievementItem;
    try {
      const res = await fetch('/api/achievements', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(achievement)
      });
      if (res.ok) {
        const apiCreated = await res.json();
        const collides = achievements.some((a) => String(a.id) === String(apiCreated?.id));
        const hasValidApiId =
          apiCreated?.id !== undefined &&
          apiCreated?.id !== null &&
          String(apiCreated.id).trim() !== '';
        created = {
          ...apiCreated,
          ...achievement,
          id: collides || !hasValidApiId ? safeNextId : apiCreated.id,
          displayOrder: achievement.displayOrder ?? apiCreated?.displayOrder ?? achievements.length + 1,
          createdAt: apiCreated?.createdAt || nowIso,
          updatedAt: nowIso,
        };
      }
    } catch {}
    const nextList = deduplicateSectionItems<AchievementItem>('achievements', [...achievements, created], {
      dedupeByContent: false,
    }).items.sort((a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999));
    setAchievements(nextList);
    await publishListSection('achievements', nextList, 'Achievements', `Added achievement "${achievement.title}"`);
  };

  const handleUpdateAchievement = async (achievement: AchievementItem) => {
    if (checkDemoRestriction('Update Achievement')) return;
    const nowIso = new Date().toISOString();
    const updatedAchievement: AchievementItem = {
      ...achievement,
      id: achievement.id,
      updatedAt: nowIso,
    };
    try {
      await fetch(`/api/achievements/${updatedAchievement.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(updatedAchievement)
      });
    } catch {}
    const targetKey = String(updatedAchievement.id);
    const updatedList = achievements.map((a) =>
      String(a.id) === targetKey ? { ...a, ...updatedAchievement, id: a.id } : a
    );
    const nextList = deduplicateSectionItems<AchievementItem>('achievements', updatedList, {
      dedupeByContent: false,
    }).items;
    setAchievements(nextList);
    await publishListSection('achievements', nextList, 'Achievements', `Updated achievement "${updatedAchievement.title}"`);
  };

  const handleDeleteAchievement = async (id: number) => {
    const targetKey = String(id);
    const target = achievements.find((a) => String(a.id) === targetKey);
    if (checkDemoRestriction('Delete Achievement')) return;
    const nextList = achievements.filter((a) => String(a.id) !== targetKey);
    setAchievements(nextList);
    try {
      await fetch(`/api/achievements/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    await publishListSection('achievements', nextList, 'Achievements', `Deleted achievement "${target?.title || id}"`);
  };

  const handleToggleAchievementVisibility = async (id: number, visibility: boolean) => {
    if (checkDemoRestriction('Toggle Achievement Visibility')) return;
    try {
      await fetch(`/api/achievements/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ visibility })
      });
    } catch {}
    const nextList = achievements.map(a => a.id === id ? { ...a, visibility } : a);
    setAchievements(nextList);
    await publishListSection('achievements', nextList, 'Achievements', `Achievement ${visibility ? 'published' : 'moved to draft'}`);
  };

  const handleToggleAchievementFeatured = async (id: number, featured: boolean) => {
    if (checkDemoRestriction('Toggle Achievement Featured')) return;
    try {
      await fetch(`/api/achievements/${id}/featured`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ featured })
      });
    } catch {}
    const nextList = achievements.map(a => a.id === id ? { ...a, featured } : a);
    setAchievements(nextList);
    await publishListSection('achievements', nextList, 'Achievements', `Achievement ${featured ? 'featured' : 'set to standard'}`);
  };

  const handleReorderAchievements = async (reordered: AchievementItem[]) => {
    if (checkDemoRestriction('Reorder Achievements')) return;
    const normalized = reordered.map((item, index) => ({ ...item, displayOrder: index + 1 }));
    setAchievements(normalized);
    try {
      await fetch('/api/achievements/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item, index) => ({
            id: item.id,
            displayOrder: index + 1
          }))
        })
      });
    } catch {}
    await publishListSection('achievements', normalized, 'Achievements', 'Saved achievements display order');
  };

  // Experience CRUD
  const handleAddExperience = async (exp: Omit<ExperienceItem, 'id'>) => {
    if (checkDemoRestriction('Add Experience')) return;
    const nowIso = new Date().toISOString();
    const safeNextId = nextItemId(experiences);
    const normalizedInput = normalizeExperienceDateFields(exp);
    let created: ExperienceItem = {
      ...normalizedInput,
      id: safeNextId,
      displayOrder: normalizedInput.displayOrder ?? experiences.length + 1,
      createdAt: (normalizedInput as any).createdAt || nowIso,
      updatedAt: nowIso,
    } as ExperienceItem;
    try {
      const res = await fetch('/api/experiences', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(normalizedInput)
      });
      if (res.ok) {
        const apiCreated = await res.json();
        const collides = experiences.some((e) => String(e.id) === String(apiCreated?.id));
        const hasValidApiId =
          apiCreated?.id !== undefined &&
          apiCreated?.id !== null &&
          String(apiCreated.id).trim() !== '';
        created = normalizeExperienceDateFields({
          ...apiCreated,
          ...normalizedInput,
          id: collides || !hasValidApiId ? safeNextId : apiCreated.id,
          displayOrder: normalizedInput.displayOrder ?? apiCreated?.displayOrder ?? experiences.length + 1,
          createdAt: apiCreated?.createdAt || nowIso,
          updatedAt: nowIso,
        });
      }
    } catch {}
    const dedupedList = deduplicateSectionItems<ExperienceItem>('experience', [...experiences, created], {
      dedupeByContent: false,
    }).items;
    const nextList = [...dedupedList]
      .map((item) => normalizeExperienceDateFields(item))
      .sort(compareExperiencesChronologically)
      .map((item, idx) => ({ ...item, displayOrder: idx + 1, order: idx + 1 }));
    setExperiences(nextList);
    await publishListSection('experience', nextList, 'Experience', `Saved work experience at "${normalizedInput.company}"`);
  };

  const handleUpdateExperience = async (exp: ExperienceItem) => {
    if (checkDemoRestriction('Update Experience')) return;
    const nowIso = new Date().toISOString();
    const normalizedInput = normalizeExperienceDateFields(exp);
    const updatedExp: ExperienceItem = {
      ...normalizedInput,
      id: exp.id,
      updatedAt: nowIso,
    } as ExperienceItem;
    try {
      await fetch(`/api/experiences/${updatedExp.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(updatedExp)
      });
    } catch {}
    const targetKey = String(updatedExp.id);
    const updatedList = experiences.map((e) =>
      String(e.id) === targetKey ? { ...e, ...updatedExp, id: e.id } : e
    );
    const dedupedList = deduplicateSectionItems<ExperienceItem>('experience', updatedList, {
      dedupeByContent: false,
    }).items;
    const nextList = [...dedupedList]
      .map((item) => normalizeExperienceDateFields(item))
      .sort(compareExperiencesChronologically)
      .map((item, idx) => ({ ...item, displayOrder: idx + 1, order: idx + 1 }));
    setExperiences(nextList);
    await publishListSection('experience', nextList, 'Experience', `Updated experience at "${updatedExp.company}"`);
  };

  const handleDeleteExperience = async (id: number) => {
    const targetKey = String(id);
    const target = experiences.find((e) => String(e.id) === targetKey);
    if (checkDemoRestriction('Delete Experience')) return;
    const nextList = experiences.filter((e) => String(e.id) !== targetKey);
    setExperiences(nextList);
    try {
      await fetch(`/api/experiences/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    await publishListSection('experience', nextList, 'Experience', `Deleted experience at "${target?.company || id}"`);
  };

  const handleReorderExperiences = async (reordered: ExperienceItem[]) => {
    if (checkDemoRestriction('Reorder Experience')) return;
    const normalized = reordered.map((item, index) => ({ ...item, displayOrder: index + 1 }));
    setExperiences(normalized);
    try {
      await fetch('/api/experiences/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item, index) => ({
            id: item.id,
            displayOrder: index + 1
          }))
        })
      });
    } catch {}
    await publishListSection('experience', normalized, 'Experience', 'Saved experience display order');
  };

  // Education CRUD
  const handleAddEducation = async (edu: Omit<EducationItem, 'id'>) => {
    if (checkDemoRestriction('Add Education')) return;
    let created: EducationItem = { ...edu, id: nextItemId(education), displayOrder: education.length + 1 } as EducationItem;
    try {
      const res = await fetch('/api/education', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(edu)
      });
      if (res.ok) {
        created = await res.json();
      }
    } catch {}
    const nextList = [...education, created];
    setEducation(nextList);
    await publishListSection('education', nextList, 'Education', `Added education at "${edu.institution}"`);
  };

  const handleUpdateEducation = async (edu: EducationItem) => {
    if (checkDemoRestriction('Update Education')) return;
    try {
      await fetch(`/api/education/${edu.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(edu)
      });
    } catch {}
    const nextList = education.map(e => e.id === edu.id ? edu : e);
    setEducation(nextList);
    await publishListSection('education', nextList, 'Education', `Updated education at "${edu.institution}"`);
  };

  const handleDeleteEducation = async (id: number) => {
    const target = education.find(e => e.id === id);
    if (checkDemoRestriction('Delete Education')) return;
    try {
      await fetch(`/api/education/${id}`, { 
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    const nextList = education.filter(e => e.id !== id);
    setEducation(nextList);
    await publishListSection('education', nextList, 'Education', `Deleted education at "${target?.institution || id}"`);
  };

  const handleReorderEducation = async (reordered: EducationItem[]) => {
    if (checkDemoRestriction('Reorder Education')) return;
    const normalized = reordered.map((item, index) => ({ ...item, displayOrder: index + 1 }));
    setEducation(normalized);
    try {
      await fetch('/api/education/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item, index) => ({
            id: item.id,
            displayOrder: index + 1
          }))
        })
      });
    } catch {}
    await publishListSection('education', normalized, 'Education', 'Saved education display order');
  };

  // Messages CRUD
  const handleToggleReadMessage = async (id: number) => {
    if (checkDemoRestriction('Toggle message read state')) return;
    try {
      const res = await fetch(`/api/messages/${id}/read`, { 
        method: 'PUT',
        headers: getAuthHeader()
      });
      if (res.ok) {
        setMessages(prev => prev.map(m => m.id === id ? { ...m, isRead: !m.isRead } : m));
      }
    } catch (e) {
      triggerToast('Error marking message as read.', 'error');
    }
  };

  const handleToggleStarMessage = async (id: number) => {
    if (checkDemoRestriction('Toggle message star')) return;
    try {
      const res = await fetch(`/api/messages/${id}/star`, { 
        method: 'PUT',
        headers: getAuthHeader()
      });
      if (res.ok) {
        setMessages(prev => prev.map(m => m.id === id ? { ...m, isStarred: !m.isStarred } : m));
        const msg = messages.find(m => m.id === id);
        triggerToast(msg?.isStarred ? "Removed star from message." : "Starred message successfully.", 'success');
      }
    } catch (e) {
      triggerToast('Error toggling message star.', 'error');
    }
  };

  const handleDeleteMessage = async (id: number) => {
    if (checkDemoRestriction('Delete message')) return;
    try {
      const res = await fetch(`/api/messages/${id}`, { 
        method: 'DELETE',
        headers: getAuthHeader()
      });
      if (res.ok) {
        setMessages(prev => prev.filter(m => m.id !== id));
        triggerToast("Inbox message removed successfully.", 'success');
      }
    } catch (e) {
      triggerToast('Error purging message.', 'error');
    }
  };

  // Social Links CRUD Handlers
  const handleAddSocialLink = async (social: Omit<SocialLinkItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (checkDemoRestriction('Add Social Link')) return;
    let created: SocialLinkItem = {
      ...social,
      id: nextItemId(socialLinks),
      displayOrder: (social as any).displayOrder ?? socialLinks.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as SocialLinkItem;
    try {
      const res = await fetch('/api/social-links', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(social)
      });
      if (res.ok) {
        created = await res.json();
      }
    } catch {}
    const nextList = [...socialLinks, created];
    setSocialLinks(nextList);
    await publishContactSection({ socialLinks: nextList }, 'Social Links', `Added social link for "${social.platform}"`);
  };

  const handleUpdateSocialLink = async (social: SocialLinkItem) => {
    if (checkDemoRestriction('Update Social Link')) return;
    let updated: SocialLinkItem = { ...social, updatedAt: new Date().toISOString() };
    try {
      const res = await fetch(`/api/social-links/${social.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(social)
      });
      if (res.ok) {
        updated = await res.json();
      }
    } catch {}
    const nextList = socialLinks.map(s => s.id === social.id ? updated : s);
    setSocialLinks(nextList);
    await publishContactSection({ socialLinks: nextList }, 'Social Links', `Updated social link for "${social.platform}"`);
  };

  const handleDeleteSocialLink = async (id: number) => {
    if (checkDemoRestriction('Delete Social Link')) return;
    try {
      await fetch(`/api/social-links/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    const nextList = socialLinks.filter(s => s.id !== id);
    setSocialLinks(nextList);
    await publishContactSection({ socialLinks: nextList }, 'Social Links', 'Removed social link');
  };

  const handleToggleSocialLinkVisibility = async (id: number, isVisible: boolean) => {
    if (checkDemoRestriction('Toggle Social Link Visibility')) return;
    let updated: SocialLinkItem | null = null;
    try {
      const res = await fetch(`/api/social-links/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ isVisible })
      });
      if (res.ok) {
        updated = await res.json();
      }
    } catch {}
    const nextList = socialLinks.map(s => s.id === id ? (updated || { ...s, isVisible }) : s);
    setSocialLinks(nextList);
    await publishContactSection(
      { socialLinks: nextList },
      'Social Links',
      `Social link set to ${isVisible ? 'Visible' : 'Hidden'}`
    );
  };

  const handleReorderSocialLinks = async (reorderedList: SocialLinkItem[]) => {
    if (checkDemoRestriction('Reorder Social Links')) return;
    const normalized = reorderedList.map((item, idx) => ({ ...item, displayOrder: idx + 1 }));
    setSocialLinks(normalized);
    try {
      await fetch('/api/social-links/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item) => ({ id: item.id, displayOrder: item.displayOrder }))
        })
      });
    } catch {}
    await publishContactSection({ socialLinks: normalized }, 'Social Links', 'Saved social links display order');
  };

  // Coding Profiles CRUD Handlers
  const handleAddCodingProfile = async (profileItem: Omit<CodingProfileItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (checkDemoRestriction('Add Coding Profile')) return;
    const safeNextId = nextItemId(codingProfiles);
    let created: CodingProfileItem = {
      ...profileItem,
      id: safeNextId,
      displayOrder: profileItem.displayOrder ?? codingProfiles.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as CodingProfileItem;
    try {
      const res = await fetch('/api/coding-profiles', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(profileItem)
      });
      if (res.ok) {
        const apiCreated = await res.json();
        const collides = codingProfiles.some((p) => p.id === apiCreated?.id);
        created = {
          ...apiCreated,
          ...profileItem,
          verifiedSolved: profileItem.verifiedSolved ?? apiCreated?.verifiedSolved,
          verifiedRating: profileItem.verifiedRating ?? apiCreated?.verifiedRating,
          liveStats: apiCreated?.liveStats || profileItem.liveStats,
          id: collides || typeof apiCreated?.id !== 'number' ? safeNextId : apiCreated.id,
        };
      }
    } catch {}
    const nextList = [...codingProfiles, created].sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
    setCodingProfiles(nextList);
    await publishListSection('coding_profiles', nextList, 'Coding Profiles', `Added coding profile for ${profileItem.displayName}`);
  };

  const handleUpdateCodingProfile = async (profileItem: CodingProfileItem) => {
    if (checkDemoRestriction('Update Coding Profile')) return;
    let updated: CodingProfileItem = { ...profileItem, updatedAt: new Date().toISOString() };
    try {
      const res = await fetch(`/api/coding-profiles/${profileItem.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(profileItem)
      });
      if (res.ok) {
        const apiUpdated = await res.json();
        updated = {
          ...apiUpdated,
          ...profileItem,
          id: profileItem.id,
          verifiedSolved: profileItem.verifiedSolved ?? apiUpdated?.verifiedSolved,
          verifiedRating: profileItem.verifiedRating ?? apiUpdated?.verifiedRating,
          liveStats: profileItem.liveStats || apiUpdated?.liveStats,
          updatedAt: new Date().toISOString(),
        };
      }
    } catch {}
    const nextList = codingProfiles
      .map(p => p.id === profileItem.id ? updated : p)
      .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
    setCodingProfiles(nextList);
    await publishListSection('coding_profiles', nextList, 'Coding Profiles', `Updated coding profile for ${profileItem.displayName}`);
  };

  const handleDeleteCodingProfile = async (id: number) => {
    if (checkDemoRestriction('Delete Coding Profile')) return;
    try {
      await fetch(`/api/coding-profiles/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    const nextList = codingProfiles.filter(p => p.id !== id);
    setCodingProfiles(nextList);
    await publishListSection('coding_profiles', nextList, 'Coding Profiles', 'Removed coding profile');
  };

  const handleToggleCodingProfileVisibility = async (id: number, visible: boolean) => {
    if (checkDemoRestriction('Toggle Coding Profile Visibility')) return;
    let updated: CodingProfileItem | null = null;
    try {
      const res = await fetch(`/api/coding-profiles/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ visible })
      });
      if (res.ok) {
        updated = await res.json();
      }
    } catch {}
    const nextList = codingProfiles.map(p => p.id === id ? (updated || { ...p, visible }) : p);
    setCodingProfiles(nextList);
    await publishListSection('coding_profiles', nextList, 'Coding Profiles', 'Toggled coding profile visibility');
  };

  const handleReorderCodingProfiles = async (reorderedList: CodingProfileItem[]) => {
    if (checkDemoRestriction('Reorder Coding Profiles')) return;
    const normalized = reorderedList.map((item, idx) => ({ ...item, displayOrder: idx + 1 }));
    setCodingProfiles(normalized);
    try {
      await fetch('/api/coding-profiles/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item) => ({ id: item.id, displayOrder: item.displayOrder }))
        })
      });
    } catch {}
    await publishListSection('coding_profiles', normalized, 'Coding Profiles', 'Saved coding profiles display order');
  };

  // Settings Save
  const handleSaveSettings = async (cfg: SettingsConfig) => {
    if (checkDemoRestriction('Save Settings')) return;
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(cfg)
      });
    } catch {}
    setSettings(cfg);
    await publishContactSection({ settings: cfg }, 'Settings', 'Saved welcome screen, SEO settings, and system controls');
  };

  // Footer Save
  const handleSaveFooter = async (footerData: any) => {
    if (checkDemoRestriction('Save Footer')) return;
    let nextFooter = footerData;
    try {
      const res = await fetch('/api/footer', {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(footerData)
      });
      if (res.ok) {
        nextFooter = await res.json();
      }
    } catch {}
    setFooter(nextFooter);
    await publishContactSection({ footer: nextFooter }, 'Footer & Contact', 'Saved footer configurations and contact highlights');
  };

  // Footer Social Links CRUD Handlers
  const handleAddFooterSocialLink = async (social: Omit<FooterSocialLinkItem, 'id'>) => {
    if (checkDemoRestriction('Add Footer Social Link')) return;
    let created: FooterSocialLinkItem = {
      ...social,
      id: nextItemId(footerSocialLinks),
      displayOrder: social.displayOrder ?? footerSocialLinks.length + 1,
    } as FooterSocialLinkItem;
    try {
      const res = await fetch('/api/footer/social-links', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(social)
      });
      if (res.ok) {
        created = await res.json();
      }
    } catch {}
    const nextList = [...footerSocialLinks, created];
    setFooterSocialLinks(nextList);
    await publishContactSection({ footerSocialLinks: nextList }, 'Footer Social Links', `Added footer social link for "${social.platform}"`);
  };

  const handleUpdateFooterSocialLink = async (social: FooterSocialLinkItem) => {
    if (checkDemoRestriction('Update Footer Social Link')) return;
    let updated: FooterSocialLinkItem = social;
    try {
      const res = await fetch(`/api/footer/social-links/${social.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(social)
      });
      if (res.ok) {
        updated = await res.json();
      }
    } catch {}
    const nextList = footerSocialLinks.map(s => s.id === social.id ? updated : s);
    setFooterSocialLinks(nextList);
    await publishContactSection({ footerSocialLinks: nextList }, 'Footer Social Links', `Updated footer social link for "${social.platform}"`);
  };

  const handleDeleteFooterSocialLink = async (id: number) => {
    if (checkDemoRestriction('Delete Footer Social Link')) return;
    try {
      await fetch(`/api/footer/social-links/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      });
    } catch {}
    const nextList = footerSocialLinks.filter(s => s.id !== id);
    setFooterSocialLinks(nextList);
    await publishContactSection({ footerSocialLinks: nextList }, 'Footer Social Links', 'Removed footer social link');
  };

  const handleToggleFooterSocialLinkVisibility = async (id: number, isVisible: boolean) => {
    if (checkDemoRestriction('Toggle Footer Social Link Visibility')) return;
    let updated: FooterSocialLinkItem | null = null;
    try {
      const res = await fetch(`/api/footer/social-links/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ isVisible })
      });
      if (res.ok) {
        updated = await res.json();
      }
    } catch {}
    const nextList = footerSocialLinks.map(s => s.id === id ? (updated || { ...s, isVisible }) : s);
    setFooterSocialLinks(nextList);
    await publishContactSection(
      { footerSocialLinks: nextList },
      'Footer Social Links',
      `Footer social link set to ${isVisible ? 'Visible' : 'Hidden'}`
    );
  };

  const handleReorderFooterSocialLinks = async (reorderedList: FooterSocialLinkItem[]) => {
    if (checkDemoRestriction('Reorder Footer Social Links')) return;
    const normalized = reorderedList.map((item, idx) => ({ ...item, displayOrder: idx + 1 }));
    setFooterSocialLinks(normalized);
    try {
      await fetch('/api/footer/social-links/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item) => ({ id: item.id, displayOrder: item.displayOrder }))
        })
      });
    } catch {}
    await publishContactSection({ footerSocialLinks: normalized }, 'Footer Social Links', 'Saved footer social links order');
  };

  // Theme & Appearance Customizer Handlers
  const handleSaveTheme = async (updatedTheme: ThemeSettings) => {
    if (checkDemoRestriction('Save Theme')) return;
    let nextTheme = updatedTheme;
    try {
      const res = await fetch('/api/theme', {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(updatedTheme)
      });
      if (res.ok) {
        nextTheme = await res.json();
      }
    } catch {}
    setThemeSettings(nextTheme);
    await publishContactSection({ theme: nextTheme }, 'Theme & Appearance', 'Theme modifications saved and published');
  };

  const handleResetTheme = async () => {
    if (checkDemoRestriction('Reset Theme')) return;
    let nextTheme = initialThemeSettings;
    try {
      const res = await fetch('/api/theme', {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(initialThemeSettings)
      });
      if (res.ok) {
        nextTheme = await res.json();
      }
    } catch {}
    setThemeSettings(nextTheme);
    await publishContactSection({ theme: nextTheme }, 'Theme & Appearance', 'Restored standard design template');
  };

  // Global Sync handler
  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    try {
      const analyticsRes = await fetch('/api/analytics');
      const latestAnalytics = await analyticsRes.json();
      setAnalytics(latestAnalytics);
      triggerToast("Synchronized statistics with operational storage.", 'success');
    } catch (e) {
      triggerToast('Failed to sync database stats.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Portfolio Metrics CRUD Handlers
  const handleAddPortfolioMetric = async (metric: Omit<PortfolioMetricItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (checkDemoRestriction('Add Metric')) return;
    let created: PortfolioMetricItem = {
      ...metric,
      id: nextItemId(portfolioMetrics),
      displayOrder: metric.displayOrder ?? portfolioMetrics.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as PortfolioMetricItem;
    try {
      const res = await fetch('/api/portfolio-metrics', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(metric)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.id) created = data;
      }
    } catch {}
    const nextList = [...portfolioMetrics, created];
    setPortfolioMetrics(nextList);
    await publishContactSection({ portfolioMetrics: nextList }, 'Portfolio Metrics', `Added metric "${metric.title}"`);
  };

  const handleUpdatePortfolioMetric = async (metric: PortfolioMetricItem) => {
    if (checkDemoRestriction('Update Metric')) return;
    try {
      await fetch(`/api/portfolio-metrics/${metric.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(metric)
      });
    } catch {}
    const nextList = portfolioMetrics.map(m => m.id === metric.id ? { ...metric, updatedAt: new Date().toISOString() } : m);
    setPortfolioMetrics(nextList);
    await publishContactSection({ portfolioMetrics: nextList }, 'Portfolio Metrics', `Updated metric "${metric.title}"`);
  };

  const handleDeletePortfolioMetric = async (id: number) => {
    if (checkDemoRestriction('Delete Metric')) return;
    try {
      await fetch(`/api/portfolio-metrics/${id}`, {
        method: 'DELETE',
        headers: getJsonHeaders()
      });
    } catch {}
    const nextList = portfolioMetrics.filter(m => m.id !== id);
    setPortfolioMetrics(nextList);
    await publishContactSection({ portfolioMetrics: nextList }, 'Portfolio Metrics', 'Deleted portfolio metric');
  };

  const handleBulkDeletePortfolioMetrics = async (ids: number[]) => {
    if (checkDemoRestriction('Bulk Delete Metrics')) return;
    try {
      await fetch('/api/portfolio-metrics/bulk-delete', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify({ ids })
      });
    } catch {}
    const idSet = new Set(ids);
    const nextList = portfolioMetrics.filter(m => !idSet.has(m.id));
    setPortfolioMetrics(nextList);
    await publishContactSection({ portfolioMetrics: nextList }, 'Portfolio Metrics', `Removed ${ids.length} metric(s)`);
  };

  const handleBulkVisibilityPortfolioMetrics = async (ids: number[], visible: boolean) => {
    if (checkDemoRestriction('Update Metrics Visibility')) return;
    try {
      await fetch('/api/portfolio-metrics/bulk-visibility', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ ids, visible })
      });
    } catch {}
    const idSet = new Set(ids);
    const nextList = portfolioMetrics.map(m => idSet.has(m.id) ? { ...m, visible } : m);
    setPortfolioMetrics(nextList);
    await publishContactSection({ portfolioMetrics: nextList }, 'Portfolio Metrics', 'Updated metrics visibility');
  };

  const handleToggleVisibilityPortfolioMetric = async (id: number, visible: boolean) => {
    if (checkDemoRestriction('Toggle Metric Visibility')) return;
    try {
      await fetch(`/api/portfolio-metrics/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ visible })
      });
    } catch {}
    const nextList = portfolioMetrics.map(m => m.id === id ? { ...m, visible } : m);
    setPortfolioMetrics(nextList);
    await publishContactSection({ portfolioMetrics: nextList }, 'Portfolio Metrics', 'Updated metric visibility');
  };

  const handleReorderPortfolioMetrics = async (orderedMetrics: PortfolioMetricItem[]) => {
    if (checkDemoRestriction('Reorder Metrics')) return;
    const normalized = orderedMetrics.map((m, idx) => ({ ...m, displayOrder: idx + 1 }));
    setPortfolioMetrics(normalized);
    try {
      await fetch('/api/portfolio-metrics/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((m) => ({ id: m.id, displayOrder: m.displayOrder }))
        })
      });
    } catch {}
    await publishContactSection({ portfolioMetrics: normalized }, 'Portfolio Metrics', 'Saved portfolio metrics order');
  };

  const handleDuplicatePortfolioMetric = async (id: number) => {
    if (checkDemoRestriction('Duplicate Metric')) return;
    const target = portfolioMetrics.find(m => m.id === id);
    if (!target) return;
    const { id: _, createdAt: __, updatedAt: ___, ...rest } = target;
    await handleAddPortfolioMetric({
      ...rest,
      title: `${target.title} (Copy)`
    });
  };

  // Testimonials CRUD Handlers
  const handleAddTestimonial = async (item: Omit<TestimonialItem, 'id' | 'createdAt'>) => {
    if (checkDemoRestriction('Add Testimonial')) return;
    let created: TestimonialItem = {
      ...item,
      id: nextItemId(testimonials),
      displayOrder: item.displayOrder ?? testimonials.length + 1,
      createdAt: new Date().toISOString(),
    } as TestimonialItem;
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(item)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.id) created = data;
      }
    } catch {}
    const nextList = [...testimonials, created];
    setTestimonials(nextList);
    await publishListSection('testimonials', nextList, 'Testimonials', 'Added testimonial');
  };

  const handleUpdateTestimonial = async (item: TestimonialItem) => {
    if (checkDemoRestriction('Update Testimonial')) return;
    try {
      await fetch(`/api/testimonials/${item.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(item)
      });
    } catch {}
    const nextList = testimonials.map(t => t.id === item.id ? item : t);
    setTestimonials(nextList);
    await publishListSection('testimonials', nextList, 'Testimonials', 'Updated testimonial');
  };

  const handleDeleteTestimonial = async (id: number) => {
    if (checkDemoRestriction('Delete Testimonial')) return;
    try {
      await fetch(`/api/testimonials/${id}`, {
        method: 'DELETE',
        headers: getJsonHeaders()
      });
    } catch {}
    const nextList = testimonials.filter(t => t.id !== id);
    setTestimonials(nextList);
    await publishListSection('testimonials', nextList, 'Testimonials', 'Deleted testimonial');
  };

  const handleToggleTestimonialVisibility = async (id: number, isVisible: boolean) => {
    if (checkDemoRestriction('Toggle Testimonial Visibility')) return;
    try {
      await fetch(`/api/testimonials/${id}/visibility`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ isVisible })
      });
    } catch {}
    const nextList = testimonials.map(t => t.id === id ? { ...t, isVisible } : t);
    setTestimonials(nextList);
    await publishListSection(
      'testimonials',
      nextList,
      'Testimonials',
      `Testimonial set to ${isVisible ? 'Visible' : 'Hidden'}`
    );
  };

  const handleReorderTestimonials = async (ordered: TestimonialItem[]) => {
    if (checkDemoRestriction('Reorder Testimonials')) return;
    const normalized = ordered.map((t, idx) => ({ ...t, displayOrder: idx + 1 }));
    setTestimonials(normalized);
    try {
      await fetch('/api/testimonials/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((t) => ({ id: t.id, displayOrder: t.displayOrder }))
        })
      });
    } catch {}
    await publishListSection('testimonials', normalized, 'Testimonials', 'Saved testimonials display order');
  };

  // Articles & Engineering Blog CRUD Handlers
  const handleAddArticle = async (item: Omit<ArticleItem, 'id' | 'publishedAt' | 'updatedAt' | 'viewsCount'>) => {
    if (checkDemoRestriction('Write Article')) return;
    let created: ArticleItem = {
      ...item,
      id: nextItemId(articles),
      displayOrder: item.displayOrder ?? articles.length + 1,
      viewsCount: 0,
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as ArticleItem;
    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(item)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.id) created = data;
      }
    } catch {}
    const nextList = [...articles, created];
    setArticles(nextList);
    await publishListSection('articles', nextList, 'Articles & Blog', `Published article "${item.title}"`);
  };

  const handleUpdateArticle = async (item: ArticleItem) => {
    if (checkDemoRestriction('Update Article')) return;
    try {
      await fetch(`/api/articles/${item.id}`, {
        method: 'PUT',
        headers: getJsonHeaders(),
        body: JSON.stringify(item)
      });
    } catch {}
    const nextList = articles.map(a => a.id === item.id ? { ...item, updatedAt: new Date().toISOString() } : a);
    setArticles(nextList);
    await publishListSection('articles', nextList, 'Articles & Blog', `Updated article "${item.title}"`);
  };

  const handleDeleteArticle = async (id: number) => {
    if (checkDemoRestriction('Delete Article')) return;
    try {
      await fetch(`/api/articles/${id}`, {
        method: 'DELETE',
        headers: getJsonHeaders()
      });
    } catch {}
    const nextList = articles.filter(a => a.id !== id);
    setArticles(nextList);
    await publishListSection('articles', nextList, 'Articles & Blog', 'Deleted article');
  };

  const handleToggleArticleStatus = async (id: number, isPublished: boolean) => {
    if (checkDemoRestriction('Toggle Article Status')) return;
    try {
      await fetch(`/api/articles/${id}/status`, {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({ isPublished })
      });
    } catch {}
    const nextList = articles.map(a => a.id === id ? { ...a, isPublished } : a);
    setArticles(nextList);
    await publishListSection(
      'articles',
      nextList,
      'Articles & Blog',
      `Article ${isPublished ? 'published' : 'moved to drafts'}`
    );
  };

  const handleReorderArticles = async (reordered: ArticleItem[]) => {
    if (checkDemoRestriction('Reorder Articles')) return;
    const normalized = reordered.map((item, index) => ({ ...item, displayOrder: index + 1 }));
    setArticles(normalized);
    try {
      await fetch('/api/articles/order', {
        method: 'PATCH',
        headers: getJsonHeaders(),
        body: JSON.stringify({
          order: normalized.map((item) => ({
            id: item.id,
            displayOrder: item.displayOrder
          }))
        })
      });
    } catch {}
    await publishListSection('articles', normalized, 'Articles & Blog', 'Saved articles priority order');
  };

  // Live-frontend-relevant Admin Navigation (Every item directly controls the live portfolio)
  const navItems = [
    { name: 'Dashboard', icon: <Layout className="w-4 h-4" /> },
    { name: 'Profile', icon: <User className="w-4 h-4" /> },
    { name: 'Hero Management', icon: <Sparkles className="w-4 h-4 text-emerald-400" /> },
    { name: 'Section Headings', icon: <Type className="w-4 h-4 text-emerald-400" /> },
    { name: 'Projects', icon: <BookOpen className="w-4 h-4" /> },
    { name: 'Articles & Blog', icon: <BookOpenCheck className="w-4 h-4 text-emerald-400" /> },
    { name: 'Coding Profiles', icon: <Code2 className="w-4 h-4 text-emerald-400" /> },
    { name: 'Skills', icon: <Cpu className="w-4 h-4" /> },
    { name: 'Tools & Technologies', icon: <Terminal className="w-4 h-4 text-emerald-400" /> },
    { name: 'Experience', icon: <Briefcase className="w-4 h-4" /> },
    { name: 'Education', icon: <GraduationCap className="w-4 h-4" /> },
    { name: 'Certificates', icon: <Award className="w-4 h-4" /> },
    { name: 'Achievements', icon: <Trophy className="w-4 h-4" /> },
    { name: 'Testimonials', icon: <MessageSquareQuote className="w-4 h-4 text-emerald-400" /> },
    { name: 'Resumes', icon: <FileText className="w-4 h-4" /> },
    { name: 'Social Links', icon: <Share2 className="w-4 h-4 text-emerald-400" /> },
    { name: 'Footer Management', icon: <Share2 className="w-4 h-4" /> },
    { name: 'Messages', icon: <Mail className="w-4 h-4" /> },
    { name: 'Theme & Appearance', icon: <Palette className="w-4 h-4 text-emerald-400" /> },
    { name: 'SEO & PWA', icon: <Globe className="w-4 h-4 text-emerald-400" /> },
    { name: 'Media Manager', icon: <Folder className="w-4 h-4 text-emerald-400" /> },
    { name: 'Settings', icon: <Settings className="w-4 h-4" /> },
    { name: 'Security Settings', icon: <Shield className="w-4 h-4 text-emerald-400" /> }
  ];

  const sidebarBrandAvatar =
    profile?.profileImage ||
    profile?.websiteLogo ||
    profile?.logoUrl ||
    profile?.heroAvatar ||
    profile?.aboutImage ||
    '';

  return (
    <div className="admin-dashboard-shell flex flex-col w-full min-h-[580px] glass-card rounded-3xl overflow-hidden relative text-slate-100">
      
      <div className="flex flex-col md:flex-row flex-1 relative">
      
      {/* Mobile Nav Top Bar */}
      <div className="flex md:hidden items-center justify-between p-4 border-b border-slate-900 bg-slate-950/90 sticky top-0 z-30 w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center overflow-hidden shrink-0">
            {sidebarBrandAvatar ? (
              <img 
                src={sidebarBrandAvatar} 
                alt="Avatar" 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <User className="w-4 h-4 text-emerald-400" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-[9px] font-black text-slate-400 uppercase tracking-wider">CMS Panel</h2>
            <p className="text-xs font-bold text-slate-100 truncate">{activeTab}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
          className="min-h-[44px] min-w-[44px] p-2.5 text-slate-400 hover:text-emerald-400 bg-slate-900/40 rounded-xl border border-slate-800 transition-all cursor-pointer shrink-0 flex items-center justify-center"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="md:hidden absolute top-[65px] left-0 right-0 z-20 bg-slate-950/95 border-b border-slate-900 max-h-[calc(100vh-140px)] overflow-y-auto p-4 space-y-4 shadow-2xl backdrop-blur-xl"
          >
            <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {navItems.map((item) => (
                <button
                  type="button"
                  key={item.name}
                  onClick={() => {
                    setActiveTab(item.name);
                    setMobileMenuOpen(false);
                  }}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all text-left ${
                    activeTab === item.name
                      ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-lg'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.name}</span>
                  {item.name === 'Messages' && messages.filter(m => !m.isRead).length > 0 && (
                    <span className="ml-auto bg-rose-500 text-white font-mono text-[9px] px-1.5 py-0.2 rounded-full font-bold shrink-0">
                      {messages.filter(m => !m.isRead).length}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <div className="pt-4 border-t border-slate-900 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout Session</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar navigation column */}
      <aside className="hidden md:flex w-full md:w-60 border-b md:border-b-0 md:border-r border-white/[0.07] bg-[#040917]/90 p-4 shrink-0 flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-3 px-1.5 border-b border-white/[0.07] pb-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center overflow-hidden shrink-0">
              {sidebarBrandAvatar ? (
                <img 
                  src={sidebarBrandAvatar} 
                  alt="Avatar" 
                  className="w-full h-full object-cover object-top" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User className="w-5 h-5 text-emerald-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wide truncate">
                {profile?.fullName || profile?.heroName || "Chandru Mohan"}
              </h2>
              <p className="text-[10px] font-medium text-slate-400 truncate">
                {profile?.title || "Principal Systems Architect"}
              </p>
            </div>
          </div>

          {/* Live Preview & Replay Welcome Buttons */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowLivePreview(true)}
              className="min-h-[40px] w-full py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer group"
            >
              <Eye className="w-4 h-4 text-emerald-400 group-hover:text-slate-950" />
              <span>Live Site Preview</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWelcomeReplayKey((k) => k + 1);
                setShowWelcomeReplay(true);
              }}
              className="min-h-[38px] w-full py-1.5 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 border border-white/[0.08] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Replay Welcome</span>
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                type="button"
                key={item.name}
                onClick={() => setActiveTab(item.name)}
                className={`min-h-[44px] relative w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-3.5 transition-colors text-left overflow-hidden cursor-pointer ${
                  activeTab === item.name
                    ? 'text-slate-950 font-extrabold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                {activeTab === item.name && (
                  <motion.span
                    layoutId="admin-sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-emerald-500 rounded-xl shadow-lg shadow-emerald-500/15"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3.5 w-full">
                  {item.icon}
                  <span className="truncate">{item.name}</span>
                  
                  {item.name === 'Messages' && messages.filter(m => !m.isRead).length > 0 && (
                    <span className="ml-auto bg-rose-500 text-white font-mono text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                      {messages.filter(m => !m.isRead).length}
                    </span>
                  )}

                  {(item.name === 'Notification Center' || item.name === 'Notifications') && notifications.filter(n => !n.read).length > 0 && (
                    <span className="ml-auto bg-emerald-500 text-slate-950 font-mono text-[9px] px-1.5 py-0.2 rounded-full font-bold shadow-sm">
                      {notifications.filter(n => !n.read).length}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </nav>
          
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="min-h-[40px] w-full px-3.5 py-2 rounded-xl text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-3 transition-colors text-left text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer mt-4"
          >
            <LogOut className="w-4 h-4 text-slate-500 hover:text-red-400" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main active workspace page panel (lag-free surface, no heavy particle canvas) */}
      <section className="flex-1 p-5 sm:p-7 bg-slate-950/40 overflow-x-hidden min-h-[500px] relative">
        <div className="relative z-10">
        {/* Recruiter / Guest Demo Tour Welcome Banner */}
        {isDemoSession && showTourBanner && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900/95 to-cyan-950/70 border border-emerald-500/40 p-4 sm:p-5 shadow-2xl shadow-emerald-500/10 backdrop-blur-xl"
          >
            {/* Top accent running gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-500" />
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold uppercase tracking-wider">
                    Recruiter Tour Active
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Safe Read-Only Sandbox
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
                  <span>👋 Welcome to the Demo Tour!</span>
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  You are exploring Chandru Mohan's full-stack CMS architecture. Feel free to inspect live analytics, database tables, theme customizers, system health, and code structure.
                </p>
                
                {/* Quick Navigation Tour Chips */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Quick Jump:</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Dashboard')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-[11px] font-mono font-semibold transition cursor-pointer flex items-center ${
                      activeTab === 'Dashboard' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900/90 hover:bg-emerald-500/20 text-slate-200 hover:text-emerald-300 border border-slate-800'
                    }`}
                  >
                    📊 Live Analytics
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Projects')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-[11px] font-mono font-semibold transition cursor-pointer flex items-center ${
                      activeTab === 'Projects' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900/90 hover:bg-emerald-500/20 text-slate-200 hover:text-emerald-300 border border-slate-800'
                    }`}
                  >
                    🚀 Projects DB
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Profile')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-[11px] font-mono font-semibold transition cursor-pointer flex items-center ${
                      activeTab === 'Profile' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900/90 hover:bg-emerald-500/20 text-slate-200 hover:text-emerald-300 border border-slate-800'
                    }`}
                  >
                    👤 Profile & Hero
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Theme & Appearance')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-[11px] font-mono font-semibold transition cursor-pointer flex items-center ${
                      activeTab === 'Theme & Appearance' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900/90 hover:bg-emerald-500/20 text-slate-200 hover:text-emerald-300 border border-slate-800'
                    }`}
                  >
                    🎨 Theme Engine
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Security Settings')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-[11px] font-mono font-semibold transition cursor-pointer flex items-center ${
                      activeTab === 'Security Settings' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900/90 hover:bg-emerald-500/20 text-slate-200 hover:text-emerald-300 border border-slate-800'
                    }`}
                  >
                    🛡️ Security & Logs
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-400 text-xs font-mono font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Admin Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTourBanner(false)}
                  className="min-h-[44px] min-w-[44px] p-2.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 rounded-xl transition cursor-pointer flex items-center justify-center"
                  title="Dismiss banner"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
        {/* Shared Firestore Real-Time Cloud Sync Bar across ALL Admin Tabs */}
        <AdminCloudSyncBar
          activeTab={activeTab}
          isDemoSession={isDemoSession}
          lastSyncedIso={lastCloudSyncIso}
          lastSyncedLabel={lastCloudSyncLabel}
          cloudError={cloudError}
          isSyncingCloud={isSyncingCloud}
          isSeedingAll={isSeedingAll}
          onDismissError={() => setCloudError(null)}
          onReportError={(err) => setCloudError(err)}
          onSeedMissingSections={handleSeedMissingSections}
          onTriggerToast={triggerToast}
        />

        <PageTransitionWrapper pageKey={activeTab}>
        {activeTab === 'Dashboard' && (
          <DashboardPage 
            analytics={analytics} 
            messages={messages} 
            projects={projects}
            skillsCount={skills.length}
            certificatesCount={certificates.length}
            articlesCount={articles.length}
            toolsCount={tools.length}
            experiencesCount={experiences.length}
            educationCount={education.length}
            achievementsCount={achievements.length}
            testimonialsCount={testimonials.length}
            codingProfilesCount={codingProfiles.length}
            onNavigate={(page) => setActiveTab(page)}
            onRefresh={handleRefreshStats}
            isRefreshing={isRefreshing}
          />
        )}

        {activeTab === 'Platform Activity Insights' && (
          <PlatformActivityInsights />
        )}

        {(activeTab === 'Notification Center' || activeTab === 'Notifications') && (
          <NotificationCenterPage
            onTriggerToast={triggerToast}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'Media Manager' && (
          <MediaManagerPage />
        )}

        {activeTab === 'Hero Management' && (
          <HeroManagementPage 
            onTriggerToast={triggerToast}
            onHeroUpdated={fetchAllData}
          />
        )}

        {activeTab === 'Portfolio Metrics' && (
          <PortfolioMetricsPage
            metrics={portfolioMetrics}
            onAdd={handleAddPortfolioMetric}
            onUpdate={handleUpdatePortfolioMetric}
            onDelete={handleDeletePortfolioMetric}
            onBulkDelete={handleBulkDeletePortfolioMetrics}
            onBulkVisibility={handleBulkVisibilityPortfolioMetrics}
            onToggleVisibility={handleToggleVisibilityPortfolioMetric}
            onReorder={handleReorderPortfolioMetrics}
            onDuplicate={handleDuplicatePortfolioMetric}
            triggerToast={triggerToast}
          />
        )}

        {activeTab === 'Testimonials' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="testimonials"
              title="Testimonials"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <TestimonialsPage
              testimonials={testimonials}
              onAdd={handleAddTestimonial}
              onUpdate={handleUpdateTestimonial}
              onDelete={handleDeleteTestimonial}
              onToggleVisibility={handleToggleTestimonialVisibility}
              onReorder={handleReorderTestimonials}
            />
          </div>
        )}

        {activeTab === 'Articles & Blog' && (
          <ArticlesPage
            articles={articles}
            onAdd={handleAddArticle}
            onUpdate={handleUpdateArticle}
            onDelete={handleDeleteArticle}
            onToggleStatus={handleToggleArticleStatus}
            onReorder={handleReorderArticles}
          />
        )}

        {activeTab === 'Tech Stack' && (
          <TechStackPage 
            onTriggerToast={triggerToast}
            onTechStackUpdated={fetchAllData}
          />
        )}

        {activeTab === 'Profile' && (
          <ProfilePage 
            onTriggerToast={triggerToast}
            onProfileUpdated={(updated) => {
              setProfile(updated);
              setLastCloudSyncIso(updated?.updatedAt || new Date().toISOString());
              setLastCloudSyncLabel('Profile');
            }}
          />
        )}

        {activeTab === 'Section Headings' && (
          <SectionHeadingsPage
            profile={profile}
            onProfileUpdated={setProfile}
            onTriggerToast={triggerToast}
            onCloudSynced={(updatedAtIso, label) => {
              setCloudError(null);
              setLastCloudSyncIso(updatedAtIso);
              setLastCloudSyncLabel(label);
            }}
            onCloudError={(err) => setCloudError(err)}
          />
        )}

        {activeTab === 'Theme & Appearance' && (
          <ThemePage 
            theme={themeSettings} 
            onSave={handleSaveTheme} 
            onReset={handleResetTheme} 
          />
        )}

        {activeTab === 'Projects' && (
          <ProjectsPage 
            projects={projects}
            onAdd={handleAddProject}
            onUpdate={handleUpdateProject}
            onDelete={handleDeleteProject}
            onReorder={handleReorderProjects}
            onCleanDuplicates={() => handleCleanDuplicates('projects')}
            duplicateCount={cloudDuplicateCounts.projects}
          />
        )}

        {activeTab === 'Skills' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="skills"
              title="Skills & Technologies"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <SkillsPage 
              skills={skills}
              onAdd={handleAddSkill}
              onUpdate={handleUpdateSkill}
              onDelete={handleDeleteSkill}
              onReorder={handleReorderSkills}
            />
          </div>
        )}

        {activeTab === 'Tools & Technologies' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="tools"
              title="Tools & Ecosystem"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <ToolsPage
              tools={tools}
              onAdd={handleAddTool}
              onUpdate={handleUpdateTool}
              onDelete={handleDeleteTool}
              onToggleVisibility={handleToggleToolVisibility}
              onToggleFeatured={handleToggleToolFeatured}
              onReorder={handleReorderTools}
            />
          </div>
        )}

        {activeTab === 'Certifications & Achievements' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4">
              <AdminSectionLayoutBar
                sectionKey="certificates"
                title="Certifications"
                onSaved={(msg) => triggerToast(msg, 'success')}
                onError={(msg) => triggerToast(msg, 'error')}
                onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
                onCloudSynced={(updatedAtIso, label) => {
                  setCloudError(null);
                  setLastCloudSyncIso(updatedAtIso);
                  setLastCloudSyncLabel(label);
                }}
                onCloudError={(err) => setCloudError(err)}
              />
              <AdminSectionLayoutBar
                sectionKey="achievements"
                title="Achievements"
                accent="amber"
                onSaved={(msg) => triggerToast(msg, 'success')}
                onError={(msg) => triggerToast(msg, 'error')}
                onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
                onCloudSynced={(updatedAtIso, label) => {
                  setCloudError(null);
                  setLastCloudSyncIso(updatedAtIso);
                  setLastCloudSyncLabel(label);
                }}
                onCloudError={(err) => setCloudError(err)}
              />
            </div>
            <CertificationsAchievementsManagerPage
              certificates={certificates}
              achievements={achievements}
              onAddCertificate={handleAddCertificate}
              onUpdateCertificate={handleUpdateCertificate}
              onDeleteCertificate={handleDeleteCertificate}
              onReorderCertificates={handleReorderCertificates}
              onCleanDuplicateCertificates={() => handleCleanDuplicates('certificates')}
              duplicateCertificateCount={cloudDuplicateCounts.certificates}
              onAddAchievement={handleAddAchievement}
              onUpdateAchievement={handleUpdateAchievement}
              onDeleteAchievement={handleDeleteAchievement}
              onToggleAchievementVisibility={handleToggleAchievementVisibility}
              onToggleAchievementFeatured={handleToggleAchievementFeatured}
              onReorderAchievements={handleReorderAchievements}
              onCleanDuplicateAchievements={() => handleCleanDuplicates('achievements')}
              duplicateAchievementCount={cloudDuplicateCounts.achievements}
            />
          </div>
        )}

        {activeTab === 'Certificates' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="certificates"
              title="Certifications"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <CertificatesPage 
              certificates={certificates}
              onAdd={handleAddCertificate}
              onUpdate={handleUpdateCertificate}
              onDelete={handleDeleteCertificate}
              onReorder={handleReorderCertificates}
              onCleanDuplicates={() => handleCleanDuplicates('certificates')}
              duplicateCount={cloudDuplicateCounts.certificates}
            />
          </div>
        )}

        {activeTab === 'Achievements' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="achievements"
              title="Achievements"
              accent="amber"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <AchievementsPage 
              achievements={achievements}
              onAdd={handleAddAchievement}
              onUpdate={handleUpdateAchievement}
              onDelete={handleDeleteAchievement}
              onToggleVisibility={handleToggleAchievementVisibility}
              onToggleFeatured={handleToggleAchievementFeatured}
              onReorder={handleReorderAchievements}
              onCleanDuplicates={() => handleCleanDuplicates('achievements')}
              duplicateCount={cloudDuplicateCounts.achievements}
            />
          </div>
        )}

        {activeTab === 'Education & Experience' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="experienceEducation"
              title="Experience & Education"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <EducationExperienceManagerPage
              experiences={experiences}
              education={education}
              onAddExperience={handleAddExperience}
              onUpdateExperience={handleUpdateExperience}
              onDeleteExperience={handleDeleteExperience}
              onReorderExperiences={handleReorderExperiences}
              onCleanDuplicateExperiences={() => handleCleanDuplicates('experience')}
              duplicateExperienceCount={cloudDuplicateCounts.experience}
              onAddEducation={handleAddEducation}
              onUpdateEducation={handleUpdateEducation}
              onDeleteEducation={handleDeleteEducation}
              onReorderEducation={handleReorderEducation}
            />
          </div>
        )}

        {activeTab === 'Experience' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="experienceEducation"
              title="Experience & Education"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <ExperiencePage 
              experiences={experiences}
              onAdd={handleAddExperience}
              onUpdate={handleUpdateExperience}
              onDelete={handleDeleteExperience}
              onReorder={handleReorderExperiences}
              onCleanDuplicates={() => handleCleanDuplicates('experience')}
              duplicateCount={cloudDuplicateCounts.experience}
            />
          </div>
        )}

        {activeTab === 'Education' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="experienceEducation"
              title="Experience & Education"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <EducationPage 
              education={education}
              onAdd={handleAddEducation}
              onUpdate={handleUpdateEducation}
              onDelete={handleDeleteEducation}
              onReorder={handleReorderEducation}
            />
          </div>
        )}

        {activeTab === 'Analytics' && (
          <AnalyticsPage analytics={analytics} />
        )}

        {activeTab === 'Messages' && (
          <MessagesPage 
            messages={messages}
            onToggleRead={handleToggleReadMessage}
            onToggleStar={handleToggleStarMessage}
            onDelete={handleDeleteMessage}
          />
        )}

        {activeTab === 'Email & SMTP' && (
          <EmailSettingsPage triggerToast={triggerToast} />
        )}

        {activeTab === 'Backup Manager' && (
          <BackupPage triggerToast={triggerToast} />
        )}

        {activeTab === 'Role Matrix' && (
          <RoleManagementPage triggerToast={triggerToast} />
        )}

        {activeTab === 'System Health' && (
          <SystemHealthPage triggerToast={triggerToast} />
        )}

        {activeTab === 'SEO & PWA' && (
          <SEOManagerPage triggerToast={triggerToast} />
        )}

        {activeTab === 'Footer Management' && (
          <FooterManagementPage 
            footer={footer}
            onSaveFooter={handleSaveFooter}
            footerSocialLinks={footerSocialLinks}
            onAddSocialLink={handleAddFooterSocialLink}
            onUpdateSocialLink={handleUpdateFooterSocialLink}
            onDeleteSocialLink={handleDeleteFooterSocialLink}
            onToggleSocialLinkVisibility={handleToggleFooterSocialLinkVisibility}
            onReorderSocialLinks={handleReorderFooterSocialLinks}
            onTriggerToast={triggerToast}
          />
        )}

        {activeTab === 'Coding Profiles' && (
          <div className="space-y-5">
            <AdminSectionLayoutBar
              sectionKey="codingProfiles"
              title="Coding Profiles"
              onSaved={(msg) => triggerToast(msg, 'success')}
              onError={(msg) => triggerToast(msg, 'error')}
              onProfileUpdated={(updated) => setProfile((prev: any) => mergeProfileObjects(prev || {}, updated))}
              onCloudSynced={(updatedAtIso, label) => {
                setCloudError(null);
                setLastCloudSyncIso(updatedAtIso);
                setLastCloudSyncLabel(label);
              }}
              onCloudError={(err) => setCloudError(err)}
            />
            <CodingProfilesPage
              profiles={codingProfiles}
              onAdd={handleAddCodingProfile}
              onUpdate={handleUpdateCodingProfile}
              onDelete={handleDeleteCodingProfile}
              onToggleVisibility={handleToggleCodingProfileVisibility}
              onReorder={handleReorderCodingProfiles}
              onRefresh={fetchAllData}
            />
          </div>
        )}

        {activeTab === 'Social Links' && (
          <SocialLinksPage
            socialLinks={socialLinks}
            onAdd={handleAddSocialLink}
            onUpdate={handleUpdateSocialLink}
            onDelete={handleDeleteSocialLink}
            onToggleVisibility={handleToggleSocialLinkVisibility}
            onReorder={handleReorderSocialLinks}
          />
        )}

        {activeTab === 'Resumes' && (
          <ResumePage 
            onTriggerToast={triggerToast}
            onResumeUpdated={fetchAllData}
            onCloudSynced={(updatedAtIso, label) => {
              setCloudError(null);
              setLastCloudSyncIso(updatedAtIso);
              setLastCloudSyncLabel(label);
            }}
            onCloudError={(err) => setCloudError(err)}
          />
        )}

        {activeTab === 'Settings' && (
          <SettingsPage 
            settings={settings || initialSettings}
            onSave={handleSaveSettings}
            triggerToast={triggerToast}
          />
        )}

        {activeTab === 'Security Settings' && (
          <SecuritySettingsPage />
        )}

        {activeTab === 'Activity History' && (
          <ActivityHistoryPage />
        )}
        </PageTransitionWrapper>
        </div>
      </section>
      </div>

      {/* Global Toast render */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

      {/* Logout Confirmation Dialog */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="bg-slate-900/95 border border-white/[0.08] shadow-2xl shadow-rose-500/5 rounded-2xl p-6 max-w-sm w-full relative z-10 backdrop-blur-xl text-center overflow-hidden"
            >
              {/* Decorative accent */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500/50 via-emerald-500/50 to-rose-500/50" />
              
              <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4 text-rose-400">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono mb-2">Confirm Termination</h3>
              <p className="text-xs text-slate-400 mb-6">
                Are you sure you want to logout?
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="min-h-[44px] flex-1 py-2.5 rounded-xl border border-white/[0.06] hover:bg-white/[0.02] text-xs font-mono text-slate-400 hover:text-slate-200 transition-all cursor-pointer font-bold uppercase flex items-center justify-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutConfirm(false);
                    if (onLogout) {
                      onLogout();
                    } else {
                      clearAdminSession();
                      window.location.href = '/';
                    }
                  }}
                  className="min-h-[44px] flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white text-xs font-mono font-bold uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-rose-500/10 hover:scale-[1.01] flex items-center justify-center"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Live Preview Modal */}
      <LivePreviewModal 
        isOpen={showLivePreview} 
        onClose={() => setShowLivePreview(false)} 
      />

      {/* Interactive Welcome Overlay Replay Preview */}
      <WelcomeOverlay
        key={welcomeReplayKey}
        visible={showWelcomeReplay}
        title={settings?.welcomeTitle || initialSettings.welcomeTitle || 'Welcome to the world of Chandru'}
        subtitle={settings?.welcomeSubtitle ?? initialSettings.welcomeSubtitle ?? ''}
        durationMs={settings?.welcomeDurationMs ?? initialSettings.welcomeDurationMs ?? 1000}
        isPreview={true}
        onDismiss={() => setShowWelcomeReplay(false)}
        onNavigateSection={() => setShowWelcomeReplay(false)}
      />

      {/* Enterprise AI Assistant Copilot Modal */}
      <AIAssistantModal
        isOpen={showAIAssistant}
        onClose={() => setShowAIAssistant(false)}
        onApplyText={(text) => {
          navigator.clipboard.writeText(text);
          triggerToast('AI generated text copied to clipboard!', 'success');
        }}
      />

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={showGlobalSearch}
        onClose={() => setShowGlobalSearch(false)}
        onNavigateTab={(tab) => setActiveTab(tab)}
        allData={{
          projects,
          skills,
          certificates,
          experiences,
          education,
          messages
        }}
      />

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={showNotificationsDrawer}
        onClose={() => setShowNotificationsDrawer(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkNotificationsRead}
        onClearAll={handleClearNotifications}
        onNavigateTab={(tab) => setActiveTab(tab)}
      />
    </div>
  );
}
