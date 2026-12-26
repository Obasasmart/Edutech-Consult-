import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  articleMatchesExam,
  EXAM_DIRECTORY,
  ExamProfile,
  isExamArticleExpired,
} from '../data/examDirectory';
import { Article, RouteState } from '../types/content';
import { formatEditorialDate } from '../utils/seo';
import { NewsletterStrip } from './NewsletterStrip';

interface ExamDetailViewProps {
  exam: ExamProfile;
  articles: Article[];
  onNavigate: (next: RouteState) => void;
}

export function ExamDetailView({ exam, articles, onNavigate }: ExamDetailViewProps) {
  const [includeExpired, setIncludeExpired] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const matchingAll = useMemo(
    () => articles.filter((a) => articleMatchesExam(a, exam)),
    [articles, exam]
  );

  const displayedUpdates = useMemo(
    () =>
      includeExpired
        ? matchingAll
        : matchingAll.filter((a) => !isExamArticleExpired(a)),
    [matchingAll, includeExpired]
  );

  const expiredCount = useMemo(
    () => matchingAll.filter((a) => isExamArticleExpired(a)).length,
    [matchingAll]
  );

  const currentUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/results/${encodeURIComponent(exam.slug)}`
      : '';
  const shareText = `${exam.shortTitle} Results Guide & Verified Updates — Edutech Consult`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-white">
      {/* Header & Breadcrumb */}
      <section className="border-b border-slate-200 bg-navy-950 py-12 text-white lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="hover:text-white hover:underline"
            >
              Home
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'results' })}
              className="hover:text-white hover:underline"
            >
              Results Centre
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-gold-400">{exam.shortTitle}</span>
          </nav>

          <div className="mt-5 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">
              {exam.board} Official Information Hub
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
              {exam.shortTitle}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-slate-200">{exam.fullTitle}</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              {exam.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${currentUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 bg-gold-500 px-4 py-2 text-xs font-semibold text-navy-950 transition-colors hover:bg-gold-400"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[42px] items-center gap-2 border border-white/30 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                {copied ? <Check className="h-4 w-4 text-gold-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Link Copied' : 'Copy Page Link'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'results' })}
                className="inline-flex min-h-[42px] items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                All Examinations
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Candidate Security Warning */}
      <section className="border-b border-amber-200 bg-amber-50">
        <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-amber-950">
            <strong>Security Reminder:</strong> Never enter or share your examination PIN, scratch-card serial number, NECO token, password, or JAMB profile code on Edutech Consult or any unverified site. Use only the official portals verified below.
          </p>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Primary Column */}
        <div className="min-w-0 space-y-12 lg:col-span-8">
          {/* Verified Official Links */}
          <section>
            <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
              Official Result-Checking &amp; Board Websites
            </h2>
            {exam.officialLinks.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {exam.officialLinks.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between border border-slate-200 bg-navy-50/50 p-4 transition-colors hover:border-navy-900 hover:bg-navy-50"
                  >
                    <div className="min-w-0">
                      <p className="flex items-start justify-between gap-2 text-sm font-bold text-navy-900">
                        <span className="min-w-0 break-words">{link.label}</span>
                        <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                      </p>
                      <p className="mt-1 break-all font-mono text-[11px] text-slate-600">{link.url}</p>
                      <p className="mt-2 break-words text-xs leading-relaxed text-slate-700">
                        {link.description}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="mt-4 border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
                No single universal portal applies to this category. Always open the verified official source link attached to each individual notice below, and confirm the issuing council’s exact <span className="font-mono text-xs">.gov.ng</span> or <span className="font-mono text-xs">.edu.ng</span> domain.
              </div>
            )}

            {exam.smsCheckInfo && (
              <div className="mt-4 border border-gold-200 bg-gold-50 p-4 text-xs leading-relaxed text-navy-900">
                <strong>Official SMS Option:</strong> {exam.smsCheckInfo}
              </div>
            )}
          </section>

          {/* Latest Announcements */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-navy-900 pb-2">
              <h2 className="font-serif text-2xl font-bold text-navy-900">
                Latest {exam.shortTitle} Announcements
              </h2>
              {expiredCount > 0 && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeExpired}
                    onChange={(e) => setIncludeExpired(e.target.checked)}
                    className="h-4 w-4 accent-navy-900"
                  />
                  Show outdated ({expiredCount})
                </label>
              )}
            </div>

            {displayedUpdates.length > 0 ? (
              <div className="mt-5 divide-y divide-slate-200 border border-slate-200">
                {displayedUpdates.map((art) => {
                  const expired = isExamArticleExpired(art);
                  const isUnverified = art.verificationStatus === 'Unverified Report';
                  const artUrl =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/article/${encodeURIComponent(art.slug)}`
                      : '';
                  return (
                    <article key={art.id} className="p-5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        {art.announcementType && (
                          <span className="text-gold-700">{art.announcementType}</span>
                        )}
                        <span className="font-mono tabular-nums text-slate-500">
                          {formatEditorialDate(art.publishedAt)}
                        </span>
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
                      <h3 className="mt-2 font-serif text-xl font-bold text-navy-900">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                          className="text-left hover:underline"
                        >
                          {art.title}
                        </button>
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{art.excerpt}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                          className="font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-gold-700"
                        >
                          Read full update →
                        </button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(`${art.title} — Edutech Consult\n${artUrl}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-navy-900"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                          WhatsApp
                        </a>
                        {art.officialReference?.url && (
                          <a
                            href={art.officialReference.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-start gap-1 break-words font-medium text-navy-900 hover:underline"
                          >
                            <span className="min-w-0 break-words">{art.officialReference.label || 'Official source'}</span>
                            <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                No active announcements are currently published for {exam.shortTitle}. Check back here or subscribe below for email alerts when confirmed updates are posted.
              </div>
            )}
          </section>

          {/* How to Check Results */}
          <section>
            <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
              How to Check {exam.shortTitle} Results Safely
            </h2>
            <ol className="mt-5 space-y-3">
              {exam.howToCheckSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 border border-slate-200 bg-white p-4">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-navy-900 font-mono text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-slate-800">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Registration Information */}
          <section>
            <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
              Registration Information
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
              {exam.registrationInfo.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>

          {/* Examination Timetable Guidance */}
          <section className="border border-slate-200 bg-slate-50 p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-navy-900">
              <CalendarClock className="h-5 w-5 text-gold-700" aria-hidden="true" />
              Examination Timetable &amp; Result Release Date Notice
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{exam.timetableGuidance}</p>
          </section>

          {/* Examination Guidelines */}
          <section>
            <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
              Examination Guidelines
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
              {exam.guidelines.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>

          {/* FAQs */}
          <section>
            <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-slate-200 border border-slate-200">
              {exam.faqs.map((faq, idx) => {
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
        </div>

        {/* Sidebar */}
        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <div className="bg-navy-900 p-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">
              Admission Support
            </p>
            <h2 className="mt-2 font-serif text-xl font-bold text-white">
              Need O-Level or CAPS Guidance?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Ask our admissions desk about subject combinations, two-sitting policies, or uploading verified results to JAMB CAPS. Remember: never share your PIN or password.
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'consultation',
                  query: `service=${encodeURIComponent('O-Level result upload guidance')}`,
                })
              }
              className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 bg-gold-500 px-4 py-2 text-xs font-semibold text-navy-950 transition-colors hover:bg-gold-400"
            >
              Request Admission Guidance
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="border border-slate-200 bg-white p-6">
            <h2 className="font-serif text-lg font-bold text-navy-900">Other Examinations</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {EXAM_DIRECTORY.map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'results', examSlug: item.slug })}
                    className={`flex w-full items-center justify-between py-2.5 text-left transition-colors ${
                      item.slug === exam.slug
                        ? 'font-bold text-navy-900'
                        : 'text-slate-700 hover:text-navy-900'
                    }`}
                  >
                    <span>{item.shortTitle}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <NewsletterStrip source="article" />
    </div>
  );
}
