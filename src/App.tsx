/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboardShell } from './components/admin/AdminDashboardShell';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { ArticleDetailView } from './components/ArticleDetailView';
import { ConsultationView } from './components/ConsultationView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import {
  AboutView,
  CategoryDirectoryPage,
  CategoryHubView,
  ContactView,
  ResultsHubView,
  ScholarshipsHubView,
  SearchResultsView,
  UniversitiesHubView,
  UnsubscribeView,
} from './components/SectionHubViews';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EXAM_GUIDES, INSTITUTIONS, SCHOLARSHIPS, STUDY_RESOURCES } from './data/seedData';
import {
  DEFAULT_SITE_SETTINGS,
  getArticleBySlugAdmin,
  getSiteSettings,
  listActiveAds,
  listActiveAnnouncements,
  subscribePublishedArticles,
} from './services/firestoreService';
import {
  Advertisement,
  Announcement,
  Article,
  getCategoryBySlug,
  RouteState,
  SiteSettings,
} from './types/content';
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
  'contact',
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
  if (head === 'category' && segments[1]) {
    return { page: 'category', categorySlug: decodeURIComponent(segments[1]) };
  }
  if (head === 'search') {
    const params = new URLSearchParams(queryPart || '');
    return { page: 'search', query: params.get('q') || '' };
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
  if (route.page === 'category' && route.categorySlug) {
    return `/category/${encodeURIComponent(route.categorySlug)}`;
  }
  if (route.page === 'search') {
    return route.query ? `/search?q=${encodeURIComponent(route.query)}` : '/search';
  }
  return `/${route.page}`;
}

function AppRouter() {
  const { authReady, isAdmin, adminCheckLoading } = useAuth();

  const [route, setRoute] = useState<RouteState>(() => parseLocation());
  const [liveArticles, setLiveArticles] = useState<Article[]>([]);
  const [adminPreviewArticle, setAdminPreviewArticle] = useState<Article | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [articlesReady, setArticlesReady] = useState(false);
  const [configReady, setConfigReady] = useState(false);

  const loadPublicConfig = useCallback(async () => {
    try {
      const [anns, adList, cfg] = await Promise.all([
        listActiveAnnouncements(),
        listActiveAds(),
        getSiteSettings(),
      ]);
      setAnnouncements(anns);
      setAds(adList);
      setSiteSettings(cfg);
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

  const loading = !articlesReady || !configReady;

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

  useEffect(() => {
    if (route.page === 'article' && displayedArticle) {
      updatePageSeo({
        title: displayedArticle.title,
        description: displayedArticle.excerpt,
        article: displayedArticle,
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
      contact: {
        title: 'Contact Us',
        description: 'Reach the Edutech Consult advisory desks in Lagos and Abuja or message us directly on WhatsApp.',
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
      admin: {
        title: 'Admin Dashboard',
        description: 'Protected Firebase-backed CMS dashboard for Edutech Consult.',
      },
    };
    updatePageSeo(metaMap[route.page]);
  }, [route, displayedArticle, activeCategoryMeta]);

  // Protected Admin Route — dedicated full-viewport sidebar layout
  if (route.page === 'admin') {
    if (!authReady || adminCheckLoading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-navy-50">
          <p className="font-serif text-lg text-navy-900">Verifying administrator session...</p>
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
        <div className="border-b border-gold-200 bg-gold-50 px-4 py-2 text-center text-xs text-navy-900">
          <span className="font-semibold">{topAnnouncement.title}:</span>{' '}
          <span>{topAnnouncement.body}</span>
          {topAnnouncement.linkUrl && (
            <a
              href={topAnnouncement.linkUrl}
              target={topAnnouncement.linkUrl.startsWith('http') ? '_blank' : undefined}
              rel={topAnnouncement.linkUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="ml-2 font-semibold underline decoration-gold-600 underline-offset-2"
            >
              {topAnnouncement.linkLabel || 'Learn more'}
            </a>
          )}
        </div>
      )}

      <Header route={route} onNavigate={navigate} />

      <main id="main-content" className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
            <p className="font-serif text-xl text-navy-900">Loading Edutech Consult...</p>
          </div>
        ) : route.page === 'home' ? (
          <>
            <HomeView
              articles={publishedArticles}
              scholarships={SCHOLARSHIPS}
              examGuides={EXAM_GUIDES}
              institutions={INSTITUTIONS}
              resources={STUDY_RESOURCES}
              onNavigate={navigate}
            />
            {homepageBannerAd && (
              <div className="border-t border-slate-200 bg-slate-50 py-8">
                <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                    Sponsored{homepageBannerAd.sponsorName ? ` · ${homepageBannerAd.sponsorName}` : ''}
                  </p>
                  <a
                    href={homepageBannerAd.targetUrl || '#'}
                    target={homepageBannerAd.targetUrl?.startsWith('http') ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="mt-2 inline-block"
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
          <ScholarshipsHubView
            scholarships={SCHOLARSHIPS}
            articles={publishedArticles}
            onNavigate={navigate}
          />
        ) : route.page === 'results' ? (
          <ResultsHubView examGuides={EXAM_GUIDES} articles={publishedArticles} onNavigate={navigate} />
        ) : route.page === 'universities' ? (
          <UniversitiesHubView institutions={INSTITUTIONS} onNavigate={navigate} />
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
        ) : route.page === 'contact' ? (
          <ContactView siteSettings={siteSettings} />
        ) : route.page === 'unsubscribe' ? (
          <UnsubscribeView onNavigate={navigate} />
        ) : route.page === 'search' ? (
          <SearchResultsView
            initialQuery={route.query || ''}
            articles={publishedArticles}
            scholarships={SCHOLARSHIPS}
            institutions={INSTITUTIONS}
            resources={STUDY_RESOURCES}
            onNavigate={navigate}
          />
        ) : route.page === 'category' && activeCategoryMeta ? (
          <CategoryDirectoryPage
            categoryMeta={activeCategoryMeta}
            articles={publishedArticles}
            onNavigate={navigate}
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
              {route.page === 'category' ? 'Category not found' : 'Article not found'}
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              {route.page === 'category'
                ? 'The category page you requested does not exist. Choose a valid category from the homepage.'
                : 'The article you requested could not be found. It may be unpublished or removed.'}
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="mt-6 bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              Return to Homepage
            </button>
          </div>
        )}
      </main>

      <Footer onNavigate={navigate} siteSettings={siteSettings} />
      <WhatsAppWidget siteSettings={siteSettings} />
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
