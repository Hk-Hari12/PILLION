import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarCheck,
  Car,
  ClipboardList,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Search,
  ShieldCheck,
  Star,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { ApiResponse, UserDTO } from '../../shared/types';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useToastStore } from '../../store/toastStore';
import { Avatar } from '../ui/Avatar';

interface AppLayoutProps {
  title: string;
  subtitle?: string;
  primaryAction?: { label: string; to: string };
  children: ReactNode;
}

export function AppLayout({ title, subtitle, primaryAction, children }: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, unreadNotifications, setUser, setUnreadNotifications, clearSession } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const pushToast = useToastStore((s) => s.push);

  const { data: sessionSnapshot } = useQuery({
    queryKey: ['auth-me'],
    enabled: Boolean(user),
    refetchInterval: 30_000,
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ user: UserDTO; unreadNotifications: number }>>('/auth/me');
      return res.data.data;
    },
  });

  useEffect(() => {
    if (sessionSnapshot) {
      setUser(sessionSnapshot.user);
      setUnreadNotifications(sessionSnapshot.unreadNotifications);
    }
  }, [sessionSnapshot, setUser, setUnreadNotifications]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout').catch(() => {});
    } finally {
      clearSession();
      pushToast('info', 'Signed out', 'You have been signed out of PILLION.');
      navigate('/');
    }
  };

  const navSections = [
    {
      label: 'Travel',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/find-rides', label: 'Find Rides', icon: Search },
        { to: '/my-bookings', label: 'My Bookings', icon: CalendarCheck },
      ],
    },
    {
      label: 'Driving',
      items: [
        { to: '/publish-ride', label: 'Publish Ride', icon: PlusCircle },
        { to: '/my-rides', label: 'My Rides', icon: Compass },
        { to: '/booking-requests', label: 'Booking Requests', icon: ClipboardList },
        { to: '/vehicles', label: 'My Vehicles', icon: Car },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
        { to: '/reviews', label: 'Reviews & Ratings', icon: Star },
        { to: '/profile', label: 'Profile', icon: User },
      ],
    },
    ...(user?.role === 'ADMIN'
      ? [
          {
            label: 'Administration',
            items: [
              { to: '/admin', label: 'Admin Overview', icon: ShieldCheck },
              { to: '/admin/users', label: 'User Management', icon: Users },
              { to: '/admin/rides', label: 'Ride Management', icon: Compass },
              { to: '/admin/bookings', label: 'Booking Oversight', icon: ClipboardList },
            ],
          },
        ]
      : []),
  ];

  const isActive = (path: string) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0E1D2B] border-r border-slate-200 dark:border-[#1E3548]">
      {/* Brand header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-100 dark:border-[#1E3548]">
        <Link
          to="/"
          className="font-display text-xl font-extrabold tracking-tight text-[#102B3F] dark:text-white whitespace-nowrap"
        >
          PILLION

        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132636]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navSections.map((section) => (
          <div key={section.label}>
            <p className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.to);
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#102B3F] text-white dark:bg-[#18A999] dark:text-[#0B1620]'
                          : 'text-[#253746] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#132636]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3 min-w-0 truncate">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {'badge' in item && item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`font-mono tabular-nums text-xs font-semibold ${
                            active ? 'text-[#F4B942] dark:text-[#0B1620]' : 'text-[#18A999]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom user account & theme controls */}
      <div className="p-4 border-t border-slate-100 dark:border-[#1E3548] space-y-3">
        {user && (
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#132636] transition-colors"
          >
            <Avatar name={user.fullName} src={user.profilePicture} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white truncate">
                {user.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.role}</p>
            </div>
          </Link>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#1E3548] text-[#253746] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#132636] transition-colors whitespace-nowrap"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-[#F4B942]" aria-hidden="true" />
                <span>Light</span>
              </>
            )}
          </button>

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#1E3548] text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] dark:bg-[#0B1620] text-[#253746] dark:text-[#E6EEF4]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close overlay"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/40 backdrop-blur-[1px]"
          />
        </div>
      )}

      {/* Main workspace viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#0E1D2B]/95 backdrop-blur border-b border-slate-200/80 dark:border-[#1E3548] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#102B3F] dark:text-white hover:bg-slate-100 dark:hover:bg-[#132636]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-[#102B3F] dark:text-white truncate leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {primaryAction ? (
              <Link
                to={primaryAction.to}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] dark:hover:bg-[#149385] transition-colors whitespace-nowrap shrink-0"
              >
                {primaryAction.label}
              </Link>
            ) : (
              <Link
                to="/publish-ride"
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] dark:hover:bg-[#149385] transition-colors whitespace-nowrap shrink-0"
              >
                Publish Ride
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
