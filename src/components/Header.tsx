import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { RouteState } from '../types/content';
import { BRAND_LOGO_FULL, BRAND_LOGO_MARK } from '../utils/seo';

interface HeaderProps {
  route: RouteState;
  onNavigate: (next: RouteState) => void;
}

const PRIMARY_NAV: { label: string; page: RouteState['page']; href: string }[] = [
  { label: 'Admissions', page: 'admissions', href: '/admissions' },
  { label: 'Scholarships', page: 'scholarships', href: '/scholarships' },
  { label: 'Results', page: 'results', href: '/results' },
  { label: 'Universities', page: 'universities', href: '/universities' },
  { label: 'Resources', page: 'resources', href: '/resources' },
];

const MORE_NAV: { label: string; page: RouteState['page']; href: string }[] = [
  { label: 'About Us', page: 'about', href: '/about' },
  { label: 'Meet the Founder', page: 'founder', href: '/founder' },
  { label: 'Contact Us', page: 'contact', href: '/contact' },
  { label: 'Privacy Policy', page: 'privacy-policy', href: '/privacy-policy' },
  { label: 'Disclaimer', page: 'disclaimer', href: '/disclaimer' },
];

const MOBILE_ALL_NAV: { label: string; page: RouteState['page']; href: string }[] = [
  { label: 'Home', page: 'home', href: '/' },
  { label: 'Admission Updates', page: 'admissions', href: '/admissions' },
  { label: 'Scholarships', page: 'scholarships', href: '/scholarships' },
  { label: 'WAEC/NECO/JAMB Results', page: 'results', href: '/results' },
  { label: 'Universities', page: 'universities', href: '/universities' },
  { label: 'Study Resources', page: 'resources', href: '/resources' },
  { label: 'Consultation', page: 'consultation', href: '/consultation' },
  { label: 'About Us', page: 'about', href: '/about' },
  { label: 'Meet the Founder', page: 'founder', href: '/founder' },
  { label: 'Contact Us', page: 'contact', href: '/contact' },
  { label: 'Privacy Policy', page: 'privacy-policy', href: '/privacy-policy' },
  { label: 'Terms and Conditions', page: 'terms', href: '/terms' },
  { label: 'Disclaimer', page: 'disclaimer', href: '/disclaimer' },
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

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, page: RouteState['page']) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
  };

  const isMoreActive =
    route.page === 'about' ||
    route.page === 'founder' ||
    route.page === 'contact' ||
    route.page === 'privacy-policy' ||
    route.page === 'terms' ||
    route.page === 'disclaimer';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/98 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Official Edutech Consult Brand Logo */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, 'home')}
          aria-label="Edutech Consult Home"
          className="flex shrink-0 items-center transition-opacity duration-150 hover:opacity-90"
        >
          {/* Full horizontal logo on small-tablet & desktop */}
          <img
            src={BRAND_LOGO_FULL}
            alt="Edutech Consult — Empowering Students. Connecting Opportunities."
            className="hidden h-12 w-auto max-w-[200px] object-contain sm:block lg:h-[52px]"
          />
          {/* Compact square mark + crisp brand label on narrow mobile */}
          <span className="flex items-center gap-2 sm:hidden">
            <img
              src={BRAND_LOGO_MARK}
              alt="Edutech Consult emblem"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span className="whitespace-nowrap font-sans text-sm font-bold leading-none tracking-tight">
              <span className="text-navy-900">EDUTECH</span>{' '}
              <span className="text-brand-green">CONSULT</span>
            </span>
          </span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
          {PRIMARY_NAV.map((item) => {
            const active = route.page === item.page;
            return (
              <a
                key={item.page}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.page)}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'border-gold-500 text-navy-900'
                    : 'border-transparent text-slate-700 hover:border-brand-green/50 hover:text-navy-900'
                }`}
              >
                {item.label}
              </a>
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
                  ? 'border-gold-500 text-navy-900'
                  : 'border-transparent text-slate-700 hover:border-brand-green/50 hover:text-navy-900'
              }`}
            >
              More
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${moreOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="animate-dropdown-enter absolute right-0 mt-3 w-52 border border-slate-200 bg-white py-1.5 shadow-lg"
              >
                {MORE_NAV.map((item) => (
                  <a
                    key={item.page}
                    role="menuitem"
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.page)}
                    className={`block w-full px-4 py-2 text-left text-sm transition-colors ${
                      route.page === item.page
                        ? 'bg-navy-50 font-semibold text-navy-900'
                        : 'text-slate-700 hover:bg-navy-50/70 hover:text-navy-900'
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Single primary action on desktop + mobile toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <a
            href="/consultation"
            onClick={(e) => handleLinkClick(e, 'consultation')}
            className="hidden shrink-0 whitespace-nowrap bg-brand-green px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98] lg:inline-flex"
          >
            Book Consultation
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center text-navy-900 transition-colors hover:bg-navy-50 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="animate-dropdown-enter max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 pb-6 pt-2 shadow-lg lg:hidden"
        >
          <ul className="divide-y divide-slate-100">
            {MOBILE_ALL_NAV.map((item) => {
              const active = route.page === item.page;
              return (
                <li key={item.page}>
                  <a
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.page)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center justify-between py-2.5 text-left text-base transition-colors ${
                      active ? 'font-semibold text-navy-900' : 'text-slate-700 hover:text-navy-900'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span className="h-1.5 w-1.5 bg-gold-500" aria-hidden="true" />}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 pt-2">
            <a
              href="/consultation"
              onClick={(e) => handleLinkClick(e, 'consultation')}
              className="flex min-h-[44px] w-full items-center justify-center bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-green-dark active:scale-[0.98]"
            >
              Book Consultation
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}

