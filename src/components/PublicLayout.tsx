import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { WeakSpotLogo } from './Logo';

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-white transition-colors duration-200">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md">
            <WeakSpotLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link
              to="/"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('how-it-works')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('features')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Features
            </button>
            <Link
              to="/about"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About Us
            </Link>
            {user ? (
              <Link
                to="/dashboard"
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Workspace' : 'Get Started'}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 py-4 space-y-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('how-it-works')}
              className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('features')}
              className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80"
            >
              Features
            </button>
            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80"
            >
              About Us
            </Link>
            <Link
              to={user ? '/dashboard' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80"
            >
              {user ? 'Dashboard' : 'Login'}
            </Link>
            <Link
              to={user ? '/dashboard' : '/register'}
              onClick={() => setMobileOpen(false)}
              className="block mt-2 text-center py-2.5 px-4 rounded-lg text-sm font-semibold bg-cyan-400 hover:bg-cyan-300 text-slate-950"
            >
              {user ? 'Open Workspace' : 'Get Started'}
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <WeakSpotLogo />
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
                Find the blind spot before the exam does. Built by Team NEXOA at Amity University Chhattisgarh to turn passive note rereading into calibrated recall.
              </p>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5" />
                    Switch to Light Theme
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    Switch to Dark Theme
                  </>
                )}
              </button>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Platform</h4>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link to="/about" className="hover:text-cyan-500 transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleSectionLink('features')}
                    className="hover:text-cyan-500 transition-colors cursor-pointer"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <Link to="/register" className="hover:text-cyan-500 transition-colors">
                    Get Started
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Legal & Contact</h4>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link to="/privacy" className="hover:text-cyan-500 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-cyan-500 transition-colors">
                    Terms and Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/about#contact" className="hover:text-cyan-500 transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <p>© {new Date().getFullYear()} WeakSpot · Team NEXOA</p>
            <p>T Vamshi Sai & Farheen Akhtar · Amity University Chhattisgarh</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
