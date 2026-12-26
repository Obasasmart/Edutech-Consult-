import { ChangeEvent, FormEvent, useState } from 'react';
import { AlertCircle, Eye, ImagePlus, Pencil, ShieldCheck, Upload, X } from 'lucide-react';
import { ArticleWritePayload, uploadImageToStorage } from '../../services/firestoreService';
import {
  ALL_ARTICLE_CATEGORIES,
  Article,
  ArticleCategory,
  ArticleStatus,
  CorrectionHistoryEntry,
  EDITORIAL_VERIFICATION_STATUSES,
  EditorialVerificationStatus,
  EXAM_ANNOUNCEMENT_TYPES,
  EXAM_ARTICLE_CATEGORIES,
  EXAM_BOARD_OPTIONS,
  EXAM_VERIFICATION_STATUSES,
  ExamAnnouncementType,
  ExamBoardOption,
  ExamVerificationStatus,
  getCategoryMeta,
  OFFICIAL_NIGERIAN_SOURCES,
} from '../../types/content';

interface ArticleEditorModalProps {
  initialArticle: Article | null;
  defaultCategory?: ArticleCategory;
  reviewerEmail?: string;
  onClose: () => void;
  onSave: (payload: ArticleWritePayload, existingId?: string) => Promise<void>;
}

function makeSlug(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}

export function ArticleEditorModal({
  initialArticle,
  defaultCategory = 'Admission Updates',
  reviewerEmail = '',
  onClose,
  onSave,
}: ArticleEditorModalProps) {
  const [title, setTitle] = useState(initialArticle?.title || '');
  const [slug, setSlug] = useState(initialArticle?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialArticle?.slug));
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || '');
  const [category, setCategory] = useState<ArticleCategory>(initialArticle?.category || defaultCategory);
  const [author, setAuthor] = useState(initialArticle?.author || 'Edutech Editorial Desk');
  const [authorRole, setAuthorRole] = useState(initialArticle?.authorRole || 'Admissions Editor');
  const [publishedAt, setPublishedAt] = useState(
    initialArticle?.publishedAt || new Date().toISOString().slice(0, 10)
  );
  const [readTimeMinutes, setReadTimeMinutes] = useState(initialArticle?.readTimeMinutes || 5);
  const [featured, setFeatured] = useState(Boolean(initialArticle?.featured));
  const [seoTitle, setSeoTitle] = useState(initialArticle?.seoTitle || '');
  const [metaDescription, setMetaDescription] = useState(initialArticle?.metaDescription || '');
  const [tagsInput, setTagsInput] = useState((initialArticle?.tags || []).join(', '));
  const [institution, setInstitution] = useState(initialArticle?.institution || '');
  const [deadline, setDeadline] = useState(initialArticle?.deadline || '');
  const [imageUrl, setImageUrl] = useState(initialArticle?.imageUrl || '');
  const [imageAlt, setImageAlt] = useState(initialArticle?.imageAlt || '');
  const [imageCaption, setImageCaption] = useState(initialArticle?.imageCaption || '');
  const [officialLabel, setOfficialLabel] = useState(initialArticle?.officialReference?.label || '');
  const [officialUrl, setOfficialUrl] = useState(initialArticle?.officialReference?.url || '');
  const [bodyContent, setBodyContent] = useState(
    initialArticle?.bodyContent ||
      initialArticle?.sections
        .map((s) => `## ${s.heading}\n\n${s.paragraphs.join('\n\n')}`)
        .join('\n\n') ||
      ''
  );
  const [examBoard, setExamBoard] = useState<'' | ExamBoardOption>(initialArticle?.examBoard || '');
  const [announcementType, setAnnouncementType] = useState<'' | ExamAnnouncementType>(
    initialArticle?.announcementType || ''
  );
  const [verificationStatus, setVerificationStatus] = useState<ExamVerificationStatus>(
    initialArticle?.verificationStatus || 'Unverified Report'
  );
  const [expired, setExpired] = useState(Boolean(initialArticle?.expired));
  const [editorialStatus, setEditorialStatus] = useState<EditorialVerificationStatus>(
    initialArticle?.editorialStatus ||
      (initialArticle?.status === 'Published' ? 'Published' : 'Unverified')
  );
  const [originalSourceName, setOriginalSourceName] = useState(
    initialArticle?.originalSourceName || ''
  );
  const [lastVerifiedDate, setLastVerifiedDate] = useState(
    initialArticle?.lastVerifiedDate || ''
  );
  const [nextReviewDate, setNextReviewDate] = useState(initialArticle?.nextReviewDate || '');
  const [reviewerIdentity, setReviewerIdentity] = useState(
    initialArticle?.reviewerIdentity || reviewerEmail
  );
  const [reviewerNotes, setReviewerNotes] = useState(initialArticle?.reviewerNotes || '');
  const [correctionNote, setCorrectionNote] = useState('');

  const isExamCategory = EXAM_ARTICLE_CATEGORIES.includes(category);

  const [previewMode, setPreviewMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    setUploadProgress(0);
    try {
      const downloadUrl = await uploadImageToStorage(file, 'articles', setUploadProgress);
      setImageUrl(downloadUrl);
      if (!imageAlt.trim()) {
        setImageAlt(title.trim() || file.name.replace(/\.[^.]+$/, ''));
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Image upload failed. Verify Firebase Storage is enabled and rules allow admin uploads.'
      );
    } finally {
      setUploading(false);
    }
  };

  const submitWithStatus = async (status: ArticleStatus, e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (title.trim().length < 3) {
      setError('Please enter an article title of at least 3 characters.');
      return;
    }
    if (excerpt.trim().length < 5) {
      setError('Please enter a short summary/excerpt of at least 5 characters.');
      return;
    }
    if (
      status === 'Published' &&
      (editorialStatus === 'Unverified' ||
        editorialStatus === 'Under Review' ||
        editorialStatus === 'Needs Correction' ||
        editorialStatus === 'Expired or Outdated')
    ) {
      setError(
        `Cannot publish an article while Editorial Status is "${editorialStatus}". Verify all facts against an official source and update status to "Verified" or "Approved for Publication" first.`
      );
      return;
    }
    if (status === 'Published' && !officialUrl.trim() && !originalSourceName.trim()) {
      setError(
        'Please record an Original Source Name or Official Reference URL before publishing.'
      );
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    const nextEditorialStatus: EditorialVerificationStatus =
      status === 'Published' ? 'Published' : editorialStatus;
    const prevEditorialStatus = initialArticle?.editorialStatus || (initialArticle ? 'Unverified' : undefined);
    const updatedHistory: CorrectionHistoryEntry[] = [...(initialArticle?.correctionHistory || [])];
    if (correctionNote.trim() || (prevEditorialStatus && prevEditorialStatus !== nextEditorialStatus)) {
      updatedHistory.push({
        date: new Date().toISOString().slice(0, 10),
        reviewer: reviewerIdentity.trim() || reviewerEmail || 'Editorial Desk',
        note:
          correctionNote.trim() ||
          `Editorial status updated from ${prevEditorialStatus || 'New'} to ${nextEditorialStatus}.`,
        previousStatus: prevEditorialStatus,
        nextStatus: nextEditorialStatus,
      });
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          slug: makeSlug(slug || title),
          excerpt: excerpt.trim(),
          category,
          author: author.trim() || 'Edutech Editorial Desk',
          authorRole: authorRole.trim(),
          publishedAt,
          seoTitle: seoTitle.trim(),
          metaDescription: metaDescription.trim(),
          tags,
          readTimeMinutes: Number(readTimeMinutes) || 5,
          status,
          featured,
          imageUrl: imageUrl.trim(),
          imageAlt: imageAlt.trim(),
          imageCaption: imageCaption.trim(),
          institution: institution.trim(),
          deadline: deadline.trim(),
          bodyContent: bodyContent.trim(),
          officialLabel: officialLabel.trim(),
          officialUrl: officialUrl.trim(),
          examBoard: isExamCategory ? examBoard : '',
          announcementType: isExamCategory ? announcementType : '',
          verificationStatus: isExamCategory ? verificationStatus : '',
          expired: isExamCategory ? expired : nextEditorialStatus === 'Expired or Outdated',
          editorialStatus: nextEditorialStatus,
          originalSourceName: originalSourceName.trim(),
          lastVerifiedDate:
            lastVerifiedDate.trim() ||
            (nextEditorialStatus === 'Verified' ||
            nextEditorialStatus === 'Approved for Publication' ||
            nextEditorialStatus === 'Published'
              ? new Date().toISOString().slice(0, 10)
              : ''),
          nextReviewDate: nextReviewDate.trim(),
          reviewerIdentity: reviewerIdentity.trim() || reviewerEmail,
          reviewerNotes: reviewerNotes.trim(),
          correctionHistory: updatedHistory.slice(-20),
        },
        initialArticle?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save article. Please check permissions and inputs.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-editor-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-950/65 p-3 sm:p-6"
    >
      <div className="my-4 w-full min-w-0 max-w-4xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Article Editor</p>
            <h2 id="cms-editor-title" className="break-words font-serif text-xl font-bold text-navy-900">
              {initialArticle ? 'Edit Article' : 'Create New Article'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-slate-300 bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold transition-colors ${
                  !previewMode ? 'bg-navy-900 text-white' : 'text-slate-700 hover:text-navy-900'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold transition-colors ${
                  previewMode ? 'bg-navy-900 text-white' : 'text-slate-700 hover:text-navy-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Preview
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close article editor"
              className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {previewMode ? (
          <div className="space-y-6 p-5 sm:p-8">
            <div className="min-w-0 border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Search Result Preview
              </p>
              <p className="mt-1.5 break-words text-base font-medium text-navy-800">
                {seoTitle.trim() || title || 'Article Title'} | Edutech Consult
              </p>
              <p className="break-all font-mono text-xs text-slate-500">
                #/article/{makeSlug(slug || title || 'article-slug')}
              </p>
              <p className="mt-1 break-words text-xs leading-relaxed text-slate-700">
                {metaDescription.trim() || excerpt || 'Your SEO meta description will appear here.'}
              </p>
            </div>

            <div className="mx-auto w-full min-w-0 max-w-2xl border-t border-slate-200 pt-6">
              <p className="break-words text-xs font-semibold text-gold-700">
                {getCategoryMeta(category).label} · {publishedAt} · {readTimeMinutes} min read
              </p>
              <h1 className="mt-2 break-words font-serif text-2xl font-bold leading-tight text-navy-900 sm:text-3xl">
                {title || 'Untitled Article'}
              </h1>
              <p className="mt-3 break-words text-base leading-relaxed text-slate-700">{excerpt}</p>
              <p className="mt-3 text-xs text-slate-600">
                By <span className="font-semibold text-navy-900">{author}</span>
                {authorRole ? ` · ${authorRole}` : ''}
              </p>
              {imageUrl && (
                <div className="mt-6">
                  <img
                    src={imageUrl}
                    alt={imageAlt || title}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  {imageCaption && <p className="mt-2 font-serif text-xs italic text-slate-600">{imageCaption}</p>}
                </div>
              )}
              <div className="editorial-prose mt-6 w-full min-w-0 break-words">
                {bodyContent
                  .split(/\n{2,}/)
                  .map((block) => block.trim())
                  .filter(Boolean)
                  .map((block, idx) =>
                    block.startsWith('## ') ? (
                      <h2 key={idx}>{block.replace(/^##\s+/, '')}</h2>
                    ) : (
                      <p key={idx}>{block}</p>
                    )
                  )}
              </div>
              {tagsInput.trim() && (
                <p className="mt-6 border-t border-slate-200 pt-4 text-xs text-slate-600">
                  <span className="font-semibold text-navy-900">Tags:</span>{' '}
                  {tagsInput
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>

            <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-white pt-4">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className="min-h-[42px] border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-navy-900"
              >
                Back to Editor
              </button>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => void submitWithStatus('Draft')}
                className="min-h-[42px] border border-navy-900 bg-white px-5 py-2 text-sm font-semibold text-navy-900 hover:bg-navy-50"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => void submitWithStatus('Published')}
                className="min-h-[42px] bg-navy-900 px-6 py-2 text-sm font-semibold text-white hover:bg-navy-800"
              >
                {saving ? 'Publishing...' : 'Publish Article'}
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={(e) => submitWithStatus('Published', e)} className="space-y-6 p-5 sm:p-6">
          {error && (
            <div role="alert" className="flex items-start gap-2 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="break-all">{error}</span>
            </div>
          )}

          {/* Primary Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="art-title" className="mb-1 block text-xs font-semibold text-slate-800">
                Article Title *
              </label>
              <input
                id="art-title"
                required
                maxLength={180}
                type="text"
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (!slugTouched) setSlug(makeSlug(next));
                }}
                placeholder="e.g., UNILAG 2026/2027 Post-UTME Screening Update"
                className="h-11 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="art-slug" className="mb-1 block text-xs font-semibold text-slate-800">
                URL Slug *
              </label>
              <input
                id="art-slug"
                required
                maxLength={160}
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(makeSlug(e.target.value));
                }}
                className="h-11 w-full border border-slate-300 px-3 font-mono text-xs focus:border-navy-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="art-category" className="mb-1 block text-xs font-semibold text-slate-800">
                Category *
              </label>
              <select
                id="art-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                className="h-11 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
              >
                {ALL_ARTICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="art-excerpt" className="mb-1 block text-xs font-semibold text-slate-800">
                Excerpt / Summary *
              </label>
              <textarea
                id="art-excerpt"
                required
                maxLength={500}
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Concise summary displayed on homepage cards and search results..."
                className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Examination Update Metadata (shown for exam categories) */}
          {isExamCategory && (
            <div className="border border-gold-200 bg-gold-50/60 p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-800">
                Examination Update Metadata
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Distinguish confirmed official notices from unverified reports and flag outdated schedules cleanly. Never ask students for PINs or passwords.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="art-exam-board" className="mb-1 block text-xs font-semibold text-slate-800">
                    Examination Board
                  </label>
                  <select
                    id="art-exam-board"
                    value={examBoard}
                    onChange={(e) => setExamBoard(e.target.value as '' | ExamBoardOption)}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option value="">Select board...</option>
                    {EXAM_BOARD_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="art-ann-type" className="mb-1 block text-xs font-semibold text-slate-800">
                    Announcement Type
                  </label>
                  <select
                    id="art-ann-type"
                    value={announcementType}
                    onChange={(e) => setAnnouncementType(e.target.value as '' | ExamAnnouncementType)}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option value="">Select type...</option>
                    {EXAM_ANNOUNCEMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="art-verify-status" className="mb-1 block text-xs font-semibold text-slate-800">
                    Verification Status
                  </label>
                  <select
                    id="art-verify-status"
                    value={verificationStatus}
                    onChange={(e) => setVerificationStatus(e.target.value as ExamVerificationStatus)}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {EXAM_VERIFICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-900">
                    <input
                      type="checkbox"
                      checked={expired}
                      onChange={(e) => setExpired(e.target.checked)}
                      className="h-4 w-4 accent-navy-900"
                    />
                    Mark as Outdated / Expired Announcement
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Featured Image Upload (Firebase Storage) */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="font-serif text-base font-bold text-navy-900">Featured Image</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden border border-slate-200 bg-slate-50">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={imageAlt || 'Preview'}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 p-4 text-center text-xs text-slate-500">
                      <ImagePlus className="h-6 w-6 text-slate-400" aria-hidden="true" />
                      <span>No image selected</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 sm:col-span-8">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-navy-900 bg-white px-4 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-50">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploading ? `Uploading ${uploadProgress}%` : 'Upload Image to Storage'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageSelect}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      Remove image
                    </button>
                  )}
                </div>
                {uploadError && <p className="text-xs text-red-700">{uploadError}</p>}
                <p className="text-xs text-slate-500">JPEG, PNG, WebP, or GIF up to 5 MB.</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="art-img-url" className="mb-1 block text-xs font-medium text-slate-700">
                      Or Image URL
                    </label>
                    <input
                      id="art-img-url"
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="art-img-alt" className="mb-1 block text-xs font-medium text-slate-700">
                      Image Alt Text
                    </label>
                    <input
                      id="art-img-alt"
                      maxLength={240}
                      type="text"
                      value={imageAlt}
                      onChange={(e) => setImageAlt(e.target.value)}
                      placeholder="Describe the image for accessibility"
                      className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="art-img-cap" className="mb-1 block text-xs font-medium text-slate-700">
                    Caption (optional)
                  </label>
                  <input
                    id="art-img-cap"
                    maxLength={280}
                    type="text"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Article Body Content */}
          <div className="border-t border-slate-200 pt-5">
            <label htmlFor="art-body" className="mb-1 block text-xs font-semibold text-slate-800">
              Article Content *
            </label>
            <p className="mb-2 text-xs text-slate-500">
              Use blank lines between paragraphs. Prefix a line with <span className="font-mono">## </span> to add a
              section heading.
            </p>
            <textarea
              id="art-body"
              required
              rows={10}
              maxLength={40000}
              value={bodyContent}
              onChange={(e) => setBodyContent(e.target.value)}
              placeholder={`## Overview\n\nWrite your article paragraphs here...\n\n## Key Requirements\n\nDetail eligibility, deadlines, and verification steps...`}
              className="w-full border border-slate-300 p-3 text-sm leading-relaxed focus:border-navy-900 focus:outline-none"
            />
          </div>

          {/* Publishing Details */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-4">
            <div>
              <label htmlFor="art-date" className="mb-1 block text-xs font-semibold text-slate-800">
                Publication Date
              </label>
              <input
                id="art-date"
                type="date"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="h-10 w-full border border-slate-300 px-3 text-sm tabular-nums focus:border-navy-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="art-read" className="mb-1 block text-xs font-semibold text-slate-800">
                Read Time (min)
              </label>
              <input
                id="art-read"
                type="number"
                min={1}
                max={120}
                value={readTimeMinutes}
                onChange={(e) => setReadTimeMinutes(Number(e.target.value))}
                className="h-10 w-full border border-slate-300 px-3 text-sm tabular-nums focus:border-navy-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="art-author" className="mb-1 block text-xs font-semibold text-slate-800">
                Author
              </label>
              <input
                id="art-author"
                type="text"
                maxLength={100}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="art-role" className="mb-1 block text-xs font-semibold text-slate-800">
                Author Role
              </label>
              <input
                id="art-role"
                type="text"
                maxLength={100}
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="art-inst" className="mb-1 block text-xs font-semibold text-slate-800">
                Institution / Exam Body
              </label>
              <input
                id="art-inst"
                type="text"
                maxLength={140}
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g., UNILAG, WAEC"
                className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="art-deadline" className="mb-1 block text-xs font-semibold text-slate-800">
                Deadline (optional)
              </label>
              <input
                id="art-deadline"
                type="text"
                maxLength={120}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="e.g., 30 Nov 2026"
                className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="art-tags" className="mb-1 block text-xs font-semibold text-slate-800">
                Tags (comma-separated, up to 10)
              </label>
              <input
                id="art-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="UNILAG, Post-UTME, 2026/2027"
                className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          {/* SEO Fields */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="font-serif text-base font-bold text-navy-900">Search Engine Optimization (SEO)</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label htmlFor="art-seo-title" className="font-semibold text-slate-800">
                    SEO Title
                  </label>
                  <span className="tabular-nums text-slate-500">{seoTitle.length}/120</span>
                </div>
                <input
                  id="art-seo-title"
                  maxLength={120}
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Custom Google search headline (optional)"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label htmlFor="art-official-url" className="font-semibold text-slate-800">
                    Official Reference URL
                  </label>
                </div>
                <input
                  id="art-official-url"
                  maxLength={500}
                  type="url"
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="mb-1 flex justify-between text-xs">
                  <label htmlFor="art-meta-desc" className="font-semibold text-slate-800">
                    Meta Description
                  </label>
                  <span className="tabular-nums text-slate-500">{metaDescription.length}/260</span>
                </div>
                <textarea
                  id="art-meta-desc"
                  maxLength={260}
                  rows={2}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Search snippet description (recommended 120–160 characters)..."
                  className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="art-official-label" className="mb-1 block text-xs font-semibold text-slate-800">
                  Official Link Label
                </label>
                <input
                  id="art-official-label"
                  maxLength={120}
                  type="text"
                  value={officialLabel}
                  onChange={(e) => setOfficialLabel(e.target.value)}
                  placeholder="e.g., Official UNILAG Portal"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-navy-900"
                  />
                  Mark as Featured on Homepage
                </label>
              </div>
            </div>
          </div>

          {/* Content Verification & Editorial Quality Control */}
          <div className="border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900">
              <ShieldCheck className="h-4 w-4 text-brand-green" aria-hidden="true" />
              Content Verification &amp; Source Tracking
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Only articles marked <strong>Verified</strong>, <strong>Approved for Publication</strong>, or{' '}
              <strong>Published</strong> with an official source can go live. Internal reviewer notes are never shown to
              public visitors.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {OFFICIAL_NIGERIAN_SOURCES.map((src) => (
                <button
                  key={src.url}
                  type="button"
                  onClick={() => {
                    setOriginalSourceName(src.label);
                    setOfficialLabel(src.label);
                    setOfficialUrl(src.url);
                  }}
                  className="border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-navy-900 hover:border-navy-900 hover:bg-navy-50"
                >
                  + {src.label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="art-editorial-status" className="mb-1 block text-xs font-semibold text-slate-800">
                  Editorial Verification Status *
                </label>
                <select
                  id="art-editorial-status"
                  value={editorialStatus}
                  onChange={(e) => setEditorialStatus(e.target.value as EditorialVerificationStatus)}
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                >
                  {EDITORIAL_VERIFICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="art-source-name" className="mb-1 block text-xs font-semibold text-slate-800">
                  Original Information Source
                </label>
                <input
                  id="art-source-name"
                  type="text"
                  maxLength={180}
                  value={originalSourceName}
                  onChange={(e) => setOriginalSourceName(e.target.value)}
                  placeholder="e.g., JAMB Official Bulletin, WAEC Nigeria"
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="art-last-verified" className="mb-1 block text-xs font-semibold text-slate-800">
                  Last Verification Date
                </label>
                <input
                  id="art-last-verified"
                  type="date"
                  value={lastVerifiedDate}
                  onChange={(e) => setLastVerifiedDate(e.target.value)}
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm tabular-nums focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="art-next-review" className="mb-1 block text-xs font-semibold text-slate-800">
                  Next Scheduled Review Date
                </label>
                <input
                  id="art-next-review"
                  type="date"
                  value={nextReviewDate}
                  onChange={(e) => setNextReviewDate(e.target.value)}
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm tabular-nums focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="art-reviewer-id" className="mb-1 block text-xs font-semibold text-slate-800">
                  Reviewer Name / Email
                </label>
                <input
                  id="art-reviewer-id"
                  type="text"
                  maxLength={120}
                  value={reviewerIdentity}
                  onChange={(e) => setReviewerIdentity(e.target.value)}
                  placeholder="e.g., Obasa Toheeb O. / editor@..."
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="art-reviewer-notes" className="mb-1 block text-xs font-semibold text-slate-800">
                  Internal Reviewer Notes (Admin Only)
                </label>
                <textarea
                  id="art-reviewer-notes"
                  rows={2}
                  maxLength={3000}
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  placeholder="Document verified claims, remaining items awaiting official confirmation, etc."
                  className="w-full border border-slate-300 bg-white p-2.5 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="art-correction-note" className="mb-1 block text-xs font-semibold text-slate-800">
                  Log Correction / Review Note (optional, added to history on save)
                </label>
                <input
                  id="art-correction-note"
                  type="text"
                  maxLength={500}
                  value={correctionNote}
                  onChange={(e) => setCorrectionNote(e.target.value)}
                  placeholder="e.g., Updated closing date after confirming on jamb.gov.ng"
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            {initialArticle?.correctionHistory && initialArticle.correctionHistory.length > 0 && (
              <div className="mt-4 border-t border-emerald-200 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                  Correction &amp; Review History ({initialArticle.correctionHistory.length})
                </p>
                <ul className="mt-2 max-h-36 space-y-1.5 overflow-y-auto text-[11px] text-slate-700">
                  {[...initialArticle.correctionHistory].reverse().map((entry, idx) => (
                    <li key={`${entry.date}-${idx}`} className="border-l-2 border-navy-900 bg-white px-2.5 py-1.5">
                      <span className="font-mono font-semibold text-navy-900">{entry.date}</span> ·{' '}
                      <span className="font-medium">{entry.reviewer}</span>
                      {entry.nextStatus && (
                        <span className="ml-1 text-slate-500">[{entry.nextStatus}]</span>
                      )}
                      <p className="mt-0.5 break-words">{entry.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-white pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-navy-900"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || uploading}
              onClick={() => void submitWithStatus('Draft')}
              className="min-h-[42px] border border-navy-900 bg-white px-5 py-2 text-sm font-semibold text-navy-900 hover:bg-navy-50 disabled:opacity-60"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="min-h-[42px] bg-navy-900 px-6 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Publish Article'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
