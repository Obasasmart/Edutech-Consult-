import { ArrowLeft, ArrowRight, ExternalLink, Globe, Mail, Phone, Target, Eye, UserCheck } from 'lucide-react';
import { FounderProfile, RouteState, SiteSettings } from '../types/content';
import { buildWhatsappLink, WHATSAPP_CHANNEL_URL } from '../utils/seo';
import { Reveal } from './MotionPrimitives';

function getInitials(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'EC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function FounderAvatar({
  profile,
  sizeClass = 'h-32 w-32 sm:h-40 sm:w-40',
}: {
  profile: FounderProfile;
  sizeClass?: string;
}) {
  if (profile.photoUrl) {
    return (
      <div className={`${sizeClass} shrink-0 overflow-hidden border border-slate-200 bg-navy-50`}>
        <img
          src={profile.photoUrl}
          alt={profile.photoAlt || `${profile.fullName}, ${profile.title}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 flex-col items-center justify-center border border-slate-200 bg-navy-900 text-white`}
      aria-label={`Portrait placeholder for ${profile.fullName}`}
    >
      <span className="font-serif text-3xl font-bold tracking-tight text-gold-400 sm:text-4xl">
        {getInitials(profile.fullName)}
      </span>
      <span className="mt-1 px-2 text-center text-[10px] font-medium uppercase tracking-[0.1em] text-slate-300">
        Photo pending
      </span>
    </div>
  );
}

/**
 * Brief Founder introduction block shown on the homepage linking to /founder.
 */
export function FounderTeaserSection({
  profile,
  onNavigate,
}: {
  profile: FounderProfile;
  onNavigate: (next: RouteState) => void;
}) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <Reveal>
      <section aria-labelledby="founder-teaser-heading" className="border-t border-slate-200 bg-white py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start gap-8 border border-slate-200 bg-navy-50/60 p-6 sm:flex-row sm:items-center sm:p-8 lg:gap-10 lg:p-10 edutech-card-hover">
            <FounderAvatar profile={profile} sizeClass="h-28 w-28 sm:h-36 sm:w-36" />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
                Leadership &amp; Direction
              </p>
              <h2 id="founder-teaser-heading" className="mt-1 font-serif text-3xl font-bold text-navy-900">
                Meet the Founder
              </h2>
              <p className="mt-1 text-sm text-slate-600">The person behind Edutech Consult.</p>

              <div className="mt-4">
                <p className="font-serif text-xl font-semibold text-navy-900">{profile.fullName}</p>
                <p className="text-sm font-medium text-brand-green">{profile.title}</p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700">
                  {profile.mission}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="/founder"
                  onClick={(e) => handleLinkClick(e, { page: 'founder' })}
                  className="inline-flex min-h-[42px] items-center gap-2 bg-navy-900 px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-navy-800 active:scale-[0.98]"
                >
                  Read Full Profile
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/about"
                  onClick={(e) => handleLinkClick(e, { page: 'about' })}
                  className="inline-flex min-h-[42px] items-center gap-1.5 px-3 py-2 text-sm font-semibold text-navy-900 underline decoration-gold-500 underline-offset-4 transition-colors hover:text-brand-green"
                >
                  About Edutech Consult
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Reveal>
  );
}

/**
 * Full dedicated Founder / Director profile page (/founder).
 */
export function FounderProfileView({
  profile,
  siteSettings,
  onNavigate,
}: {
  profile: FounderProfile;
  siteSettings: SiteSettings;
  onNavigate: (next: RouteState) => void;
}) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: RouteState) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const bioParagraphs = profile.biography
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const hasPublicLinks =
    profile.showPublicContact &&
    Boolean(
      profile.publicEmail ||
        profile.publicPhone ||
        profile.linkedinUrl ||
        profile.twitterUrl ||
        profile.websiteUrl
    );

  return (
    <div>
      {/* Header Band */}
      <div className="border-b border-slate-200 bg-navy-50/70 py-12 lg:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, { page: 'home' })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 transition-colors hover:text-brand-green"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Homepage
          </a>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
            Edutech Consult Leadership
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl">
            Meet the Founder
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-700 sm:text-lg">
            The person behind Edutech Consult.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Portrait & Identity Column */}
          <div className="min-w-0 lg:col-span-4">
            <div className="border border-slate-200 bg-white p-6">
              <div className="flex justify-center">
                <FounderAvatar profile={profile} sizeClass="h-48 w-48 sm:h-52 sm:w-52" />
              </div>

              <div className="mt-6 text-center">
                <h2 className="font-serif text-2xl font-bold text-navy-900">{profile.fullName}</h2>
                <p className="mt-1 text-sm font-medium text-brand-green">{profile.title}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Empowering Students. Connecting Opportunities.
                </p>
              </div>

              {hasPublicLinks && (
                <div className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Professional Links
                  </p>
                  {profile.publicEmail && (
                    <a
                      href={`mailto:${profile.publicEmail}`}
                      className="flex items-center gap-2 text-navy-900 transition-colors hover:text-brand-green"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <span className="truncate">{profile.publicEmail}</span>
                    </a>
                  )}
                  {profile.publicPhone && (
                    <a
                      href={buildWhatsappLink(profile.publicPhone, `Hello ${profile.fullName}, I am reaching out via Edutech Consult.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-navy-900 transition-colors hover:text-brand-green tabular-nums"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <span>{profile.publicPhone}</span>
                    </a>
                  )}
                  {profile.linkedinUrl && (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-navy-900 transition-colors hover:text-brand-green"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <span>LinkedIn Profile</span>
                    </a>
                  )}
                  {profile.twitterUrl && (
                    <a
                      href={profile.twitterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-navy-900 transition-colors hover:text-brand-green"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <span>X / Twitter</span>
                    </a>
                  )}
                  {profile.websiteUrl && (
                    <a
                      href={profile.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-navy-900 transition-colors hover:text-brand-green"
                    >
                      <Globe className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                      <span>Personal Website</span>
                    </a>
                  )}
                </div>
              )}

              <div className="mt-6 border-t border-slate-200 pt-5">
                <a
                  href="/consultation"
                  onClick={(e) => handleLinkClick(e, { page: 'consultation' })}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98]"
                >
                  Request Consultation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 border border-navy-900 px-4 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-50"
                >
                  Follow WhatsApp Channel
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Bio, Mission & Vision Column */}
          <div className="min-w-0 space-y-8 lg:col-span-8">
            <section className="border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Biography</span>
              </div>
              {bioParagraphs.length > 0 ? (
                <div className="mt-4 space-y-4 break-words text-base leading-relaxed text-slate-700">
                  {bioParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              ) : (
                <div className="mt-4 border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-relaxed text-slate-600">
                  <p className="font-semibold text-navy-900">Biography awaiting publication</p>
                  <p className="mt-1">
                    {profile.fullName}&apos;s full biography and portrait can be added directly from the protected
                    Website Management section. No placeholder qualifications or unverified achievements are shown on
                    this page.
                  </p>
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <section className="border border-slate-200 bg-navy-50/60 p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-brand-green">
                  <Target className="h-4 w-4" aria-hidden="true" />
                  <span>Mission</span>
                </div>
                <p className="mt-3 font-serif text-xl font-semibold leading-snug text-navy-900">
                  {profile.mission}
                </p>
              </section>

              <section className="border border-slate-200 bg-gold-50/70 p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Vision</span>
                </div>
                <p className="mt-3 font-serif text-xl font-semibold leading-snug text-navy-900">
                  {profile.vision}
                </p>
              </section>
            </div>

            <section className="border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-bold text-navy-900">
                Contact {siteSettings.siteName || 'Edutech Consult'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                For student admission guidance, scholarship questions, editorial corrections, or partnership inquiries,
                please reach our official advisory desk so private personal details remain protected.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="/contact"
                  onClick={(e) => handleLinkClick(e, { page: 'contact' })}
                  className="inline-flex min-h-[42px] items-center gap-2 bg-navy-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
                >
                  Open Contact Page
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/about"
                  onClick={(e) => handleLinkClick(e, { page: 'about' })}
                  className="inline-flex min-h-[42px] items-center gap-2 border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-navy-900 transition-colors hover:border-navy-900"
                >
                  About the Platform
                </a>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
