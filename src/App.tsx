/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboardShell } from './components/admin/AdminDashboardShell';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { ArticleDetailView } from './components/ArticleDetailView';
import { ConsultationView } from './components/ConsultationView';
import { CookieConsentBanner, CookieConsentState, readCookieConsent } from './components/CookieConsentBanner';
import { ExamDetailView } from './components/ExamDetailView';
import { Footer } from './components/Footer';
import { FounderProfileView } from './components/FounderProfileView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { InstitutionDetailView } from './components/InstitutionDetailView';
import { InstitutionDirectoryView } from './components/InstitutionDirectoryView';
import { DisclaimerView, PrivacyPolicyView, TermsView } from './components/LegalPagesView';
import { BrandSpinner } from './components/MotionPrimitives';
import { ResultsCentreView } from './components/ResultsCentreView';
import { ScholarshipDetailView } from './components/ScholarshipDetailView';
import { ScholarshipsDirectoryView } from './components/ScholarshipsDirectoryView';
import {
  AboutView,
  CategoryDirectoryPage,
  CategoryHubView,
  ContactView,
  SearchResultsView,
  UnsubscribeView,
} from './components/SectionHubViews';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getExamBySlug } from './data/examDirectory';
import { EXAM_GUIDES, INSTITUTIONS, SCHOLARSHIPS, STUDY_RESOURCES } from './data/seedData';
import {
  DEFAULT_FOUNDER_PROFILE,
  DEFAULT_SITE_SETTINGS,
  getArticleBySlugAdmin,
  getFounderProfile,
  getInstitutionBySlugAdmin,
  getScholarshipBySlugAdmin,
  getSiteSettings,
  listActiveAds,
  listActiveAnnouncements,
  listPublishedCoursesByInstitution,
  subscribePublishedAdmissionUpdates,
  subscribePublishedArticles,
  subscribePublishedInstitutions,
  subscribePublishedScholarships,
} from './services/firestoreService';
import {
  Advertisement,
  Announcement,
  Article,
  DirectoryInstitution,
  FounderProfile,
  getCategoryBySlug,
  InstitutionAdmissionUpdate,
  InstitutionCourse,
  RouteState,
  Scholarship,
  SiteSettings,
} from './types/content';
import { syncAdsenseHeadAndScript } from './utils/adsense';
import { getScholarshipTiming } from './utils/scholarshipStatus';
import { updatePageSeo } from './utils/seo';

const KNOWN_PAGES: RouteState['page'][] = [
  'home',
  'admissions',
  'scholarships',
  'results',
  'universities',
  'resources',
  'consultation',
  'about',
  'founder',
  'contact',
  'privacy-policy',
  'terms',
  'disclaimer',
  'unsubscribe',
  'admin',
];

function parseSegments(rawPath: string, queryPart: string): RouteState {
  const segments = rawPath.replace(/^\/+/, '').split('/').filter(Boolean);
  const head = segments[0];
  if (!head) return { page: 'home' };

  if (head === 'article' && segments[1]) {
    return { page: 'article', slug: decodeURIComponent(segments[1]) };
  }
  if (head === 'scholarship' && segments[1]) {
    return { page: 'scholarship', slug: decodeURIComponent(segments[1]) };
  }
  if (head === 'institution' && segments[1]) {
    return { page: 'institution', slug: decodeURIComponent(segments[1]) };
  }
  if (head === 'results' && segments[1]) {
    return { page: 'results', examSlug: decodeURIComponent(segments[1]) };
  }
  if (head === 'category' && segments[1]) {
    return { page: 'category', categorySlug: decodeURIComponent(segments[1]) };
  }
  if (head === 'search') {
    const params = new URLSearchParams(queryPart || '');
    return { page: 'search', query: params.get('q') || '' };
  }
  if (head === 'admin' && (!segments[1] || segments[1] === 'login')) {
    return { page: 'admin' };
  }
  if (KNOWN_PAGES.includes(head as RouteState['page'])) {
    return { page: head as RouteState['page'] };
  }
  return { page: 'home' };
}

function parseLocation(): RouteState {
  // Prioritize legacy hash links so existing shared #/... URLs keep working seamlessly
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  if (rawHash) {
    const [hashPath, hashQuery] = rawHash.split('?');
    return parseSegments(hashPath, hashQuery || '');
  }
  return parseSegments(window.location.pathname, window.location.search.replace(/^\?/, ''));
}

function buildPath(route: RouteState): string {
  if (route.page === 'home') return '/';
  if (route.page === 'article' && route.slug) return `/article/${encodeURIComponent(route.slug)}`;
  if (route.page === 'scholarship' && route.slug) {
    return `/scholarship/${encodeURIComponent(route.slug)}`;
  }
  if (route.page === 'institution' && route.slug) {
    return `/institution/${encodeURIComponent(route.slug)}`;
  }
  if (route.page === 'results' && route.examSlug) {
    return `/results/${encodeURIComponent(route.examSlug)}`;
  }
  if (route.page === 'category' && route.categorySlug) {
    return `/category/${encodeURIComponent(route.categorySlug)}`;
  }
  if (route.page === 'search') {
    return route.query ? `/search?q=${encodeURIComponent(route.query)}` : '/search';
  }
  if (route.page === 'consultation' && route.query) {
    return `/consultation?${route.query.replace(/^\?/, '')}`;
  }
  return `/${route.page}`;
}

function AppRouter() {
  const { authReady, isAdmin, adminCheckLoading } = useAuth();

  const [route, setRoute] = useState<RouteState>(() => parseLocation());
  const [liveArticles, setLiveArticles] = useState<Article[]>([]);
  const [liveScholarships, setLiveScholarships] = useState<Scholarship[]>([]);
  const [liveInstitutions, setLiveInstitutions] = useState<DirectoryInstitution[]>([]);
  const [liveAdmissionUpdates, setLiveAdmissionUpdates] = useState<InstitutionAdmissionUpdate[]>([]);
  const [activeInstitutionCourses, setActiveInstitutionCourses] = useState<InstitutionCourse[]>([]);
  const [adminPreviewArticle, setAdminPreviewArticle] = useState<Article | null>(null);
  const [adminPreviewScholarship, setAdminPreviewScholarship] = useState<Scholarship | null>(null);
  const [adminPreviewInstitution, setAdminPreviewInstitution] = useState<DirectoryInstitution | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [scholarshipPreviewLoading, setScholarshipPreviewLoading] = useState(false);
  const [institutionPreviewLoading, setInstitutionPreviewLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [founderProfile, setFounderProfile] = useState<FounderProfile>(DEFAULT_FOUNDER_PROFILE);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentState | null>(() => readCookieConsent());
  const [cookieModalOpen, setCookieModalOpen] = useState(false);
  const [articlesReady, setArticlesReady] = useState(false);
  const [scholarshipsReady, setScholarshipsReady] = useState(false);
  const [institutionsReady, setInstitutionsReady] = useState(false);
  const [configReady, setConfigReady] = useState(false);

  useEffect(() => {
    syncAdsenseHeadAndScript(siteSettings, Boolean(cookieConsent?.advertising));
  }, [siteSettings, cookieConsent]);

  const loadPublicConfig = useCallback(async () => {
    try {
      const [anns, adList, cfg, fnd] = await Promise.all([
        listActiveAnnouncements(),
        listActiveAds(),
        getSiteSettings(),
        getFounderProfile(),
      ]);
      setAnnouncements(anns);
      setAds(adList);
      setSiteSettings(cfg);
      setFounderProfile(fnd);
    } catch {
      // Keep public site readable if auxiliary config is temporarily unreachable
    } finally {
      setConfigReady(true);
    }
  }, []);

  useEffect(() => {
    void loadPublicConfig();
  }, [loadPublicConfig]);

  useEffect(() => {
    const unsubscribe = subscribePublishedArticles(
      (items) => {
        setLiveArticles(items);
        setArticlesReady(true);
      },
      () => {
        setLiveArticles([]);
        setArticlesReady(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribePublishedScholarships(
      (items) => {
        setLiveScholarships(items);
        setScholarshipsReady(true);
      },
      () => {
        setLiveScholarships([]);
        setScholarshipsReady(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribePublishedInstitutions(
      (items) => {
        setLiveInstitutions(items);
        setInstitutionsReady(true);
      },
      () => {
        setLiveInstitutions([]);
        setInstitutionsReady(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribePublishedAdmissionUpdates(
      (items) => {
        setLiveAdmissionUpdates(items);
      },
      () => {
        setLiveAdmissionUpdates([]);
      }
    );
    return () => unsubscribe();
  }, []);

  const loading = !articlesReady || !scholarshipsReady || !institutionsReady || !configReady;

  useEffect(() => {
    const onRouteChange = () => {
      setRoute(parseLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  const navigate = useCallback((next: RouteState) => {
    const targetPath = buildPath(next);
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentFull !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    setRoute(next);
  }, []);

  // Display only live published Firestore articles (no hardcoded permanent fallback)
  const publishedArticles = useMemo(() => {
    if (liveArticles.length === 0) return [];
    const featuredIds = siteSettings.featuredArticleIds;
    if (featuredIds.length === 0) return liveArticles;
    const featuredSet = new Set(featuredIds);
    const pinned = liveArticles.filter((a) => featuredSet.has(a.id));
    const rest = liveArticles.filter((a) => !featuredSet.has(a.id));
    return [...pinned, ...rest];
  }, [liveArticles, siteSettings.featuredArticleIds]);

  const activeCategoryMeta = useMemo(() => {
    if (route.page !== 'category' || !route.categorySlug) return null;
    return getCategoryBySlug(route.categorySlug) ?? null;
  }, [route]);

  const activeExamProfile = useMemo(() => {
    if (route.page !== 'results' || !route.examSlug) return null;
    return getExamBySlug(route.examSlug) ?? null;
  }, [route]);

  const activePublishedArticle = useMemo(() => {
    if (route.page !== 'article' || !route.slug) return null;
    return publishedArticles.find((a) => a.slug === route.slug) ?? null;
  }, [route, publishedArticles]);

  // Allow verified admins to preview draft/scheduled articles via their slug URL
  useEffect(() => {
    let cancelled = false;
    if (route.page !== 'article' || !route.slug || activePublishedArticle || !isAdmin) {
      setAdminPreviewArticle(null);
      setPreviewLoading(false);
      return;
    }

    setPreviewLoading(true);
    void getArticleBySlugAdmin(route.slug)
      .then((found) => {
        if (!cancelled) setAdminPreviewArticle(found);
      })
      .catch(() => {
        if (!cancelled) setAdminPreviewArticle(null);
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [route.page, route.slug, activePublishedArticle, isAdmin]);

  const displayedArticle = activePublishedArticle ?? (isAdmin ? adminPreviewArticle : null);

  const relatedArticles = useMemo(() => {
    if (!displayedArticle) return [];
    const sameCat = publishedArticles.filter(
      (a) => a.id !== displayedArticle.id && a.category === displayedArticle.category
    );
    const others = publishedArticles.filter(
      (a) => a.id !== displayedArticle.id && !sameCat.some((s) => s.id === a.id)
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [displayedArticle, publishedArticles]);

  const activePublishedScholarship = useMemo(() => {
    if (route.page !== 'scholarship' || !route.slug) return null;
    return liveScholarships.find((s) => s.slug === route.slug) ?? null;
  }, [route, liveScholarships]);

  // Allow verified admins to preview draft scholarships via their slug URL
  useEffect(() => {
    let cancelled = false;
    if (route.page !== 'scholarship' || !route.slug || activePublishedScholarship || !isAdmin) {
      setAdminPreviewScholarship(null);
      setScholarshipPreviewLoading(false);
      return;
    }

    setScholarshipPreviewLoading(true);
    void getScholarshipBySlugAdmin(route.slug)
      .then((found) => {
        if (!cancelled) setAdminPreviewScholarship(found);
      })
      .catch(() => {
        if (!cancelled) setAdminPreviewScholarship(null);
      })
      .finally(() => {
        if (!cancelled) setScholarshipPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [route.page, route.slug, activePublishedScholarship, isAdmin]);

  const displayedScholarship =
    activePublishedScholarship ?? (isAdmin ? adminPreviewScholarship : null);

  const relatedScholarships = useMemo(() => {
    if (!displayedScholarship) return [];
    const candidates = liveScholarships.filter((s) => s.id !== displayedScholarship.id);
    const openCandidates = candidates.filter((s) => !getScholarshipTiming(s).isExpired);
    const pool = openCandidates.length > 0 ? openCandidates : candidates;

    return [...pool]
      .sort((a, b) => {
        const score = (item: Scholarship) => {
          let pts = 0;
          if (item.categories.some((c) => displayedScholarship.categories.includes(c))) pts += 3;
          if (item.studyLevel === displayedScholarship.studyLevel) pts += 2;
          if (item.country.toLowerCase() === displayedScholarship.country.toLowerCase()) pts += 2;
          if (item.fundingType === displayedScholarship.fundingType) pts += 1;
          return pts;
        };
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        return a.deadline.localeCompare(b.deadline);
      })
      .slice(0, 3);
  }, [displayedScholarship, liveScholarships]);

  const activePublishedInstitution = useMemo(() => {
    if (route.page !== 'institution' || !route.slug) return null;
    return liveInstitutions.find((i) => i.slug === route.slug) ?? null;
  }, [route, liveInstitutions]);

  // Allow verified admins to preview draft institutions via their slug URL
  useEffect(() => {
    let cancelled = false;
    if (route.page !== 'institution' || !route.slug || activePublishedInstitution || !isAdmin) {
      setAdminPreviewInstitution(null);
      setInstitutionPreviewLoading(false);
      return;
    }

    setInstitutionPreviewLoading(true);
    void getInstitutionBySlugAdmin(route.slug)
      .then((found) => {
        if (!cancelled) setAdminPreviewInstitution(found);
      })
      .catch(() => {
        if (!cancelled) setAdminPreviewInstitution(null);
      })
      .finally(() => {
        if (!cancelled) setInstitutionPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [route.page, route.slug, activePublishedInstitution, isAdmin]);

  const displayedInstitution =
    activePublishedInstitution ?? (isAdmin ? adminPreviewInstitution : null);

  useEffect(() => {
    let cancelled = false;
    if (route.page !== 'institution' || !displayedInstitution) {
      setActiveInstitutionCourses([]);
      return;
    }
    void listPublishedCoursesByInstitution(displayedInstitution.id)
      .then((items) => {
        if (!cancelled) setActiveInstitutionCourses(items);
      })
      .catch(() => {
        if (!cancelled) setActiveInstitutionCourses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [route.page, displayedInstitution]);

  const displayedInstitutionUpdates = useMemo(() => {
    if (!displayedInstitution) return [];
    return liveAdmissionUpdates.filter((u) => u.institutionId === displayedInstitution.id);
  }, [displayedInstitution, liveAdmissionUpdates]);

  useEffect(() => {
    if (route.page === 'institution' && displayedInstitution) {
      updatePageSeo({
        title: `${displayedInstitution.name} (${displayedInstitution.state}) – Admission & Courses`,
        description:
          displayedInstitution.overview?.slice(0, 180) ||
          `Verified admission requirements, courses, and updates for ${displayedInstitution.name} in ${displayedInstitution.city}, ${displayedInstitution.state} State.`,
        institution: displayedInstitution,
      });
      return;
    }
    if (route.page === 'scholarship' && displayedScholarship) {
      updatePageSeo({
        title: displayedScholarship.title,
        description: displayedScholarship.shortDescription,
        scholarship: displayedScholarship,
      });
      return;
    }
    if (route.page === 'article' && displayedArticle) {
      updatePageSeo({
        title: displayedArticle.title,
        description: displayedArticle.excerpt,
        article: displayedArticle,
      });
      return;
    }
    if (route.page === 'results' && activeExamProfile) {
      updatePageSeo({
        title: activeExamProfile.seoTitle,
        description: activeExamProfile.metaDescription,
        exam: activeExamProfile,
      });
      return;
    }
    if (route.page === 'results' && route.examSlug && !activeExamProfile) {
      updatePageSeo({
        title: 'Examination Page Not Found',
        description: 'Browse verified WAEC, NECO, GCE, JAMB UTME, and NABTEB result guides on Edutech Consult.',
      });
      return;
    }
    if (route.page === 'category' && activeCategoryMeta) {
      updatePageSeo({
        title: activeCategoryMeta.label,
        description: activeCategoryMeta.description,
      });
      return;
    }
    const metaMap: Record<RouteState['page'], { title: string; description: string }> = {
      home: {
        title: 'Nigerian Admissions, Scholarships & Exam Guides',
        description:
          'Explore verified Nigerian university admission updates, scholarships, WAEC/NECO/JAMB result guides, and expert consultation with Edutech Consult.',
      },
      admissions: {
        title: 'Admission Updates',
        description: 'Latest Nigerian university Post-UTME, Direct Entry, cut-off marks, and JAMB CAPS admission guides.',
      },
      scholarships: {
        title: 'Scholarships Directory',
        description: 'Undergraduate and postgraduate scholarships for Nigerian students from national and international sponsors.',
      },
      results: {
        title: 'WAEC, NECO & JAMB Results Guides',
        description: 'Step-by-step guides for checking WAEC, NECO, NABTEB, and JAMB results safely and uploading to CAPS.',
      },
      universities: {
        title: 'Universities & Polytechnics Directory',
        description: 'Compare Nigerian federal, state, and private universities plus polytechnics by benchmark and courses.',
      },
      resources: {
        title: 'Study Resources & Subject Combinations',
        description: 'Structured study timetables, UTME subject combination guides, and O-level verification checklists.',
      },
      category: {
        title: 'Category Archive',
        description: 'Browse Nigerian education articles by category on Edutech Consult.',
      },
      consultation: {
        title: 'Admission Consultation',
        description: 'Submit your student consultation request for clear, independent admission and scholarship guidance.',
      },
      about: {
        title: 'About Us',
        description: 'Learn about Edutech Consult’s editorial standards and commitment to transparent Nigerian education support.',
      },
      founder: {
        title: 'Meet the Founder – Obasa Toheeb O.',
        description: 'The person behind Edutech Consult. Learn about our leadership, mission, and vision for accessible student guidance.',
      },
      contact: {
        title: 'Contact Us',
        description: 'Reach the Edutech Consult advisory desk by email, contact form, or WhatsApp.',
      },
      'privacy-policy': {
        title: 'Privacy Policy',
        description:
          'Learn how Edutech Consult collects, uses, and protects your data, plus cookie and Google AdSense advertising disclosures.',
      },
      terms: {
        title: 'Terms and Conditions',
        description:
          'Terms and conditions governing use of Edutech Consult educational guides, external links, and optional advisory services.',
      },
      disclaimer: {
        title: 'Disclaimer',
        description:
          'Independence, official source verification, outcome disclaimer, and advertising disclosures for Edutech Consult.',
      },
      search: {
        title: route.query ? `Search: ${route.query}` : 'Search Archive',
        description: 'Search Edutech Consult articles, admission updates, scholarships, universities, and study resources.',
      },
      unsubscribe: {
        title: 'Newsletter Unsubscribe',
        description: 'Manage or unsubscribe your email address from Edutech Consult weekly education briefings.',
      },
      article: {
        title: 'Article Not Found',
        description: 'Browse Nigerian education guides and admission updates on Edutech Consult.',
      },
      scholarship: {
        title: 'Scholarship Not Found',
        description: 'Browse verified Nigerian and international scholarships on Edutech Consult.',
      },
      institution: {
        title: 'Institution Profile Not Found',
        description: 'Browse Nigerian universities, polytechnics, colleges of education, and admission updates.',
      },
      admin: {
        title: 'Admin Dashboard',
        description: 'Protected Firebase-backed CMS dashboard for Edutech Consult.',
      },
    };
    updatePageSeo(metaMap[route.page]);
  }, [route, displayedArticle, displayedScholarship, displayedInstitution, activeCategoryMeta, activeExamProfile]);

  // Protected Admin Route — dedicated full-viewport sidebar layout
  if (route.page === 'admin') {
    if (!authReady || adminCheckLoading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-navy-50">
          <BrandSpinner label="Verifying administrator session..." />
        </div>
      );
    }
    if (!isAdmin) {
      return <AdminLoginView onNavigate={navigate} />;
    }
    return <AdminDashboardShell onNavigate={navigate} onContentChanged={loadPublicConfig} />;
  }

  const topAnnouncement = announcements[0];
  const homepageBannerAd = ads.find((ad) => ad.placement === 'homepage_banner');

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {topAnnouncement && (
        <div className="w-full break-words border-b border-gold-200 bg-gold-50 px-4 py-2 text-center text-xs text-navy-900">
          <span className="font-semibold">{topAnnouncement.title}:</span>{' '}
          <span>{topAnnouncement.body}</span>
          {topAnnouncement.linkUrl && (
            <a
              href={topAnnouncement.linkUrl}
              target={topAnnouncement.linkUrl.startsWith('http') ? '_blank' : undefined}
              rel={topAnnouncement.linkUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="ml-2 inline-block break-words font-semibold underline decoration-gold-600 underline-offset-2"
            >
              {topAnnouncement.linkLabel || 'Learn more'}
            </a>
          )}
        </div>
      )}

      <Header route={route} onNavigate={navigate} />

      <main id="main-content" className="w-full min-w-0 flex-1">
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
            <BrandSpinner label="Loading Edutech Consult..." />
          </div>
        ) : (
          <div key={buildPath(route)} className="animate-page-enter w-full min-w-0">
        {route.page === 'home' ? (
          <>
            <HomeView
              articles={publishedArticles}
              scholarships={SCHOLARSHIPS}
              liveScholarships={liveScholarships}
              examGuides={EXAM_GUIDES}
              institutions={INSTITUTIONS}
              resources={STUDY_RESOURCES}
              founderProfile={founderProfile}
              onNavigate={navigate}
            />
            {homepageBannerAd && homepageBannerAd.targetUrl && (
              <div className="border-t border-slate-200 bg-slate-50 py-10">
                <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                    Sponsored Advertisement
                    {homepageBannerAd.sponsorName ? ` · ${homepageBannerAd.sponsorName}` : ''}
                  </p>
                  <a
                    href={homepageBannerAd.targetUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="mt-3 inline-block"
                  >
                    {homepageBannerAd.imageUrl ? (
                      <img
                        src={homepageBannerAd.imageUrl}
                        alt={homepageBannerAd.label}
                        referrerPolicy="no-referrer"
                        className="mx-auto max-h-28 w-auto border border-slate-200 object-contain"
                      />
                    ) : (
                      <span className="font-serif text-lg font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4">
                        {homepageBannerAd.label}
                      </span>
                    )}
                  </a>
                </div>
              </div>
            )}
          </>
        ) : route.page === 'admissions' ? (
          <CategoryHubView
            kicker="Admissions Desk"
            title="Admission Updates"
            description="Verified guides covering Post-UTME screening, aggregate calculations, JAMB CAPS verification, and departmental cut-off benchmarks across Nigerian institutions."
            category="Admission Updates"
            articles={publishedArticles}
            onNavigate={navigate}
          />
        ) : route.page === 'scholarships' ? (
          <ScholarshipsDirectoryView
            scholarships={liveScholarships}
            articles={publishedArticles}
            onNavigate={navigate}
          />
        ) : route.page === 'results' && route.examSlug ? (
          activeExamProfile ? (
            <ExamDetailView
              exam={activeExamProfile}
              articles={publishedArticles}
              onNavigate={navigate}
            />
          ) : (
            <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
              <h1 className="font-serif text-3xl font-bold text-navy-900">
                Examination page not found
              </h1>
              <p className="mt-3 text-sm text-slate-600">
                The examination information page you requested could not be found. Select an official examination board from the Results Centre.
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'results' })}
                className="mt-6 bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Open Results Centre
              </button>
            </div>
          )
        ) : route.page === 'results' ? (
          <ResultsCentreView examGuides={EXAM_GUIDES} articles={publishedArticles} onNavigate={navigate} />
        ) : route.page === 'universities' ? (
          <InstitutionDirectoryView
            institutions={liveInstitutions}
            admissionUpdates={liveAdmissionUpdates}
            onNavigate={navigate}
          />
        ) : route.page === 'resources' ? (
          <CategoryHubView
            kicker="Academic Preparation"
            title="Study Resources"
            description="Practical subject combination guides, realistic study schedules, and verification checklists tailored for UTME, WAEC, NECO, and Direct Entry candidates."
            category="Educational Resources"
            articles={publishedArticles}
            resources={STUDY_RESOURCES}
            onNavigate={navigate}
          />
        ) : route.page === 'consultation' ? (
          <ConsultationView siteSettings={siteSettings} />
        ) : route.page === 'about' ? (
          <AboutView onNavigate={navigate} />
        ) : route.page === 'founder' ? (
          <FounderProfileView
            profile={founderProfile}
            siteSettings={siteSettings}
            onNavigate={navigate}
          />
        ) : route.page === 'contact' ? (
          <ContactView siteSettings={siteSettings} />
        ) : route.page === 'privacy-policy' ? (
          <PrivacyPolicyView
            siteSettings={siteSettings}
            onNavigate={navigate}
            onOpenCookiePreferences={() => setCookieModalOpen(true)}
          />
        ) : route.page === 'terms' ? (
          <TermsView
            siteSettings={siteSettings}
            onNavigate={navigate}
            onOpenCookiePreferences={() => setCookieModalOpen(true)}
          />
        ) : route.page === 'disclaimer' ? (
          <DisclaimerView
            siteSettings={siteSettings}
            onNavigate={navigate}
            onOpenCookiePreferences={() => setCookieModalOpen(true)}
          />
        ) : route.page === 'unsubscribe' ? (
          <UnsubscribeView onNavigate={navigate} />
        ) : route.page === 'search' ? (
          <SearchResultsView
            initialQuery={route.query || ''}
            articles={publishedArticles}
            scholarships={SCHOLARSHIPS}
            liveScholarships={liveScholarships}
            institutions={INSTITUTIONS}
            liveInstitutions={liveInstitutions}
            resources={STUDY_RESOURCES}
            onNavigate={navigate}
          />
        ) : route.page === 'category' && activeCategoryMeta ? (
          <CategoryDirectoryPage
            categoryMeta={activeCategoryMeta}
            articles={publishedArticles}
            onNavigate={navigate}
          />
        ) : route.page === 'institution' && institutionPreviewLoading ? (
          <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
            <p className="font-serif text-xl text-navy-900">Loading institution profile...</p>
          </div>
        ) : route.page === 'institution' && displayedInstitution ? (
          <InstitutionDetailView
            institution={displayedInstitution}
            courses={activeInstitutionCourses}
            admissionUpdates={displayedInstitutionUpdates}
            onNavigate={navigate}
            isDraftPreview={displayedInstitution.status !== 'Published'}
            siteSettings={siteSettings}
          />
        ) : route.page === 'scholarship' && scholarshipPreviewLoading ? (
          <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
            <p className="font-serif text-xl text-navy-900">Loading scholarship...</p>
          </div>
        ) : route.page === 'scholarship' && displayedScholarship ? (
          <ScholarshipDetailView
            scholarship={displayedScholarship}
            relatedScholarships={relatedScholarships}
            onNavigate={navigate}
            isDraftPreview={displayedScholarship.status !== 'Published'}
            siteSettings={siteSettings}
          />
        ) : route.page === 'article' && previewLoading ? (
          <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
            <p className="font-serif text-xl text-navy-900">Loading article...</p>
          </div>
        ) : route.page === 'article' && displayedArticle ? (
          <ArticleDetailView
            article={displayedArticle}
            relatedArticles={relatedArticles}
            onNavigate={navigate}
            isDraftPreview={displayedArticle.status !== 'Published'}
            siteSettings={siteSettings}
          />
        ) : (
          <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
            <h1 className="font-serif text-3xl font-bold text-navy-900">
              {route.page === 'category'
                ? 'Category not found'
                : route.page === 'scholarship'
                  ? 'Scholarship not found'
                  : route.page === 'institution'
                    ? 'Institution not found'
                    : 'Article not found'}
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              {route.page === 'category'
                ? 'The category page you requested does not exist. Choose a valid category from the homepage.'
                : route.page === 'scholarship'
                  ? 'The scholarship you requested could not be found. It may be unpublished or removed.'
                  : route.page === 'institution'
                    ? 'The institution profile you requested could not be found. It may be unpublished or removed.'
                    : 'The article you requested could not be found. It may be unpublished or removed.'}
            </p>
            <button
              type="button"
              onClick={() =>
                navigate(
                  route.page === 'scholarship'
                    ? { page: 'scholarships' }
                    : route.page === 'institution'
                      ? { page: 'universities' }
                      : { page: 'home' }
                )
              }
              className="mt-6 bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              {route.page === 'scholarship'
                ? 'Browse Scholarships'
                : route.page === 'institution'
                  ? 'Browse Institutions Directory'
                  : 'Return to Homepage'}
            </button>
          </div>
        )}
          </div>
        )}
      </main>

      <Footer
        onNavigate={navigate}
        siteSettings={siteSettings}
        onOpenCookiePreferences={() => setCookieModalOpen(true)}
      />
      <WhatsAppWidget siteSettings={siteSettings} />
      <CookieConsentBanner
        forceOpen={cookieModalOpen}
        onCloseForceOpen={() => setCookieModalOpen(false)}
        onConsentChange={setCookieConsent}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
