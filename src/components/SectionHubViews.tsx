import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, MessageCircle, Search } from 'lucide-react';
import { BRAND_IMAGES } from '../data/seedData';
import { submitEnquiry } from '../services/firestoreService';
import {
  Article,
  ArticleCategory,
  CATEGORY_DIRECTORY,
  CategoryMeta,
  DirectoryInstitution,
  ExamGuide,
  Institution,
  InstitutionType,
  RouteState,
  Scholarship,
  ScholarshipRecord,
  SiteSettings,
  StudyResource,
} from '../types/content';
import { formatScholarshipDate, getScholarshipTiming } from '../utils/scholarshipStatus';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER, WHATSAPP_LINK } from '../utils/seo';
import { ArticleMeta } from './ArticleMeta';
import { MediaFrame } from './MediaFrame';

interface SectionHeaderProps {
  kicker: string;
  title: string;
  description: string;
}

function SectionHeader({ kicker, title, description }: SectionHeaderProps) {
  return (
    <div className="border-b border-slate-200 bg-navy-50/70 py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">{kicker}</p>
        <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">{description}</p>
      </div>
    </div>
  );
}

/* ---------------- Category Listing View (Admissions, Resources) ---------------- */
export function CategoryHubView({
  kicker,
  title,
  description,
  category,
  articles,
  resources,
  onNavigate,
}: {
  kicker: string;
  title: string;
  description: string;
  category: ArticleCategory;
  articles: Article[];
  resources?: StudyResource[];
  onNavigate: (next: RouteState) => void;
}) {
  const [filterText, setFilterText] = useState('');

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return articles.filter(
      (a) =>
        a.category === category &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          (a.institution?.toLowerCase().includes(q) ?? false))
    );
  }, [articles, category, filterText]);

  return (
    <div>
      <SectionHeader kicker={kicker} title={title} description={description} />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-600 tabular-nums">
            Showing <span className="font-semibold text-navy-900">{filtered.length}</span> published guides
          </p>
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`Filter ${category.toLowerCase()}...`}
              aria-label={`Filter ${category}`}
              className="h-11 w-full border border-slate-300 bg-white pl-9 pr-4 text-sm focus:border-navy-900 focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="border border-slate-200 bg-slate-50 p-10 text-center">
            <p className="font-serif text-xl font-semibold text-navy-900">No matching guides found</p>
            <p className="mt-2 text-sm text-slate-600">Try clearing your filter keyword to browse all articles.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((article) => (
              <article key={article.id} className="flex flex-col border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: article.slug })}
                  className="group block w-full text-left"
                >
                  {article.imageUrl && (
                    <MediaFrame
                      src={article.imageUrl}
                      alt={article.imageAlt || article.title}
                      aspectClass="aspect-[4/3]"
                      className="mb-4"
                      fallbackTitle={article.institution || article.title}
                    />
                  )}
                  <ArticleMeta
                    category={article.category}
                    publishedAt={article.publishedAt}
                    readTimeMinutes={article.readTimeMinutes}
                    extra={article.institution}
                  />
                  <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-navy-900 group-hover:text-navy-700">
                    {article.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{article.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                    Read guide
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              </article>
            ))}
          </div>
        )}

        {resources && resources.length > 0 && (
          <div className="mt-16 border-t border-navy-900 pt-10">
            <h2 className="font-serif text-2xl font-bold text-navy-900">Structured Student Checklists &amp; Toolkits</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {resources.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: res.articleSlug })}
                  className="group border border-slate-200 p-6 text-left transition-colors hover:border-navy-900"
                >
                  <p className="text-xs font-semibold text-gold-700">
                    {res.level} · {res.format}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-navy-900 group-hover:text-navy-700">
                    {res.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{res.summary}</p>
                  <p className="mt-3 text-xs text-slate-600">Focus: {res.subjectArea}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Scholarships Hub View ---------------- */
export function ScholarshipsHubView({
  scholarships,
  articles,
  onNavigate,
}: {
  scholarships: ScholarshipRecord[];
  articles: Article[];
  onNavigate: (next: RouteState) => void;
}) {
  const [regionFilter, setRegionFilter] = useState<'All' | 'Nigeria' | 'International'>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | 'Undergraduate' | 'Postgraduate'>('All');

  const filtered = scholarships.filter((s) => {
    const okRegion = regionFilter === 'All' || s.region === regionFilter;
    const okLevel = levelFilter === 'All' || s.level === levelFilter;
    return okRegion && okLevel;
  });

  const scholarshipArticles = articles.filter((a) => a.category === 'Scholarships');

  return (
    <div>
      <SectionHeader
        kicker="Scholarships Directory"
        title="Verified Scholarship Opportunities"
        description="Explore undergraduate and postgraduate funding programmes accessible to Nigerian students across federal, corporate, and international sponsors."
      />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-wrap items-center gap-4 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap gap-2">
            {(['All', 'Nigeria', 'International'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegionFilter(r)}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold transition-colors ${
                  regionFilter === r
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                }`}
              >
                {r === 'All' ? 'All Regions' : r}
              </button>
            ))}
          </div>
          <span className="hidden h-6 w-px bg-slate-200 sm:inline-block" aria-hidden="true" />
          <div className="flex flex-wrap gap-2">
            {(['All', 'Undergraduate', 'Postgraduate'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevelFilter(l)}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold transition-colors ${
                  levelFilter === l
                    ? 'bg-gold-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-gold-600'
                }`}
              >
                {l === 'All' ? 'All Levels' : l}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {filtered.map((item) => (
            <div key={item.id} className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-7">
                <p className="text-xs font-semibold text-gold-700">
                  {item.level} · {item.region} · {item.provider}
                </p>
                <h2 className="mt-1 break-words font-serif text-2xl font-bold text-navy-900">{item.title}</h2>
                <p className="mt-2 break-words text-sm leading-relaxed text-slate-700">{item.eligibilitySummary}</p>
              </div>
              <div className="flex min-w-0 flex-col justify-between gap-2 text-xs text-slate-600 lg:col-span-3">
                <p className="break-words">
                  <span className="font-semibold text-navy-900">Coverage:</span> {item.coverage}
                </p>
                <p className="tabular-nums">
                  <span className="font-semibold text-navy-900">Cycle:</span> {item.deadlineLabel}
                </p>
              </div>
              <div className="min-w-0 lg:col-span-2 lg:text-right">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: item.articleSlug })}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-navy-900 px-4 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-900 hover:text-white"
                >
                  Read guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {scholarshipArticles.length > 0 && (
          <div className="mt-14">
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
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Results Hub View (WAEC/NECO/JAMB) ---------------- */
export function ResultsHubView({
  examGuides,
  articles,
  onNavigate,
}: {
  examGuides: ExamGuide[];
  articles: Article[];
  onNavigate: (next: RouteState) => void;
}) {
  const resultArticles = articles.filter((a) =>
    ['WAEC Updates', 'NECO Updates', 'JAMB Updates', 'GCE Updates'].includes(a.category)
  );

  return (
    <div>
      <SectionHeader
        kicker="Examination Checking Desk"
        title="WAEC, NECO, JAMB &amp; NABTEB Results"
        description="Accurate, step-by-step verification procedures for checking examination scores safely and uploading O-level results to JAMB CAPS."
      />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {examGuides.map((guide, i) => (
            <article key={guide.id} className="border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-xs font-medium text-gold-700 tabular-nums">
                  0{i + 1}. {guide.body}
                </span>
                <span className="text-xs text-slate-600">{guide.updatedLabel}</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-bold text-navy-900">{guide.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{guide.summary}</p>
              <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-800">
                {guide.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: guide.articleSlug })}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-navy-700"
                >
                  Open detailed walkthrough
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {guide.officialUrl && (
                  <a
                    href={guide.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-navy-900 hover:decoration-gold-600"
                  >
                    {guide.officialLabel || 'Official portal'}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        <div className="mt-14 border-t border-navy-900 pt-10">
          <h2 className="font-serif text-2xl font-bold text-navy-900">Related Examination Articles</h2>
          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            {resultArticles.map((art) => (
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
                <h3 className="mt-2 font-serif text-xl font-semibold text-navy-900 group-hover:text-navy-700">
                  {art.title}
                </h3>
                <p className="mt-2 text-sm text-slate-700">{art.excerpt}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Universities Directory View ---------------- */
export function UniversitiesHubView({
  institutions,
  onNavigate,
}: {
  institutions: Institution[];
  onNavigate: (next: RouteState) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<'All' | InstitutionType>('All');
  const [searchText, setSearchText] = useState('');

  const filtered = institutions.filter((inst) => {
    const matchesType = typeFilter === 'All' || inst.type === typeFilter;
    const q = searchText.trim().toLowerCase();
    const matchesQ =
      !q ||
      inst.name.toLowerCase().includes(q) ||
      inst.shortName.toLowerCase().includes(q) ||
      inst.state.toLowerCase().includes(q) ||
      inst.popularCourses.some((c) => c.toLowerCase().includes(q));
    return matchesType && matchesQ;
  });

  return (
    <div>
      <SectionHeader
        kicker="Tertiary Directory"
        title="Nigerian Universities &amp; Polytechnics"
        description="Compare ownership type, location, indicative UTME score benchmarks, and popular accredited courses across key Nigerian institutions."
      />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {(['All', 'Federal University', 'State University', 'Private University', 'Polytechnic'] as const).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`min-h-[40px] px-4 py-2 text-xs font-semibold transition-colors ${
                    typeFilter === type
                      ? 'bg-navy-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                  }`}
                >
                  {type}
                </button>
              )
            )}
          </div>
          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search school, state, course..."
              aria-label="Search institutions"
              className="h-11 w-full border border-slate-300 bg-white pl-9 pr-4 text-sm focus:border-navy-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                <th className="px-5 py-3.5">Institution</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Location</th>
                <th className="px-4 py-3.5 text-right">UTME Benchmark</th>
                <th className="px-4 py-3.5">Notable Courses</th>
                <th className="px-5 py-3.5 text-right">Guides</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filtered.map((inst) => (
                <tr key={inst.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-serif text-base font-semibold text-navy-900">
                      {inst.name}{' '}
                      <span className="font-sans text-xs font-medium text-slate-600">({inst.shortName})</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{inst.admissionNote}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-700">{inst.type}</td>
                  <td className="px-4 py-4 text-xs text-slate-700">
                    {inst.city}, {inst.state}
                  </td>
                  <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums text-navy-900">
                    {inst.jambBenchmark}
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-700">{inst.popularCourses.slice(0, 3).join(', ')}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <a
                        href={inst.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-navy-900 hover:underline"
                      >
                        Portal
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'search', query: inst.shortName })}
                        className="text-xs font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-navy-700"
                      >
                        Guides
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-600">
          Note: UTME benchmarks shown are historical reference baselines. Always verify current departmental cut-off
          marks on each institution’s official portal.
        </p>
      </div>
    </div>
  );
}

/* ---------------- About Us View ---------------- */
export function AboutView({ onNavigate }: { onNavigate: (next: RouteState) => void }) {
  return (
    <div>
      <SectionHeader
        kicker="About Edutech Consult"
        title="Trusted information for Nigerian students and families"
        description="Founded to eliminate misinformation around university admissions, examination procedures, and scholarship eligibility across Nigeria."
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <h2 className="font-serif text-3xl font-bold text-navy-900">Our Editorial Standard</h2>
            <p className="mt-4 text-base leading-relaxed text-slate-700">
              Every academic season, thousands of Nigerian candidates lose admission opportunities due to rushed social
              media rumours, incorrect subject combinations, or missed upload deadlines on JAMB CAPS. Edutech Consult
              publishes clear, structured guides grounded in official institutional brochures and examination council
              procedures.
            </p>
            <p className="mt-4 text-base leading-relaxed text-slate-700">
              We operate strictly as an independent education information and advisory organisation. We do not sell
              examination scores, alter admission lists, or collect unauthorised agency fees on behalf of JAMB, WAEC,
              NECO, or any tertiary institution.
            </p>
            <div className="mt-10 grid grid-cols-1 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-3">
              <div>
                <p className="font-serif text-2xl font-bold text-navy-900">Clarity</p>
                <p className="mt-1 text-sm text-slate-600">Plain-language breakdowns of complex admission rules.</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-navy-900">Integrity</p>
                <p className="mt-1 text-sm text-slate-600">Transparent guidance with zero false guarantees.</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-navy-900">Accessibility</p>
                <p className="mt-1 text-sm text-slate-600">Mobile-first reading designed for students nationwide.</p>
              </div>
            </div>

            <div className="mt-10 border-t border-slate-200 pt-8">
              <h3 className="font-serif text-2xl font-bold text-navy-900">Editorial &amp; Verification Policy</h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
                <li>
                  <strong>Named Authors &amp; Dates:</strong> Every guide carries a clear author credit, publication date,
                  and updated date whenever requirements change.
                </li>
                <li>
                  <strong>Official Sources First:</strong> Scholarship, institution, and examination notices link directly
                  to verified institutional or government portals (<span className="font-mono text-xs">.gov.ng</span>,{' '}
                  <span className="font-mono text-xs">.edu.ng</span>, or official sponsor sites) whenever available.
                </li>
                <li>
                  <strong>Advertising Independence:</strong> Sponsored placements or approved advertising never determine
                  our editorial coverage, cut-off guidance, or scholarship recommendations.
                </li>
              </ul>
              <div className="mt-6 flex flex-wrap gap-4 text-xs font-semibold text-navy-900">
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'privacy-policy' });
                  }}
                  className="underline decoration-gold-600 underline-offset-4 hover:text-gold-700"
                >
                  Privacy Policy
                </a>
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'terms' });
                  }}
                  className="underline decoration-gold-600 underline-offset-4 hover:text-gold-700"
                >
                  Terms and Conditions
                </a>
                <a
                  href="/disclaimer"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ page: 'disclaimer' });
                  }}
                  className="underline decoration-gold-600 underline-offset-4 hover:text-gold-700"
                >
                  Disclaimer
                </a>
              </div>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <MediaFrame
              src={BRAND_IMAGES.universitySenate}
              alt="Stately modern Nigerian university senate building courtyard in sunlight"
              aspectClass="aspect-[4/3]"
              caption="Supporting prospective undergraduates, Direct Entry applicants, and postgraduate scholars across Nigeria."
            />
            <div className="mt-6 border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'consultation' })}
                className="inline-flex min-h-[44px] items-center gap-2 bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
              >
                Speak With Our Advisory Team
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Contact Us View ---------------- */
export function ContactView({ siteSettings }: { siteSettings?: SiteSettings }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Admission Guidance');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const contactEmail = siteSettings?.contactEmail || 'advisory@edutechconsult.ng';
  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const officeLocations = siteSettings?.officeLocations || 'Online Student Advisory Desk (Nigeria)';
  const officeHours = siteSettings?.officeHours || 'Mon–Sat, 8:30am – 6:00pm WAT';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || message.trim().length < 5) {
      setSubmitError('Please fill in your name, valid email, and a message of at least 5 characters.');
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      await submitEnquiry({
        name,
        email,
        phone,
        subject,
        message,
        source: 'contact',
      });
      setSubmitted(true);
    } catch {
      setSubmitError('Could not save your enquiry right now. Please try again or reach us via WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummary = `Hello Edutech Consult, my name is ${name || 'a student'}. Subject: ${subject}. ${message}`;

  return (
    <div>
      <SectionHeader
        kicker="Contact Us"
        title="Reach the Edutech Consult Desk"
        description="Have a correction, editorial inquiry, institutional partnership question, or student support request? Send us a message or connect via WhatsApp."
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="min-w-0 space-y-8 lg:col-span-5">
            <div>
              <h2 className="font-serif text-2xl font-bold text-navy-900">Advisory Offices</h2>
              <p className="mt-3 break-words text-sm leading-relaxed text-slate-700">{officeLocations}</p>
              <p className="mt-2 text-sm tabular-nums text-slate-600">{officeHours}</p>
            </div>
            <div className="border-t border-slate-200 pt-6">
              <h3 className="text-sm font-semibold text-navy-900">Direct Channels</h3>
              <p className="mt-2 break-words text-sm text-slate-700">
                Email:{' '}
                <a href={`mailto:${contactEmail}`} className="break-all font-semibold text-navy-900 underline">
                  {contactEmail}
                </a>
              </p>
              <p className="mt-1.5 break-words text-sm text-slate-700">
                WhatsApp: <span className="font-semibold tabular-nums text-navy-900">{waNumber}</span>
              </p>
              <a
                href={buildWhatsappLink(waNumber, 'Hello Edutech Consult, I would like to make an inquiry.')}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
              >
                <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
                Message on WhatsApp
              </a>
            </div>
          </div>

          <div className="min-w-0 border border-slate-200 bg-white p-5 sm:p-8 lg:col-span-7">
            <h2 className="font-serif text-2xl font-bold text-navy-900">Send an Enquiry</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Enquiries submitted here are saved securely for review by the Edutech Consult advisory team.
            </p>

            {submitError && (
              <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {submitError}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    required
                    maxLength={120}
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setSubmitted(false);
                    }}
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    required
                    maxLength={160}
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSubmitted(false);
                    }}
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Phone / WhatsApp (optional)
                  </label>
                  <input
                    id="contact-phone"
                    maxLength={40}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g., 0803 000 0000"
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option>Admission Guidance</option>
                    <option>Scholarship Question</option>
                    <option>WAEC / NECO / JAMB Verification</option>
                    <option>Editorial Correction or Feedback</option>
                    <option>Privacy or Data Request</option>
                    <option>Advertising / Sponsorship Inquiry</option>
                    <option>Institutional Partnership</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-msg" className="mb-1.5 block text-xs font-semibold text-slate-800">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  required
                  minLength={5}
                  maxLength={4000}
                  rows={4}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setSubmitted(false);
                  }}
                  className="w-full border border-slate-300 p-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  placeholder="Share your question clearly..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {submitting ? 'Sending enquiry...' : 'Submit Enquiry'}
              </button>
              <p className="text-[11px] leading-relaxed text-slate-500">
                By submitting this form, you acknowledge our{' '}
                <a href="/privacy-policy" className="underline hover:text-navy-900">
                  Privacy Policy
                </a>
                . Please never include examination PINs, tokens, or passwords in your message. We aim to respond to
                editorial correction and support enquiries within 1–2 business days.
              </p>
            </form>

            {submitted && (
              <div role="status" className="mt-6 border border-gold-200 bg-gold-50 p-4 text-sm text-navy-900">
                <p className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  Your enquiry has been received by our advisory desk
                </p>
                <p className="mt-1.5 text-xs text-slate-700">
                  For faster follow-up, you can also send a summary directly via WhatsApp:
                </p>
                <a
                  href={buildWhatsappLink(waNumber, whatsappSummary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4"
                >
                  Open pre-filled message in WhatsApp
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Unified Search Results View ---------------- */
export function SearchResultsView({
  initialQuery,
  articles,
  scholarships,
  liveScholarships = [],
  institutions,
  liveInstitutions = [],
  resources,
  onNavigate,
}: {
  initialQuery: string;
  articles: Article[];
  scholarships: ScholarshipRecord[];
  liveScholarships?: Scholarship[];
  institutions: Institution[];
  liveInstitutions?: DirectoryInstitution[];
  resources: StudyResource[];
  onNavigate: (next: RouteState) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const q = query.trim().toLowerCase();

  const matchedArticles = useMemo(
    () =>
      !q
        ? articles
        : articles.filter(
            (a) =>
              a.title.toLowerCase().includes(q) ||
              a.excerpt.toLowerCase().includes(q) ||
              a.category.toLowerCase().includes(q) ||
              (a.institution?.toLowerCase().includes(q) ?? false)
          ),
    [articles, q]
  );

  const matchedLiveScholarships = useMemo(
    () =>
      !q
        ? []
        : liveScholarships.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.institution.toLowerCase().includes(q) ||
              s.country.toLowerCase().includes(q) ||
              s.shortDescription.toLowerCase().includes(q) ||
              s.studyLevel.toLowerCase().includes(q) ||
              s.fundingType.toLowerCase().includes(q) ||
              s.categories.some((c) => c.toLowerCase().includes(q))
          ),
    [liveScholarships, q]
  );

  const matchedScholarships = useMemo(
    () =>
      !q
        ? []
        : scholarships.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.provider.toLowerCase().includes(q) ||
              s.eligibilitySummary.toLowerCase().includes(q)
          ),
    [scholarships, q]
  );

  const matchedLiveInstitutions = useMemo(
    () =>
      !q
        ? []
        : liveInstitutions.filter(
            (i) =>
              i.name.toLowerCase().includes(q) ||
              (i.shortName?.toLowerCase().includes(q) ?? false) ||
              i.state.toLowerCase().includes(q) ||
              i.city.toLowerCase().includes(q) ||
              i.type.toLowerCase().includes(q)
          ),
    [liveInstitutions, q]
  );

  const matchedInstitutions = useMemo(
    () =>
      !q
        ? []
        : institutions.filter(
            (i) =>
              i.name.toLowerCase().includes(q) ||
              i.shortName.toLowerCase().includes(q) ||
              i.state.toLowerCase().includes(q) ||
              i.popularCourses.some((c) => c.toLowerCase().includes(q))
          ),
    [institutions, q]
  );

  const matchedResources = useMemo(
    () =>
      !q
        ? []
        : resources.filter(
            (r) =>
              r.title.toLowerCase().includes(q) ||
              r.summary.toLowerCase().includes(q) ||
              r.subjectArea.toLowerCase().includes(q)
          ),
    [resources, q]
  );

  const totalCount =
    matchedArticles.length +
    matchedLiveScholarships.length +
    matchedScholarships.length +
    matchedLiveInstitutions.length +
    matchedInstitutions.length +
    matchedResources.length;

  return (
    <div>
      <SectionHeader
        kicker="Search Archive"
        title={q ? `Results for “${query}”` : 'Search Edutech Consult'}
        description="Search across admission updates, scholarship listings, examination guides, Nigerian universities, and study handbooks."
      />
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="relative mb-8">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try UNILAG, MTN, WAEC, Engineering, or Direct Entry..."
            aria-label="Search Edutech Consult"
            className="h-14 w-full border border-slate-300 bg-white pl-12 pr-4 text-base text-slate-900 focus:border-navy-900 focus:outline-none"
          />
        </div>

        <p className="mb-8 text-sm text-slate-600 tabular-nums">
          <span className="font-semibold text-navy-900">{totalCount}</span> matching{' '}
          {totalCount === 1 ? 'record' : 'records'} found
        </p>

        {totalCount === 0 ? (
          <div className="border border-slate-200 bg-slate-50 p-10 text-center">
            <p className="font-serif text-xl font-semibold text-navy-900">No exact matches found</p>
            <p className="mt-2 text-sm text-slate-600">
              Try a broader term such as “UNILAG”, “scholarship”, “JAMB”, or “WAEC”.
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {matchedLiveInstitutions.length > 0 && (
              <section>
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Institution Profiles ({matchedLiveInstitutions.length})
                </h2>
                <div className="divide-y divide-slate-200">
                  {matchedLiveInstitutions.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => onNavigate({ page: 'institution', slug: inst.slug })}
                      className="block w-full py-4 text-left hover:bg-slate-50"
                    >
                      <p className="text-xs font-semibold text-gold-700">
                        {inst.type} · {inst.city}, {inst.state} · {inst.verificationStatus}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-navy-900">
                        {inst.name} {inst.shortName ? `(${inst.shortName})` : ''}
                      </h3>
                      {inst.overview && (
                        <p className="mt-1 line-clamp-2 text-sm text-slate-700">{inst.overview}</p>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {matchedInstitutions.length > 0 && (
              <section>
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Institutions ({matchedInstitutions.length})
                </h2>
                <div className="divide-y divide-slate-200">
                  {matchedInstitutions.map((inst) => (
                    <div key={inst.id} className="py-4">
                      <p className="text-xs font-semibold text-gold-700">
                        {inst.type} · {inst.state} State
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-navy-900">
                        {inst.name} ({inst.shortName})
                      </h3>
                      <p className="mt-1 text-sm text-slate-700">{inst.admissionNote}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {matchedLiveScholarships.length > 0 && (
              <section>
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Live Scholarships ({matchedLiveScholarships.length})
                </h2>
                <div className="divide-y divide-slate-200">
                  {matchedLiveScholarships.map((s) => {
                    const timing = getScholarshipTiming(s);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onNavigate({ page: 'scholarship', slug: s.slug })}
                        className="block w-full py-4 text-left hover:bg-slate-50"
                      >
                        <p className="text-xs font-semibold text-gold-700">
                          {s.studyLevel} · {s.fundingType} · {s.country} · Closes {formatScholarshipDate(s.deadline)} ({timing.shortLabel})
                        </p>
                        <h3 className="mt-1 font-serif text-xl font-semibold text-navy-900">{s.title}</h3>
                        <p className="mt-1 text-sm text-slate-700">{s.shortDescription}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {matchedScholarships.length > 0 && (
              <section>
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Scholarship Guides ({matchedScholarships.length})
                </h2>
                <div className="divide-y divide-slate-200">
                  {matchedScholarships.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onNavigate({ page: 'article', slug: s.articleSlug })}
                      className="block w-full py-4 text-left hover:bg-slate-50"
                    >
                      <p className="text-xs font-semibold text-gold-700">
                        {s.level} · {s.provider} · {s.deadlineLabel}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-navy-900">{s.title}</h3>
                      <p className="mt-1 text-sm text-slate-700">{s.eligibilitySummary}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {matchedArticles.length > 0 && (
              <section>
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Articles &amp; Guides ({matchedArticles.length})
                </h2>
                <div className="divide-y divide-slate-200">
                  {matchedArticles.map((art) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                      className="block w-full py-5 text-left hover:bg-slate-50"
                    >
                      <ArticleMeta
                        category={art.category}
                        publishedAt={art.publishedAt}
                        readTimeMinutes={art.readTimeMinutes}
                        extra={art.institution}
                      />
                      <h3 className="mt-1.5 font-serif text-xl font-semibold text-navy-900">{art.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{art.excerpt}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {matchedResources.length > 0 && (
              <section>
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Study Resources ({matchedResources.length})
                </h2>
                <div className="divide-y divide-slate-200">
                  {matchedResources.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onNavigate({ page: 'article', slug: r.articleSlug })}
                      className="block w-full py-4 text-left hover:bg-slate-50"
                    >
                      <p className="text-xs font-semibold text-gold-700">
                        {r.level} · {r.format}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-navy-900">{r.title}</h3>
                      <p className="mt-1 text-sm text-slate-700">{r.summary}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Dedicated CMS Category Page (#/category/:slug) ---------------- */
export function CategoryDirectoryPage({
  categoryMeta,
  articles,
  onNavigate,
}: {
  categoryMeta: CategoryMeta;
  articles: Article[];
  onNavigate: (next: RouteState) => void;
}) {
  const [filterText, setFilterText] = useState('');

  const categoryArticles = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return articles.filter(
      (a) =>
        a.category === categoryMeta.category &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          (a.institution?.toLowerCase().includes(q) ?? false) ||
          (a.tags?.some((t) => t.toLowerCase().includes(q)) ?? false))
    );
  }, [articles, categoryMeta.category, filterText]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const art of articles) {
      counts[art.category] = (counts[art.category] || 0) + 1;
    }
    return counts;
  }, [articles]);

  return (
    <div>
      <SectionHeader
        kicker="Category Archive"
        title={categoryMeta.label}
        description={categoryMeta.description}
      />

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Browse article categories"
            className="flex max-w-full gap-6 overflow-x-auto py-3.5 text-sm"
          >
            {CATEGORY_DIRECTORY.map((item) => {
              const active = item.slug === categoryMeta.slug;
              const count = categoryCounts[item.category] || 0;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => {
                    setFilterText('');
                    onNavigate({ page: 'category', categorySlug: item.slug });
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 whitespace-nowrap border-b-2 pb-1 transition-colors ${
                    active
                      ? 'border-gold-600 font-semibold text-navy-900'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-navy-900'
                  }`}
                >
                  {item.label}{' '}
                  <span className="ml-1 font-mono text-xs tabular-nums text-slate-500">
                    ({count})
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-600 tabular-nums">
            Showing <span className="font-semibold text-navy-900">{categoryArticles.length}</span> published{' '}
            {categoryArticles.length === 1 ? 'article' : 'articles'} in {categoryMeta.label}
          </p>
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`Search ${categoryMeta.label.toLowerCase()}...`}
              aria-label={`Search ${categoryMeta.label}`}
              className="h-11 w-full border border-slate-300 bg-white pl-9 pr-4 text-sm focus:border-navy-900 focus:outline-none"
            />
          </div>
        </div>

        {categoryArticles.length === 0 ? (
          <div className="border border-slate-200 bg-slate-50 px-6 py-12 text-center">
            <h2 className="font-serif text-2xl font-semibold text-navy-900">
              {filterText.trim()
                ? 'No matching articles in this category'
                : `No published ${categoryMeta.label} articles yet`}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              {filterText.trim()
                ? 'Try clearing your search keyword or exploring another category above.'
                : 'New articles in this category will appear here as soon as they are published.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {filterText.trim() ? (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  className="min-h-[42px] bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  Clear filter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'consultation' })}
                  className="min-h-[42px] bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  Request Admission Guidance
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="min-h-[42px] border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-navy-900 hover:border-navy-900"
              >
                Back to Homepage
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {categoryArticles.map((article) => (
              <article key={article.id} className="flex flex-col border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: article.slug })}
                  className="group block w-full text-left"
                >
                  {article.imageUrl && (
                    <MediaFrame
                      src={article.imageUrl}
                      alt={article.imageAlt || article.title}
                      aspectClass="aspect-[4/3]"
                      className="mb-4"
                      fallbackTitle={article.institution || article.title}
                    />
                  )}
                  <ArticleMeta
                    category={categoryMeta.label}
                    publishedAt={article.publishedAt}
                    readTimeMinutes={article.readTimeMinutes}
                    extra={article.institution}
                  />
                  <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-navy-900 group-hover:text-navy-700">
                    {article.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-700">{article.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                    Read article
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Newsletter Unsubscribe View (/unsubscribe) ---------------- */
export function UnsubscribeView({ onNavigate }: { onNavigate: (next: RouteState) => void }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || cleaned.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setState('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setState('submitting');
    setMessage('');
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setState('error');
        setMessage(data.message || 'Could not process your request right now. Please try again later.');
        return;
      }
      setState('done');
      setMessage(
        data.message ||
          'If this email address was subscribed, it has been unsubscribed from future Edutech Consult briefings.'
      );
      setEmail('');
    } catch {
      setState('error');
      setMessage('Network error while connecting to the unsubscribe service. Please try again.');
    }
  };

  return (
    <div>
      <SectionHeader
        kicker="Newsletter Preferences"
        title="Unsubscribe From Email Briefings"
        description="Enter the email address you used to subscribe and we will suppress future Edutech Consult weekly digest messages."
      />
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="border border-slate-200 bg-white p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="unsubscribe-email" className="mb-1.5 block text-xs font-semibold text-slate-800">
                Email Address
              </label>
              <input
                id="unsubscribe-email"
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (state !== 'idle' && state !== 'submitting') setState('idle');
                }}
                placeholder="you@example.com"
                className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={state === 'submitting'}
              className="min-h-[44px] w-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
            >
              {state === 'submitting' ? 'Processing...' : 'Unsubscribe'}
            </button>
          </form>

          {state === 'error' && (
            <p role="alert" className="mt-4 text-sm font-medium text-red-700">
              {message}
            </p>
          )}
          {state === 'done' && (
            <div role="status" className="mt-4 border border-gold-200 bg-gold-50 p-4 text-sm text-navy-900">
              <p className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                <span>{message}</span>
              </p>
            </div>
          )}

          <div className="mt-6 border-t border-slate-200 pt-5 text-center">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="text-xs font-semibold text-navy-900 underline decoration-slate-300 underline-offset-4 hover:decoration-gold-600"
            >
              Return to Homepage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


