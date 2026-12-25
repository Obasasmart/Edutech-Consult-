import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { RouteState } from '../types/content';

interface HeaderProps {
  route: RouteState;
  onNavigate: (next: RouteState) => void;
}

const PRIMARY_NAV: { label: string; page: RouteState['page'] }[] = [
  { label: 'Admissions', page: 'admissions' },
  { label: 'Scholarships', page: 'scholarships' },
  { label: 'Results', page: 'results' },
  { label: 'Universities', page: 'universities' },
  { label: 'Resources', page: 'resources' },
];

const MORE_NAV: { label: string; page: RouteState['page'] }[] = [
  { label: 'About Us', page: 'about' },
  { label: 'Contact Us', page: 'contact' },
  { label: 'Admin Dashboard', page: 'admin' },
];

const MOBILE_ALL_NAV: { label: string; page: RouteState['page'] }[] = [
  { label: 'Home', page: 'home' },
  { label: 'Admission Updates', page: 'admissions' },
  { label: 'Scholarships', page: 'scholarships' },
  { label: 'WAEC/NECO/JAMB Results', page: 'results' },
  { label: 'Universities', page: 'universities' },
  { label: 'Study Resources', page: 'resources' },
  { label: 'Consultation', page: 'consultation' },
  { label: 'About Us', page: 'about' },
  { label: 'Contact Us', page: 'contact' },
  { label: 'Admin Dashboard', page: 'admin' },
];

export function Header({ route, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, []);

  const navigate = (page: RouteState['page']) => {
    setMobileOpen(false);
    setMoreOpen(false);
    onNavigate({ page });
  };

  const isMoreActive = route.page === 'about' || route.page === 'contact' || route.page === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="shrink-0 whitespace-nowrap font-serif text-xl font-bold tracking-tight text-navy-900 transition-colors hover:text-navy-700"
        >
          Edutech Consult
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
          {PRIMARY_NAV.map((item) => {
            const active = route.page === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => navigate(item.page)}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'border-gold-600 text-navy-900'
                    : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-navy-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`flex shrink-0 items-center gap-1 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors duration-150 ${
                isMoreActive
                  ? 'border-gold-600 text-navy-900'
                  : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-navy-900'
              }`}
            >
              More
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-3 w-48 border border-slate-200 bg-white py-1.5 shadow-lg"
              >
                {MORE_NAV.map((item) => (
                  <button
                    key={item.page}
                    role="menuitem"
                    type="button"
                    onClick={() => navigate(item.page)}
                    className={`block w-full px-4 py-2 text-left text-sm transition-colors ${
                      route.page === item.page
                        ? 'bg-navy-50 font-semibold text-navy-900'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-navy-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Single primary action on desktop + mobile toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('consultation')}
            className="hidden shrink-0 whitespace-nowrap bg-navy-900 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-navy-800 lg:inline-flex"
          >
            Book Consultation
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center text-navy-900 transition-colors hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 pb-6 pt-2 shadow-lg lg:hidden"
        >
          <ul className="divide-y divide-slate-100">
            {MOBILE_ALL_NAV.map((item) => {
              const active = route.page === item.page;
              return (
                <li key={item.page}>
                  <button
                    type="button"
                    onClick={() => navigate(item.page)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center justify-between py-2.5 text-left text-base transition-colors ${
                      active ? 'font-semibold text-navy-900' : 'text-slate-700 hover:text-navy-900'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span className="h-1.5 w-1.5 bg-gold-600" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 pt-2">
            <button
              type="button"
              onClick={() => navigate('consultation')}
              className="flex min-h-[44px] w-full items-center justify-center bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
            >
              Book Consultation
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
