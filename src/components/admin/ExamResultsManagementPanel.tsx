import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { EXAM_DIRECTORY, isExamArticle, isExamArticleExpired } from '../../data/examDirectory';
import {
  Article,
  ArticleStatus,
  EXAM_BOARD_OPTIONS,
  ExamBoardOption,
  ExamVerificationStatus,
  RouteState,
} from '../../types/content';
import { ArticleWritePayload } from '../../services/firestoreService';
import { formatEditorialDate } from '../../utils/seo';
import { ArticleEditorModal } from './ArticleEditorModal';
import { ContentPack2027Panel } from './ContentPack2027Panel';

interface ExamResultsManagementPanelProps {
  articles: Article[];
  authorUid?: string;
  onSaveArticle: (payload: ArticleWritePayload, existingId?: string) => Promise<void>;
  onDeleteArticle: (art: Article) => Promise<void>;
  onImported?: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onNavigate: (next: RouteState) => void;
}

function buildPayloadFromArticle(
  art: Article,
  overrides: Partial<ArticleWritePayload>
): ArticleWritePayload {
  return {
    title: art.title,
    slug: art.slug,
    excerpt: art.excerpt,
    category: art.category,
    author: art.author,
    authorRole: art.authorRole,
    publishedAt: art.publishedAt,
    seoTitle: art.seoTitle,
    metaDescription: art.metaDescription,
    tags: art.tags,
    readTimeMinutes: art.readTimeMinutes,
    status: art.status,
    featured: Boolean(art.featured),
    imageUrl: art.imageUrl,
    imageAlt: art.imageAlt,
    imageCaption: art.imageCaption,
    institution: art.institution,
    deadline: art.deadline,
    bodyContent: art.bodyContent || art.sections.flatMap((s) => s.paragraphs).join('\n\n'),
    officialUrl: art.officialReference?.url,
    officialLabel: art.officialReference?.label,
    examBoard: art.examBoard || '',
    announcementType: art.announcementType || '',
    verificationStatus: art.verificationStatus || 'Confirmed',
    expired: Boolean(art.expired),
    ...overrides,
  };
}

export function ExamResultsManagementPanel({
  articles,
  authorUid = '',
  onSaveArticle,
  onDeleteArticle,
  onImported,
  onNotify,
  onNavigate,
}: ExamResultsManagementPanelProps) {
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState<'All' | ExamBoardOption>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ArticleStatus | 'Expired'>('All');
  const [verifyFilter, setVerifyFilter] = useState<'All' | ExamVerificationStatus>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const examArticles = useMemo(() => articles.filter((a) => isExamArticle(a)), [articles]);

  const metrics = useMemo(
    () => ({
      total: examArticles.length,
      published: examArticles.filter((a) => a.status === 'Published').length,
      drafts: examArticles.filter((a) => a.status === 'Draft').length,
      featured: examArticles.filter((a) => a.featured).length,
      expired: examArticles.filter((a) => isExamArticleExpired(a)).length,
    }),
    [examArticles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return examArticles.filter((art) => {
      if (boardFilter !== 'All' && art.examBoard !== boardFilter) return false;
      if (statusFilter === 'Expired' && !isExamArticleExpired(art)) return false;
      if (
        statusFilter !== 'All' &&
        statusFilter !== 'Expired' &&
        art.status !== statusFilter
      ) {
        return false;
      }
      if (
        verifyFilter !== 'All' &&
        (art.verificationStatus || 'Confirmed') !== verifyFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        (art.examBoard || '').toLowerCase().includes(q) ||
        (art.announcementType || '').toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q)
      );
    });
  }, [examArticles, boardFilter, statusFilter, verifyFilter, search]);

  const quickUpdate = async (
    art: Article,
    overrides: Partial<ArticleWritePayload>,
    successMsg: string
  ) => {
    setBusyId(art.id);
    try {
      await onSaveArticle(buildPayloadFromArticle(art, overrides), art.id);
      onNotify('success', successMsg);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update examination notice.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Header & Quick Create */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="break-words text-xs text-slate-600">
            Reuses the main <span className="font-mono">articles</span> CMS collection with examination board tags, confirmation badges, and expiry control.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingArticle(null);
            setEditorOpen(true);
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Exam Update
        </button>
      </div>

      {authorUid && onImported && (
        <ContentPack2027Panel
          articles={articles}
          authorUid={authorUid}
          onImported={onImported}
          onNotify={onNotify}
        />
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          { label: 'Total Exam Updates', value: metrics.total },
          { label: 'Published', value: metrics.published },
          { label: 'Drafts', value: metrics.drafts },
          { label: 'Featured', value: metrics.featured },
          { label: 'Outdated / Expired', value: metrics.expired },
        ].map((card) => (
          <div key={card.label} className="border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-600">{card.label}</p>
            <p className="mt-1.5 font-serif text-2xl font-bold tabular-nums text-navy-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Public Results Centre Quick Links */}
      <div className="border border-slate-200 bg-white p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Public Examination Pages
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <a
            href="/results"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-navy-900 bg-navy-900 px-3 py-1 text-xs font-semibold text-white hover:bg-navy-800"
          >
            /results Hub
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          {EXAM_DIRECTORY.map((exam) => (
            <a
              key={exam.slug}
              href={`/results/${encodeURIComponent(exam.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-navy-900 hover:border-navy-900"
            >
              {exam.shortTitle}
              <ExternalLink className="h-3 w-3 text-slate-500" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 border border-slate-200 bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search examination updates..."
            aria-label="Search examination updates"
            className="h-10 w-full border border-slate-300 pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by examination board"
          value={boardFilter}
          onChange={(e) => setBoardFilter(e.target.value as 'All' | ExamBoardOption)}
          className="h-10 border border-slate-300 bg-white px-3 text-xs md:col-span-3"
        >
          <option value="All">All Exam Boards</option>
          {EXAM_BOARD_OPTIONS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ArticleStatus | 'Expired')}
          className="h-10 border border-slate-300 bg-white px-3 text-xs md:col-span-2"
        >
          <option value="All">All Statuses</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Expired">Outdated / Expired</option>
        </select>
        <select
          aria-label="Filter by verification status"
          value={verifyFilter}
          onChange={(e) => setVerifyFilter(e.target.value as 'All' | ExamVerificationStatus)}
          className="h-10 border border-slate-300 bg-white px-3 text-xs md:col-span-3"
        >
          <option value="All">All Verification States</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Unverified Report">Unverified Report</option>
        </select>
      </div>

      {/* Table */}
      <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
              <th className="px-4 py-3">Announcement</th>
              <th className="px-3 py-3">Board &amp; Type</th>
              <th className="px-3 py-3">Verification</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Date</th>
              <th className="px-4 py-3 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.map((art) => {
              const expired = isExamArticleExpired(art);
              const isUnverified = art.verificationStatus === 'Unverified Report';
              const busy = busyId === art.id;
              return (
                <tr key={art.id} className="hover:bg-slate-50">
                  <td className="max-w-sm px-4 py-3.5">
                    <p className="line-clamp-1 font-medium text-navy-900">{art.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {art.category}
                      {art.officialReference?.url ? ' · Source linked' : ' · No source link'}
                    </p>
                  </td>
                  <td className="px-3 py-3.5 text-xs text-slate-700">
                    <p className="font-semibold text-navy-900">{art.examBoard || 'Auto-matched'}</p>
                    <p className="text-[11px] text-slate-500">
                      {art.announcementType || 'General Update'}
                    </p>
                  </td>
                  <td className="px-3 py-3.5 text-xs">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void quickUpdate(
                          art,
                          {
                            verificationStatus: isUnverified ? 'Confirmed' : 'Unverified Report',
                          },
                          `Marked as ${isUnverified ? 'Confirmed' : 'Unverified Report'}.`
                        )
                      }
                      className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold ${
                        isUnverified
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      {isUnverified ? (
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      )}
                      {isUnverified ? 'Unverified Report' : 'Confirmed'}
                    </button>
                  </td>
                  <td className="px-3 py-3.5 text-xs">
                    <div className="flex flex-col items-start gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void quickUpdate(
                            art,
                            { status: art.status === 'Published' ? 'Draft' : 'Published' },
                            `Status changed to ${art.status === 'Published' ? 'Draft' : 'Published'}.`
                          )
                        }
                        className="font-semibold text-navy-900 underline decoration-gold-600 underline-offset-2"
                      >
                        {art.status}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void quickUpdate(
                            art,
                            { expired: !expired },
                            expired ? 'Restored as active announcement.' : 'Marked as outdated/expired.'
                          )
                        }
                        className="text-[11px] text-slate-600 hover:text-navy-900"
                      >
                        {expired ? 'Outdated (Restore)' : 'Mark Outdated'}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 font-mono text-xs tabular-nums text-slate-600">
                    {formatEditorialDate(art.publishedAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        title={art.featured ? 'Remove from featured' : 'Mark as featured'}
                        aria-label={`Toggle featured for ${art.title}`}
                        onClick={() =>
                          void quickUpdate(
                            art,
                            { featured: !art.featured },
                            art.featured ? 'Removed from featured.' : 'Marked as featured.'
                          )
                        }
                        className={`p-1.5 hover:bg-slate-100 ${
                          art.featured ? 'text-gold-600' : 'text-slate-400'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${art.featured ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                        aria-label={`Preview ${art.title}`}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingArticle(art);
                          setEditorOpen(true);
                        }}
                        aria-label={`Edit ${art.title}`}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteArticle(art)}
                        aria-label={`Delete ${art.title}`}
                        className="p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-600">
                  No examination updates found. Click &ldquo;New Exam Update&rdquo; to publish a verified announcement.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editorOpen && (
        <ArticleEditorModal
          initialArticle={editingArticle}
          defaultCategory="WAEC Updates"
          onClose={() => setEditorOpen(false)}
          onSave={onSaveArticle}
        />
      )}
    </div>
  );
}
