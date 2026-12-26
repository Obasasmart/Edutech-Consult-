import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  Globe,
  GraduationCap,
  MapPin,
  Search,
  Star,
} from 'lucide-react';
import {
  Article,
  RouteState,
  Scholarship,
  SCHOLARSHIP_CATEGORIES,
  SCHOLARSHIP_FUNDING_TYPES,
  ScholarshipCategory,
  ScholarshipFundingType,
} from '../types/content';
import {
  formatScholarshipDate,
  getScholarshipTiming,
  isScholarshipInternational,
} from '../utils/scholarshipStatus';
import { ArticleMeta } from './ArticleMeta';
import { MediaFrame } from './MediaFrame';

type LevelQuickFilter =
  | 'All'
  | 'Undergraduate'
  | 'Postgraduate'
  | 'PhD'
  | 'Secondary School'
  | 'International';

interface ScholarshipsDirectoryViewProps {
  scholarships: Scholarship[];
  articles: Article[];
  onNavigate: (next: RouteState) => void;
}

export function ScholarshipsDirectoryView({
  scholarships,
  articles,
  onNavigate,
}: ScholarshipsDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelQuickFilter>('All');
  const [fundingFilter, setFundingFilter] = useState<'All' | ScholarshipFundingType>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ScholarshipCategory>('All');
  const [showExpired, setShowExpired] = useState(false);

  const enriched = useMemo(
    () =>
      scholarships.map((s) => ({
        scholarship: s,
        timing: getScholarshipTiming(s),
        isInternational: isScholarshipInternational(s),
      })),
    [scholarships]
  );

  const counts = useMemo(() => {
    const open = enriched.filter((e) => !e.timing.isExpired).length;
    const closingSoon = enriched.filter((e) => e.timing.isClosingSoon).length;
    const expired = enriched.filter((e) => e.timing.isExpired).length;
    return { open, closingSoon, expired };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched
      .filter(({ scholarship: s, timing, isInternational }) => {
        if (!showExpired && timing.isExpired) return false;
        if (fundingFilter !== 'All' && s.fundingType !== fundingFilter) return false;
        if (categoryFilter !== 'All' && !s.categories.includes(categoryFilter)) return false;

        if (levelFilter === 'International' && !isInternational) return false;
        if (
          levelFilter !== 'All' &&
          levelFilter !== 'International' &&
          s.studyLevel !== levelFilter &&
          s.studyLevel !== 'Multiple Levels'
        ) {
          return false;
        }

        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.institution.toLowerCase().includes(q) ||
          s.country.toLowerCase().includes(q) ||
          s.shortDescription.toLowerCase().includes(q) ||
          s.studyLevel.toLowerCase().includes(q) ||
          s.fundingType.toLowerCase().includes(q) ||
          s.categories.some((c) => c.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        // Always push expired scholarships below active ones when shown
        if (a.timing.isExpired !== b.timing.isExpired) return a.timing.isExpired ? 1 : -1;
        if (a.scholarship.featured !== b.scholarship.featured) return a.scholarship.featured ? -1 : 1;
        return a.scholarship.deadline.localeCompare(b.scholarship.deadline);
      });
  }, [enriched, searchQuery, levelFilter, fundingFilter, categoryFilter, showExpired]);

  const scholarshipArticles = useMemo(
    () => articles.filter((a) => a.category === 'Scholarships'),
    [articles]
  );

  const clearAllFilters = () => {
    setSearchQuery('');
    setLevelFilter('All');
    setFundingFilter('All');
    setCategoryFilter('All');
  };

  return (
    <div>
      {/* Header Banner */}
      <div className="border-b border-slate-200 bg-navy-50/70 py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
            Scholarships Directory
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl">
            Verified Scholarship Opportunities
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
            Browse verified Nigerian and international scholarships across undergraduate, postgraduate, PhD, and
            secondary school levels. Every listing links directly to the official sponsor application portal.
          </p>

          {scholarships.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-6 border-t border-slate-200 pt-5 text-xs">
              <p className="tabular-nums text-slate-700">
                <span className="font-serif text-xl font-bold text-navy-900">{counts.open}</span>{' '}
                open / upcoming
              </p>
              {counts.closingSoon > 0 && (
                <p className="tabular-nums text-amber-800">
                  <span className="font-serif text-xl font-bold">{counts.closingSoon}</span>{' '}
                  closing within 14 days
                </p>
              )}
              {counts.expired > 0 && (
                <p className="tabular-nums text-slate-500">
                  <span className="font-serif text-xl font-bold">{counts.expired}</span>{' '}
                  archived (expired)
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Search & Filter Controls */}
        <div className="space-y-5 border-b border-slate-200 pb-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-lg">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scholarship name, institution, country, or keyword..."
                aria-label="Search scholarships"
                className="h-12 w-full border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={fundingFilter}
                onChange={(e) => setFundingFilter(e.target.value as 'All' | ScholarshipFundingType)}
                aria-label="Filter by funding type"
                className="h-12 w-full max-w-full border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-navy-900 focus:outline-none sm:w-auto"
              >
                <option value="All">All Funding Types</option>
                {SCHOLARSHIP_FUNDING_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | ScholarshipCategory)}
                aria-label="Filter by scholarship category"
                className="h-12 w-full max-w-full border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-navy-900 focus:outline-none sm:w-auto"
              >
                <option value="All">All Categories</option>
                {SCHOLARSHIP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {counts.expired > 0 && (
                <label className="inline-flex h-12 cursor-pointer items-center gap-2 border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-navy-900">
                  <input
                    type="checkbox"
                    checked={showExpired}
                    onChange={(e) => setShowExpired(e.target.checked)}
                    className="h-4 w-4 accent-navy-900"
                  />
                  Include expired ({counts.expired})
                </label>
              )}
            </div>
          </div>

          {/* Quick Level / Region Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter scholarships by study level">
            {(
              ['All', 'Undergraduate', 'Postgraduate', 'PhD', 'Secondary School', 'International'] as const
            ).map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLevelFilter(lvl)}
                  className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-navy-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Directory Results */}
        <div className="mt-8">
          <div className="mb-6 flex items-center justify-between gap-4 text-xs text-slate-600">
            <p className="tabular-nums">
              Showing <span className="font-semibold text-navy-900">{filtered.length}</span>{' '}
              {showExpired ? 'scholarships' : 'open & upcoming scholarships'}
            </p>
            {(searchQuery || levelFilter !== 'All' || fundingFilter !== 'All' || categoryFilter !== 'All') && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-navy-700"
              >
                Reset filters
              </button>
            )}
          </div>

          {scholarships.length === 0 ? (
            <div className="border border-slate-200 bg-slate-50 p-10 text-center">
              <GraduationCap className="mx-auto h-10 w-10 text-gold-700" aria-hidden="true" />
              <h2 className="mt-4 font-serif text-2xl font-bold text-navy-900">
                No verified scholarships published yet
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                Our editorial team publishes only verified scholarship announcements with official sponsor links. Check
                back soon or explore our scholarship guides below.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'consultation' })}
                className="mt-6 inline-flex min-h-[42px] items-center gap-2 bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                Request Scholarship Guidance
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="border border-slate-200 bg-slate-50 p-10 text-center">
              <p className="font-serif text-xl font-semibold text-navy-900">No matching scholarships found</p>
              <p className="mt-2 text-sm text-slate-600">
                Try clearing a filter or searching by a broader country, sponsor, or keyword.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 inline-flex min-h-[40px] items-center border border-navy-900 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-900 hover:text-white"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map(({ scholarship: s, timing }) => (
                <article
                  key={s.id}
                  className={`flex flex-col justify-between border bg-white transition-colors ${
                    timing.isExpired
                      ? 'border-slate-200 opacity-85'
                      : 'border-slate-200 hover:border-navy-900'
                  }`}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'scholarship', slug: s.slug })}
                      className="group block w-full text-left"
                    >
                      {s.featuredImageUrl ? (
                        <MediaFrame
                          src={s.featuredImageUrl}
                          alt={s.featuredImageAlt || s.title}
                          aspectClass="aspect-[16/10]"
                          fallbackTitle={s.institution || s.title}
                        />
                      ) : (
                        <div className="flex aspect-[16/10] flex-col justify-between bg-navy-900 p-5 text-white">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-gold-400">
                            <span>{s.fundingType}</span>
                            <span>{s.studyLevel}</span>
                          </div>
                          <p className="font-serif text-lg font-bold leading-snug line-clamp-2">
                            {s.institution}
                          </p>
                        </div>
                      )}
                    </button>

                    <div className="p-5">
                      {/* Automated Status Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                        <span
                          className={`inline-flex items-center gap-1 border px-2 py-0.5 ${
                            timing.isExpired
                              ? 'border-slate-300 bg-slate-100 text-slate-700'
                              : timing.isClosingSoon
                                ? 'border-amber-300 bg-amber-50 text-amber-900'
                                : timing.isUpcoming
                                  ? 'border-navy-200 bg-navy-50 text-navy-900'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {timing.isClosingSoon && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                          {timing.shortLabel}
                        </span>

                        {s.featured && !timing.isExpired && (
                          <span className="inline-flex items-center gap-1 text-gold-700">
                            <Star className="h-3 w-3 fill-gold-500 text-gold-600" aria-hidden="true" />
                            Featured
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'scholarship', slug: s.slug })}
                        className="group mt-3 block w-full text-left"
                      >
                        <h2 className="font-serif text-xl font-bold leading-snug text-navy-900 group-hover:text-navy-700 line-clamp-2">
                          {s.title}
                        </h2>
                      </button>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-700">
                        {s.shortDescription}
                      </p>

                      <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Globe className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                          <span className="truncate font-medium text-slate-800">{s.institution}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                          <span>
                            {s.country} · {s.fundingType} · {s.studyLevel}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          {timing.isExpired ? (
                            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                          ) : (
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                          )}
                          <span className={timing.isClosingSoon ? 'font-semibold text-amber-900' : ''}>
                            Deadline: {formatScholarshipDate(s.deadline)}
                            {!timing.isExpired && timing.daysRemaining !== null
                              ? ` (${timing.daysRemaining === 0 ? 'today' : `${timing.daysRemaining}d left`})`
                              : ''}
                          </span>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'scholarship', slug: s.slug })}
                      className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                    >
                      {timing.isExpired ? 'View Closed Archive' : 'View Details & Apply'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Category Quick Browse */}
        <section className="mt-16 border-t border-slate-200 pt-10">
          <h2 className="font-serif text-2xl font-bold text-navy-900">Browse by Scholarship Category</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SCHOLARSHIP_CATEGORIES.map((cat) => {
              const activeCount = enriched.filter(
                (e) => !e.timing.isExpired && e.scholarship.categories.includes(cat)
              ).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex flex-col justify-between border border-slate-200 bg-white p-4 text-left transition-colors hover:border-navy-900"
                >
                  <span className="text-sm font-semibold capitalize text-navy-900">{cat}</span>
                  <span className="mt-2 font-mono text-xs tabular-nums text-slate-600">
                    {activeCount} open
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Related Editorial Scholarship Guides */}
        {scholarshipArticles.length > 0 && (
          <section className="mt-16 border-t border-navy-900 pt-10">
            <h2 className="font-serif text-2xl font-bold text-navy-900">In-Depth Scholarship Guides</h2>
            <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
              {scholarshipArticles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                  className="group border-t border-slate-200 pt-4 text-left"
                >
                  <ArticleMeta
                    category={art.category}
                    publishedAt={art.publishedAt}
                    readTimeMinutes={art.readTimeMinutes}
                  />
                  <h3 className="mt-2 font-serif text-lg font-semibold text-navy-900 group-hover:text-navy-700">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-700">{art.excerpt}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
