import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderGit2,
  GitCompare,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Map,
  Menu,
  MessageSquare,
  Mic,
  Search,
  Settings,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useCareerBridge } from '../../app/CareerBridgeContext';
import { cn } from '../../utils/cn';
import { CareerBridgeLogo } from './CareerBridgeLogo';
import { CommandPalette } from './CommandPalette';
import { CoachDrawer } from '../coach/CoachDrawer';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { ToastRegion } from '../ui/primitives';

const SIDEBAR_GROUPS = [
  {
    label: 'Intelligence',
    items: [
      { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/app/analysis', label: 'Skill-Gap Analysis', icon: Target },
      { to: '/app/skill-twin', label: 'Skill Twin', icon: Activity },
    ],
  },
  {
    label: 'Explore',
    items: [
      { to: '/app/careers', label: 'Career Explorer', icon: Compass },
      { to: '/app/career-compare', label: 'Career Compare', icon: GitCompare },
      { to: '/app/job-match', label: 'Job Match', icon: Briefcase },
    ],
  },
  {
    label: 'Growth',
    items: [
      { to: '/app/roadmap', label: 'Roadmap', icon: Map },
      { to: '/app/resources', label: 'Resources', icon: BookOpen },
      { to: '/app/assessments', label: 'Assessments', icon: Award },
      { to: '/app/projects', label: 'Projects', icon: FolderGit2 },
    ],
  },
  {
    label: 'Readiness',
    items: [
      { to: '/app/interview', label: 'Interview Prep', icon: Mic },
      { to: '/app/portfolio', label: 'Portfolio', icon: Award },
      { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/app/profile', label: 'Profile', icon: User },
      { to: '/app/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MOBILE_TABS = [
  { to: '/app/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/app/analysis', label: 'Gaps', icon: Target },
  { to: '/app/roadmap', label: 'Plan', icon: Map },
  { to: '/app/job-match', label: 'Match', icon: Briefcase },
  { to: '/app/profile', label: 'Profile', icon: User },
];

const ROUTE_TITLES: Record<string, string> = {
  '/app/dashboard': 'Dashboard',
  '/app/onboarding': 'Onboarding',
  '/app/profile': 'Profile',
  '/app/careers': 'Career Explorer',
  '/app/career-compare': 'Career Compare',
  '/app/analysis': 'Skill-Gap Analysis',
  '/app/skill-twin': 'Skill Twin',
  '/app/roadmap': 'Learning Roadmap',
  '/app/resources': 'Resources',
  '/app/assessments': 'Skill Assessments',
  '/app/projects': 'Smart Projects',
  '/app/interview': 'Interview Simulator',
  '/app/job-match': 'Job Match Analyser',
  '/app/portfolio': 'Evidence Portfolio',
  '/app/analytics': 'Progress & Analytics',
  '/app/settings': 'Settings & Privacy',
};

export const AppShell: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { user, logout, resendVerificationEmail, refreshUser } = useAuth();
  const { setCommandOpen, setCoachOpen, activeCareer, state, toasts, dismissToast, toast } = useCareerBridge();
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  const displayName = state.profile.fullName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'CB';
  const avatarUrl = state.profile.photoURL || user?.photoURL || '';
  const showVerifyBanner = Boolean(user && !user.emailVerified && !bannerDismissed);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast('Signed out of CareerBridge.', 'info');
    navigate('/login', { replace: true });
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      toast('Verification email sent. Check your inbox.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to send verification email.', 'error');
    }
  };

  const handleRefreshVerification = async () => {
    const ok = await refreshUser();
    toast(
      ok ? 'Email verified successfully!' : 'Still waiting for verification click in your email.',
      ok ? 'success' : 'info'
    );
  };

  const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary app navigation">
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-500">{group.label}</p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap',
                      collapsed && 'justify-center px-2',
                      isActive
                        ? 'bg-blue-500/15 text-white border border-blue-400/25'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#070B18] text-slate-100">
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:flex flex-col border-r hairline-divider bg-[#080D1C]/90 backdrop-blur-md sticky top-0 h-screen transition-[width] duration-200 shrink-0',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <div className={cn('h-16 px-4 border-b hairline-divider flex items-center', collapsed ? 'justify-center' : 'justify-between')}>
          <Link to="/" aria-label="CareerBridge home">
            <CareerBridgeLogo collapsed={collapsed} />
          </Link>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <SidebarNav />

        <div className="p-3 border-t hairline-divider">
          {collapsed ? (
            <button
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/app/profile"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/5 transition-colors"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-8 w-8 rounded-lg object-cover shrink-0 border border-slate-700"
                />
              ) : (
                <div className="h-8 w-8 rounded-lg bg-gradient-brand flex items-center justify-center text-xs font-semibold text-white shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate">{displayName}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {activeCareer.specialisationName
                    ? `${activeCareer.title} · ${activeCareer.specialisationName}`
                    : activeCareer.title}
                </p>
              </div>
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile slide-out drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-[272px] max-w-[85vw] h-full bg-[#0A1022] border-r border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 border-b hairline-divider flex items-center justify-between">
              <Link to="/" onClick={() => setMobileMenuOpen(false)}>
                <CareerBridgeLogo />
              </Link>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-8 border-b hairline-divider bg-[#070B18]/80 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-400 hidden sm:inline">CareerBridge</span>
            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
            <span className="text-sm font-semibold text-white truncate">{pageTitle}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCommandOpen(true)}
              aria-label="Open quick search"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 hover:border-slate-700 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden md:inline font-mono text-[10px] text-slate-500">⌘K</span>
            </button>

            <button
              onClick={() => setCoachOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/12 hover:bg-blue-500/20 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Career Coach</span>
            </button>

            {/* User Account Dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Open account menu"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 hover:border-slate-700 pl-1.5 pr-2.5 py-1 transition-colors cursor-pointer"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-7 w-7 rounded-lg object-cover border border-slate-700"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-lg bg-gradient-brand flex items-center justify-center text-[11px] font-semibold text-white">
                    {initials}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-medium text-slate-200 max-w-[110px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-700/70 bg-[#0D1429]/95 backdrop-blur-xl shadow-2xl shadow-black/50 p-2 z-50"
                >
                  <div className="px-3 py-2.5 border-b hairline-divider mb-1">
                    <p className="text-sm font-medium text-white truncate">{displayName}</p>
                    <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                    {user && !user.emailVerified && (
                      <Link
                        to="/verify-email"
                        onClick={() => setMenuOpen(false)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:text-amber-200"
                      >
                        <Mail className="h-3 w-3" />
                        Verify email address →
                      </Link>
                    )}
                  </div>

                  {[
                    { to: '/app/profile', label: 'Profile', icon: User },
                    { to: '/app/settings?tab=account', label: 'Account settings', icon: Settings },
                    { to: '/app/settings?tab=security', label: 'Change password', icon: KeyRound },
                    { to: '/app/settings?tab=notifications', label: 'Notification preferences', icon: Bell },
                    { to: '/app/settings?tab=privacy', label: 'Privacy settings', icon: Lock },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/6 transition-colors"
                      >
                        <Icon className="h-3.5 w-3.5 text-slate-400" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}

                  <div className="mt-1 pt-1 border-t hairline-divider">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {showVerifyBanner && (
          <div className="no-print border-b border-amber-500/25 bg-amber-500/10 px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-amber-300 shrink-0" />
              <span>Please verify your email address ({user?.email}) to secure your CareerBridge account.</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResendVerification}
                className="font-medium text-amber-200 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Resend link
              </button>
              <button
                type="button"
                onClick={handleRefreshVerification}
                className="font-medium text-cyan-200 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Refresh status
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss verification notice"
                className="p-0.5 text-amber-200/70 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#080D1C]/95 backdrop-blur-md border-t hairline-divider grid grid-cols-5"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-cyan-300' : 'text-slate-500 hover:text-slate-200'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <CommandPalette />
      <CoachDrawer />
      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
