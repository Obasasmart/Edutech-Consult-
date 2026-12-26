import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Eye,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createScholarship,
  deleteScholarship,
  ScholarshipWritePayload,
  updateScholarship,
  uploadImageToStorage,
} from '../../services/firestoreService';
import {
  RouteState,
  Scholarship,
  SCHOLARSHIP_CATEGORIES,
  SCHOLARSHIP_FUNDING_TYPES,
  SCHOLARSHIP_STUDY_LEVELS,
  ScholarshipCategory,
  ScholarshipFundingType,
  ScholarshipStatus,
  ScholarshipStudyLevel,
} from '../../types/content';
import {
  formatScholarshipDate,
  getScholarshipTiming,
  slugifyScholarshipTitle,
} from '../../utils/scholarshipStatus';

interface ScholarshipsManagementPanelProps {
  scholarships: Scholarship[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onNavigate: (next: RouteState) => void;
}

type AdminScholarshipFilter = 'All' | 'Published' | 'Draft' | 'Featured' | 'Closing Soon' | 'Expired';

interface ScholarshipDraft {
  id?: string;
  title: string;
  slug: string;
  slugEditedManually: boolean;
  featuredImageUrl: string;
  featuredImageAlt: string;
  shortDescription: string;
  fullDescription: string;
  eligibilityRequirements: string;
  benefits: string;
  country: string;
  institution: string;
  categories: ScholarshipCategory[];
  studyLevel: ScholarshipStudyLevel;
  fundingType: ScholarshipFundingType;
  openingDate: string;
  deadline: string;
  requiredDocuments: string;
  applicationProcedure: string;
  officialApplicationUrl: string;
  seoTitle: string;
  metaDescription: string;
  featured: boolean;
  status: ScholarshipStatus;
}

function makeDefaultDeadline(): string {
  const dt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

function createEmptyDraft(): ScholarshipDraft {
  return {
    title: '',
    slug: '',
    slugEditedManually: false,
    featuredImageUrl: '',
    featuredImageAlt: '',
    shortDescription: '',
    fullDescription: '',
    eligibilityRequirements: '',
    benefits: '',
    country: 'Nigeria',
    institution: '',
    categories: ['Nigerian scholarships'],
    studyLevel: 'Undergraduate',
    fundingType: 'Fully Funded',
    openingDate: '',
    deadline: makeDefaultDeadline(),
    requiredDocuments: '',
    applicationProcedure: '',
    officialApplicationUrl: '',
    seoTitle: '',
    metaDescription: '',
    featured: false,
    status: 'Draft',
  };
}

export function ScholarshipsManagementPanel({
  scholarships,
  onRefresh,
  onNotify,
  onNavigate,
}: ScholarshipsManagementPanelProps) {
  const { user } = useAuth();

  const [filter, setFilter] = useState<AdminScholarshipFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<ScholarshipDraft>(createEmptyDraft);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  const enriched = useMemo(
    () =>
      scholarships.map((s) => ({
        scholarship: s,
        timing: getScholarshipTiming(s),
      })),
    [scholarships]
  );

  const metrics = useMemo(() => {
    return {
      total: enriched.length,
      published: enriched.filter((e) => e.scholarship.status === 'Published').length,
      drafts: enriched.filter((e) => e.scholarship.status === 'Draft').length,
      closingSoon: enriched.filter((e) => e.timing.isClosingSoon).length,
      expired: enriched.filter((e) => e.timing.isExpired).length,
    };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ scholarship: s, timing }) => {
      if (filter === 'Published' && s.status !== 'Published') return false;
      if (filter === 'Draft' && s.status !== 'Draft') return false;
      if (filter === 'Featured' && !s.featured) return false;
      if (filter === 'Closing Soon' && !timing.isClosingSoon) return false;
      if (filter === 'Expired' && !timing.isExpired) return false;

      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.institution.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.studyLevel.toLowerCase().includes(q) ||
        s.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [enriched, filter, searchQuery]);

  const draftTimingPreview = useMemo(
    () => getScholarshipTiming({ openingDate: draft.openingDate, deadline: draft.deadline }),
    [draft.openingDate, draft.deadline]
  );

  const openCreateForm = () => {
    setDraft(createEmptyDraft());
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (s: Scholarship) => {
    setDraft({
      id: s.id,
      title: s.title,
      slug: s.slug,
      slugEditedManually: true,
      featuredImageUrl: s.featuredImageUrl || '',
      featuredImageAlt: s.featuredImageAlt || '',
      shortDescription: s.shortDescription,
      fullDescription: s.fullDescription,
      eligibilityRequirements: s.eligibilityRequirements,
      benefits: s.benefits,
      country: s.country,
      institution: s.institution,
      categories: s.categories.length > 0 ? s.categories : ['Nigerian scholarships'],
      studyLevel: s.studyLevel,
      fundingType: s.fundingType,
      openingDate: s.openingDate || '',
      deadline: s.deadline,
      requiredDocuments: s.requiredDocuments || '',
      applicationProcedure: s.applicationProcedure,
      officialApplicationUrl: s.officialApplicationUrl,
      seoTitle: s.seoTitle || '',
      metaDescription: s.metaDescription || '',
      featured: s.featured,
      status: s.status,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const toggleCategory = (cat: ScholarshipCategory) => {
    setDraft((prev) => {
      const exists = prev.categories.includes(cat);
      if (exists) {
        return { ...prev, categories: prev.categories.filter((c) => c !== cat) };
      }
      return { ...prev, categories: [...prev.categories, cat] };
    });
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingImage(true);
    setUploadPercent(0);
    try {
      const url = await uploadImageToStorage(file, 'scholarships', (pct) => setUploadPercent(pct));
      setDraft((prev) => ({
        ...prev,
        featuredImageUrl: url,
        featuredImageAlt: prev.featuredImageAlt || prev.title.trim(),
      }));
      onNotify('success', 'Scholarship featured image uploaded to Firebase Storage.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setFormError(
        msg.toLowerCase().includes('unauthorized') || msg.toLowerCase().includes('permission')
          ? 'Storage permission denied. Deploy the updated storage.rules in Firebase Console → Storage → Rules (allowing /scholarships/) or paste a verified image URL below.'
          : msg
      );
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const buildPayloadFromScholarship = (
    s: Scholarship,
    overrides?: Partial<ScholarshipWritePayload>
  ): ScholarshipWritePayload => ({
    slug: s.slug,
    title: s.title,
    featuredImageUrl: s.featuredImageUrl || '',
    featuredImageAlt: s.featuredImageAlt || '',
    shortDescription: s.shortDescription,
    fullDescription: s.fullDescription,
    eligibilityRequirements: s.eligibilityRequirements,
    benefits: s.benefits,
    country: s.country,
    institution: s.institution,
    categories: s.categories,
    studyLevel: s.studyLevel,
    fundingType: s.fundingType,
    openingDate: s.openingDate || '',
    deadline: s.deadline,
    requiredDocuments: s.requiredDocuments || '',
    applicationProcedure: s.applicationProcedure,
    officialApplicationUrl: s.officialApplicationUrl,
    seoTitle: s.seoTitle || '',
    metaDescription: s.metaDescription || '',
    featured: s.featured,
    status: s.status,
    ...overrides,
  });

  const handleSave = async (e: FormEvent, explicitStatus?: ScholarshipStatus) => {
    e.preventDefault();
    setFormError(null);
    if (!user) {
      setFormError('You must be signed in as an authorized administrator.');
      return;
    }

    const title = draft.title.trim();
    const slug = slugifyScholarshipTitle(draft.slug || title);
    const shortDescription = draft.shortDescription.trim();
    const fullDescription = draft.fullDescription.trim();
    const eligibilityRequirements = draft.eligibilityRequirements.trim();
    const benefits = draft.benefits.trim();
    const country = draft.country.trim();
    const institution = draft.institution.trim();
    const deadline = draft.deadline.trim();
    const openingDate = draft.openingDate.trim();
    const applicationProcedure = draft.applicationProcedure.trim();
    const officialApplicationUrl = draft.officialApplicationUrl.trim();
    const targetStatus = explicitStatus ?? draft.status;

    if (title.length < 3) {
      setFormError('Scholarship title must be at least 3 characters.');
      return;
    }
    if (slug.length < 2) {
      setFormError('Please provide a valid URL slug (letters, numbers, and hyphens).');
      return;
    }
    const slugTaken = scholarships.some((s) => s.slug === slug && s.id !== draft.id);
    if (slugTaken) {
      setFormError(`The URL slug "${slug}" is already in use by another scholarship.`);
      return;
    }
    if (shortDescription.length < 10) {
      setFormError('Short description must be at least 10 characters.');
      return;
    }
    if (fullDescription.length < 10) {
      setFormError('Full description must be at least 10 characters.');
      return;
    }
    if (eligibilityRequirements.length < 5) {
      setFormError('Please list the eligibility requirements (at least 5 characters).');
      return;
    }
    if (benefits.length < 5) {
      setFormError('Please list the scholarship benefits (at least 5 characters).');
      return;
    }
    if (country.length < 2 || institution.length < 2) {
      setFormError('Please enter both the country and the institution or sponsoring organization.');
      return;
    }
    if (draft.categories.length === 0) {
      setFormError('Select at least one scholarship category.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      setFormError('Please choose a valid application deadline date.');
      return;
    }
    if (openingDate && !/^\d{4}-\d{2}-\d{2}$/.test(openingDate)) {
      setFormError('Opening date must be a valid YYYY-MM-DD date.');
      return;
    }
    if (openingDate && openingDate > deadline) {
      setFormError('Opening date cannot be later than the application deadline.');
      return;
    }
    if (applicationProcedure.length < 5) {
      setFormError('Please explain the application procedure clearly (at least 5 characters).');
      return;
    }
    if (!/^https?:\/\/\S+$/i.test(officialApplicationUrl)) {
      setFormError('Official application URL must start with https:// or http://.');
      return;
    }

    const payload: ScholarshipWritePayload = {
      slug,
      title,
      featuredImageUrl: draft.featuredImageUrl.trim(),
      featuredImageAlt: draft.featuredImageAlt.trim(),
      shortDescription,
      fullDescription,
      eligibilityRequirements,
      benefits,
      country,
      institution,
      categories: draft.categories,
      studyLevel: draft.studyLevel,
      fundingType: draft.fundingType,
      openingDate,
      deadline,
      requiredDocuments: draft.requiredDocuments.trim(),
      applicationProcedure,
      officialApplicationUrl,
      seoTitle: draft.seoTitle.trim(),
      metaDescription: draft.metaDescription.trim(),
      featured: draft.featured,
      status: targetStatus,
    };

    setSaving(true);
    try {
      if (draft.id) {
        await updateScholarship(draft.id, payload, user.uid);
        onNotify('success', `Scholarship updated (${targetStatus}).`);
      } else {
        await createScholarship(payload, user.uid);
        onNotify(
          'success',
          targetStatus === 'Published' ? 'Scholarship published live.' : 'Scholarship saved as draft.'
        );
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save scholarship.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (s: Scholarship) => {
    if (!user) return;
    const nextStatus: ScholarshipStatus = s.status === 'Published' ? 'Draft' : 'Published';
    try {
      await updateScholarship(s.id, buildPayloadFromScholarship(s, { status: nextStatus }), user.uid);
      onNotify('success', `"${s.title}" moved to ${nextStatus}.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update publication status.');
    }
  };

  const handleToggleFeatured = async (s: Scholarship) => {
    if (!user) return;
    try {
      await updateScholarship(s.id, buildPayloadFromScholarship(s, { featured: !s.featured }), user.uid);
      onNotify('success', !s.featured ? 'Marked as featured scholarship.' : 'Removed from featured.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update featured flag.');
    }
  };

  const handleDelete = async (s: Scholarship) => {
    if (!window.confirm(`Delete "${s.title}" permanently?`)) return;
    try {
      await deleteScholarship(s.id);
      onNotify('success', 'Scholarship deleted.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete scholarship.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-xl font-bold text-navy-900">Scholarship Management</h2>
          <p className="mt-1 text-xs text-slate-600">
            Publish verified Nigerian and international scholarships. Deadlines are checked automatically so expired
            listings are never promoted as open.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Scholarship
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Total Listings', value: metrics.total, tone: 'text-navy-900' },
          { label: 'Published', value: metrics.published, tone: 'text-emerald-700' },
          { label: 'Drafts', value: metrics.drafts, tone: 'text-slate-700' },
          { label: 'Closing Soon (≤14d)', value: metrics.closingSoon, tone: 'text-amber-800' },
          { label: 'Expired (Auto)', value: metrics.expired, tone: 'text-slate-500' },
        ].map((card) => (
          <div key={card.label} className="border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-600">{card.label}</p>
            <p className={`mt-1.5 font-serif text-2xl font-bold tabular-nums ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Create / Edit Form */}
      {formOpen && (
        <div className="border border-navy-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-navy-900">
                {draft.id ? 'Edit Scholarship' : 'Add New Scholarship'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Only enter verified scholarship information and official sponsor application URLs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close scholarship form"
              className="p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {formError && (
            <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {formError}
            </p>
          )}

          <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-6">
            {/* Core Identity */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label htmlFor="sch-title" className="mb-1 block text-xs font-semibold text-slate-800">
                  Scholarship Title *
                </label>
                <input
                  id="sch-title"
                  type="text"
                  required
                  maxLength={180}
                  value={draft.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: prev.slugEditedManually ? prev.slug : slugifyScholarshipTitle(nextTitle),
                    }));
                  }}
                  placeholder="e.g., Official Verified Scholarship Title"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-slug" className="mb-1 block text-xs font-semibold text-slate-800">
                  URL Slug * <span className="font-normal text-slate-500">(/scholarship/slug)</span>
                </label>
                <input
                  id="sch-slug"
                  type="text"
                  required
                  maxLength={160}
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      slug: slugifyScholarshipTitle(e.target.value),
                      slugEditedManually: true,
                    }))
                  }
                  placeholder="auto-generated-from-title"
                  className="h-10 w-full border border-slate-300 px-3 font-mono text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="sch-institution" className="mb-1 block text-xs font-semibold text-slate-800">
                  Institution / Sponsor *
                </label>
                <input
                  id="sch-institution"
                  type="text"
                  required
                  maxLength={160}
                  value={draft.institution}
                  onChange={(e) => setDraft((prev) => ({ ...prev, institution: e.target.value }))}
                  placeholder="Sponsoring organization"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-country" className="mb-1 block text-xs font-semibold text-slate-800">
                  Country *
                </label>
                <input
                  id="sch-country"
                  type="text"
                  required
                  maxLength={100}
                  value={draft.country}
                  onChange={(e) => setDraft((prev) => ({ ...prev, country: e.target.value }))}
                  placeholder="e.g., Nigeria, United Kingdom"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-level" className="mb-1 block text-xs font-semibold text-slate-800">
                  Study Level *
                </label>
                <select
                  id="sch-level"
                  value={draft.studyLevel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, studyLevel: e.target.value as ScholarshipStudyLevel }))
                  }
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                >
                  {SCHOLARSHIP_STUDY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sch-funding" className="mb-1 block text-xs font-semibold text-slate-800">
                  Funding Type *
                </label>
                <select
                  id="sch-funding"
                  value={draft.fundingType}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, fundingType: e.target.value as ScholarshipFundingType }))
                  }
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                >
                  {SCHOLARSHIP_FUNDING_TYPES.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dates & Live Automation Preview */}
            <div className="grid grid-cols-1 gap-4 border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <label htmlFor="sch-opening" className="mb-1 block text-xs font-semibold text-slate-800">
                  Application Opening Date <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="sch-opening"
                  type="date"
                  value={draft.openingDate}
                  onChange={(e) => setDraft((prev) => ({ ...prev, openingDate: e.target.value }))}
                  className="h-10 w-full border border-slate-300 bg-white px-3 font-mono text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sch-deadline" className="mb-1 block text-xs font-semibold text-slate-800">
                  Application Deadline *
                </label>
                <input
                  id="sch-deadline"
                  type="date"
                  required
                  value={draft.deadline}
                  onChange={(e) => setDraft((prev) => ({ ...prev, deadline: e.target.value }))}
                  className="h-10 w-full border border-slate-300 bg-white px-3 font-mono text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div className="flex flex-col justify-center">
                <p className="text-[11px] font-medium text-slate-600">Automatic Status Preview</p>
                <p
                  className={`mt-1 inline-flex items-center gap-1.5 text-xs font-bold ${
                    draftTimingPreview.isExpired
                      ? 'text-slate-600'
                      : draftTimingPreview.isClosingSoon
                        ? 'text-amber-800'
                        : draftTimingPreview.isUpcoming
                          ? 'text-navy-900'
                          : 'text-emerald-700'
                  }`}
                >
                  {draftTimingPreview.isClosingSoon && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
                  {draftTimingPreview.shortLabel} — {draftTimingPreview.label}
                </p>
              </div>
            </div>

            {/* Official Application Link */}
            <div>
              <label htmlFor="sch-app-url" className="mb-1 block text-xs font-semibold text-slate-800">
                Official Application URL *
              </label>
              <input
                id="sch-app-url"
                type="url"
                required
                maxLength={500}
                value={draft.officialApplicationUrl}
                onChange={(e) => setDraft((prev) => ({ ...prev, officialApplicationUrl: e.target.value }))}
                placeholder="https://official-sponsor-portal.example/apply"
                className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Must link directly to the official sponsor or institution portal (https://). Students apply directly
                there; Edutech Consult never auto-submits applications.
              </p>
            </div>

            {/* Categories */}
            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-slate-800">
                Scholarship Categories * <span className="font-normal text-slate-500">(choose one or more)</span>
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {SCHOLARSHIP_CATEGORIES.map((cat) => {
                  const checked = draft.categories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs transition-colors ${
                        checked
                          ? 'border-navy-900 bg-navy-50 font-semibold text-navy-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat)}
                        className="h-4 w-4 accent-navy-900"
                      />
                      <span className="capitalize">{cat}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Featured Image Upload */}
            <div className="space-y-3 border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Featured Image</p>
                  <p className="text-[11px] text-slate-600">
                    Upload JPEG, PNG, WebP, or GIF (&lt; 5 MB) to Firebase Storage, or paste a direct image URL.
                  </p>
                </div>
                <label className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 border border-navy-900 bg-white px-4 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-50">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingImage ? `Uploading ${uploadPercent}%...` : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => void handleImageUpload(e)}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="url"
                  aria-label="Featured image URL"
                  maxLength={1000}
                  value={draft.featuredImageUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, featuredImageUrl: e.target.value }))}
                  placeholder="https://... (optional image URL)"
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-xs focus:border-navy-900 focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Featured image alt text"
                  maxLength={240}
                  value={draft.featuredImageAlt}
                  onChange={(e) => setDraft((prev) => ({ ...prev, featuredImageAlt: e.target.value }))}
                  placeholder="Accessible image description (alt text)"
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
              {draft.featuredImageUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={draft.featuredImageUrl}
                    alt={draft.featuredImageAlt || 'Scholarship preview'}
                    referrerPolicy="no-referrer"
                    className="h-16 w-28 border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, featuredImageUrl: '', featuredImageAlt: '' }))}
                    className="text-xs font-semibold text-red-700 hover:underline"
                  >
                    Remove image
                  </button>
                </div>
              )}
            </div>

            {/* Descriptions */}
            <div className="space-y-4">
              <div>
                <label htmlFor="sch-short-desc" className="mb-1 block text-xs font-semibold text-slate-800">
                  Short Description * <span className="font-normal text-slate-500">(max 400 characters)</span>
                </label>
                <textarea
                  id="sch-short-desc"
                  rows={2}
                  required
                  maxLength={400}
                  value={draft.shortDescription}
                  onChange={(e) => setDraft((prev) => ({ ...prev, shortDescription: e.target.value }))}
                  placeholder="Concise summary displayed on scholarship directory cards and previews."
                  className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-full-desc" className="mb-1 block text-xs font-semibold text-slate-800">
                  Full Description *
                </label>
                <textarea
                  id="sch-full-desc"
                  rows={4}
                  required
                  maxLength={20000}
                  value={draft.fullDescription}
                  onChange={(e) => setDraft((prev) => ({ ...prev, fullDescription: e.target.value }))}
                  placeholder="Detailed overview of the scholarship programme, sponsor background, and key notes."
                  className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Requirements, Benefits, Documents, Procedure */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label htmlFor="sch-eligibility" className="mb-1 block text-xs font-semibold text-slate-800">
                  Eligibility Requirements * <span className="font-normal text-slate-500">(one per line)</span>
                </label>
                <textarea
                  id="sch-eligibility"
                  rows={4}
                  required
                  maxLength={8000}
                  value={draft.eligibilityRequirements}
                  onChange={(e) => setDraft((prev) => ({ ...prev, eligibilityRequirements: e.target.value }))}
                  placeholder={'Citizenship or residency criteria\nAcademic standing / minimum grade\nAge or course restrictions'}
                  className="w-full border border-slate-300 p-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-benefits" className="mb-1 block text-xs font-semibold text-slate-800">
                  Scholarship Benefits * <span className="font-normal text-slate-500">(one per line)</span>
                </label>
                <textarea
                  id="sch-benefits"
                  rows={4}
                  required
                  maxLength={6000}
                  value={draft.benefits}
                  onChange={(e) => setDraft((prev) => ({ ...prev, benefits: e.target.value }))}
                  placeholder={'Tuition fee coverage\nMonthly stipend or accommodation\nTravel or research allowance'}
                  className="w-full border border-slate-300 p-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-docs" className="mb-1 block text-xs font-semibold text-slate-800">
                  Required Documents <span className="font-normal text-slate-500">(one per line, optional)</span>
                </label>
                <textarea
                  id="sch-docs"
                  rows={4}
                  maxLength={4000}
                  value={draft.requiredDocuments}
                  onChange={(e) => setDraft((prev) => ({ ...prev, requiredDocuments: e.target.value }))}
                  placeholder={'Academic transcripts\nStatement of purpose\nLetters of recommendation\nValid identification'}
                  className="w-full border border-slate-300 p-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sch-procedure" className="mb-1 block text-xs font-semibold text-slate-800">
                  Application Procedure * <span className="font-normal text-slate-500">(one step per line)</span>
                </label>
                <textarea
                  id="sch-procedure"
                  rows={4}
                  required
                  maxLength={8000}
                  value={draft.applicationProcedure}
                  onChange={(e) => setDraft((prev) => ({ ...prev, applicationProcedure: e.target.value }))}
                  placeholder={'Open the official sponsor portal\nCreate an applicant account\nUpload required documents and submit before deadline'}
                  className="w-full border border-slate-300 p-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            {/* SEO Fields */}
            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 lg:grid-cols-2">
              <div>
                <label htmlFor="sch-seo-title" className="mb-1 block text-xs font-semibold text-slate-800">
                  SEO Title <span className="font-normal text-slate-500">(optional, max 120 chars)</span>
                </label>
                <input
                  id="sch-seo-title"
                  type="text"
                  maxLength={120}
                  value={draft.seoTitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, seoTitle: e.target.value }))}
                  placeholder="Defaults to Scholarship Title if left blank"
                  className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sch-seo-desc" className="mb-1 block text-xs font-semibold text-slate-800">
                  Meta Description <span className="font-normal text-slate-500">(optional, max 260 chars)</span>
                </label>
                <input
                  id="sch-seo-desc"
                  type="text"
                  maxLength={260}
                  value={draft.metaDescription}
                  onChange={(e) => setDraft((prev) => ({ ...prev, metaDescription: e.target.value }))}
                  placeholder="Defaults to Short Description if left blank"
                  className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Featured & Publication Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft((prev) => ({ ...prev, featured: e.target.checked }))}
                    className="h-4 w-4 accent-navy-900"
                  />
                  Mark as Featured Scholarship
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
                  Status:
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, status: e.target.value as ScholarshipStatus }))
                    }
                    className="h-9 border border-slate-300 bg-white px-2.5 text-xs font-semibold text-navy-900 focus:border-navy-900 focus:outline-none"
                  >
                    <option value="Draft">Draft (Admin only)</option>
                    <option value="Published">Published (Public)</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={(e) => void handleSave(e, 'Draft')}
                  className="inline-flex min-h-[40px] items-center justify-center border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900 disabled:opacity-60"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={(e) => void handleSave(e, 'Published')}
                  className="inline-flex min-h-[40px] items-center justify-center bg-gold-500 px-5 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : draft.id ? 'Update & Publish' : 'Publish Live'}
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="inline-flex min-h-[40px] items-center justify-center bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : draft.id ? 'Save Changes' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="inline-flex min-h-[40px] items-center justify-center border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-slate-500"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Published', 'Draft', 'Featured', 'Closing Soon', 'Expired'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, sponsor, country..."
            aria-label="Search scholarships"
            className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Listings Table */}
      <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
              <th className="px-5 py-3">Scholarship</th>
              <th className="px-4 py-3">Level &amp; Funding</th>
              <th className="px-4 py-3">Deadline Status</th>
              <th className="px-4 py-3">Publication</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.map(({ scholarship: s, timing }) => (
              <tr key={s.id} className={timing.isExpired ? 'bg-slate-50/70' : 'hover:bg-slate-50'}>
                <td className="max-w-md px-5 py-3.5">
                  <div className="flex items-start gap-3">
                    {s.featuredImageUrl ? (
                      <img
                        src={s.featuredImageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-12 w-16 shrink-0 border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center border border-slate-200 bg-navy-50 text-navy-900">
                        <GraduationCap className="h-5 w-5 text-gold-700" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-semibold text-navy-900 line-clamp-1">
                        {s.featured && (
                          <Star
                            className="h-3.5 w-3.5 shrink-0 fill-gold-500 text-gold-600"
                            aria-label="Featured"
                          />
                        )}
                        <span className="truncate">{s.title}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {s.institution} · {s.country}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {s.categories.join(', ')}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5 text-xs">
                  <p className="font-semibold text-navy-900">{s.studyLevel}</p>
                  <p className="text-slate-600">{s.fundingType}</p>
                </td>

                <td className="px-4 py-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-mono font-semibold tabular-nums text-navy-900">
                    <Calendar className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    {formatScholarshipDate(s.deadline)}
                  </p>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 border px-1.5 py-0.5 text-[11px] font-semibold ${
                      timing.isExpired
                        ? 'border-slate-300 bg-slate-100 text-slate-600'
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
                </td>

                <td className="px-4 py-3.5 text-xs">
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className={`font-semibold ${
                        s.status === 'Published' ? 'text-emerald-700' : 'text-slate-600'
                      }`}
                    >
                      {s.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleTogglePublish(s)}
                      className="text-[11px] font-medium text-gold-700 underline underline-offset-2 hover:text-navy-900"
                    >
                      {s.status === 'Published' ? 'Unpublish' : 'Publish'}
                    </button>
                  </div>
                </td>

                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleToggleFeatured(s)}
                      title={s.featured ? 'Remove from featured' : 'Mark as featured'}
                      aria-label={s.featured ? `Unfeature ${s.title}` : `Feature ${s.title}`}
                      className={`p-2 hover:bg-slate-100 ${
                        s.featured ? 'text-gold-600' : 'text-slate-400 hover:text-navy-900'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${s.featured ? 'fill-gold-500' : ''}`} />
                    </button>
                    <a
                      href={s.officialApplicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open official application URL"
                      aria-label={`Open official link for ${s.title}`}
                      className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'scholarship', slug: s.slug })}
                      title="Preview scholarship page"
                      aria-label={`Preview ${s.title}`}
                      className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(s)}
                      title="Edit scholarship"
                      aria-label={`Edit ${s.title}`}
                      className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(s)}
                      title="Delete scholarship"
                      aria-label={`Delete ${s.title}`}
                      className="p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-600">
                  {scholarships.length === 0
                    ? 'No scholarships added yet. Click "Add Scholarship" to publish your first verified opportunity.'
                    : 'No scholarships match the selected filter or search term.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
