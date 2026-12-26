import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileDown,
  Link2,
  ShieldAlert,
} from 'lucide-react';
import {
  CONTENT_PACK_2027_DRAFTS,
  CONTENT_PACK_MASTER_PROMPT,
  CONTENT_PACK_SEO_MAP,
  CONTENT_PACK_VERIFICATION_REPORT,
} from '../../data/contentPack2027Drafts';
import { importDraftArticlesPack } from '../../services/firestoreService';
import { Article } from '../../types/content';

interface ContentPack2027PanelProps {
  articles: Article[];
  authorUid: string;
  onImported: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type ReviewTab = 'flags' | 'seo_map' | 'prompt';

export function ContentPack2027Panel({
  articles,
  authorUid,
  onImported,
  onNotify,
}: ContentPack2027PanelProps) {
  const [importing, setImporting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<ReviewTab>('flags');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const importedIds = useMemo(() => new Set(articles.map((a) => a.id)), [articles]);
  const alreadyImportedCount = useMemo(
    () => CONTENT_PACK_2027_DRAFTS.filter((d) => importedIds.has(d.id)).length,
    [importedIds]
  );
  const remainingCount = CONTENT_PACK_2027_DRAFTS.length - alreadyImportedCount;

  const flagCounts = useMemo(() => {
    let critical = 0;
    let review = 0;
    let verified = 0;
    for (const item of CONTENT_PACK_VERIFICATION_REPORT) {
      if (item.severity === 'Critical') critical += 1;
      else if (item.severity === 'Review') review += 1;
      else verified += 1;
    }
    return { critical, review, verified };
  }, []);

  const handleImport = async () => {
    if (!authorUid) {
      onNotify('error', 'Please sign in as an administrator to import drafts.');
      return;
    }
    setImporting(true);
    try {
      const { created, skipped } = await importDraftArticlesPack(
        CONTENT_PACK_2027_DRAFTS,
        authorUid
      );
      await onImported();
      if (created > 0) {
        onNotify(
          'success',
          `Imported ${created} draft article${created === 1 ? '' : 's'} into CMS (${skipped} already existed). Review flagged items before publishing.`
        );
      } else {
        onNotify('success', `All ${skipped} Content Pack drafts are already in Firestore.`);
      }
      setExpanded(true);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to import 2027 Content Pack drafts.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CONTENT_PACK_MASTER_PROMPT);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      onNotify('error', 'Unable to copy prompt automatically. Select and copy it manually.');
    }
  };

  return (
    <section
      aria-label="2027 Nigerian Education Content Pack Draft Importer"
      className="w-full min-w-0 max-w-full border border-slate-300 bg-white"
    >
      <div className="flex min-w-0 flex-col justify-between gap-4 border-b border-slate-200 bg-navy-50/70 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-navy-900">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
            <span className="min-w-0 break-words">2027 Nigerian Education Content Pack (Volumes 1–3)</span>
            <span className="border border-slate-300 bg-white px-2 py-0.5 font-mono normal-case text-slate-700">
              {alreadyImportedCount}/{CONTENT_PACK_2027_DRAFTS.length} in CMS
            </span>
          </div>
          <p className="mt-1.5 break-words text-xs leading-relaxed text-slate-700">
            All 10 extracted articles, error-fix tables, subject combinations, and the 20-question
            JAMB Use of English CBT quiz import strictly as <strong>Draft · Unverified</strong> records
            (never auto-published or pre-marked confirmed). Source triage:{' '}
            <strong className="text-red-800">{flagCounts.critical} critical flag</strong>,{' '}
            <strong className="text-amber-900">{flagCounts.review} review flags</strong>,{' '}
            <strong className="text-slate-800">{flagCounts.verified} baseline guides needing final sign-off</strong>.
          </p>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0">
          <button
            type="button"
            disabled={importing || remainingCount === 0}
            onClick={() => void handleImport()}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-center">
              {importing
                ? 'Importing Drafts...'
                : remainingCount === 0
                  ? 'All 10 Drafts Imported'
                  : `Import ${remainingCount} Draft${remainingCount === 1 ? '' : 's'} to CMS`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900 sm:w-auto"
          >
            <span>{expanded ? 'Hide Review Pack' : 'Verification & SEO Map'}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="w-full min-w-0 p-4 sm:p-5">
          {/* Sub-tabs */}
          <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {[
              { id: 'flags' as const, label: 'Verification & Review Flags (10)' },
              { id: 'seo_map' as const, label: 'SEO Architecture & Internal Links' },
              { id: 'prompt' as const, label: 'Editorial Master Prompt' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold ${
                  activeTab === tab.id
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'flags' && (
            <div className="space-y-3">
              <div className="border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Do not publish flagged drafts until verified on official .gov.ng / .edu.ng portals.
                </p>
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200">
                {CONTENT_PACK_VERIFICATION_REPORT.map((item) => {
                  const isCritical = item.severity === 'Critical';
                  const isReview = item.severity === 'Review';
                  return (
                    <div key={item.articleNumber} className="p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-navy-900">
                          #{item.articleNumber} · {item.articleTitle}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold ${
                            isCritical
                              ? 'border-red-300 bg-red-50 text-red-900'
                              : isReview
                                ? 'border-amber-300 bg-amber-50 text-amber-900'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          }`}
                        >
                          {isCritical || isReview ? (
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          )}
                          {item.severity}
                        </span>
                      </div>
                      <p className="mt-1.5 break-words leading-relaxed text-slate-700">{item.finding}</p>
                      <p className="mt-1 break-words text-slate-600">
                        <span className="font-semibold text-navy-900">Action:</span>{' '}
                        {item.actionRequired}{' '}
                        {item.officialPortalUrl && (
                          <a
                            href={item.officialPortalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 break-words font-semibold text-navy-900 underline decoration-gold-600 underline-offset-2"
                          >
                            <span>{item.officialPortalLabel || 'Official Portal'}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'seo_map' && (
            <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-navy-50 font-semibold text-navy-900">
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Evergreen Slug</th>
                    <th className="px-3 py-2.5">CMS Category</th>
                    <th className="px-3 py-2.5">SEO Meta Title</th>
                    <th className="px-3 py-2.5">Link To</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {CONTENT_PACK_SEO_MAP.map((row) => (
                    <tr key={row.number} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono font-semibold text-navy-900">
                        {row.number}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-700">
                        {row.slug}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{row.cmsCategory}</td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-navy-900">{row.metaTitle}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{row.metaDescription}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-navy-900">
                        <span className="inline-flex items-center gap-1">
                          <Link2 className="h-3 w-3 text-slate-400" aria-hidden="true" />
                          {row.linkTo}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'prompt' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Source: Volume 1, Part 6 Master Editorial Prompt template for future articles.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-navy-900"
                >
                  {copiedPrompt ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedPrompt ? 'Copied' : 'Copy Prompt'}
                </button>
              </div>
              <pre className="w-full max-w-full overflow-x-auto whitespace-pre-wrap break-words border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                {CONTENT_PACK_MASTER_PROMPT}
              </pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
