import { RouteState, SiteSettings } from '../types/content';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

interface FooterProps {
  onNavigate: (next: RouteState) => void;
  siteSettings?: SiteSettings;
}

export function Footer({ onNavigate, siteSettings }: FooterProps) {
  const email = siteSettings?.contactEmail || 'advisory@edutechconsult.ng';
  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const waMessage =
    siteSettings?.whatsappDefaultMessage || 'Hello Edutech Consult, I would like admission guidance.';
  const officeLocations = siteSettings?.officeLocations || 'Victoria Island, Lagos · Wuse II, Abuja';
  const officeHours = siteSettings?.officeHours || 'Mon–Sat, 8:30am – 6:00pm WAT';

  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="font-serif text-2xl font-bold tracking-tight text-white transition-colors hover:text-gold-400"
            >
              {siteSettings?.siteName || 'Edutech Consult'}
            </button>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-300">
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
                { label: 'Home', page: 'home' as const },
                { label: 'Admission Updates', page: 'admissions' as const },
                { label: 'Scholarships', page: 'scholarships' as const },
                { label: 'WAEC/NECO/JAMB Results', page: 'results' as const },
                { label: 'Universities', page: 'universities' as const },
              ].map((link) => (
                <li key={link.page}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: link.page })}
                    className="text-slate-300 transition-colors hover:text-gold-400"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Support &amp; Platform</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'Study Resources', page: 'resources' as const },
                { label: 'Admission Consultation', page: 'consultation' as const },
                { label: 'About Us', page: 'about' as const },
                { label: 'Contact Us', page: 'contact' as const },
                { label: 'Newsletter Unsubscribe', page: 'unsubscribe' as const },
                { label: 'Admin Dashboard', page: 'admin' as const },
              ].map((link) => (
                <li key={link.page}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: link.page })}
                    className="text-slate-300 transition-colors hover:text-gold-400"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Direct Contact</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              <p>
                Email:{' '}
                <a
                  href={`mailto:${email}`}
                  className="text-white underline decoration-gold-500/60 underline-offset-4 transition-colors hover:text-gold-400"
                >
                  {email}
                </a>
              </p>
              <p>
                WhatsApp:{' '}
                <a
                  href={buildWhatsappLink(waNumber, waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tabular-nums text-white underline decoration-gold-500/60 underline-offset-4 transition-colors hover:text-gold-400"
                >
                  {waNumber}
                </a>
              </p>
              <p className="pt-2 text-xs leading-relaxed text-slate-400">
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
