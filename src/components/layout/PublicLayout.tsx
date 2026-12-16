import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const { theme, toggleTheme } = useThemeStore();
  const location = useLocation();

  const isActive = (path: string) =>
    location.pathname === path
      ? 'text-[#102B3F] dark:text-white font-semibold'
      : 'text-slate-600 dark:text-slate-300 hover:text-[#102B3F] dark:hover:text-white';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] dark:bg-[#0B1620] text-[#253746] dark:text-[#E6EEF4]">
      {/* Strict 1-row, 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0E1D2B]/95 backdrop-blur border-b border-slate-200/80 dark:border-[#1E3548]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-extrabold tracking-tight text-[#102B3F] dark:text-white whitespace-nowrap shrink-0"
          >
            PILLION
          </Link>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm">
            <Link to="/find-rides" className={`transition-colors whitespace-nowrap shrink-0 ${isActive('/find-rides')}`}>
              Find Rides
            </Link>
            <Link to="/publish-ride" className={`transition-colors whitespace-nowrap shrink-0 ${isActive('/publish-ride')}`}>
              Publish Ride
            </Link>
            <Link to="/about" className={`transition-colors whitespace-nowrap shrink-0 ${isActive('/about')}`}>
              About
            </Link>
            {user ? (
              <Link to="/dashboard" className={`transition-colors whitespace-nowrap shrink-0 ${isActive('/dashboard')}`}>
                Dashboard
              </Link>
            ) : (
              <Link to="/login" className={`transition-colors whitespace-nowrap shrink-0 ${isActive('/login')}`}>
                Sign In
              </Link>
            )}
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu button on small viewports only) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] dark:hover:bg-[#149385] transition-colors whitespace-nowrap shrink-0"
              >
                Open Workspace
              </Link>
            ) : (
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] dark:hover:bg-[#149385] transition-colors whitespace-nowrap shrink-0"
              >
                Join PILLION
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg text-[#102B3F] dark:text-white hover:bg-slate-100 dark:hover:bg-[#132636]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-100 dark:border-[#1E3548] bg-white dark:bg-[#0E1D2B] px-4 py-3 flex flex-col gap-1"
          >
            <Link
              to="/find-rides"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
            >
              Find Rides
            </Link>
            <Link
              to="/publish-ride"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
            >
              Publish Ride
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
            >
              About
            </Link>
            <Link
              to={user ? '/dashboard' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
            >
              {user ? 'Dashboard' : 'Sign In'}
            </Link>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Quiet Footer with site links and theme switcher */}
      <footer className="bg-white dark:bg-[#0E1D2B] border-t border-slate-200 dark:border-[#1E3548]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="font-display text-lg font-extrabold tracking-tight text-[#102B3F] dark:text-white">
                PILLION
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Ride Together. Go Anywhere.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
              <Link to="/find-rides" className="hover:text-[#102B3F] dark:hover:text-white transition-colors">
                Find Rides
              </Link>
              <Link to="/publish-ride" className="hover:text-[#102B3F] dark:hover:text-white transition-colors">
                Publish a Ride
              </Link>
              <Link to="/about" className="hover:text-[#102B3F] dark:hover:text-white transition-colors">
                About PILLION
              </Link>
              <Link to="/login" className="hover:text-[#102B3F] dark:hover:text-white transition-colors">
                Sign In
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1E3548] text-xs font-medium text-[#102B3F] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#132636] transition-colors whitespace-nowrap cursor-pointer"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dark Mode</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#F4B942]" aria-hidden="true" />
                    <span>Light Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-[#1E3548] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <p>© {new Date().getFullYear()} PILLION Mobility. All rights reserved.</p>
            <p>Built for shared highway journeys and trusted road companions.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
