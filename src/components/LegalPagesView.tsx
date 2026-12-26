import { ArrowRight, ExternalLink, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { RouteState, SiteSettings } from '../types/content';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

interface LegalPageProps {
  siteSettings?: SiteSettings;
  onNavigate: (next: RouteState) => void;
  onOpenCookiePreferences?: () => void;
}

const LAST_UPDATED = '25 December 2026';

function LegalShell({
  kicker,
  title,
  description,
  activePage,
  onNavigate,
  onOpenCookiePreferences,
  children,
}: {
  kicker: string;
  title: string;
  description: string;
  activePage: 'privacy-policy' | 'terms' | 'disclaimer';
  onNavigate: (next: RouteState) => void;
  onOpenCookiePreferences?: () => void;
  children: React.ReactNode;
}) {
  const navItems: { page: 'about' | 'contact' | 'privacy-policy' | 'terms' | 'disclaimer'; label: string; href: string }[] = [
    { page: 'privacy-policy', label: 'Privacy Policy', href: '/privacy-policy' },
    { page: 'terms', label: 'Terms and Conditions', href: '/terms' },
    { page: 'disclaimer', label: 'Disclaimer', href: '/disclaimer' },
    { page: 'about', label: 'About Us', href: '/about' },
    { page: 'contact', label: 'Contact Us', href: '/contact' },
  ];

  return (
    <div className="bg-white">
      <div className="border-b border-slate-200 bg-navy-50/70 py-12 lg:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">{kicker}</p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-700">{description}</p>
          <p className="mt-4 text-xs text-slate-600">Last updated: {LAST_UPDATED}</p>
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
        <article className="editorial-prose min-w-0 max-w-none space-y-8 text-sm leading-relaxed text-slate-700 sm:text-[15px] lg:col-span-8">
          {children}
        </article>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <div className="border border-slate-200 bg-slate-50 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">Trust &amp; Legal Pages</h2>
            <ul className="mt-3 divide-y divide-slate-200 text-sm">
              {navItems.map((item) => (
                <li key={item.page}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate({ page: item.page });
                    }}
                    className={`flex items-center justify-between py-2.5 transition-colors ${
                      item.page === activePage
                        ? 'font-semibold text-navy-900'
                        : 'text-slate-700 hover:text-navy-900'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            {onOpenCookiePreferences && (
              <button
                type="button"
                onClick={onOpenCookiePreferences}
                className="mt-4 w-full border border-navy-900 bg-white px-4 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-50"
              >
                Manage Cookie Preferences
              </button>
            )}
          </div>

          <div className="border border-slate-200 bg-navy-950 p-5 text-white">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-400">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Editorial Independence
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Edutech Consult is an independent Nigerian education information platform. We never request examination
              PINs, scratch-card serial numbers, or passwords.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Privacy Policy ---------------- */
export function PrivacyPolicyView({
  siteSettings,
  onNavigate,
  onOpenCookiePreferences,
}: LegalPageProps) {
  const siteName = siteSettings?.siteName || 'Edutech Consult';
  const email = siteSettings?.contactEmail || 'advisory@edutechconsult.ng';
  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;

  return (
    <LegalShell
      kicker="Privacy & Data Protection"
      title="Privacy Policy"
      description={`This Privacy Policy explains how ${siteName} collects, uses, protects, and discloses information when you visit our website, subscribe to updates, or request student advisory services.`}
      activePage="privacy-policy"
      onNavigate={onNavigate}
      onOpenCookiePreferences={onOpenCookiePreferences}
    >
      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">1. Who We Are</h2>
        <p className="mt-2">
          {siteName} is an independent Nigerian education information and student advisory website providing guides on
          university admissions, scholarships, WAEC, NECO, GCE, JAMB UTME, NABTEB, and study resources.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">2. Information We Collect</h2>
        <p className="mt-2">We collect only the information you voluntarily provide or standard technical data:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong>Contact &amp; Consultation Enquiries:</strong> Your name, email address, phone/WhatsApp number,
            preferred institution or course, UTME score band or O-Level exam type (if submitted), and inquiry details.
          </li>
          <li>
            <strong>Newsletter Subscriptions:</strong> Your email address and explicit consent confirmation. Email
            addresses are stored securely using Firebase Firestore and synced with Brevo for briefing delivery.
          </li>
          <li>
            <strong>Payment Metadata:</strong> When you pay for optional consultation services, payments are processed
            directly by Paystack. {siteName} does not collect or store your card number, CVV, or bank PIN.
          </li>
          <li>
            <strong>Technical &amp; Preference Data:</strong> Browser type, device screen size, pages viewed, and your
            cookie consent selection stored in your browser’s local storage.
          </li>
        </ul>
        <p className="mt-3 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <strong>Important:</strong> We never ask for, collect, or store WAEC/NECO/NABTEB scratch-card PINs, result
          tokens, JAMB passwords, or banking credentials.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">3. How We Use Information</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Respond to student enquiries, editorial correction requests, and advisory bookings.</li>
          <li>Deliver optional email updates on Nigerian admissions, scholarships, and exam notices (with one-click unsubscribe).</li>
          <li>Verify paid consultation transactions and issue receipts via Paystack and Brevo.</li>
          <li>Maintain website security, prevent spam or automated abuse, and improve content quality.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">4. Cookies &amp; Third-Party Advertising (Google AdSense)</h2>
        <p className="mt-2">
          We use essential browser storage to remember your cookie consent choice and keep navigation and security
          features working properly.
        </p>
        <p className="mt-2">
          When and if Google AdSense advertising is enabled on {siteName} following Google approval, third-party
          vendors, including Google, may use cookies (such as the DoubleClick cookie) to serve ads based on your prior
          visits to this website or other websites. Google’s use of advertising cookies enables it and its partners to
          serve ads to users based on their visit to our site and/or other sites on the Internet.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            Advertising scripts are only loaded if you explicitly consent to advertising cookies via our Cookie
            Preferences banner (you can change or withdraw consent anytime using the button on this page or in the
            footer).
          </li>
          <li>
            You may opt out of personalized advertising by visiting{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-navy-900 underline decoration-gold-600 underline-offset-2"
            >
              Google Ads Settings
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </li>
          <li>
            You can also opt out of some third-party vendors’ uses of cookies for personalized advertising at{' '}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-navy-900 underline decoration-gold-600 underline-offset-2"
            >
              aboutads.info
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">5. Third-Party Services</h2>
        <p className="mt-2">We rely on trusted service providers to operate {siteName}:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li><strong>Google Firebase (Firestore, Auth, Storage):</strong> Secure data storage and administrator access control.</li>
          <li><strong>Brevo:</strong> Email newsletter subscription management and transactional confirmation emails.</li>
          <li><strong>Paystack:</strong> Encrypted payment processing for optional paid consultation services.</li>
          <li><strong>Google Fonts:</strong> Typography assets delivered cleanly across devices.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">6. Data Protection Rights &amp; Retention</h2>
        <p className="mt-2">
          In line with the Nigeria Data Protection Act (NDPA) and international privacy best practices, you have the
          right to request access to, correction of, or deletion of your personal data, or to withdraw consent for
          newsletter communications at any time via our{' '}
          <a
            href="/unsubscribe"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'unsubscribe' });
            }}
            className="font-medium text-navy-900 underline decoration-gold-600 underline-offset-2"
          >
            Unsubscribe page
          </a>
          . We retain enquiry and subscriber records only as long as reasonably required to provide requested services
          or meet legal obligations.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">7. Children’s Privacy</h2>
        <p className="mt-2">
          Our educational articles are accessible to secondary school and tertiary students. We do not knowingly collect
          personal information from children under 13 without parental or guardian involvement. If you believe a child
          has submitted personal information without permission, please contact us immediately so we can remove it.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">8. Contact Us About Privacy</h2>
        <p className="mt-2">
          For privacy questions, data deletion requests, or corrections, reach us at:
        </p>
        <div className="mt-3 space-y-1.5 text-sm">
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-gold-700" aria-hidden="true" />
            <a href={`mailto:${email}`} className="font-semibold text-navy-900 underline">
              {email}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-gold-700" aria-hidden="true" />
            <a
              href={buildWhatsappLink(waNumber, 'Hello Edutech Consult, I have a privacy or data request.')}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-navy-900 underline"
            >
              {waNumber}
            </a>
          </p>
        </div>
      </section>
    </LegalShell>
  );
}

/* ---------------- Terms and Conditions ---------------- */
export function TermsView({
  siteSettings,
  onNavigate,
  onOpenCookiePreferences,
}: LegalPageProps) {
  const siteName = siteSettings?.siteName || 'Edutech Consult';
  const email = siteSettings?.contactEmail || 'advisory@edutechconsult.ng';

  return (
    <LegalShell
      kicker="Usage Agreement"
      title="Terms and Conditions"
      description={`Please read these Terms and Conditions carefully before using ${siteName} or engaging our optional student advisory services.`}
      activePage="terms"
      onNavigate={onNavigate}
      onOpenCookiePreferences={onOpenCookiePreferences}
    >
      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">1. Acceptance of Terms</h2>
        <p className="mt-2">
          By accessing or using {siteName}, you agree to be bound by these Terms and Conditions, our Privacy Policy, and
          our Disclaimer. If you do not agree with any part of these terms, please discontinue use of the website.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">2. Informational Purpose</h2>
        <p className="mt-2">
          {siteName} publishes educational guides, admission screening overviews, scholarship summaries, institution
          directory entries, and examination result-checking instructions for general informational use. Information on
          deadlines, cut-off marks, and fees can change at short notice; you must verify all final decisions directly on
          the relevant official institutional or examination board portal.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">3. Optional Advisory Services &amp; Payments</h2>
        <p className="mt-2">
          We offer optional paid advisory and guidance services (such as eligibility assessments and screening
          walkthroughs) processed securely via Paystack in Nigerian Naira (NGN). Paying for advisory guidance covers
          research, review, and consultation time only—it does <strong>not</strong> guarantee admission, scholarship
          selection, or examination outcomes.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">4. Acceptable Use</h2>
        <p className="mt-2">When using this website, you agree not to:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Submit false, misleading, or fraudulent enquiry details.</li>
          <li>Attempt to disrupt, scrape abusively, or bypass security controls on the website or admin portal.</li>
          <li>Share sensitive examination PINs, tokens, or personal passwords via public enquiry forms.</li>
          <li>Republish full articles without written permission or proper attribution linking back to {siteName}.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">5. External Links</h2>
        <p className="mt-2">
          Our pages include outbound links to official government, examination council, university, and scholarship
          websites. We do not control the availability, security, or content of third-party sites and are not
          responsible for any actions taken on external websites.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">6. Intellectual Property</h2>
        <p className="mt-2">
          Original editorial articles, layouts, graphics, and brand assets on {siteName} are protected by applicable
          copyright laws. Names of Nigerian institutions and examination bodies (such as JAMB, WAEC, NECO, and NABTEB)
          belong to their respective owners and are used strictly for descriptive, informational purposes.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">7. Limitation of Liability</h2>
        <p className="mt-2">
          To the fullest extent permitted by law, {siteName} shall not be liable for any direct, indirect, or
          consequential loss resulting from reliance on website articles, missed application deadlines, external portal
          downtime, or admission/scholarship outcomes.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">8. Changes &amp; Governing Law</h2>
        <p className="mt-2">
          We may update these Terms periodically, noting the updated date above. These Terms are governed by the laws
          of the Federal Republic of Nigeria. Questions regarding these Terms can be sent to{' '}
          <a href={`mailto:${email}`} className="font-semibold text-navy-900 underline">
            {email}
          </a>
          .
        </p>
      </section>
    </LegalShell>
  );
}

/* ---------------- Disclaimer ---------------- */
export function DisclaimerView({
  siteSettings,
  onNavigate,
  onOpenCookiePreferences,
}: LegalPageProps) {
  const siteName = siteSettings?.siteName || 'Edutech Consult';
  const email = siteSettings?.contactEmail || 'advisory@edutechconsult.ng';

  return (
    <LegalShell
      kicker="Important Notice"
      title="Disclaimer"
      description={`Transparency disclosures regarding editorial independence, official sources, admission and scholarship outcomes, and advertising on ${siteName}.`}
      activePage="disclaimer"
      onNavigate={onNavigate}
      onOpenCookiePreferences={onOpenCookiePreferences}
    >
      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">1. No Official Government or Institutional Affiliation</h2>
        <p className="mt-2">
          {siteName} is an <strong>independent</strong> Nigerian education information and advisory platform. We are{' '}
          <strong>not</strong> officially affiliated with, endorsed by, or acting on behalf of JAMB, WAEC, NECO,
          NABTEB, NUC, NBTE, NCCE, the Federal Ministry of Education, the Federal Scholarship Board, or any Nigerian or
          foreign university, polytechnic, or college of education.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">2. Accuracy &amp; Official Source Verification</h2>
        <p className="mt-2">
          Our editorial team strives to cite verified official portals and clearly distinguish confirmed announcements
          from unverified reports or records awaiting confirmation. However, admission requirements, Post-UTME dates,
          departmental cut-off marks, tuition fees, scholarship deadlines, and examination timetables may be revised by
          issuing authorities without prior notice. Always confirm final details directly on the official institutional
          or examination board website before making applications or payments.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">3. No Admission, Result, or Scholarship Guarantees</h2>
        <p className="mt-2">
          We never sell examination scores, alter withheld results, submit scholarship applications on behalf of
          students, or guarantee admission into any programme. Any individual or platform promising guaranteed admission
          or result upgrades for a fee should be treated as fraudulent.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">4. External Websites Disclaimer</h2>
        <p className="mt-2">
          Outbound links are provided solely for convenience so students can verify official information directly at the
          source. {siteName} does not endorse or assume liability for external websites, third-party services, or
          subsequent changes to linked URLs.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">5. Advertising &amp; Sponsorship Disclosure</h2>
        <p className="mt-2">
          To keep educational guides freely accessible, {siteName} may display clearly labeled sponsored placements or
          third-party advertising (including Google AdSense only after official approval and user cookie consent).
          Advertisements never influence our editorial independence, never appear disguised as official government
          notices or action buttons, and are never placed near navigation controls or download/apply links.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-2xl font-bold text-navy-900">6. Report an Error or Outdated Notice</h2>
        <p className="mt-2">
          If you spot an inaccurate deadline, broken official link, or outdated notice anywhere on the site, please
          notify our editorial desk via{' '}
          <a href={`mailto:${email}`} className="font-semibold text-navy-900 underline">
            {email}
          </a>{' '}
          or our{' '}
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'contact' });
            }}
            className="font-semibold text-navy-900 underline decoration-gold-600 underline-offset-2"
          >
            Contact Us page
          </a>{' '}
          so we can verify and correct it promptly.
        </p>
      </section>
    </LegalShell>
  );
}
