import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle, Search } from 'lucide-react';
import { BRAND_IMAGES } from '../data/seedData';
import {
  Article,
  CATEGORY_DIRECTORY,
  ExamGuide,
  FounderProfile,
  getCategoryMeta,
  Institution,
  InstitutionType,
  RouteState,
  Scholarship,
  ScholarshipRecord,
  StudyResource,
} from '../types/content';
import { DEFAULT_FOUNDER_PROFILE, saveNewsletterSubscriber } from '../services/firestoreService';
import { formatScholarshipDate, getScholarshipTiming } from '../utils/scholarshipStatus';
import { BRAND_TAGLINE, WHATSAPP_CHANNEL_URL, WHATSAPP_LINK } from '../utils/seo';
import { ArticleMeta } from './ArticleMeta';
import { FounderTeaserSection } from './FounderProfileView';
import { MediaFrame } from './MediaFrame';
import { Reveal } from './MotionPrimitives';
import { StudentHelpSidebar } from './StudentHelpSidebar';

interface HomeViewProps {
  articles: Article[];
  scholarships: ScholarshipRecord[];
  liveScholarships?: Scholarship[];
  examGuides: ExamGuide[];
  institutions: Institution[];
  resources: StudyResource[];
  founderProfile?: FounderProfile;
  onNavigate: (next: RouteState) => void;
}

const INST_FILTERS: ('All' | InstitutionType)[] = [
  'All',
  'Federal University',
  'State University',
  'Private University',
  'Polytechnic',
];

export function HomeView({
  articles,
  scholarships,
  liveScholarships = [],
  examGuides,
  institutions,
  resources,
  founderProfile,
  onNavigate,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [instFilter, setInstFilter] = useState<'All' | InstitutionType>('All');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterHoneypot, setNewsletterHoneypot] = useState('');
  const [newsletterState, setNewsletterState] = useState<
    'idle' | 'submitting' | 'error' | 'duplicate' | 'subscribed' | 'saved_no_brevo'
  >('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const openLiveScholarships = useMemo(
    () =>
      liveScholarships
        .filter((s) => !getScholarshipTiming(s).isExpired)
        .sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return a.deadline.localeCompare(b.deadline);
        }),
    [liveScholarships]
  );

  const admissionArticles = useMemo(
    () => articles.filter((a) => a.category === 'Admission Updates'),
    [articles]
  );
  const editorialArticles = useMemo(() => articles.slice(0, 6), [articles]);
  const leadAdmission = admissionArticles[0] || articles[0];
  const secondaryAdmissions = useMemo(() => {
    const rest = admissionArticles.filter((a) => a.id !== leadAdmission?.id);
    if (rest.length >= 3) return rest.slice(0, 3);
    const others = articles.filter((a) => a.id !== leadAdmission?.id && !rest.some((r) => r.id === a.id));
    return [...rest, ...others].slice(0, 3);
  }, [admissionArticles, articles, leadAdmission]);

  const filteredInstitutions = useMemo(() => {
    const list =
      instFilter === 'All' ? institutions : institutions.filter((item) => item.type === instFilter);
    return list.slice(0, 6);
  }, [instFilter, institutions]);

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const matchedArticles = articles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          (a.institution?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 3)
      .map((a) => ({
        id: a.id,
        label: a.title,
        meta: a.category,
        action: () => onNavigate({ page: 'article', slug: a.slug }),
      }));
    const matchedInst = institutions
      .filter((i) => i.name.toLowerCase().includes(q) || i.shortName.toLowerCase().includes(q))
      .slice(0, 2)
      .map((i) => ({
        id: i.id,
        label: `${i.name} (${i.shortName})`,
        meta: `${i.type} · ${i.state}`,
        action: () => onNavigate({ page: 'search', query: i.shortName }),
      }));
    return [...matchedArticles, ...matchedInst].slice(0, 5);
  }, [searchQuery, articles, institutions, onNavigate]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'search', query: searchQuery.trim() });
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim().toLowerCase();
    if (!cleaned || cleaned.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setNewsletterState('error');
      setNewsletterMessage('Please enter a valid email address to subscribe.');
      return;
    }
    if (!newsletterConsent) {
      setNewsletterState('error');
      setNewsletterMessage('Please confirm consent to receive Edutech Consult email briefings.');
      return;
    }

    setNewsletterState('submitting');
    setNewsletterMessage('');

    try {
      const apiRes = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleaned,
          consent: true,
          source: 'homepage',
          website: newsletterHoneypot,
        }),
      });
      const data = (await apiRes.json().catch(() => ({}))) as {
        ok?: boolean;
        duplicate?: boolean;
        brevoConfigured?: boolean;
        brevoSynced?: boolean;
        message?: string;
      };

      if (apiRes.status === 409 || data.duplicate) {
        setNewsletterState('duplicate');
        setNewsletterMessage(
          data.message || 'This email address is already subscribed to Edutech Consult updates.'
        );
        return;
      }

      if (!apiRes.ok || !data.ok) {
        setNewsletterState('error');
        setNewsletterMessage(
          data.message || 'Unable to complete your subscription right now. Please try again shortly.'
        );
        return;
      }

      // Persist subscriber securely in Firestore using a SHA-256 email hash to prevent duplicates
      const dbResult = await saveNewsletterSubscriber({
        email: cleaned,
        source: 'homepage',
        consent: true,
        brevoSynced: Boolean(data.brevoSynced),
      });

      if (dbResult.status === 'duplicate' && !data.brevoSynced) {
        setNewsletterState('duplicate');
        setNewsletterMessage('This email address is already on the Edutech Consult subscriber list.');
        return;
      }

      setNewsletterEmail('');
      setNewsletterConsent(false);
      if (data.brevoSynced) {
        setNewsletterState('subscribed');
        setNewsletterMessage(
          data.message || 'Thank you for subscribing to the Edutech Consult weekly education briefing.'
        );
      } else {
        setNewsletterState('saved_no_brevo');
        setNewsletterMessage(
          data.message ||
            'Your email has been saved securely to our subscriber list. Live email dispatch activates once Brevo credentials are configured.'
        );
      }
    } catch {
      setNewsletterState('error');
      setNewsletterMessage('A network error occurred while saving your subscription. Please try again.');
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex min-w-0 flex-col justify-center lg:col-span-6">
              <p className="animate-hero-item text-xs font-semibold uppercase tracking-[0.14em] text-brand-green">
                {BRAND_TAGLINE}
              </p>
              <h1
                className="animate-hero-item mt-3 font-serif text-[2rem] font-bold leading-[1.16] tracking-tight text-navy-900 sm:mt-4 sm:text-[2.65rem] sm:leading-[1.13] lg:text-5xl lg:leading-[1.12]"
                style={{ animationDelay: '60ms' }}
              >
                Clear guidance for admissions, scholarships, and exams.
              </h1>
              <p
                className="animate-hero-item mt-4 w-full max-w-none text-base leading-relaxed text-slate-700 sm:mt-5 sm:text-lg lg:max-w-xl"
                style={{ animationDelay: '120ms' }}
              >
                Edutech Consult helps Nigerian students navigate JAMB, WAEC, NECO, university Post-UTME screening, and
                verified scholarship opportunities with structured, accurate information.
              </p>

              {/* Hero Search Form */}
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                className="animate-hero-item relative mt-7 w-full max-w-none sm:mt-8 lg:max-w-xl"
                style={{ animationDelay: '180ms' }}
              >
                <label htmlFor="hero-search" className="sr-only">
                  Search admissions, scholarships, exams, or universities
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:gap-0">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search admissions, scholarships, exams..."
                      className="h-12 w-full min-w-0 border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-navy-900 focus:outline-none sm:border-r-0"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 shrink-0 whitespace-nowrap bg-brand-green px-6 text-sm font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98]"
                  >
                    Search
                  </button>
                </div>

                {liveSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 border border-slate-200 bg-white shadow-lg">
                    <ul className="divide-y divide-slate-100">
                      {liveSuggestions.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={item.action}
                            className="flex w-full flex-col px-4 py-2.5 text-left transition-colors hover:bg-navy-50"
                          >
                            <span className="line-clamp-1 text-sm font-medium text-navy-900">{item.label}</span>
                            <span className="mt-0.5 text-xs text-slate-600">{item.meta}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-600">
                <span className="font-medium text-slate-800">Popular searches:</span>
                {['UNILAG', 'MTN Scholarship', 'JAMB CAPS', 'Subject Combinations'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onNavigate({ page: 'search', query: term })}
                    className="underline decoration-slate-300 underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-gold-600"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <div className="animate-fade-in min-w-0 lg:col-span-6">
              <MediaFrame
                src={BRAND_IMAGES.heroCampus}
                alt="Nigerian university students walking along a sunlit campus walkway holding textbooks and laptops"
                className="lg:h-full"
                aspectClass="aspect-[16/10] lg:h-full lg:aspect-auto lg:min-h-[380px]"
                priority
                fallbackTitle="Edutech Consult Campus Advisory"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Operational Utility Ribbon */}
      <section aria-label="Academic cycle quick links" className="border-b border-slate-200 bg-navy-50">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {[
              {
                label: '01. Admission Cycle',
                value: '2026/2027 Post-UTME Guides',
                page: 'admissions' as const,
              },
              {
                label: '02. Active Grants',
                value: `${openLiveScholarships.length > 0 ? openLiveScholarships.length : scholarships.length} ${
                  openLiveScholarships.length > 0 ? 'Open Scholarships' : 'Featured Scholarships'
                }`,
                page: 'scholarships' as const,
              },
              {
                label: '03. Exam Verification',
                value: 'WAEC, NECO & JAMB CAPS',
                page: 'results' as const,
              },
              {
                label: '04. Advisory Desk',
                value: 'Request Admission Support',
                page: 'consultation' as const,
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate({ page: item.page })}
                className="group flex min-w-0 flex-col text-left transition-colors hover:text-navy-700"
              >
                <span className="text-xs font-medium text-gold-700">{item.label}</span>
                <span className="mt-0.5 flex min-w-0 items-center gap-1.5 font-semibold text-navy-900">
                  <span className="truncate">{item.value}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Prominent WhatsApp Channel Section */}
      <section aria-labelledby="whatsapp-channel-heading" className="border-b border-emerald-200 bg-gradient-to-r from-navy-900 via-navy-900 to-navy-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <Reveal>
            <div className="flex flex-col items-stretch justify-between gap-5 sm:items-start sm:gap-6 lg:flex-row lg:items-center lg:gap-10">
              <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-green text-white shadow-sm">
                  <MessageCircle className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="w-full min-w-0 max-w-none lg:max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">
                    Official WhatsApp Channel
                  </p>
                  <h2 id="whatsapp-channel-heading" className="mt-1 font-serif text-2xl font-bold text-white sm:text-3xl">
                    Stay Updated with Edutech Consult
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
                    Get the latest scholarship opportunities, admission announcements, examination updates and
                    educational information directly through our WhatsApp Channel.
                  </p>
                </div>
              </div>

              <a
                href={WHATSAPP_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2.5 bg-brand-green px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98] sm:w-auto sm:whitespace-nowrap sm:px-6"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Follow Our WhatsApp Channel
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Main Content + Right-Hand Student Help Centre Sidebar */}
      <div className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_310px] lg:gap-12 xl:gap-14">
            <div className="min-w-0 space-y-14 sm:space-y-16 lg:space-y-20">
              {/* Latest Admission Announcements (3-tier Editorial Salience) */}
              <Reveal>
                <section className="bg-white">
                  <div className="flex flex-col justify-between gap-4 border-b border-navy-900 pb-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">Admissions Desk</p>
                      <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">
                        Latest Admission Announcements
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'admissions' })}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-navy-900 transition-colors hover:text-brand-green sm:self-auto"
                    >
                      View all updates
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {!leadAdmission ? (
                    <div className="mt-8 border border-slate-200 bg-slate-50 px-6 py-12 text-center">
                      <h3 className="font-serif text-2xl font-semibold text-navy-900">
                        No published announcements yet
                      </h3>
                      <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
                        Verified admission announcements and Post-UTME guides will appear here as soon as they are
                        published. Speak directly with our advisory desk for current admission guidance.
                      </p>
                      <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'consultation' })}
                          className="min-h-[42px] bg-brand-green px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98]"
                        >
                          Request Consultation
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'results' })}
                          className="min-h-[42px] border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-navy-900 transition-colors hover:border-navy-900"
                        >
                          Explore Results Centre
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
                      {/* Lead Story */}
                      <article className="min-w-0 lg:col-span-7">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'article', slug: leadAdmission.slug })}
                          className="group block w-full text-left"
                        >
                          <MediaFrame
                            src={leadAdmission.imageUrl || BRAND_IMAGES.libraryStudy}
                            alt={leadAdmission.imageAlt || leadAdmission.title}
                            aspectClass="aspect-[4/3]"
                            fallbackTitle={leadAdmission.institution || leadAdmission.title}
                          />
                          <div className="mt-5">
                            <ArticleMeta
                              category={getCategoryMeta(leadAdmission.category).label}
                              publishedAt={leadAdmission.publishedAt}
                              readTimeMinutes={leadAdmission.readTimeMinutes}
                              extra={leadAdmission.institution}
                            />
                            <h3 className="mt-2.5 break-words font-serif text-2xl font-bold leading-snug text-navy-900 transition-colors group-hover:text-brand-green sm:text-3xl">
                              {leadAdmission.title}
                            </h3>
                            <p className="mt-3 max-w-2xl break-words text-base leading-relaxed text-slate-700">
                              {leadAdmission.excerpt}
                            </p>
                            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4">
                              Read full admission guide
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </span>
                          </div>
                        </button>
                      </article>

                      {/* Secondary List */}
                      {secondaryAdmissions.length > 0 && (
                        <div className="flex min-w-0 flex-col divide-y divide-slate-200 lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-8">
                          {secondaryAdmissions.map((article) => (
                            <article key={article.id} className="py-5 first:pt-0 last:pb-0">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'article', slug: article.slug })}
                                className="group block w-full text-left"
                              >
                                <ArticleMeta
                                  category={getCategoryMeta(article.category).label}
                                  publishedAt={article.publishedAt}
                                  readTimeMinutes={article.readTimeMinutes}
                                />
                                <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-navy-900 transition-colors group-hover:text-brand-green">
                                  {article.title}
                                </h3>
                                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-700">
                                  {article.excerpt}
                                </p>
                              </button>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </Reveal>

              {/* Latest Scholarship Opportunities */}
              <Reveal>
                <section className="border-t border-slate-200 bg-navy-50/50 p-4 sm:p-6 lg:p-8">
                  <div className="flex flex-col justify-between gap-4 border-b border-navy-900 pb-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                        Funding &amp; Merit Awards
                      </p>
                      <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">Scholarship Opportunities</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'scholarships' })}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-navy-900 transition-colors hover:text-brand-green sm:self-auto"
                    >
              Browse all scholarships
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <MediaFrame
                src={BRAND_IMAGES.graduation}
                alt="Nigerian university scholarship graduates in navy blue gowns and gold stoles"
                aspectClass="aspect-[4/3]"
                caption="Nigerian scholars completing undergraduate and postgraduate funded programmes."
              />
              <div className="mt-6">
                <p className="text-sm leading-relaxed text-slate-700">
                  Every listed award points to eligibility criteria, required verification documents, and official
                  sponsor links. Prepare transcripts, NIN records, and recommendation letters early before calls open.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'consultation' })}
                  className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 sm:w-auto"
                >
                  Get Scholarship Review Help
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="min-w-0 divide-y divide-slate-200 border-y border-slate-200 bg-white lg:col-span-7">
              {openLiveScholarships.length > 0
                ? openLiveScholarships.slice(0, 5).map((item) => {
                    const timing = getScholarshipTiming(item);
                    return (
                      <div key={item.id} className="p-4 transition-colors hover:bg-gold-50/50 sm:p-6">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'scholarship', slug: item.slug })}
                          className="group block w-full text-left"
                        >
                          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                            <span className="text-xs font-semibold text-gold-700">
                              {item.studyLevel} · {item.country} · {item.fundingType}
                            </span>
                            <span
                              className={`font-mono text-xs tabular-nums ${
                                timing.isClosingSoon ? 'font-bold text-amber-800' : 'text-slate-600'
                              }`}
                            >
                              Closes {formatScholarshipDate(item.deadline)}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-serif text-xl font-semibold text-navy-900 transition-colors group-hover:text-navy-700">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 line-clamp-2">
                            {item.shortDescription}
                          </p>
                          <p className="mt-2 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">Sponsor:</span> {item.institution}
                            <span className="mx-2 text-slate-400" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-semibold text-slate-800">Status:</span> {timing.shortLabel}
                          </p>
                        </button>
                      </div>
                    );
                  })
                : scholarships.map((item) => (
                    <div key={item.id} className="p-4 transition-colors hover:bg-gold-50/50 sm:p-6">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'article', slug: item.articleSlug })}
                        className="group block w-full text-left"
                      >
                        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                          <span className="text-xs font-semibold text-gold-700">
                            {item.level} · {item.region}
                          </span>
                          <span className="font-mono text-xs tabular-nums text-slate-600">{item.deadlineLabel}</span>
                        </div>
                        <h3 className="mt-1.5 font-serif text-xl font-semibold text-navy-900 transition-colors group-hover:text-navy-700">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{item.eligibilitySummary}</p>
                        <p className="mt-2 text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">Provider:</span> {item.provider}
                          <span className="mx-2 text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-semibold text-slate-800">Support:</span> {item.coverage}
                        </p>
                      </button>
                    </div>
                  ))}
            </div>
                  </div>
                </section>
              </Reveal>

              {/* Examination News & Results Section */}
              <Reveal>
                <section className="bg-white">
                  <div className="flex flex-col justify-between gap-4 border-b border-navy-900 pb-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                        WAEC · NECO · JAMB · NABTEB
                      </p>
                      <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">
                        Examination News &amp; Result Guides
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'results' })}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-navy-900 transition-colors hover:text-brand-green sm:self-auto"
                    >
                      Full results hub
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-8 grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
                    <div className="grid min-w-0 grid-cols-1 gap-8 sm:grid-cols-2 xl:col-span-7">
                      {examGuides.map((guide, index) => (
                        <article key={guide.id} className="min-w-0 border-t border-slate-300 pt-5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-mono text-xs font-medium text-gold-700 tabular-nums">
                              0{index + 1}. {guide.body}
                            </span>
                            <span className="text-xs text-slate-600">{guide.updatedLabel}</span>
                          </div>
                          <h3 className="mt-2 break-words font-serif text-xl font-semibold leading-snug text-navy-900">
                            {guide.title}
                          </h3>
                          <p className="mt-2 break-words text-sm leading-relaxed text-slate-700">{guide.summary}</p>
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'article', slug: guide.articleSlug })}
                            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-brand-green"
                          >
                            Read step-by-step guide
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </article>
                      ))}
                    </div>

                    <div className="min-w-0 xl:col-span-5">
                      <MediaFrame
                        src={BRAND_IMAGES.cbtHall}
                        alt="Nigerian students seated at clean computer workstations inside an examination hall"
                        aspectClass="aspect-[4/3]"
                        caption="Verify O-level grades and JAMB CAPS uploads exclusively through official portals and accredited CBT centres."
                      />
                    </div>
                  </div>
                </section>
              </Reveal>

              {/* Featured Universities & Polytechnics */}
              <Reveal>
                <section className="border border-slate-200 bg-slate-50 p-4 sm:p-6 lg:p-8">
                  <div className="flex flex-col justify-between gap-4 border-b border-navy-900 pb-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                        Institution Directory
                      </p>
                      <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">
                        Featured Universities &amp; Polytechnics
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'universities' })}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-navy-900 transition-colors hover:text-brand-green sm:self-auto"
                    >
              Explore full directory
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter institutions by ownership type"
            className="mt-6 flex flex-wrap gap-2"
          >
            {INST_FILTERS.map((filter) => {
              const active = instFilter === filter;
              return (
                <button
                  key={filter}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setInstFilter(filter)}
                  className={`min-h-[40px] whitespace-nowrap px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-navy-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900 hover:text-navy-900'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredInstitutions.map((inst) => (
              <article
                key={inst.id}
                className="edutech-card-hover flex flex-col justify-between border border-slate-200 bg-white p-4 transition-colors hover:border-navy-900 sm:p-6"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-gold-700">{inst.type}</span>
                    <span className="font-mono tabular-nums">Est. {inst.foundedYear}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-bold text-navy-900">
                    {inst.name} <span className="font-sans text-sm font-medium text-slate-600">({inst.shortName})</span>
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {inst.city}, {inst.state} State
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{inst.admissionNote}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs">
                  <span className="font-mono font-medium tabular-nums text-navy-900">
                    UTME Benchmark: {inst.jambBenchmark}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'search', query: inst.shortName })}
                    className="font-semibold text-navy-900 underline decoration-slate-300 underline-offset-4 hover:decoration-gold-600"
                  >
                    View guides
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Educational Articles & Study Resources */}
      <Reveal>
        <section className="bg-white">
          <div className="flex flex-col justify-between gap-4 border-b border-navy-900 pb-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">Editorial Archive</p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">
                Educational Articles &amp; Study Guides
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'resources' })}
              className="inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-navy-900 transition-colors hover:text-brand-green sm:self-auto"
            >
              Study resources hub
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {editorialArticles.length === 0 ? (
            <div className="mt-8 border border-slate-200 bg-slate-50 px-6 py-10 text-center">
              <p className="font-serif text-xl font-semibold text-navy-900">
                Editorial library awaits published articles
              </p>
              <p className="mt-2 text-sm text-slate-600">
                New educational guides and study articles will appear here as soon as they are published.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2">
              {editorialArticles.map((article) => (
                <article key={article.id} className="border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'article', slug: article.slug })}
                    className="group block w-full text-left"
                  >
                    <ArticleMeta
                      category={getCategoryMeta(article.category).label}
                      publishedAt={article.publishedAt}
                      readTimeMinutes={article.readTimeMinutes}
                    />
                    <h3 className="mt-2.5 font-serif text-xl font-semibold leading-snug text-navy-900 transition-colors group-hover:text-navy-700">
                      {article.title}
                    </h3>
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-700">
                      {article.excerpt}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-navy-900">
                      Read article
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </button>
                </article>
              ))}
            </div>
          )}

          {/* Browse All 10 Categories */}
          <div className="mt-10 border-t border-slate-200 pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
              Browse Articles by Category
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {CATEGORY_DIRECTORY.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => onNavigate({ page: 'category', categorySlug: cat.slug })}
                  className="font-medium text-navy-900 underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-gold-600"
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Resource Strip */}
          <div className="mt-14 border-t border-slate-200 pt-8">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
              Recommended Student Handbooks
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {resources.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: res.articleSlug })}
                  className="edutech-card-hover group border border-slate-200 p-4 text-left transition-colors hover:border-navy-900"
                >
                  <span className="text-xs font-medium text-gold-700">
                    {res.level} · {res.format}
                  </span>
                  <h4 className="mt-1.5 font-serif text-base font-semibold leading-snug text-navy-900 group-hover:text-brand-green">
                    {res.title}
                  </h4>
                </button>
              ))}
            </div>
          </div>
        </section>
      </Reveal>
            </div>

            {/* Right-Hand Student Help Centre Sidebar (sticky desktop, collapsible below content on mobile) */}
            <StudentHelpSidebar onNavigate={onNavigate} />
          </div>
        </div>
      </div>

      {/* Founder Profile Teaser */}
      <FounderTeaserSection profile={founderProfile || DEFAULT_FOUNDER_PROFILE} onNavigate={onNavigate} />

      {/* Admission Consultation Section */}
      <section className="bg-navy-900 py-16 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">
                One-on-One Student Support
              </p>
              <h2 className="mt-3 font-serif text-3xl font-bold leading-tight text-white sm:text-4xl">
                Unsure about your subject combination, cut-off mark, or scholarship plan?
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
                Speak with an Edutech Consult adviser before making critical JAMB change-of-course or Post-UTME
                decisions. We provide honest, structured guidance based on published institutional requirements — never
                unauthorized shortcuts or false admission guarantees.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'consultation' })}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-brand-green px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98] sm:w-auto"
                >
                  Request Consultation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={WHATSAPP_LINK('Hello Edutech Consult, I would like to ask about admission consultation.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 border border-white/30 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10 sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-6 border-t border-white/15 pt-8 sm:grid-cols-2 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              {[
                { label: 'Course & Cut-Off Review', desc: 'Realistic assessment using UTME & O-level profile.' },
                { label: 'JAMB CAPS Guidance', desc: 'Clear walkthrough of uploads, transfers & acceptances.' },
                { label: 'Scholarship Readiness', desc: 'Document checklists & personal statement direction.' },
                { label: 'Direct Entry Support', desc: 'Transcript timelines for OND, NCE, JUPEB & IJMB.' },
              ].map((point) => (
                <div key={point.label}>
                  <h3 className="font-serif text-lg font-semibold text-white">{point.label}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{point.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Subscription */}
      <section className="bg-white py-14 lg:py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">Weekly Briefing</p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-navy-900">
            Receive Nigerian admission &amp; scholarship alerts
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-700 sm:text-base">
            A concise digest of verified Post-UTME announcements, WAEC/NECO release dates, and upcoming scholarship
            deadlines delivered without spam.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            noValidate
            className="mx-auto mt-7 max-w-lg text-left"
          >
            {/* Hidden anti-spam honeypot field */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={newsletterHoneypot}
              onChange={(e) => setNewsletterHoneypot(e.target.value)}
              className="hidden"
            />
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                maxLength={160}
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value);
                  if (newsletterState !== 'idle' && newsletterState !== 'submitting') {
                    setNewsletterState('idle');
                    setNewsletterMessage('');
                  }
                }}
                placeholder="Enter your email address"
                className="h-12 w-full min-w-0 flex-1 border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-navy-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterState === 'submitting'}
                className="h-12 shrink-0 whitespace-nowrap bg-navy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {newsletterState === 'submitting' ? 'Subscribing...' : 'Subscribe'}
              </button>
            </div>

            <label className="mt-3.5 flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600">
              <input
                type="checkbox"
                checked={newsletterConsent}
                onChange={(e) => {
                  setNewsletterConsent(e.target.checked);
                  if (newsletterState === 'error') {
                    setNewsletterState('idle');
                    setNewsletterMessage('');
                  }
                }}
                className="mt-0.5 h-4 w-4 shrink-0 border-slate-300 accent-navy-900"
              />
              <span>
                I consent to receive admission updates, scholarship alerts, and exam guides from Edutech Consult by
                email. You can{' '}
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'unsubscribe' })}
                  className="font-medium text-navy-900 underline decoration-slate-300 underline-offset-2 hover:decoration-gold-600"
                >
                  unsubscribe anytime
                </button>
                .
              </span>
            </label>
          </form>

          {newsletterState === 'error' && (
            <p role="alert" className="mt-4 text-sm font-medium text-red-700">
              {newsletterMessage}
            </p>
          )}
          {newsletterState === 'duplicate' && (
            <p role="status" className="mt-4 text-sm font-medium text-navy-900">
              {newsletterMessage}
            </p>
          )}
          {(newsletterState === 'subscribed' || newsletterState === 'saved_no_brevo') && (
            <p role="status" className="mt-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-navy-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
              <span>{newsletterMessage}</span>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
