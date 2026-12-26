import { ExternalLink, MessageCircle } from 'lucide-react';
import { RouteState, SiteSettings } from '../types/content';
import {
  BRAND_LOGO_FULL,
  BRAND_TAGLINE,
  buildWhatsappLink,
  WHATSAPP_CHANNEL_URL,
  WHATSAPP_DISPLAY_NUMBER,
} from '../utils/seo';

interface FooterProps {
  onNavigate: (next: RouteState) => void;
  siteSettings?: SiteSettings;
  onOpenCookiePreferences?: () => void;
}

export function Footer({ onNavigate, siteSettings, onOpenCookiePreferences }: FooterProps) {
  const email = siteSettings?.contactEmail || 'advisory@edutechconsult.ng';
  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const waMessage =
    siteSettings?.whatsappDefaultMessage || 'Hello Edutech Consult, I would like admission guidance.';
  const officeLocations = siteSettings?.officeLocations || 'Online Student Advisory Desk (Nigeria)';
  const officeHours = siteSettings?.officeHours || 'Mon–Sat, 8:30am – 6:00pm WAT';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, page: RouteState['page']) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate({ page });
  };

  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div>
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, 'home')}
              aria-label="Edutech Consult Home"
              className="inline-block bg-white px-3 py-2 transition-opacity duration-150 hover:opacity-95"
            >
              <img
                src={BRAND_LOGO_FULL}
                alt="Edutech Consult logo"
                className="h-14 w-auto max-w-[200px] object-contain"
              />
            </a>
            <p className="mt-3 text-xs font-semibold text-gold-400">{BRAND_TAGLINE}</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-300">
              Independent Nigerian education information and student advisory platform covering university admissions,
              scholarships, examination results, and academic planning.
            </p>
            <div className="mt-5 text-sm text-slate-300">
              <p className="font-medium text-white">Advisory Desks</p>
              <p className="mt-1">{officeLocations}</p>
              <p className="mt-1 tabular-nums">{officeHours}</p>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Information Hubs</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'Home', page: 'home' as const, href: '/' },
                { label: 'Admission Updates', page: 'admissions' as const, href: '/admissions' },
                { label: 'Scholarships', page: 'scholarships' as const, href: '/scholarships' },
                { label: 'WAEC/NECO/JAMB Results', page: 'results' as const, href: '/results' },
                { label: 'Universities', page: 'universities' as const, href: '/universities' },
                { label: 'Study Resources', page: 'resources' as const, href: '/resources' },
              ].map((link) => (
                <li key={link.page}>
                  <a
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link.page)}
                    className="text-slate-300 transition-colors hover:text-gold-400"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Legal &amp; Support</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'About Us', page: 'about' as const, href: '/about' },
                { label: 'Meet the Founder', page: 'founder' as const, href: '/founder' },
                { label: 'Contact Us', page: 'contact' as const, href: '/contact' },
                { label: 'Privacy Policy', page: 'privacy-policy' as const, href: '/privacy-policy' },
                { label: 'Terms and Conditions', page: 'terms' as const, href: '/terms' },
                { label: 'Disclaimer', page: 'disclaimer' as const, href: '/disclaimer' },
                { label: 'Admission Consultation', page: 'consultation' as const, href: '/consultation' },
                { label: 'Newsletter Unsubscribe', page: 'unsubscribe' as const, href: '/unsubscribe' },
              ].map((link) => (
                <li key={link.page}>
                  <a
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link.page)}
                    className="text-slate-300 transition-colors hover:text-gold-400"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              {onOpenCookiePreferences && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenCookiePreferences}
                    className="text-slate-300 transition-colors hover:text-gold-400"
                  >
                    Cookie Preferences
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Updates &amp; Direct Contact</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Official Broadcast Channel
                </p>
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-2 bg-brand-green px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Follow WhatsApp Channel</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>

              <div className="border-t border-white/10 pt-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Student Support Desk
                </p>
                <p className="mt-2 break-words">
                  Email:{' '}
                  <a
                    href={`mailto:${email}`}
                    className="break-all text-white underline decoration-gold-500/70 underline-offset-4 transition-colors hover:text-gold-400"
                  >
                    {email}
                  </a>
                </p>
                <p className="mt-2 break-words">
                  WhatsApp Support:{' '}
                  <a
                    href={buildWhatsappLink(waNumber, waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tabular-nums text-white underline decoration-gold-500/70 underline-offset-4 transition-colors hover:text-gold-400"
                  >
                    {waNumber}
                  </a>
                </p>
              </div>

              <p className="pt-1 text-xs leading-relaxed text-slate-400">
                Always verify admission deadlines and policy updates directly on official JAMB, WAEC, NECO, and
                university portals.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {siteSettings?.siteName || 'Edutech Consult'}. All rights reserved.</p>
          <p>
            Independent education platform — not officially affiliated with JAMB, WAEC, NECO, or the Federal Ministry of
            Education.
          </p>
        </div>
      </div>
    </footer>
  );
}

