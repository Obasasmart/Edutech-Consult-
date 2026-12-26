import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  ExternalLink,
  GraduationCap,
  MessageCircle,
  Newspaper,
} from 'lucide-react';
import { RouteState } from '../types/content';
import { WHATSAPP_CHANNEL_URL } from '../utils/seo';

interface StudentHelpSidebarProps {
  onNavigate: (next: RouteState) => void;
}

interface SidebarLinkItem {
  label: string;
  href: string;
  route?: RouteState;
  externalUrl?: string;
}

export function StudentHelpSidebar({ onNavigate }: StudentHelpSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const groups: {
    id: string;
    title: string;
    icon: typeof GraduationCap;
    accentClass: string;
    links: SidebarLinkItem[];
  }[] = [
    {
      id: 'admission',
      title: 'Admission Guidance',
      icon: GraduationCap,
      accentClass: 'text-navy-900',
      links: [
        { label: 'How to apply for university admission', href: '/admissions', route: { page: 'admissions' } },
        { label: 'JAMB admission guidance', href: '/category/jamb', route: { page: 'category', categorySlug: 'jamb' } },
        { label: 'Post-UTME registration assistance', href: '/consultation?service=post-utme', route: { page: 'consultation', query: 'service=post-utme' } },
        { label: 'Admission requirements', href: '/universities', route: { page: 'universities' } },
        { label: 'Admission consultation', href: '/consultation', route: { page: 'consultation' } },
      ],
    },
    {
      id: 'scholarship',
      title: 'Scholarship Guidance',
      icon: Award,
      accentClass: 'text-brand-green',
      links: [
        { label: 'Latest scholarship opportunities', href: '/scholarships', route: { page: 'scholarships' } },
        { label: 'Fully funded scholarships', href: '/search?q=Fully+Funded', route: { page: 'search', query: 'Fully Funded' } },
        { label: 'Undergraduate scholarships', href: '/search?q=Undergraduate', route: { page: 'search', query: 'Undergraduate' } },
        { label: 'International scholarships', href: '/search?q=International', route: { page: 'search', query: 'International' } },
        { label: 'Scholarship application guidance', href: '/consultation', route: { page: 'consultation' } },
      ],
    },
    {
      id: 'exam',
      title: 'Examination Support',
      icon: ClipboardCheck,
      accentClass: 'text-gold-700',
      links: [
        { label: 'WAEC information', href: '/results/waec', route: { page: 'results', examSlug: 'waec' } },
        { label: 'NECO information', href: '/results/neco', route: { page: 'results', examSlug: 'neco' } },
        { label: 'JAMB result information', href: '/results/jamb-utme', route: { page: 'results', examSlug: 'jamb-utme' } },
        { label: 'Result-checking guides', href: '/results', route: { page: 'results' } },
        { label: 'Examination updates', href: '/category/gce', route: { page: 'category', categorySlug: 'gce' } },
      ],
    },
    {
      id: 'quick',
      title: 'Quick Links',
      icon: Compass,
      accentClass: 'text-navy-800',
      links: [
        { label: 'Institution Directory', href: '/universities', route: { page: 'universities' } },
        { label: 'Latest Education News', href: '/admissions', route: { page: 'admissions' } },
        { label: 'Study Resources', href: '/resources', route: { page: 'resources' } },
        { label: 'Ask an Education Consultant', href: '/consultation', route: { page: 'consultation' } },
        { label: 'WhatsApp Channel', href: WHATSAPP_CHANNEL_URL, externalUrl: WHATSAPP_CHANNEL_URL },
      ],
    },
  ];

  const renderLinkList = () => (
    <div className="space-y-4">
      {groups.map((group) => {
        const Icon = group.icon;
        return (
          <section key={group.id} className="border border-slate-200 bg-white p-4 edutech-card-hover">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-navy-900">
              <Icon className={`h-4 w-4 shrink-0 ${group.accentClass}`} aria-hidden="true" />
              <span>{group.title}</span>
            </h3>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {group.links.map((item) => (
                <li key={item.label} className="py-2 first:pt-0 last:pb-0">
                  {item.externalUrl ? (
                    <a
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-2 font-medium text-brand-green transition-colors hover:text-brand-green-dark"
                    >
                      <span className="flex items-center gap-1.5">
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                    </a>
                  ) : (
                    <a
                      href={item.href}
                      onClick={(e) => item.route && handleLinkClick(e, item.route)}
                      className="group flex items-center justify-between gap-2 text-slate-700 transition-colors hover:text-navy-900"
                    >
                      <span>{item.label}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-gold-600"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {/* Consultation CTA Card */}
      <section className="bg-navy-900 p-5 text-white shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-gold-400">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Advisory Desk</span>
        </div>
        <h3 className="mt-2.5 font-serif text-xl font-bold leading-snug text-white">
          Need Personal Guidance?
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-200">
          Let us help you make informed decisions about your education and admission journey.
        </p>
        <a
          href="/consultation"
          onClick={(e) => handleLinkClick(e, { page: 'consultation' })}
          className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98]"
        >
          Talk to an Education Consultant
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
        <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-slate-300">
          <a
            href="/universities"
            onClick={(e) => handleLinkClick(e, { page: 'universities' })}
            className="inline-flex items-center gap-1 hover:text-gold-400"
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            Institutions
          </a>
          <a
            href="/admissions"
            onClick={(e) => handleLinkClick(e, { page: 'admissions' })}
            className="inline-flex items-center gap-1 hover:text-gold-400"
          >
            <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
            Latest News
          </a>
        </div>
      </section>
    </div>
  );

  return (
    <aside aria-label="Student Help Centre">
      {/* Desktop Sticky Sidebar */}
      <div className="hidden lg:sticky lg:top-20 lg:block">
        <div className="mb-3 flex items-baseline justify-between border-b border-navy-900 pb-2">
          <h2 className="font-serif text-lg font-bold text-navy-900">Student Help Centre</h2>
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gold-700">Quick Help</span>
        </div>
        {renderLinkList()}
      </div>

      {/* Mobile Collapsible Section Below Main Content */}
      <div className="border border-slate-200 bg-navy-50/60 p-3 sm:p-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="flex min-h-[48px] w-full items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3 text-left shadow-xs transition-colors hover:border-navy-900"
        >
          <span>
            <span className="block font-serif text-lg font-bold text-navy-900">Student Help Centre</span>
            <span className="block text-xs text-slate-600">
              Admission, scholarship, exam guides &amp; consultation
            </span>
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-navy-900 transition-transform duration-200 ${
              mobileOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {mobileOpen && <div className="mt-4 animate-fade-in">{renderLinkList()}</div>}
      </div>
    </aside>
  );
}
