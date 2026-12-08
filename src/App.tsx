import React, { useState, useEffect } from 'react';
import { Code2, Home, LogOut } from 'lucide-react';
import PortfolioFrontend from './components/PortfolioFrontend';
import PublicPreviewWrapper from './components/PublicPreviewWrapper';
import { TopScrollProgressBar } from './components/TopScrollProgressBar';
import { AdminDashboardSkeleton, AdminLoginSkeleton } from './components/SkeletonUI';

const AdminDashboard = React.lazy(() => import('./components/AdminDashboard'));
const AdminLogin = React.lazy(() => import('./components/AdminLogin'));
const RecruiterDemoGate = React.lazy(() => import('./components/RecruiterDemoGate'));

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [showDemoGate, setShowDemoGate] = useState(false);
  const isFirstCheck = React.useRef(true);

  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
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

  // Session validation, token refresh & automatic logout on expiration
  useEffect(() => {
    let isCancelled = false;

    const isAdminRoute = currentPath.startsWith('/admin');
    if (!isAdminRoute) {
      const isDemo = sessionStorage.getItem('is_demo_session') === 'true';
      const hasToken = !!(localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token'));
      setIsAuthenticated(isDemo || hasToken);
      return;
    }

    const checkAuth = async () => {
      let configAlwaysRequire = false;
      try {
        const configRes = await fetch('/api/auth/login-config');
        if (configRes.ok) {
          const configData = await configRes.json();
          configAlwaysRequire = !!configData.alwaysRequireLogin;
        }
      } catch {
        // default false
      }

      if (isFirstCheck.current) {
        isFirstCheck.current = false;
        if (configAlwaysRequire) {
          localStorage.removeItem('admin_token');
          localStorage.removeItem('alex_dev_jwt_token');
          localStorage.removeItem('admin_refresh_token');
          localStorage.removeItem('admin_remember');
          sessionStorage.removeItem('admin_token');
          sessionStorage.removeItem('alex_dev_jwt_token');
          sessionStorage.removeItem('admin_refresh_token');
          sessionStorage.removeItem('is_fresh_login');
          if (!isCancelled) setIsAuthenticated(false);
          return;
        }
      }

      const isDemo = sessionStorage.getItem('is_demo_session') === 'true';
      if (isDemo) {
        if (!isCancelled) setIsAuthenticated(true);
        return;
      }

      const token = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');
      if (!token) {
        if (!isCancelled) setIsAuthenticated(false);
        return;
      }

      try {
        const response = await fetch('/api/auth/verify', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.valid && (data.user?.role === 'ROLE_ADMIN' || data.user?.isDemo)) {
            if (!isCancelled) setIsAuthenticated(true);
            return;
          }
        }

        const refreshToken = localStorage.getItem('admin_refresh_token') || sessionStorage.getItem('admin_refresh_token');
        if (refreshToken && !configAlwaysRequire) {
          const refreshResponse = await fetch('/api/auth/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          });
          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();
            const isLocal = !!localStorage.getItem('admin_token');
            const storage = isLocal ? localStorage : sessionStorage;
            storage.setItem('admin_token', refreshData.token);
            storage.setItem('alex_dev_jwt_token', refreshData.token);
            if (refreshData.refreshToken) {
              storage.setItem('admin_refresh_token', refreshData.refreshToken);
            }
            if (!isCancelled) setIsAuthenticated(true);
            return;
          }
        }

        localStorage.removeItem('admin_token');
        localStorage.removeItem('alex_dev_jwt_token');
        localStorage.removeItem('admin_refresh_token');
        sessionStorage.removeItem('admin_token');
        sessionStorage.removeItem('alex_dev_jwt_token');
        sessionStorage.removeItem('admin_refresh_token');
        sessionStorage.removeItem('is_fresh_login');
        if (!isCancelled) setIsAuthenticated(false);
      } catch {
        if (!isCancelled) setIsAuthenticated(false);
      }
    };

    checkAuth();
    const interval = setInterval(checkAuth, 60000);
    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [currentPath]);

  const handleLogout = async () => {
    try {
      const refreshToken = localStorage.getItem('admin_refresh_token');
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Ignore network errors on logout
    }

    localStorage.clear();
    sessionStorage.clear();
    document.cookie.split(';').forEach((c) => {
      document.cookie = c
        .replace(/^ +/, '')
        .replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/');
    });

    setIsAuthenticated(false);
    navigate('/');
  };

  const handleEnterCMS = () => {
    setShowDemoGate(true);
  };

  const handleConfirmDemoEntry = () => {
    const token = 'demo_guest_token_' + Date.now();
    sessionStorage.setItem('admin_token', token);
    localStorage.setItem('admin_token', token);
    sessionStorage.setItem('alex_dev_jwt_token', token);
    localStorage.setItem('alex_dev_jwt_token', token);
    const demoUser = JSON.stringify({
      id: 999,
      name: 'Recruiter Guest',
      email: 'recruiter@tour.dev',
      role: 'ROLE_GUEST',
      username: 'recruiter',
      isDemo: true,
    });
    sessionStorage.setItem('admin_user', demoUser);
    localStorage.setItem('admin_user', demoUser);
    sessionStorage.setItem('is_demo_session', 'true');
    localStorage.setItem('is_demo_session', 'true');
    sessionStorage.setItem('is_recruiter_tour', 'true');
    sessionStorage.setItem('is_fresh_login', 'true');
    sessionStorage.removeItem('dashboard_welcomed');
    setShowDemoGate(false);
    setIsAuthenticated(true);
    navigate('/admin/dashboard');
  };

  const handleAdminLoginRedirect = () => {
    setShowDemoGate(false);
    navigate('/admin/login');
  };

  const handleLoginSuccess = () => {
    sessionStorage.removeItem('is_demo_session');
    localStorage.removeItem('is_demo_session');
    sessionStorage.setItem('is_fresh_login', 'true');
    setIsAuthenticated(true);
    navigate('/admin/dashboard');
  };

  const isDirectAdminLogin = currentPath === '/admin' || currentPath === '/admin/login';
  const isCurrentPathAdmin =
    currentPath === '/admin/dashboard' || (currentPath.startsWith('/admin') && !isDirectAdminLogin);

  if (isDirectAdminLogin) {
    const hasMasterToken =
      (localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token')) &&
      sessionStorage.getItem('is_demo_session') !== 'true';
    if (hasMasterToken && isAuthenticated) {
      navigate('/admin/dashboard');
    } else {
      return (
        <React.Suspense fallback={<AdminLoginSkeleton />}>
          <AdminLogin
            onLoginSuccess={handleLoginSuccess}
            onBackToPortfolio={() => navigate('/')}
          />
        </React.Suspense>
      );
    }
  }

  if (isCurrentPathAdmin) {
    if (isAuthenticated === null) {
      return <AdminDashboardSkeleton />;
    }

    if (!isAuthenticated) {
      return (
        <React.Suspense fallback={<AdminLoginSkeleton />}>
          <AdminLogin
            onLoginSuccess={handleLoginSuccess}
            onBackToPortfolio={() => navigate('/')}
          />
        </React.Suspense>
      );
    }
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
              onAdminLogin={handleAdminLoginRedirect}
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
