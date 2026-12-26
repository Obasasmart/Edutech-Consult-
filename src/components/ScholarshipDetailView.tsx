import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { RouteState, Scholarship, SiteSettings } from '../types/content';
import { formatScholarshipDate, getScholarshipTiming } from '../utils/scholarshipStatus';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';
import { MediaFrame } from './MediaFrame';

interface ScholarshipDetailViewProps {
  scholarship: Scholarship;
  relatedScholarships: Scholarship[];
  onNavigate: (next: RouteState) => void;
  isDraftPreview?: boolean;
  siteSettings?: SiteSettings;
}

function splitLines(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split('\n')
    .map((line) => line.replace(/^[-*•]\s+/, '').trim())
    .filter(Boolean);
}

export function ScholarshipDetailView({
  scholarship,
  relatedScholarships,
  onNavigate,
  isDraftPreview,
  siteSettings,
}: ScholarshipDetailViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const timing = useMemo(() => getScholarshipTiming(scholarship), [scholarship]);
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/scholarship/${encodeURIComponent(scholarship.slug)}`
      : '';
  const shareText = `${scholarship.title} (${scholarship.fundingType}, ${scholarship.country}) — Deadline: ${formatScholarshipDate(
    scholarship.deadline
  )}. View full details on Edutech Consult: ${shareUrl}`;

  const eligibilityLines = useMemo(
    () => splitLines(scholarship.eligibilityRequirements),
    [scholarship.eligibilityRequirements]
  );
  const benefitLines = useMemo(() => splitLines(scholarship.benefits), [scholarship.benefits]);
  const documentLines = useMemo(
    () => splitLines(scholarship.requiredDocuments),
    [scholarship.requiredDocuments]
  );
  const procedureLines = useMemo(
    () =>
      (scholarship.applicationProcedure || '')
        .split('\n')
        .map((line) => line.replace(/^\d+[.)]\s*/, '').replace(/^[-*•]\s+/, '').trim())
        .filter(Boolean),
    [scholarship.applicationProcedure]
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: scholarship.title,
          text: scholarship.shortDescription,
          url: shareUrl,
        });
      } catch {
        // User cancelled share dialog
      }
    } else {
      void handleCopyLink();
    }
  };

  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `${scholarship.title} — ${scholarship.fundingType}`
  )}&url=${encodeURIComponent(shareUrl)}`;
  const linkedinShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  return (
    <article className="bg-white">
      {isDraftPreview && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-950">
          Administrator Draft Preview — This scholarship is not publicly visible until published.
        </div>
      )}

      {/* Header */}
      <header className="border-b border-slate-200 bg-navy-50/60 py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'scholarships' })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-gold-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Scholarships Directory
          </button>

          {/* Automated Deadline Status Banner */}
          <div
            role="status"
            className={`mt-6 flex flex-wrap items-center gap-3 border px-4 py-3 text-sm ${
              timing.isExpired
                ? 'border-slate-300 bg-slate-100 text-slate-800'
                : timing.isClosingSoon
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : timing.isUpcoming
                    ? 'border-navy-200 bg-white text-navy-900'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-950'
            }`}
          >
            {timing.isExpired ? (
              <Clock className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
            ) : timing.isClosingSoon ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            )}
            <span className="font-semibold">
              {timing.isExpired
                ? 'This scholarship deadline has passed (Closed / Archived).'
                : timing.isClosingSoon
                  ? `Urgent Deadline Warning: ${timing.label}!`
                  : timing.isUpcoming
                    ? `Upcoming Opportunity: ${timing.label}`
                    : `Currently Open: ${timing.label}`}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-gold-700">
            <span>{scholarship.fundingType}</span>
            <span aria-hidden="true">·</span>
            <span>{scholarship.studyLevel}</span>
            <span aria-hidden="true">·</span>
            <span>{scholarship.country}</span>
          </div>

          <h1 className="mt-3 max-w-4xl font-serif text-3xl font-bold leading-tight text-navy-900 sm:text-4xl lg:text-5xl">
            {scholarship.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-700 sm:text-lg">
            {scholarship.shortDescription}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-700">
            <span className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4 text-gold-700" aria-hidden="true" />
              <strong className="font-semibold text-navy-900">{scholarship.institution}</strong>
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold-700" aria-hidden="true" />
              {scholarship.country}
            </span>
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Calendar className="h-4 w-4 text-gold-700" aria-hidden="true" />
              Deadline: <strong className="font-semibold text-navy-900">{formatScholarshipDate(scholarship.deadline)}</strong>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Detailed Sections */}
          <div className="min-w-0 space-y-10 lg:col-span-8">
            {scholarship.featuredImageUrl && (
              <MediaFrame
                src={scholarship.featuredImageUrl}
                alt={scholarship.featuredImageAlt || scholarship.title}
                aspectClass="aspect-[16/9]"
                fallbackTitle={scholarship.institution}
              />
            )}

            <section className="min-w-0">
              <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                Scholarship Overview
              </h2>
              <div className="mt-4 space-y-4 whitespace-pre-line break-words text-base leading-relaxed text-slate-800">
                {scholarship.fullDescription}
              </div>
            </section>

            <section className="min-w-0">
              <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                Eligibility Requirements
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-800 sm:text-base">
                {eligibilityLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                    <span className="min-w-0 break-words">{line}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="min-w-0">
              <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                Scholarship Benefits
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-800 sm:text-base">
                {benefitLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                    <span className="min-w-0 break-words">{line}</span>
                  </li>
                ))}
              </ul>
            </section>

            {documentLines.length > 0 && (
              <section className="min-w-0">
                <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                  Required Documents
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-2.5 text-sm leading-relaxed text-slate-800 sm:grid-cols-2">
                  {documentLines.map((docItem, i) => (
                    <li key={i} className="flex min-w-0 items-start gap-2 border border-slate-200 bg-slate-50 p-3">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                      <span className="min-w-0 break-words">{docItem}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="min-w-0">
              <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                How to Apply (Official Procedure)
              </h2>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-800 sm:text-base">
                {procedureLines.map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center bg-navy-900 font-mono text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="min-w-0 break-words">{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Categories */}
            {scholarship.categories.length > 0 && (
              <div className="border-t border-slate-200 pt-6">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Categories
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {scholarship.categories.map((cat) => (
                    <span
                      key={cat}
                      className="border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium capitalize text-navy-900"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Social Sharing */}
            <section className="border-t border-slate-200 pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600">
                Share this scholarship
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                  WhatsApp
                </a>
                <a
                  href={facebookShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                >
                  Facebook
                </a>
                <a
                  href={xShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                >
                  X (Twitter)
                </a>
                <a
                  href={linkedinShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                >
                  LinkedIn
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900 sm:hidden"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                </button>
              </div>
            </section>
          </div>

          {/* Right Sticky Summary & Official Application Sidebar */}
          <aside className="min-w-0 space-y-6 lg:col-span-4">
            <div className="border border-slate-200 bg-slate-50 p-6 lg:sticky lg:top-24">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                Key Scholarship Facts
              </p>
              <dl className="mt-4 divide-y divide-slate-200 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Institution / Sponsor</dt>
                  <dd className="text-right font-semibold text-navy-900">{scholarship.institution}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Country</dt>
                  <dd className="text-right font-semibold text-navy-900">{scholarship.country}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Study Level</dt>
                  <dd className="text-right font-semibold text-navy-900">{scholarship.studyLevel}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Funding Type</dt>
                  <dd className="text-right font-semibold text-navy-900">{scholarship.fundingType}</dd>
                </div>
                {scholarship.openingDate && (
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-slate-600">Opening Date</dt>
                    <dd className="text-right font-mono text-xs font-semibold tabular-nums text-navy-900">
                      {formatScholarshipDate(scholarship.openingDate)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Application Deadline</dt>
                  <dd
                    className={`text-right font-mono text-xs font-bold tabular-nums ${
                      timing.isExpired
                        ? 'text-slate-600 line-through'
                        : timing.isClosingSoon
                          ? 'text-amber-800'
                          : 'text-navy-900'
                    }`}
                  >
                    {formatScholarshipDate(scholarship.deadline)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Status</dt>
                  <dd
                    className={`text-right text-xs font-bold ${
                      timing.isExpired
                        ? 'text-slate-600'
                        : timing.isClosingSoon
                          ? 'text-amber-800'
                          : 'text-emerald-700'
                    }`}
                  >
                    {timing.shortLabel}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                {timing.isExpired ? (
                  <div className="border border-slate-300 bg-white p-4 text-xs leading-relaxed text-slate-700">
                    <p className="font-bold text-navy-900">Applications Closed</p>
                    <p className="mt-1">
                      The published deadline has passed. You can still review the requirements to prepare for future
                      cycles or explore open opportunities below.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'scholarships' })}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      Browse Open Scholarships
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <a
                    href={scholarship.officialApplicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-gold-500 px-5 py-3 text-sm font-bold text-navy-950 transition-colors hover:bg-gold-400"
                  >
                    Apply on Official Portal
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'consultation' })}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-navy-900 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-50"
                >
                  Request Application Review
                </button>

                <a
                  href={buildWhatsappLink(
                    waNumber,
                    `Hello Edutech Consult, I would like guidance on the scholarship "${scholarship.title}".`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                  Ask on WhatsApp
                </a>
              </div>

              <div className="mt-5 flex items-start gap-2 border-t border-slate-200 pt-4 text-[11px] leading-relaxed text-slate-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                <p>
                  Edutech Consult provides verified information only and does <strong>not</strong> automatically submit
                  scholarship applications on your behalf. Always verify final dates on the sponsor’s official site.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Scholarships */}
        {relatedScholarships.length > 0 && (
          <section className="mt-16 border-t border-navy-900 pt-10">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 className="font-serif text-2xl font-bold text-navy-900">Related Scholarships</h2>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'scholarships' })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4"
              >
                View all scholarships
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedScholarships.map((rel) => {
                const relTiming = getScholarshipTiming(rel);
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onNavigate({ page: 'scholarship', slug: rel.slug })}
                    className="group flex flex-col justify-between border border-slate-200 bg-white p-5 text-left transition-colors hover:border-navy-900"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-gold-700">
                        {rel.fundingType} · {rel.studyLevel} · {rel.country}
                      </p>
                      <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-navy-900 group-hover:text-navy-700">
                        {rel.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {rel.shortDescription}
                      </p>
                    </div>
                    <p className="mt-4 font-mono text-[11px] tabular-nums text-slate-600">
                      Deadline: {formatScholarshipDate(rel.deadline)} ({relTiming.shortLabel})
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
