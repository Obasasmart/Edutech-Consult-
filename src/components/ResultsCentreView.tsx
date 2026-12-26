import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  MessageCircle,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  articleMatchesExam,
  EXAM_DIRECTORY,
  isExamArticle,
  isExamArticleExpired,
} from '../data/examDirectory';
import {
  Article,
  EXAM_ANNOUNCEMENT_TYPES,
  EXAM_BOARD_OPTIONS,
  ExamAnnouncementType,
  ExamBoardOption,
  ExamGuide,
  RouteState,
} from '../types/content';
import { formatEditorialDate } from '../utils/seo';
import { NewsletterStrip } from './NewsletterStrip';

interface ResultsCentreViewProps {
  examGuides: ExamGuide[];
  articles: Article[];
  onNavigate: (next: RouteState) => void;
}

const GENERAL_FAQS = [
  {
    question: 'Does Edutech Consult check results on behalf of students?',
    answer:
      'No. We never collect examination PINs, scratch-card serial numbers, tokens, passwords, or JAMB profile codes. Every guide links directly to the verified official examination board portal so you can check your result securely yourself.',
  },
  {
    question: 'How do I tell a Confirmed announcement from an Unverified Report?',
    answer:
      'Announcements marked "Confirmed" have been verified directly against official board notices (WAEC, NECO, JAMB, NABTEB, or issuing councils). Items labeled "Unverified Report" are flagged clearly so candidates know to await official board confirmation.',
  },
  {
    question: 'Are release dates guaranteed if not officially published?',
    answer:
      'No. We never speculate or invent result release dates or timetable changes. When an examination board has not announced a confirmed date, our pages state that clearly and direct you to the board’s official portal.',
  },
  {
    question: 'How can I receive new examination and result release notices quickly?',
    answer:
      'Subscribe to our weekly education briefing below using your email address, or share updates directly with classmates via the WhatsApp buttons on each announcement.',
  },
];

function buildShareUrl(slug: string): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/article/${encodeURIComponent(slug)}`;
}

export function ResultsCentreView({ examGuides, articles, onNavigate }: ResultsCentreViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [boardFilter, setBoardFilter] = useState<'All' | ExamBoardOption>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | ExamAnnouncementType>('All');
  const [confirmedOnly, setConfirmedOnly] = useState(false);
  const [includeExpired, setIncludeExpired] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const allExamArticles = useMemo(() => articles.filter((a) => isExamArticle(a)), [articles]);

  const featuredAnnouncements = useMemo(
    () =>
      allExamArticles
        .filter((a) => a.featured && !isExamArticleExpired(a))
        .slice(0, 3),
    [allExamArticles]
  );

  const filteredUpdates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allExamArticles.filter((article) => {
      if (!includeExpired && isExamArticleExpired(article)) return false;
      if (confirmedOnly && article.verificationStatus === 'Unverified Report') return false;
      if (typeFilter !== 'All' && article.announcementType !== typeFilter) return false;
      if (boardFilter !== 'All') {
        const examProfile = EXAM_DIRECTORY.find((e) => e.board === boardFilter);
        if (examProfile && !articleMatchesExam(article, examProfile)) return false;
      }
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        (article.examBoard || '').toLowerCase().includes(q) ||
        (article.announcementType || '').toLowerCase().includes(q) ||
        (article.institution || '').toLowerCase().includes(q) ||
        (article.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allExamArticles, boardFilter, typeFilter, confirmedOnly, includeExpired, searchQuery]);

  const expiredCount = useMemo(
    () => allExamArticles.filter((a) => isExamArticleExpired(a)).length,
    [allExamArticles]
  );

  const pageUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/results` : '';

  return (
    <div className="bg-white">
      {/* Hero Header */}
      <section className="border-b border-slate-200 bg-navy-950 py-14 text-white lg:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold-400">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Examination Results &amp; Information Centre
            </p>
            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
              WAEC, NECO, GCE, JAMB UTME &amp; NABTEB Results Guides
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Verified result-checking instructions, official portal links, registration guidance, and examination announcements across Nigeria’s major examination boards.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#exam-updates"
                className="inline-flex min-h-[44px] items-center gap-2 bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-950 transition-colors hover:bg-gold-400"
              >
                Browse Latest Updates
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Edutech Consult Examination Results & Information Centre — verified WAEC, NECO, JAMB & NABTEB guides:\n${pageUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
                Share on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Prominent Candidate Security Warning */}
      <section className="border-b border-amber-200 bg-amber-50">
        <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
          <div className="text-sm text-amber-950">
            <p className="font-semibold">Candidate Security Notice — Protect Your Credentials</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
              Edutech Consult <strong>never</strong> requests, collects, or stores examination PINs, scratch-card serial numbers, NECO tokens, JAMB passwords, or personal result-checking credentials. Always check results strictly on the verified official board portals linked below.
            </p>
          </div>
        </div>
      </section>

      {/* Examination Category Cards */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-navy-900 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">
              Select Examination Board
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              Examination Information Pages
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            7 dedicated Nigerian examination hubs with official links &amp; FAQs
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {EXAM_DIRECTORY.map((exam) => {
            const count = allExamArticles.filter(
              (a) => articleMatchesExam(a, exam) && !isExamArticleExpired(a)
            ).length;
            const primaryLink = exam.officialLinks[0];
            return (
              <article
                key={exam.slug}
                className="flex min-w-0 flex-col justify-between border border-slate-200 bg-white p-5 transition-colors hover:border-navy-900"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                      {exam.board}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {count} {count === 1 ? 'update' : 'updates'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-bold text-navy-900">
                    {exam.shortTitle}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{exam.summary}</p>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'results', examSlug: exam.slug })}
                    className="inline-flex min-h-[38px] w-full items-center justify-between bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                  >
                    <span>Open Guide &amp; Updates</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {primaryLink ? (
                    <a
                      href={primaryLink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-between border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-navy-900 hover:border-navy-900"
                    >
                      <span className="truncate">{primaryLink.label}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="px-1 py-1 text-[11px] text-slate-500">
                      Source links attached per verified notice
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Featured / Important Announcements */}
      {featuredAnnouncements.length > 0 && (
        <section className="border-y border-slate-200 bg-navy-50/70 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">
              Pinned Notices
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900">
              Important Examination Announcements
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {featuredAnnouncements.map((art) => (
                <article
                  key={art.id}
                  className="flex flex-col justify-between border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="text-gold-700">{art.examBoard || art.category}</span>
                      {art.verificationStatus === 'Unverified Report' ? (
                        <span className="inline-flex items-center gap-1 border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-900">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Unverified Report
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-emerald-900">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Confirmed
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 font-serif text-lg font-bold leading-snug text-navy-900">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                        className="text-left hover:underline"
                      >
                        {art.title}
                      </button>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {art.excerpt}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      {formatEditorialDate(art.publishedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                      className="font-semibold text-navy-900 hover:text-gold-700"
                    >
                      Read notice →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Search & Latest Examination Updates */}
      <section id="exam-updates" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="border-b border-navy-900 pb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">
            Verified News Desk
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            Latest Examination Updates &amp; Notices
          </h2>
        </div>

        {/* Filters */}
        <div className="mt-6 space-y-4 border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative min-w-0 md:col-span-5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search WAEC, NECO, JAMB, timetable, registration..."
                aria-label="Search examination updates"
                className="h-11 w-full min-w-0 border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0 md:col-span-3">
              <select
                aria-label="Filter by examination board"
                value={boardFilter}
                onChange={(e) => setBoardFilter(e.target.value as 'All' | ExamBoardOption)}
                className="h-11 w-full max-w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Examinations</option>
                {EXAM_BOARD_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 md:col-span-4">
              <select
                aria-label="Filter by announcement type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'All' | ExamAnnouncementType)}
                className="h-11 w-full max-w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Announcement Types</option>
                {EXAM_ANNOUNCEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={confirmedOnly}
                  onChange={(e) => setConfirmedOnly(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
                Confirmed announcements only
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeExpired}
                  onChange={(e) => setIncludeExpired(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
                Include outdated / expired ({expiredCount})
              </label>
            </div>
            <p className="font-mono tabular-nums text-slate-600">
              Showing {filteredUpdates.length} {filteredUpdates.length === 1 ? 'update' : 'updates'}
            </p>
          </div>
        </div>

        {/* Results list */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredUpdates.map((article) => {
            const expired = isExamArticleExpired(article);
            const isUnverified = article.verificationStatus === 'Unverified Report';
            const shareUrl = buildShareUrl(article.slug);
            return (
              <article
                key={article.id}
                className={`flex min-w-0 flex-col justify-between border bg-white p-5 ${
                  expired ? 'border-slate-200 opacity-85' : 'border-slate-200 hover:border-navy-900'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="text-gold-700">{article.examBoard || article.category}</span>
                    {article.announcementType && (
                      <span className="text-slate-500">· {article.announcementType}</span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    {isUnverified ? (
                      <span className="inline-flex items-center gap-1 border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-900">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Unverified Report
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-emerald-900">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Confirmed
                      </span>
                    )}
                    {expired && (
                      <span className="border border-slate-300 bg-slate-100 px-2 py-0.5 text-slate-700">
                        Outdated / Expired
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-navy-900">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'article', slug: article.slug })}
                      className="text-left hover:underline"
                    >
                      {article.title}
                    </button>
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {article.excerpt}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      {formatEditorialDate(article.publishedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'article', slug: article.slug })}
                      className="font-semibold text-navy-900 hover:text-gold-700"
                    >
                      Read details →
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${article.title} — Edutech Consult\n${shareUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-navy-900"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                      Share on WhatsApp
                    </a>
                    {article.officialReference?.url && (
                      <a
                        href={article.officialReference.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-navy-900 hover:underline"
                      >
                        Official source
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {filteredUpdates.length === 0 && (
          <div className="mt-8 border border-slate-200 bg-slate-50 p-10 text-center">
            <p className="font-serif text-lg font-bold text-navy-900">
              No examination updates match your current filter
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Try clearing your search or selecting another examination board. Official result-checking guides remain available in the cards above.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setBoardFilter('All');
                setTypeFilter('All');
                setConfirmedOnly(false);
                setIncludeExpired(false);
              }}
              className="mt-4 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Popular Result-Checking Guides */}
      <section className="border-t border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">
            Step-by-Step Reference
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            Popular Result-Checking Guides
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {examGuides.map((guide) => {
              const targetExamSlug =
                guide.body === 'JAMB'
                  ? 'jamb-utme'
                  : guide.body.toLowerCase();
              return (
                <article key={guide.id} className="min-w-0 border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-gold-700">
                      {guide.body}
                    </span>
                    <span className="text-slate-500">{guide.updatedLabel}</span>
                  </div>
                  <h3 className="mt-2 break-words font-serif text-xl font-bold text-navy-900">{guide.title}</h3>
                  <p className="mt-2 break-words text-sm text-slate-600">{guide.summary}</p>
                  <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700">
                    {guide.steps.map((step, i) => (
                      <li key={i} className="break-words">{step}</li>
                    ))}
                  </ol>
                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'results', examSlug: targetExamSlug })}
                      className="font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-gold-700"
                    >
                      Open full {guide.body} page →
                    </button>
                    {guide.officialUrl && (
                      <a
                        href={guide.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-start gap-1 break-all font-medium text-slate-700 hover:text-navy-900"
                      >
                        <span className="min-w-0 break-all">{guide.officialLabel || guide.officialUrl}</span>
                        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">
            Common Questions
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 divide-y divide-slate-200 border border-slate-200">
          {GENERAL_FAQS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={faq.question} className="bg-white">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-navy-900 hover:bg-slate-50"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-sm leading-relaxed text-slate-700">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <NewsletterStrip source="article" />
    </div>
  );
}
