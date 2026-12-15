import React, { useState, useEffect } from 'react';
import { Code2, Home, LogOut, Loader2 } from 'lucide-react';
import { browserLocalPersistence, onAuthStateChanged, setPersistence } from 'firebase/auth';
import PortfolioFrontend from './components/PortfolioFrontend';
import PublicPreviewWrapper from './components/PublicPreviewWrapper';
import { TopScrollProgressBar } from './components/TopScrollProgressBar';
import { AdminDashboardSkeleton, AdminLoginSkeleton } from './components/SkeletonUI';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { auth } from './firebase';
import { isFirebaseAdminUser } from './services/firestoreProfileSync';
import {
  clearAdminSession,
  readAdminSession,
  saveAdminSession,
} from './utils/adminAuthSession';

const AdminDashboard = lazyWithRetry(() => import('./components/AdminDashboard'));
const AdminLogin = lazyWithRetry(() => import('./components/AdminLogin'));
const RecruiterDemoGate = lazyWithRetry(() => import('./components/RecruiterDemoGate'));

function hasLocalAdminSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (
      sessionStorage.getItem('is_demo_session') === 'true' ||
      localStorage.getItem('is_demo_session') === 'true'
    ) {
      return true;
    }
    return Boolean(readAdminSession());
  } catch {
    return false;
  }
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => hasLocalAdminSession());
  const [authLoading, setAuthLoading] = useState<boolean>(() => {
    const path = window.location.pathname;
    return path.startsWith('/admin') && !hasLocalAdminSession();
  });
  const [showDemoGate, setShowDemoGate] = useState(false);

  const navigate = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setCurrentPath(path);
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Ensure Firebase Auth uses browserLocalPersistence and restore Admin session cleanly
  // without ever auto-logging out on transient API/Firestore errors or page saves.
  useEffect(() => {
    let isCancelled = false;

    setPersistence(auth, browserLocalPersistence).catch(() => {});

    // Synchronously honor persisted localStorage session immediately
    if (hasLocalAdminSession()) {
      setIsAuthenticated(true);
      setAuthLoading(false);
    }

    const fallbackTimer = setTimeout(() => {
      if (!isCancelled) {
        setAuthLoading(false);
      }
    }, 1800);

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (isCancelled) return;
      clearTimeout(fallbackTimer);

      if (isFirebaseAdminUser(firebaseUser)) {
        // Persist local admin session cleanly when Firebase restores the admin user
        if (!readAdminSession()) {
          saveAdminSession({
            token: 'master_admin_session_' + Date.now(),
            user: {
              id: 1,
              name: firebaseUser?.displayName || 'Chandru Mohan',
              username: 'chandru',
              email: firebaseUser?.email || 'chandrumohan550@gmail.com',
              role: 'ROLE_ADMIN',
              isDemo: false,
            },
          });
        }
        setIsAuthenticated(true);
      } else {
        // Preserve persisted ID/Password admin_auth_session across refreshes & actions
        setIsAuthenticated(hasLocalAdminSession());
      }

      setAuthLoading(false);
    });

    return () => {
      isCancelled = true;
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  // Keep /admin and /admin/login redirected cleanly to /admin/dashboard when already authenticated
  const isDirectAdminLogin = currentPath === '/admin' || currentPath === '/admin/login';
  const isCurrentPathAdmin =
    currentPath === '/admin/dashboard' || (currentPath.startsWith('/admin') && !isDirectAdminLogin);

  useEffect(() => {
    if (!authLoading && isDirectAdminLogin && isAuthenticated) {
      const session = readAdminSession();
      const isMaster = Boolean(session && !session.user?.isDemo);
      if (isMaster) {
        navigate('/admin/dashboard');
      }
    }
  }, [authLoading, isDirectAdminLogin, isAuthenticated]);

  const handleLogout = async () => {
    try {
      const session = readAdminSession();
      const refreshToken = session?.refreshToken || localStorage.getItem('admin_refresh_token');
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Ignore network errors on explicit logout
    }

    clearAdminSession();
    setIsAuthenticated(false);
    navigate('/');
  };

  const handleEnterCMS = () => {
    setShowDemoGate(true);
  };

  const handleConfirmDemoEntry = () => {
    const token = 'demo_guest_token_' + Date.now();
    saveAdminSession({
      token,
      user: {
        id: 999,
        name: 'Recruiter Guest',
        email: 'recruiter@tour.dev',
        role: 'ROLE_GUEST',
        username: 'recruiter',
        isDemo: true,
      },
    });
    sessionStorage.setItem('is_recruiter_tour', 'true');
    sessionStorage.setItem('is_fresh_login', 'true');
    sessionStorage.removeItem('dashboard_welcomed');
    setShowDemoGate(false);
    setAuthLoading(false);
    setIsAuthenticated(true);
    navigate('/admin/dashboard');
  };

  const handleLoginSuccess = (token?: string, refreshToken?: string, user?: any) => {
    if (token) {
      saveAdminSession({
        token,
        refreshToken: refreshToken || '',
        user: user || {
          id: 1,
          name: 'Chandru Mohan',
          username: 'chandru',
          email: 'chandrumohan550@gmail.com',
          role: 'ROLE_ADMIN',
          isDemo: false,
        },
      });
    }
    sessionStorage.removeItem('is_demo_session');
    localStorage.removeItem('is_demo_session');
    sessionStorage.setItem('is_fresh_login', 'true');
    setAuthLoading(false);
    setIsAuthenticated(true);
    navigate('/admin/dashboard');
  };

  // Show a clean "Verifying admin session..." spinner while Firebase Auth / localStorage restores session
  if ((isDirectAdminLogin || isCurrentPathAdmin) && authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="flex flex-col items-center gap-3.5 px-8 py-7 rounded-2xl bg-slate-900/80 border border-white/[0.08] shadow-2xl">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
          <p className="text-sm font-semibold text-slate-100 tracking-tight">
            Verifying admin session...
          </p>
          <p className="text-xs text-slate-400">
            Restoring your secure Admin workspace
          </p>
        </div>
      </div>
    );
  }

  if (isDirectAdminLogin) {
    return (
      <React.Suspense fallback={<AdminLoginSkeleton />}>
        <AdminLogin
          onLoginSuccess={handleLoginSuccess}
          onBackToPortfolio={() => navigate('/')}
        />
      </React.Suspense>
    );
  }

  if (isCurrentPathAdmin && !isAuthenticated) {
    return (
      <React.Suspense fallback={<AdminLoginSkeleton />}>
        <AdminLogin
          onLoginSuccess={handleLoginSuccess}
          onBackToPortfolio={() => navigate('/')}
        />
      </React.Suspense>
    );
  }

  if (!isCurrentPathAdmin) {
    return (
      <>
        <TopScrollProgressBar />
        <PublicPreviewWrapper>
          <PortfolioFrontend onEnterCMS={handleEnterCMS} />
        </PublicPreviewWrapper>
        {showDemoGate && (
          <React.Suspense fallback={null}>
            <RecruiterDemoGate
              isOpen={showDemoGate}
              onClose={() => setShowDemoGate(false)}
              onEnterDemo={handleConfirmDemoEntry}
            />
          </React.Suspense>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 font-sans flex flex-col antialiased">
      {/* Clean Full-Width Admin Header */}
      <header className="border-b border-white/[0.08] bg-[#040917]/95 backdrop-blur-md sticky top-0 z-50">
        <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <Code2 className="w-4.5 h-4.5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                Chandru Mohan · Portfolio Admin
              </h1>
              <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                Manage every section, animation layout, image, and order on your live portfolio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              id="btn-return-live-view"
              className="min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5" />
              <span>View Live Website</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[38px] px-3 py-2 rounded-xl text-xs font-medium bg-slate-900 hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/35 text-slate-300 hover:text-rose-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Width Responsive Admin Workspace */}
      <main className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-5 lg:px-6 py-4">
        <React.Suspense fallback={<AdminDashboardSkeleton />}>
          <AdminDashboard onLogout={handleLogout} />
        </React.Suspense>
      </main>
    </div>
  );
}
