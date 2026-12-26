import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { isExamArticle, isExamArticleExpired } from '../data/examDirectory';
import { Article, CATEGORY_DIRECTORY, getCategoryMeta, RouteState, SiteSettings } from '../types/content';
import { buildWhatsappLink, formatEditorialDate, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';
import { ArticleMeta } from './ArticleMeta';
import { MediaFrame } from './MediaFrame';

interface ArticleDetailViewProps {
  article: Article;
  relatedArticles: Article[];
  onNavigate: (next: RouteState) => void;
  isDraftPreview?: boolean;
  siteSettings?: SiteSettings;
}

export function ArticleDetailView({
  article,
  relatedArticles,
  onNavigate,
  isDraftPreview = false,
  siteSettings,
}: ArticleDetailViewProps) {
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [article.slug]);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/article/${encodeURIComponent(article.slug)}`
      : '';
  const currentUrl = shareUrl;
  const shareText = `${article.title} — Edutech Consult`;
  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const catMeta = getCategoryMeta(article.category);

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
      {/* Subtle reading depth progress bar */}
      <div className="fixed left-0 right-0 top-16 z-30 h-0.5 bg-transparent" aria-hidden="true">
        <div
          className="h-full bg-gold-600 transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {isDraftPreview && (
        <div className="border-b border-gold-200 bg-gold-50 px-4 py-2.5 text-center text-xs font-medium text-navy-900">
          Draft preview — this article is currently hidden from public visitors.{' '}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'admin' })}
            className="ml-2 font-semibold underline decoration-gold-600 underline-offset-2"
          >
            Return to Admin Dashboard
          </button>
        </div>
      )}

      <article className="mx-auto w-full min-w-0 max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 sm:mb-8">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="hover:text-navy-900 hover:underline"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'category', categorySlug: catMeta.slug })}
            className="hover:text-navy-900 hover:underline"
          >
            {catMeta.label}
          </button>
          <span aria-hidden="true">/</span>
          <span className="min-w-0 break-words line-clamp-1 text-slate-800">{article.title}</span>
        </nav>

        {/* Article Header */}
        <header className="max-w-4xl border-b border-slate-200 pb-8">
          <ArticleMeta
            category={catMeta.label}
            publishedAt={article.publishedAt}
            readTimeMinutes={article.readTimeMinutes}
            extra={article.examBoard || article.institution}
          />
          {isExamArticle(article) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              {article.announcementType && (
                <span className="border border-slate-300 bg-slate-50 px-2.5 py-0.5 text-navy-900">
                  {article.announcementType}
                </span>
              )}
              {article.verificationStatus === 'Unverified Report' ? (
                <span className="inline-flex items-center gap-1 border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Unverified Report — Await Official Confirmation
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirmed Announcement
                </span>
              )}
              {isExamArticleExpired(article) && (
                <span className="border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-slate-700">
                  Outdated / Expired
                </span>
              )}
            </div>
          )}
          <h1 className="mt-4 break-words font-serif text-[1.75rem] font-bold leading-[1.18] tracking-tight text-navy-900 sm:text-4xl lg:text-5xl">
            {article.title}
          </h1>
          <p className="mt-4 max-w-3xl break-words text-base leading-relaxed text-slate-700 sm:mt-5 sm:text-lg">{article.excerpt}</p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <p className="font-semibold text-navy-900">{article.author}</p>
              <p className="text-xs text-slate-600">
                {article.authorRole}
                {article.updatedAt && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    Updated {formatEditorialDate(article.updatedAt)}
                  </>
                )}
                {article.lastVerifiedDate && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    Last verified {formatEditorialDate(article.lastVerifiedDate)}
                  </>
                )}
              </p>
            </div>

            {/* Social Sharing & Copy Link */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Share:
              </span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${currentUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-navy-900 bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
              >
                <MessageCircle className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(currentUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-navy-900 hover:text-navy-900"
              >
                X
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-navy-900 hover:text-navy-900"
              >
                Facebook
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-navy-900 hover:text-navy-900"
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-navy-900 hover:text-navy-900"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-gold-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </header>

        {/* Asymmetric Reading Canvas */}
        <div className="mt-8 grid grid-cols-1 gap-10 sm:mt-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-8">
            {article.imageUrl && (
              <MediaFrame
                src={article.imageUrl}
                alt={article.imageAlt || article.title}
                aspectClass="aspect-[16/10]"
                caption={article.imageCaption}
                className="mb-8 sm:mb-10"
                priority
                fallbackTitle={article.title}
              />
            )}

            <div className="editorial-prose w-full min-w-0 max-w-prose break-words">
              {article.sections.map((section, sIdx) => (
                <section key={`${section.heading}-${sIdx}`} className="min-w-0">
                  <h2 className="break-words">{section.heading}</h2>
                  {section.paragraphs.map((para, pIdx) => (
                    <p key={pIdx} className={sIdx === 0 && pIdx === 0 ? 'drop-cap break-words' : 'break-words'}>
                      {para}
                    </p>
                  ))}
                  {section.list &&
                    section.list.length > 0 &&
                    (section.ordered ? (
                      <ol>
                        {section.list.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ol>
                    ) : (
                      <ul>
                        {section.list.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    ))}

                  {sIdx === 0 && article.pullQuote && (
                    <blockquote className="my-10 border-y border-slate-200 py-6 font-serif text-xl italic leading-relaxed text-navy-900 sm:text-2xl">
                      “{article.pullQuote}”
                    </blockquote>
                  )}
                </section>
              ))}
            </div>

            {/* Tags */}
            {article.tags && article.tags.length > 0 && (
              <div className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-600">
                <span className="font-semibold text-navy-900">Topics:</span>{' '}
                {article.tags.map((tag, idx) => (
                  <span key={tag}>
                    {idx > 0 && (
                      <span className="mx-1.5 text-slate-400" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'search', query: tag })}
                      className="underline decoration-slate-300 underline-offset-4 hover:text-navy-900 hover:decoration-gold-600"
                    >
                      {tag}
                    </button>
                  </span>
                ))}
              </div>
            )}

            {article.officialReference ? (
              <div className="mt-8 border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Official Source Reference
                </p>
                {article.originalSourceName && (
                  <p className="mt-1 text-xs font-medium text-slate-700">
                    Source: {article.originalSourceName}
                  </p>
                )}
                <a
                  href={article.officialReference.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex max-w-full items-start gap-1.5 break-all text-sm font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-navy-700"
                >
                  <span className="min-w-0 break-words">{article.officialReference.label}</span>
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                <p className="mt-1.5 text-xs text-slate-600">
                  {article.lastVerifiedDate
                    ? `Last verified on ${formatEditorialDate(article.lastVerifiedDate)}. `
                    : ''}
                  Always confirm current deadlines, fees, and policy updates directly on the official portal above.
                </p>
              </div>
            ) : (
              <div className="mt-8 border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Editorial &amp; Verification Notice
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Published by <strong>{article.author}</strong>
                  {article.authorRole ? ` (${article.authorRole})` : ''} for general educational guidance. Always
                  confirm current admission requirements, fees, and deadlines directly on your target institution’s
                  official portal (<span className="font-mono">.edu.ng</span>) or examination council website (
                  <span className="font-mono">.gov.ng</span>).
                </p>
              </div>
            )}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900 hover:text-gold-700"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Homepage
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'category', categorySlug: catMeta.slug })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-gold-700"
              >
                More in {catMeta.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Margin Column */}
          <aside className="min-w-0 space-y-8 lg:col-span-4">
            <div className="border border-slate-200 bg-navy-50/70 p-5 sm:p-6">
              <h2 className="font-serif text-xl font-bold text-navy-900">Key Summary Facts</h2>
              <dl className="mt-4 divide-y divide-slate-200 text-sm">
                {article.keyFacts.map((fact) => (
                  <div key={fact.label} className="flex items-start justify-between gap-4 py-3">
                    <dt className="shrink-0 text-slate-600">{fact.label}</dt>
                    <dd className="min-w-0 break-words text-right font-semibold text-navy-900">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="bg-navy-900 p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">Admission Assistance</p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-white">Need tailored guidance?</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Discuss your UTME score, O-level subjects, and target institution with an Edutech Consult adviser before
                applying.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'consultation' })}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 transition-colors hover:bg-gold-400"
                >
                  Request Consultation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={buildWhatsappLink(
                    waNumber,
                    `Hello Edutech Consult, I just read "${article.title}" and have a question.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-white/30 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
                  Ask on WhatsApp
                </a>
              </div>
            </div>

            {/* Related Category Links */}
            <div className="border border-slate-200 bg-white p-6">
              <h2 className="font-serif text-lg font-bold text-navy-900">Browse Categories</h2>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {CATEGORY_DIRECTORY.map((c) => (
                  <li key={c.slug}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'category', categorySlug: c.slug })}
                      className={`flex w-full items-center justify-between py-2 text-left transition-colors ${
                        c.category === article.category
                          ? 'font-semibold text-navy-900'
                          : 'text-slate-700 hover:text-navy-900'
                      }`}
                    >
                      <span>{c.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <section className="mt-16 border-t border-navy-900 pt-10">
            <h2 className="font-serif text-2xl font-bold text-navy-900">Continue Reading</h2>
            <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
              {relatedArticles.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'article', slug: rel.slug })}
                  className="group border-t border-slate-200 pt-4 text-left"
                >
                  <ArticleMeta
                    category={getCategoryMeta(rel.category).label}
                    publishedAt={rel.publishedAt}
                    readTimeMinutes={rel.readTimeMinutes}
                  />
                  <h3 className="mt-2 font-serif text-lg font-semibold text-navy-900 group-hover:text-navy-700">
                    {rel.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-700">{rel.excerpt}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
