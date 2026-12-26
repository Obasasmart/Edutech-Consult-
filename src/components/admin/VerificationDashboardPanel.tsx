import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  History,
  Pencil,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  ALL_ARTICLE_CATEGORIES,
  Article,
  ArticleCategory,
  EDITORIAL_VERIFICATION_STATUSES,
  EditorialAuditLog,
  EditorialVerificationStatus,
  OFFICIAL_NIGERIAN_SOURCES,
} from '../../types/content';
import { formatEditorialDate } from '../../utils/seo';

interface VerificationDashboardPanelProps {
  articles: Article[];
  auditLogs: EditorialAuditLog[];
  onEditArticle: (article: Article) => void;
}

export function getEffectiveEditorialStatus(article: Article): EditorialVerificationStatus {
  if (article.editorialStatus) return article.editorialStatus;
  if (article.expired) return 'Expired or Outdated';
  if (article.status === 'Published' && article.verificationStatus !== 'Unverified Report') {
    return 'Published';
  }
  return 'Unverified';
}

function getStatusBadgeClasses(status: EditorialVerificationStatus): string {
  switch (status) {
    case 'Published':
      return 'border-emerald-300 bg-emerald-50 text-emerald-900';
    case 'Approved for Publication':
      return 'border-emerald-200 bg-emerald-50/70 text-emerald-900';
    case 'Verified':
      return 'border-sky-300 bg-sky-50 text-sky-900';
    case 'Under Review':
      return 'border-gold-300 bg-gold-50 text-navy-900';
    case 'Needs Correction':
      return 'border-red-300 bg-red-50 text-red-900';
    case 'Expired or Outdated':
      return 'border-slate-300 bg-slate-100 text-slate-700';
    default:
      return 'border-amber-300 bg-amber-50 text-amber-900';
  }
}

export function VerificationDashboardPanel({
  articles,
  auditLogs,
  onEditArticle,
}: VerificationDashboardPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | EditorialVerificationStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ArticleCategory>('All');
  const [reviewFilter, setReviewFilter] = useState<'All' | 'overdue' | 'missing_source' | 'upcoming'>('All');
  const [search, setSearch] = useState('');
  const [activeSubTab, setActiveSubTab] = useState<'queue' | 'audit'>('queue');

  const todayIso = new Date().toISOString().slice(0, 10);

  const statusCounts = useMemo(() => {
    const counts: Record<EditorialVerificationStatus, number> = {
      Unverified: 0,
      'Under Review': 0,
      Verified: 0,
      'Approved for Publication': 0,
      Published: 0,
      'Needs Correction': 0,
      'Expired or Outdated': 0,
    };
    for (const art of articles) {
      counts[getEffectiveEditorialStatus(art)] += 1;
    }
    return counts;
  }, [articles]);

  const overdueCount = useMemo(
    () =>
      articles.filter(
        (a) => Boolean(a.nextReviewDate) && (a.nextReviewDate as string) <= todayIso
      ).length,
    [articles, todayIso]
  );

  const missingSourceCount = useMemo(
    () => articles.filter((a) => !a.officialReference?.url && !a.originalSourceName).length,
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles
      .filter((a) => {
        const eff = getEffectiveEditorialStatus(a);
        if (statusFilter !== 'All' && eff !== statusFilter) return false;
        if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
        if (reviewFilter === 'overdue') {
          if (!a.nextReviewDate || a.nextReviewDate > todayIso) return false;
        } else if (reviewFilter === 'upcoming') {
          if (!a.nextReviewDate || a.nextReviewDate <= todayIso) return false;
        } else if (reviewFilter === 'missing_source') {
          if (a.officialReference?.url || a.originalSourceName) return false;
        }
        if (
          q &&
          !a.title.toLowerCase().includes(q) &&
          !a.category.toLowerCase().includes(q) &&
          !(a.originalSourceName || '').toLowerCase().includes(q) &&
          !(a.reviewerIdentity || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aDue = a.nextReviewDate || '9999-12-31';
        const bDue = b.nextReviewDate || '9999-12-31';
        return aDue.localeCompare(bDue) || b.publishedAt.localeCompare(a.publishedAt);
      });
  }, [articles, statusFilter, categoryFilter, reviewFilter, search, todayIso]);

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Status Overview Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {EDITORIAL_VERIFICATION_STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setActiveSubTab('queue');
                setStatusFilter(active ? 'All' : st);
              }}
              className={`border p-3.5 text-left transition-colors ${
                active
                  ? 'border-navy-900 bg-navy-900 text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-navy-900'
              }`}
            >
              <p className={`text-[11px] font-semibold leading-tight ${active ? 'text-gold-300' : 'text-slate-600'}`}>
                {st}
              </p>
              <p className={`mt-1.5 font-serif text-2xl font-bold tabular-nums ${active ? 'text-white' : 'text-navy-900'}`}>
                {statusCounts[st]}
              </p>
            </button>
          );
        })}
      </div>

      {/* Attention Alerts */}
      {(overdueCount > 0 || missingSourceCount > 0 || statusCounts['Needs Correction'] > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <div>
              <p className="font-semibold">Due / Overdue Reviews: {overdueCount}</p>
              <p className="mt-0.5 text-amber-900/90">
                Articles whose scheduled review date is today or earlier.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-xs text-red-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-800" aria-hidden="true" />
            <div>
              <p className="font-semibold">Needs Correction: {statusCounts['Needs Correction']}</p>
              <p className="mt-0.5 text-red-900/90">
                Flagged articles requiring factual updates before republishing.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 border border-slate-300 bg-white p-4 text-xs text-slate-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Missing Official Source: {missingSourceCount}</p>
              <p className="mt-0.5 text-slate-600">
                Add original source name and official .gov.ng / .edu.ng URL.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Official Nigerian Sources Reference Bar */}
      <section className="border border-slate-200 bg-navy-50/60 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900">
          <ShieldCheck className="h-4 w-4 text-brand-green" aria-hidden="true" />
          Official Verification Sources
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {OFFICIAL_NIGERIAN_SOURCES.map((src) => (
            <a
              key={src.url}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-50"
            >
              <span>{src.label}</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab('queue')}
          className={`inline-flex min-h-[38px] items-center gap-1.5 px-4 py-1.5 text-xs font-semibold ${
            activeSubTab === 'queue'
              ? 'bg-navy-900 text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Verification Queue ({articles.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('audit')}
          className={`inline-flex min-h-[38px] items-center gap-1.5 px-4 py-1.5 text-xs font-semibold ${
            activeSubTab === 'audit'
              ? 'bg-navy-900 text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
          }`}
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Editorial Audit Trail ({auditLogs.length})
        </button>
      </div>

      {activeSubTab === 'queue' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by verification status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | EditorialVerificationStatus)}
                className="h-[38px] border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Verification Statuses</option>
                {EDITORIAL_VERIFICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | ArticleCategory)}
                className="h-[38px] border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {ALL_ARTICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by review state"
                value={reviewFilter}
                onChange={(e) =>
                  setReviewFilter(e.target.value as 'All' | 'overdue' | 'missing_source' | 'upcoming')
                }
                className="h-[38px] border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Review Dates</option>
                <option value="overdue">Review Due / Overdue</option>
                <option value="upcoming">Upcoming Scheduled Review</option>
                <option value="missing_source">Missing Official Source</option>
              </select>
            </div>
            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, source, reviewer..."
                className="h-[38px] w-full border border-slate-300 bg-white pl-9 pr-3 text-xs focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-navy-50 font-semibold text-navy-900">
                  <th className="px-4 py-3">Article &amp; Source</th>
                  <th className="px-4 py-3">Pub State</th>
                  <th className="px-4 py-3">Editorial Status</th>
                  <th className="px-4 py-3">Last Verified</th>
                  <th className="px-4 py-3">Next Review</th>
                  <th className="px-4 py-3">Reviewer</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredArticles.map((art) => {
                  const eff = getEffectiveEditorialStatus(art);
                  const isDue = Boolean(art.nextReviewDate && art.nextReviewDate <= todayIso);
                  return (
                    <tr key={art.id} className="hover:bg-slate-50">
                      <td className="max-w-[300px] px-4 py-3">
                        <p className="truncate font-semibold text-navy-900">{art.title}</p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-600">{art.category}</p>
                        {art.officialReference?.url ? (
                          <a
                            href={art.officialReference.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[11px] font-medium text-navy-800 underline decoration-gold-600 underline-offset-2"
                          >
                            <span className="truncate">
                              {art.originalSourceName || art.officialReference.label}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <p className="mt-1 text-[11px] font-medium text-amber-800">
                            {art.originalSourceName || 'No official source URL attached'}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[11px] font-semibold ${
                            art.status === 'Published'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-slate-300 bg-slate-100 text-slate-700'
                          }`}
                        >
                          {art.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClasses(eff)}`}
                        >
                          {eff}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-700">
                        {art.lastVerifiedDate ? formatEditorialDate(art.lastVerifiedDate) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        {art.nextReviewDate ? (
                          <span className={isDue ? 'font-semibold text-red-800' : 'text-slate-700'}>
                            {formatEditorialDate(art.nextReviewDate)}
                            {isDue ? ' (Due)' : ''}
                          </span>
                        ) : (
                          <span className="text-slate-400">Not set</span>
                        )}
                      </td>
                      <td className="max-w-[160px] truncate px-4 py-3 text-slate-700">
                        {art.reviewerIdentity || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onEditArticle(art)}
                          className="inline-flex min-h-[32px] items-center gap-1 border border-navy-900 bg-white px-3 py-1 text-[11px] font-semibold text-navy-900 hover:bg-navy-50"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredArticles.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-500">
                      No articles match the selected verification filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-navy-50 font-semibold text-navy-900">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Article</th>
                <th className="px-4 py-3">Status Transition</th>
                <th className="px-4 py-3">Reviewer / Actor</th>
                <th className="px-4 py-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] tabular-nums text-slate-600">
                    {log.createdAtIso
                      ? new Date(log.createdAtIso).toLocaleString('en-NG', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Pending'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold capitalize text-navy-900">
                    {log.action.replace(/_/g, ' ')}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-slate-800">{log.articleTitle}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                    {log.previousStatus || log.nextStatus ? (
                      <span>
                        {log.previousStatus || '—'} → <strong>{log.nextStatus || '—'}</strong>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-slate-600">{log.actorEmail}</td>
                  <td className="max-w-[240px] px-4 py-3 break-words text-slate-700">
                    {log.note || '—'}
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    No audit log entries recorded yet. Every article verification, correction, publication, or status change will be logged permanently here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
