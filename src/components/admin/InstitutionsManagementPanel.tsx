import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Megaphone,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createAdmissionUpdate,
  createInstitution,
  createInstitutionCourse,
  deleteAdmissionUpdate,
  deleteInstitution,
  deleteInstitutionCourse,
  DirectoryInstitutionWritePayload,
  InstitutionAdmissionUpdateWritePayload,
  InstitutionCourseWritePayload,
  updateAdmissionUpdate,
  updateInstitution,
  updateInstitutionCourse,
  uploadImageToStorage,
} from '../../services/firestoreService';
import {
  ADMISSION_UPDATE_CATEGORIES,
  AdmissionUpdateCategory,
  COURSE_AWARD_TYPES,
  CourseAwardType,
  DIRECTORY_INSTITUTION_TYPES,
  DirectoryInstitution,
  DirectoryInstitutionType,
  InstitutionAdmissionUpdate,
  InstitutionCourse,
  NIGERIAN_STATES,
  RecordPublicationStatus,
  RouteState,
  VerificationStatus,
} from '../../types/content';
import {
  formatDirectoryDate,
  getAdmissionUpdateTiming,
  slugifyInstitution,
} from '../../utils/institutionStatus';

interface InstitutionsManagementPanelProps {
  institutions: DirectoryInstitution[];
  courses: InstitutionCourse[];
  admissionUpdates: InstitutionAdmissionUpdate[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onNavigate: (next: RouteState) => void;
}

type AdminTab = 'institutions' | 'courses' | 'updates';

function getCurrentAdmissionYear(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  return `${y}/${y + 1}`;
}

interface InstitutionDraft {
  id?: string;
  name: string;
  shortName: string;
  slug: string;
  slugEditedManually: boolean;
  type: DirectoryInstitutionType;
  state: string;
  city: string;
  logoUrl: string;
  logoAlt: string;
  officialWebsiteUrl: string;
  officialApplicationUrl: string;
  overview: string;
  admissionRequirements: string;
  jambRequirement: string;
  oLevelRequirement: string;
  postUtmeInfo: string;
  openingDate: string;
  closingDate: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  verificationStatus: VerificationStatus;
  status: RecordPublicationStatus;
  seoTitle: string;
  metaDescription: string;
}

function emptyInstitutionDraft(): InstitutionDraft {
  return {
    name: '',
    shortName: '',
    slug: '',
    slugEditedManually: false,
    type: 'Federal University',
    state: 'Lagos',
    city: '',
    logoUrl: '',
    logoAlt: '',
    officialWebsiteUrl: '',
    officialApplicationUrl: '',
    overview: '',
    admissionRequirements: '',
    jambRequirement: '',
    oLevelRequirement: '',
    postUtmeInfo: '',
    openingDate: '',
    closingDate: '',
    contactEmail: '',
    contactPhone: '',
    contactAddress: '',
    verificationStatus: 'Awaiting Confirmation',
    status: 'Draft',
    seoTitle: '',
    metaDescription: '',
  };
}

interface CourseDraft {
  id?: string;
  institutionId: string;
  courseName: string;
  faculty: string;
  award: CourseAwardType;
  duration: string;
  utmeSubjects: string;
  oLevelRequirement: string;
  jambCutOffNote: string;
  verified: boolean;
  status: RecordPublicationStatus;
}

function emptyCourseDraft(defaultInstId = ''): CourseDraft {
  return {
    institutionId: defaultInstId,
    courseName: '',
    faculty: '',
    award: 'B.Sc',
    duration: '',
    utmeSubjects: '',
    oLevelRequirement: '',
    jambCutOffNote: '',
    verified: false,
    status: 'Draft',
  };
}

interface AdmissionUpdateDraft {
  id?: string;
  institutionId: string;
  title: string;
  slug: string;
  slugEditedManually: boolean;
  admissionYear: string;
  category: AdmissionUpdateCategory;
  openingDate: string;
  deadline: string;
  officialApplicationUrl: string;
  summary: string;
  details: string;
  verified: boolean;
  expired: boolean;
  status: RecordPublicationStatus;
}

function emptyUpdateDraft(defaultInstId = ''): AdmissionUpdateDraft {
  return {
    institutionId: defaultInstId,
    title: '',
    slug: '',
    slugEditedManually: false,
    admissionYear: getCurrentAdmissionYear(),
    category: 'Post-UTME Registration',
    openingDate: '',
    deadline: '',
    officialApplicationUrl: '',
    summary: '',
    details: '',
    verified: false,
    expired: false,
    status: 'Draft',
  };
}

export function InstitutionsManagementPanel({
  institutions,
  courses,
  admissionUpdates,
  onRefresh,
  onNotify,
  onNavigate,
}: InstitutionsManagementPanelProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<AdminTab>('institutions');

  // --- Institutions Tab State ---
  const [instSearch, setInstSearch] = useState('');
  const [instTypeFilter, setInstTypeFilter] = useState<'All' | DirectoryInstitutionType>('All');
  const [instFormOpen, setInstFormOpen] = useState(false);
  const [instDraft, setInstDraft] = useState<InstitutionDraft>(emptyInstitutionDraft);
  const [instSaving, setInstSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);

  // --- Courses Tab State ---
  const [courseSearch, setCourseSearch] = useState('');
  const [courseInstFilter, setCourseInstFilter] = useState<'All' | string>('All');
  const [courseFormOpen, setCourseFormOpen] = useState(false);
  const [courseDraft, setCourseDraft] = useState<CourseDraft>(() =>
    emptyCourseDraft(institutions[0]?.id || '')
  );
  const [courseSaving, setCourseSaving] = useState(false);

  // --- Admission Updates Tab State ---
  const [updateSearch, setUpdateSearch] = useState('');
  const [updateInstFilter, setUpdateInstFilter] = useState<'All' | string>('All');
  const [updateStatusFilter, setUpdateStatusFilter] = useState<'All' | 'Published' | 'Draft' | 'Expired'>('All');
  const [updateFormOpen, setUpdateFormOpen] = useState(false);
  const [updateDraft, setUpdateDraft] = useState<AdmissionUpdateDraft>(() =>
    emptyUpdateDraft(institutions[0]?.id || '')
  );
  const [updateSaving, setUpdateSaving] = useState(false);

  const metrics = useMemo(
    () => ({
      total: institutions.length,
      published: institutions.filter((i) => i.status === 'Published').length,
      verified: institutions.filter((i) => i.verificationStatus === 'Verified').length,
      awaiting: institutions.filter((i) => i.verificationStatus === 'Awaiting Confirmation').length,
    }),
    [institutions]
  );

  const filteredInstitutions = useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (instTypeFilter !== 'All' && inst.type !== instTypeFilter) return false;
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        (inst.shortName?.toLowerCase().includes(q) ?? false) ||
        inst.state.toLowerCase().includes(q) ||
        inst.city.toLowerCase().includes(q)
      );
    });
  }, [institutions, instSearch, instTypeFilter]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return courses.filter((crs) => {
      if (courseInstFilter !== 'All' && crs.institutionId !== courseInstFilter) return false;
      if (!q) return true;
      return (
        crs.courseName.toLowerCase().includes(q) ||
        crs.institutionName.toLowerCase().includes(q) ||
        (crs.faculty?.toLowerCase().includes(q) ?? false) ||
        crs.award.toLowerCase().includes(q)
      );
    });
  }, [courses, courseSearch, courseInstFilter]);

  const filteredUpdates = useMemo(() => {
    const q = updateSearch.trim().toLowerCase();
    return admissionUpdates.filter((upd) => {
      if (updateInstFilter !== 'All' && upd.institutionId !== updateInstFilter) return false;
      const timing = getAdmissionUpdateTiming(upd);
      if (updateStatusFilter === 'Published' && upd.status !== 'Published') return false;
      if (updateStatusFilter === 'Draft' && upd.status !== 'Draft') return false;
      if (updateStatusFilter === 'Expired' && !timing.isExpired) return false;
      if (!q) return true;
      return (
        upd.title.toLowerCase().includes(q) ||
        upd.institutionName.toLowerCase().includes(q) ||
        upd.state.toLowerCase().includes(q) ||
        upd.category.toLowerCase().includes(q) ||
        upd.admissionYear.toLowerCase().includes(q)
      );
    });
  }, [admissionUpdates, updateSearch, updateInstFilter, updateStatusFilter]);

  const instCounts = useMemo(() => {
    const courseMap = new Map<string, number>();
    const updateMap = new Map<string, number>();
    for (const c of courses) {
      courseMap.set(c.institutionId, (courseMap.get(c.institutionId) || 0) + 1);
    }
    for (const u of admissionUpdates) {
      updateMap.set(u.institutionId, (updateMap.get(u.institutionId) || 0) + 1);
    }
    return { courseMap, updateMap };
  }, [courses, admissionUpdates]);

  /* ---------------- Institution Handlers ---------------- */
  const openNewInstitution = () => {
    setInstDraft(emptyInstitutionDraft());
    setInstFormOpen(true);
  };

  const openEditInstitution = (inst: DirectoryInstitution) => {
    setInstDraft({
      id: inst.id,
      name: inst.name,
      shortName: inst.shortName || '',
      slug: inst.slug,
      slugEditedManually: true,
      type: inst.type,
      state: inst.state,
      city: inst.city,
      logoUrl: inst.logoUrl || '',
      logoAlt: inst.logoAlt || '',
      officialWebsiteUrl: inst.officialWebsiteUrl || '',
      officialApplicationUrl: inst.officialApplicationUrl || '',
      overview: inst.overview || '',
      admissionRequirements: inst.admissionRequirements || '',
      jambRequirement: inst.jambRequirement || '',
      oLevelRequirement: inst.oLevelRequirement || '',
      postUtmeInfo: inst.postUtmeInfo || '',
      openingDate: inst.openingDate || '',
      closingDate: inst.closingDate || '',
      contactEmail: inst.contactEmail || '',
      contactPhone: inst.contactPhone || '',
      contactAddress: inst.contactAddress || '',
      verificationStatus: inst.verificationStatus,
      status: inst.status,
      seoTitle: inst.seoTitle || '',
      metaDescription: inst.metaDescription || '',
    });
    setInstFormOpen(true);
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const url = await uploadImageToStorage(file, 'institutions');
      setInstDraft((prev) => ({
        ...prev,
        logoUrl: url,
        logoAlt: prev.logoAlt || (prev.name ? `${prev.name} logo` : 'Institution logo'),
      }));
      onNotify('success', 'Institution logo uploaded to Firebase Storage.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleSaveInstitution = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNotify('error', 'Administrator authentication required.');
      return;
    }
    const cleanName = instDraft.name.trim();
    const cleanSlug = slugifyInstitution(instDraft.slug || cleanName);
    if (cleanName.length < 2) {
      onNotify('error', 'Enter a valid institution name.');
      return;
    }
    if (cleanSlug.length < 2) {
      onNotify('error', 'Enter a valid URL slug (letters, numbers, hyphens).');
      return;
    }
    if (!instDraft.city.trim()) {
      onNotify('error', 'Enter the city or town where the institution is located.');
      return;
    }

    const payload: DirectoryInstitutionWritePayload = {
      name: cleanName,
      shortName: instDraft.shortName || undefined,
      slug: cleanSlug,
      type: instDraft.type,
      state: instDraft.state,
      city: instDraft.city.trim(),
      logoUrl: instDraft.logoUrl || undefined,
      logoAlt: instDraft.logoAlt || undefined,
      officialWebsiteUrl: instDraft.officialWebsiteUrl || undefined,
      officialApplicationUrl: instDraft.officialApplicationUrl || undefined,
      overview: instDraft.overview || undefined,
      admissionRequirements: instDraft.admissionRequirements || undefined,
      jambRequirement: instDraft.jambRequirement || undefined,
      oLevelRequirement: instDraft.oLevelRequirement || undefined,
      postUtmeInfo: instDraft.postUtmeInfo || undefined,
      openingDate: instDraft.openingDate || undefined,
      closingDate: instDraft.closingDate || undefined,
      contactEmail: instDraft.contactEmail || undefined,
      contactPhone: instDraft.contactPhone || undefined,
      contactAddress: instDraft.contactAddress || undefined,
      verificationStatus: instDraft.verificationStatus,
      status: instDraft.status,
      seoTitle: instDraft.seoTitle || undefined,
      metaDescription: instDraft.metaDescription || undefined,
    };

    setInstSaving(true);
    try {
      if (instDraft.id) {
        await updateInstitution(instDraft.id, payload, user.uid);
        onNotify('success', 'Institution profile updated.');
      } else {
        await createInstitution(payload, user.uid);
        onNotify('success', payload.status === 'Published' ? 'Institution published.' : 'Institution saved as draft.');
      }
      setInstFormOpen(false);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save institution.');
    } finally {
      setInstSaving(false);
    }
  };

  const handleToggleInstStatus = async (inst: DirectoryInstitution) => {
    if (!user) return;
    const nextStatus: RecordPublicationStatus = inst.status === 'Published' ? 'Draft' : 'Published';
    try {
      await updateInstitution(inst.id, { ...inst, status: nextStatus }, user.uid);
      onNotify('success', `${inst.name} moved to ${nextStatus}.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleToggleInstVerification = async (inst: DirectoryInstitution) => {
    if (!user) return;
    const nextVer: VerificationStatus =
      inst.verificationStatus === 'Verified' ? 'Awaiting Confirmation' : 'Verified';
    try {
      await updateInstitution(inst.id, { ...inst, verificationStatus: nextVer }, user.uid);
      onNotify('success', `${inst.name} marked as ${nextVer}.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update verification.');
    }
  };

  const handleDeleteInstitution = async (inst: DirectoryInstitution) => {
    const linkedCourses = instCounts.courseMap.get(inst.id) || 0;
    const linkedUpdates = instCounts.updateMap.get(inst.id) || 0;
    const warning =
      linkedCourses || linkedUpdates
        ? ` Note: it currently has ${linkedCourses} course(s) and ${linkedUpdates} admission update(s) referencing it.`
        : '';
    if (!window.confirm(`Delete "${inst.name}" permanently?${warning}`)) return;
    try {
      await deleteInstitution(inst.id);
      onNotify('success', 'Institution deleted.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete institution.');
    }
  };

  /* ---------------- Course Handlers ---------------- */
  const openNewCourse = () => {
    if (institutions.length === 0) {
      onNotify('error', 'Add at least one institution first before adding courses.');
      return;
    }
    const defaultInstId =
      courseInstFilter !== 'All' ? courseInstFilter : institutions[0]?.id || '';
    setCourseDraft(emptyCourseDraft(defaultInstId));
    setCourseFormOpen(true);
  };

  const openEditCourse = (crs: InstitutionCourse) => {
    setCourseDraft({
      id: crs.id,
      institutionId: crs.institutionId,
      courseName: crs.courseName,
      faculty: crs.faculty || '',
      award: crs.award,
      duration: crs.duration || '',
      utmeSubjects: crs.utmeSubjects || '',
      oLevelRequirement: crs.oLevelRequirement || '',
      jambCutOffNote: crs.jambCutOffNote || '',
      verified: crs.verified,
      status: crs.status,
    });
    setCourseFormOpen(true);
  };

  const handleSaveCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const inst = institutions.find((i) => i.id === courseDraft.institutionId);
    if (!inst) {
      onNotify('error', 'Select an institution for this course.');
      return;
    }
    if (courseDraft.courseName.trim().length < 2) {
      onNotify('error', 'Enter a valid course or programme name.');
      return;
    }

    const payload: InstitutionCourseWritePayload = {
      institutionId: inst.id,
      institutionSlug: inst.slug,
      institutionName: inst.name,
      courseName: courseDraft.courseName.trim(),
      faculty: courseDraft.faculty || undefined,
      award: courseDraft.award,
      duration: courseDraft.duration || undefined,
      utmeSubjects: courseDraft.utmeSubjects || undefined,
      oLevelRequirement: courseDraft.oLevelRequirement || undefined,
      jambCutOffNote: courseDraft.jambCutOffNote || undefined,
      verified: courseDraft.verified,
      status: courseDraft.status,
    };

    setCourseSaving(true);
    try {
      if (courseDraft.id) {
        await updateInstitutionCourse(courseDraft.id, payload, user.uid);
        onNotify('success', 'Course updated.');
      } else {
        await createInstitutionCourse(payload, user.uid);
        onNotify('success', 'Course added.');
      }
      setCourseFormOpen(false);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save course.');
    } finally {
      setCourseSaving(false);
    }
  };

  const handleToggleCourseStatus = async (crs: InstitutionCourse) => {
    if (!user) return;
    const nextStatus: RecordPublicationStatus = crs.status === 'Published' ? 'Draft' : 'Published';
    try {
      await updateInstitutionCourse(crs.id, { ...crs, status: nextStatus }, user.uid);
      onNotify('success', `${crs.courseName} moved to ${nextStatus}.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update course status.');
    }
  };

  const handleDeleteCourse = async (crs: InstitutionCourse) => {
    if (!window.confirm(`Delete "${crs.courseName}" (${crs.institutionName})?`)) return;
    try {
      await deleteInstitutionCourse(crs.id);
      onNotify('success', 'Course deleted.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete course.');
    }
  };

  /* ---------------- Admission Update Handlers ---------------- */
  const openNewUpdate = () => {
    if (institutions.length === 0) {
      onNotify('error', 'Add at least one institution first before publishing admission updates.');
      return;
    }
    const defaultInstId =
      updateInstFilter !== 'All' ? updateInstFilter : institutions[0]?.id || '';
    setUpdateDraft(emptyUpdateDraft(defaultInstId));
    setUpdateFormOpen(true);
  };

  const openEditUpdate = (upd: InstitutionAdmissionUpdate) => {
    setUpdateDraft({
      id: upd.id,
      institutionId: upd.institutionId,
      title: upd.title,
      slug: upd.slug,
      slugEditedManually: true,
      admissionYear: upd.admissionYear,
      category: upd.category,
      openingDate: upd.openingDate || '',
      deadline: upd.deadline || '',
      officialApplicationUrl: upd.officialApplicationUrl || '',
      summary: upd.summary,
      details: upd.details,
      verified: upd.verified,
      expired: upd.expired,
      status: upd.status,
    });
    setUpdateFormOpen(true);
  };

  const handleSaveUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const inst = institutions.find((i) => i.id === updateDraft.institutionId);
    if (!inst) {
      onNotify('error', 'Select an institution for this admission update.');
      return;
    }
    const cleanTitle = updateDraft.title.trim();
    const cleanSlug = slugifyInstitution(updateDraft.slug || `${inst.shortName || inst.slug}-${cleanTitle}`);
    if (cleanTitle.length < 4) {
      onNotify('error', 'Enter a clear title for the admission update.');
      return;
    }
    if (cleanSlug.length < 2) {
      onNotify('error', 'Enter a valid URL slug.');
      return;
    }
    if (!updateDraft.admissionYear.trim()) {
      onNotify('error', 'Enter the admission year (e.g., 2026/2027).');
      return;
    }
    if (updateDraft.summary.trim().length < 8) {
      onNotify('error', 'Add a concise summary for students.');
      return;
    }
    if (updateDraft.details.trim().length < 10) {
      onNotify('error', 'Add detailed instructions or announcement text.');
      return;
    }

    const payload: InstitutionAdmissionUpdateWritePayload = {
      slug: cleanSlug,
      institutionId: inst.id,
      institutionSlug: inst.slug,
      institutionName: inst.name,
      state: inst.state,
      admissionYear: updateDraft.admissionYear.trim(),
      category: updateDraft.category,
      title: cleanTitle,
      summary: updateDraft.summary.trim(),
      details: updateDraft.details.trim(),
      openingDate: updateDraft.openingDate || undefined,
      deadline: updateDraft.deadline || undefined,
      officialApplicationUrl: updateDraft.officialApplicationUrl || undefined,
      verified: updateDraft.verified,
      expired: updateDraft.expired,
      status: updateDraft.status,
    };

    setUpdateSaving(true);
    try {
      if (updateDraft.id) {
        await updateAdmissionUpdate(updateDraft.id, payload, user.uid);
        onNotify('success', 'Admission update saved.');
      } else {
        await createAdmissionUpdate(payload, user.uid);
        onNotify('success', payload.status === 'Published' ? 'Admission update published.' : 'Draft saved.');
      }
      setUpdateFormOpen(false);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save admission update.');
    } finally {
      setUpdateSaving(false);
    }
  };

  const handleToggleUpdateFlag = async (
    upd: InstitutionAdmissionUpdate,
    field: 'status' | 'verified' | 'expired'
  ) => {
    if (!user) return;
    try {
      const next: InstitutionAdmissionUpdateWritePayload = {
        ...upd,
        status: field === 'status' ? (upd.status === 'Published' ? 'Draft' : 'Published') : upd.status,
        verified: field === 'verified' ? !upd.verified : upd.verified,
        expired: field === 'expired' ? !upd.expired : upd.expired,
      };
      await updateAdmissionUpdate(upd.id, next, user.uid);
      onNotify('success', 'Admission update updated.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update announcement.');
    }
  };

  const handleDeleteUpdate = async (upd: InstitutionAdmissionUpdate) => {
    if (!window.confirm(`Delete admission update "${upd.title}" permanently?`)) return;
    try {
      await deleteAdmissionUpdate(upd.id);
      onNotify('success', 'Admission update deleted.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete admission update.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-600">Total Institutions</p>
          <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-navy-900">{metrics.total}</p>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-600">Published Profiles</p>
          <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-navy-900">{metrics.published}</p>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-600">Verified Profiles</p>
          <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-emerald-800">{metrics.verified}</p>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-600">Awaiting Confirmation</p>
          <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-amber-800">{metrics.awaiting}</p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('institutions')}
            className={`inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'institutions'
                ? 'bg-navy-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
            }`}
          >
            <Building2 className="h-4 w-4 text-gold-400" aria-hidden="true" />
            Institutions ({institutions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('courses')}
            className={`inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'courses'
                ? 'bg-navy-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
            }`}
          >
            <BookOpen className="h-4 w-4 text-gold-400" aria-hidden="true" />
            Courses ({courses.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('updates')}
            className={`inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'updates'
                ? 'bg-navy-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
            }`}
          >
            <Megaphone className="h-4 w-4 text-gold-400" aria-hidden="true" />
            Admission Updates ({admissionUpdates.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (tab === 'institutions') openNewInstitution();
            else if (tab === 'courses') openNewCourse();
            else openNewUpdate();
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {tab === 'institutions'
            ? 'Add Institution'
            : tab === 'courses'
              ? 'Add Course'
              : 'Add Admission Update'}
        </button>
      </div>

      {/* ================= TAB 1: INSTITUTIONS ================= */}
      {tab === 'institutions' && (
        <div className="space-y-5">
          {instFormOpen && (
            <form
              onSubmit={handleSaveInstitution}
              className="space-y-6 border border-navy-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    {instDraft.id ? 'Edit Institution Profile' : 'Add New Nigerian Institution'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Leave unconfirmed fields blank — the public profile will clearly mark them as awaiting official confirmation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInstFormOpen(false)}
                  aria-label="Close institution form"
                  className="p-2 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Institution Name <span className="text-red-700">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={instDraft.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setInstDraft((prev) => ({
                        ...prev,
                        name: val,
                        slug: prev.slugEditedManually ? prev.slug : slugifyInstitution(val),
                      }));
                    }}
                    placeholder="e.g., University of Lagos"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Short Name / Acronym</label>
                  <input
                    type="text"
                    value={instDraft.shortName}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, shortName: e.target.value }))}
                    placeholder="e.g., UNILAG"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    URL Slug <span className="text-red-700">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={instDraft.slug}
                    onChange={(e) =>
                      setInstDraft((prev) => ({
                        ...prev,
                        slug: slugifyInstitution(e.target.value),
                        slugEditedManually: true,
                      }))
                    }
                    placeholder="university-of-lagos"
                    className="h-10 w-full border border-slate-300 px-3 font-mono text-xs focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Institution Type <span className="text-red-700">*</span>
                  </label>
                  <select
                    value={instDraft.type}
                    onChange={(e) =>
                      setInstDraft((prev) => ({ ...prev, type: e.target.value as DirectoryInstitutionType }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {DIRECTORY_INSTITUTION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    State <span className="text-red-700">*</span>
                  </label>
                  <select
                    value={instDraft.state}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, state: e.target.value }))}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    City / Town <span className="text-red-700">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={instDraft.city}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="e.g., Akoka, Yaba"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Verification Status</label>
                  <select
                    value={instDraft.verificationStatus}
                    onChange={(e) =>
                      setInstDraft((prev) => ({
                        ...prev,
                        verificationStatus: e.target.value as VerificationStatus,
                      }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option value="Awaiting Confirmation">Awaiting Confirmation</option>
                    <option value="Verified">Verified</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Publication Status</label>
                  <select
                    value={instDraft.status}
                    onChange={(e) =>
                      setInstDraft((prev) => ({
                        ...prev,
                        status: e.target.value as RecordPublicationStatus,
                      }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option value="Draft">Draft (Hidden from public)</option>
                    <option value="Published">Published (Live on directory)</option>
                  </select>
                </div>
              </div>

              {/* Logo Upload & Official Links */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-800">Institution Logo</label>
                  <div className="flex flex-wrap items-center gap-3">
                    {instDraft.logoUrl && (
                      <img
                        src={instDraft.logoUrl}
                        alt={instDraft.logoAlt || 'Logo preview'}
                        className="h-12 w-12 border border-slate-200 bg-white object-contain p-1"
                      />
                    )}
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 border border-navy-900 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-50">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {logoUploading ? 'Uploading…' : 'Upload Logo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={handleLogoUpload}
                        disabled={logoUploading}
                      />
                    </label>
                  </div>
                  <input
                    type="url"
                    value={instDraft.logoUrl}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, logoUrl: e.target.value }))}
                    placeholder="Or paste logo image URL (https://...)"
                    className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={instDraft.logoAlt}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, logoAlt: e.target.value }))}
                    placeholder="Logo alt text (e.g., University of Lagos crest)"
                    className="h-9 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-800">Official Website URL</label>
                    <input
                      type="url"
                      value={instDraft.officialWebsiteUrl}
                      onChange={(e) => setInstDraft((prev) => ({ ...prev, officialWebsiteUrl: e.target.value }))}
                      placeholder="https://..."
                      className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-800">
                      Official Admission Application Link
                    </label>
                    <input
                      type="url"
                      value={instDraft.officialApplicationUrl}
                      onChange={(e) =>
                        setInstDraft((prev) => ({ ...prev, officialApplicationUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-800">Opening Date</label>
                      <input
                        type="date"
                        value={instDraft.openingDate}
                        onChange={(e) => setInstDraft((prev) => ({ ...prev, openingDate: e.target.value }))}
                        className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-800">Closing Date</label>
                      <input
                        type="date"
                        value={instDraft.closingDate}
                        onChange={(e) => setInstDraft((prev) => ({ ...prev, closingDate: e.target.value }))}
                        className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Narrative & Admission Details */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Institution Overview</label>
                  <textarea
                    rows={3}
                    value={instDraft.overview}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, overview: e.target.value }))}
                    placeholder="Verified background summary of the institution..."
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    JAMB / UTME Requirements <span className="font-normal text-slate-500">(only if verified)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={instDraft.jambRequirement}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, jambRequirement: e.target.value }))}
                    placeholder="Leave blank if awaiting official confirmation..."
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    O&apos;Level Requirements <span className="font-normal text-slate-500">(only if verified)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={instDraft.oLevelRequirement}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, oLevelRequirement: e.target.value }))}
                    placeholder="Leave blank if awaiting official confirmation..."
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    General Admission Requirements
                  </label>
                  <textarea
                    rows={3}
                    value={instDraft.admissionRequirements}
                    onChange={(e) =>
                      setInstDraft((prev) => ({ ...prev, admissionRequirements: e.target.value }))
                    }
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Post-UTME Screening Information
                  </label>
                  <textarea
                    rows={3}
                    value={instDraft.postUtmeInfo}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, postUtmeInfo: e.target.value }))}
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Public Contact & SEO */}
              <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Public Contact Email</label>
                  <input
                    type="email"
                    value={instDraft.contactEmail}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, contactEmail: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Public Contact Phone</label>
                  <input
                    type="text"
                    value={instDraft.contactPhone}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, contactPhone: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Campus Address</label>
                  <input
                    type="text"
                    value={instDraft.contactAddress}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, contactAddress: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">SEO Title (optional)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={instDraft.seoTitle}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, seoTitle: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Meta Description (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={260}
                    value={instDraft.metaDescription}
                    onChange={(e) => setInstDraft((prev) => ({ ...prev, metaDescription: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setInstFormOpen(false)}
                  className="min-h-[40px] border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={instSaving}
                  className="min-h-[40px] bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {instSaving ? 'Saving…' : instDraft.id ? 'Save Changes' : 'Create Institution'}
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <select
              aria-label="Filter institutions by type"
              value={instTypeFilter}
              onChange={(e) => setInstTypeFilter(e.target.value as 'All' | DirectoryInstitutionType)}
              className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
            >
              <option value="All">All Institution Types</option>
              {DIRECTORY_INSTITUTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={instSearch}
                onChange={(e) => setInstSearch(e.target.value)}
                placeholder="Search name, state, city..."
                className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                  <th className="px-5 py-3">Institution</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Linked</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredInstitutions.map((inst) => (
                  <tr key={inst.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {inst.logoUrl ? (
                          <img
                            src={inst.logoUrl}
                            alt={inst.logoAlt || inst.name}
                            className="h-9 w-9 shrink-0 border border-slate-200 bg-white object-contain p-0.5"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-slate-200 bg-slate-50 text-slate-500">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-navy-900">
                            {inst.name} {inst.shortName ? `(${inst.shortName})` : ''}
                          </p>
                          <p className="text-xs text-slate-500">{inst.type}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {inst.city}, {inst.state}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleInstVerification(inst)}
                        className={`inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline ${
                          inst.verificationStatus === 'Verified' ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {inst.verificationStatus === 'Verified' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {inst.verificationStatus}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`font-semibold ${
                            inst.status === 'Published' ? 'text-navy-900' : 'text-slate-600'
                          }`}
                        >
                          {inst.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleToggleInstStatus(inst)}
                          className="text-[11px] font-medium text-gold-700 underline underline-offset-2 hover:text-navy-900"
                        >
                          {inst.status === 'Published' ? 'Unpublish' : 'Publish'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">
                      {instCounts.courseMap.get(inst.id) || 0} courses · {instCounts.updateMap.get(inst.id) || 0} updates
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'institution', slug: inst.slug })}
                          aria-label={`Preview ${inst.name}`}
                          className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditInstitution(inst)}
                          aria-label={`Edit ${inst.name}`}
                          className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteInstitution(inst)}
                          aria-label={`Delete ${inst.name}`}
                          className="p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredInstitutions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-600">
                      No institutions added yet. Click &ldquo;Add Institution&rdquo; to publish verified records.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 2: COURSES ================= */}
      {tab === 'courses' && (
        <div className="space-y-5">
          {courseFormOpen && (
            <form
              onSubmit={handleSaveCourse}
              className="space-y-5 border border-navy-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  {courseDraft.id ? 'Edit Course / Programme' : 'Add Course / Programme'}
                </h2>
                <button
                  type="button"
                  onClick={() => setCourseFormOpen(false)}
                  aria-label="Close course form"
                  className="p-2 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Institution <span className="text-red-700">*</span>
                  </label>
                  <select
                    required
                    value={courseDraft.institutionId}
                    onChange={(e) => setCourseDraft((prev) => ({ ...prev, institutionId: e.target.value }))}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {institutions.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.state})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Award / Degree</label>
                  <select
                    value={courseDraft.award}
                    onChange={(e) =>
                      setCourseDraft((prev) => ({ ...prev, award: e.target.value as CourseAwardType }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {COURSE_AWARD_TYPES.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Course Name <span className="text-red-700">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={courseDraft.courseName}
                    onChange={(e) => setCourseDraft((prev) => ({ ...prev, courseName: e.target.value }))}
                    placeholder="e.g., Computer Science"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Faculty / School</label>
                  <input
                    type="text"
                    value={courseDraft.faculty}
                    onChange={(e) => setCourseDraft((prev) => ({ ...prev, faculty: e.target.value }))}
                    placeholder="e.g., Faculty of Science"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Duration</label>
                  <input
                    type="text"
                    value={courseDraft.duration}
                    onChange={(e) => setCourseDraft((prev) => ({ ...prev, duration: e.target.value }))}
                    placeholder="e.g., 4 Years"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">UTME Subject Combination</label>
                  <input
                    type="text"
                    value={courseDraft.utmeSubjects}
                    onChange={(e) => setCourseDraft((prev) => ({ ...prev, utmeSubjects: e.target.value }))}
                    placeholder="e.g., English, Mathematics, Physics, Chemistry"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Publication Status</label>
                  <select
                    value={courseDraft.status}
                    onChange={(e) =>
                      setCourseDraft((prev) => ({
                        ...prev,
                        status: e.target.value as RecordPublicationStatus,
                      }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">O&apos;Level Requirement</label>
                  <input
                    type="text"
                    value={courseDraft.oLevelRequirement}
                    onChange={(e) =>
                      setCourseDraft((prev) => ({ ...prev, oLevelRequirement: e.target.value }))
                    }
                    placeholder="Leave blank if awaiting official confirmation..."
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">JAMB Cut-Off Note</label>
                  <input
                    type="text"
                    value={courseDraft.jambCutOffNote}
                    onChange={(e) => setCourseDraft((prev) => ({ ...prev, jambCutOffNote: e.target.value }))}
                    placeholder="Verified note only"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={courseDraft.verified}
                  onChange={(e) => setCourseDraft((prev) => ({ ...prev, verified: e.target.checked }))}
                  className="h-4 w-4 accent-navy-900"
                />
                Mark this course &amp; requirement data as Verified against official institution brochure
              </label>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setCourseFormOpen(false)}
                  className="min-h-[40px] border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={courseSaving}
                  className="min-h-[40px] bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {courseSaving ? 'Saving…' : courseDraft.id ? 'Save Changes' : 'Add Course'}
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <select
              aria-label="Filter courses by institution"
              value={courseInstFilter}
              onChange={(e) => setCourseInstFilter(e.target.value)}
              className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
            >
              <option value="All">All Institutions</option>
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Search course, faculty, award..."
                className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                  <th className="px-5 py-3">Course / Programme</th>
                  <th className="px-4 py-3">Institution</th>
                  <th className="px-4 py-3">Award</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCourses.map((crs) => (
                  <tr key={crs.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy-900">{crs.courseName}</p>
                      <p className="text-xs text-slate-500">
                        {[crs.faculty, crs.duration].filter(Boolean).join(' · ') || 'Details awaiting confirmation'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{crs.institutionName}</td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-navy-900">{crs.award}</td>
                    <td className="px-4 py-3.5 text-xs">
                      {crs.verified ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          Awaiting Confirmation
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-semibold text-navy-900">{crs.status}</span>
                        <button
                          type="button"
                          onClick={() => void handleToggleCourseStatus(crs)}
                          className="text-[11px] font-medium text-gold-700 underline underline-offset-2 hover:text-navy-900"
                        >
                          {crs.status === 'Published' ? 'Unpublish' : 'Publish'}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditCourse(crs)}
                          aria-label={`Edit ${crs.courseName}`}
                          className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCourse(crs)}
                          aria-label={`Delete ${crs.courseName}`}
                          className="p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredCourses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-600">
                      No courses found. Add courses linked to an existing institution.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 3: ADMISSION UPDATES ================= */}
      {tab === 'updates' && (
        <div className="space-y-5">
          {updateFormOpen && (
            <form
              onSubmit={handleSaveUpdate}
              className="space-y-5 border border-navy-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  {updateDraft.id ? 'Edit Admission Update' : 'Publish Admission Update'}
                </h2>
                <button
                  type="button"
                  onClick={() => setUpdateFormOpen(false)}
                  aria-label="Close admission update form"
                  className="p-2 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Institution <span className="text-red-700">*</span>
                  </label>
                  <select
                    required
                    value={updateDraft.institutionId}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, institutionId: e.target.value }))}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {institutions.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.state})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Admission Year <span className="text-red-700">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={updateDraft.admissionYear}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, admissionYear: e.target.value }))}
                    placeholder="2026/2027"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Update Title <span className="text-red-700">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={updateDraft.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUpdateDraft((prev) => ({
                        ...prev,
                        title: val,
                        slug: prev.slugEditedManually ? prev.slug : slugifyInstitution(val),
                      }));
                    }}
                    placeholder="e.g., 2026/2027 Post-UTME Screening Registration Open"
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Category</label>
                  <select
                    value={updateDraft.category}
                    onChange={(e) =>
                      setUpdateDraft((prev) => ({
                        ...prev,
                        category: e.target.value as AdmissionUpdateCategory,
                      }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {ADMISSION_UPDATE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">URL Slug</label>
                  <input
                    required
                    type="text"
                    value={updateDraft.slug}
                    onChange={(e) =>
                      setUpdateDraft((prev) => ({
                        ...prev,
                        slug: slugifyInstitution(e.target.value),
                        slugEditedManually: true,
                      }))
                    }
                    className="h-10 w-full border border-slate-300 px-3 font-mono text-xs focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Opening Date</label>
                  <input
                    type="date"
                    value={updateDraft.openingDate}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, openingDate: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Application Deadline</label>
                  <input
                    type="date"
                    value={updateDraft.deadline}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, deadline: e.target.value }))}
                    className="h-10 w-full border border-slate-300 px-3 text-xs focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Official Application URL
                  </label>
                  <input
                    type="url"
                    value={updateDraft.officialApplicationUrl}
                    onChange={(e) =>
                      setUpdateDraft((prev) => ({ ...prev, officialApplicationUrl: e.target.value }))
                    }
                    placeholder="https://..."
                    className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-800">Publication Status</label>
                  <select
                    value={updateDraft.status}
                    onChange={(e) =>
                      setUpdateDraft((prev) => ({
                        ...prev,
                        status: e.target.value as RecordPublicationStatus,
                      }))
                    }
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Short Summary <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    maxLength={500}
                    value={updateDraft.summary}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, summary: e.target.value }))}
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-800">
                    Full Announcement Details <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={updateDraft.details}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, details: e.target.value }))}
                    placeholder="Include verified screening instructions, eligibility rules, or cut-off notes..."
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-xs font-semibold text-slate-800">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={updateDraft.verified}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, verified: e.target.checked }))}
                    className="h-4 w-4 accent-navy-900"
                  />
                  Mark as Verified (confirmed from official portal/circular)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={updateDraft.expired}
                    onChange={(e) => setUpdateDraft((prev) => ({ ...prev, expired: e.target.checked }))}
                    className="h-4 w-4 accent-red-700"
                  />
                  Mark as Expired / Closed manually
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setUpdateFormOpen(false)}
                  className="min-h-[40px] border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateSaving}
                  className="min-h-[40px] bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {updateSaving ? 'Saving…' : updateDraft.id ? 'Save Changes' : 'Save Admission Update'}
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Filter updates by institution"
                value={updateInstFilter}
                onChange={(e) => setUpdateInstFilter(e.target.value)}
                className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Institutions</option>
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter updates by status"
                value={updateStatusFilter}
                onChange={(e) =>
                  setUpdateStatusFilter(e.target.value as 'All' | 'Published' | 'Draft' | 'Expired')
                }
                className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Expired">Expired (Auto or Manual)</option>
              </select>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={updateSearch}
                onChange={(e) => setUpdateSearch(e.target.value)}
                placeholder="Search title, category, year..."
                className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[840px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                  <th className="px-5 py-3">Update</th>
                  <th className="px-4 py-3">Institution</th>
                  <th className="px-4 py-3">Deadline / Timing</th>
                  <th className="px-4 py-3">Flags</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredUpdates.map((upd) => {
                  const timing = getAdmissionUpdateTiming(upd);
                  return (
                    <tr key={upd.id} className="hover:bg-slate-50">
                      <td className="max-w-xs px-5 py-3.5">
                        <p className="truncate font-medium text-navy-900">{upd.title}</p>
                        <p className="text-xs text-slate-500">
                          {upd.category} · {upd.admissionYear}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <p>{upd.institutionName}</p>
                        <p className="text-slate-500">{upd.state}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="flex items-center gap-1 text-slate-700">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {upd.deadline ? formatDirectoryDate(upd.deadline) : 'No deadline set'}
                        </p>
                        <p
                          className={`mt-0.5 font-semibold ${
                            timing.isExpired
                              ? 'text-red-700'
                              : timing.isClosingSoon
                                ? 'text-amber-800'
                                : 'text-emerald-800'
                          }`}
                        >
                          {timing.isExpired && (
                            <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          )}
                          {timing.shortLabel}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="flex flex-col items-start gap-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleUpdateFlag(upd, 'verified')}
                            className={`font-semibold underline-offset-2 hover:underline ${
                              upd.verified ? 'text-emerald-800' : 'text-amber-800'
                            }`}
                          >
                            {upd.verified ? 'Verified' : 'Mark Verified'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleUpdateFlag(upd, 'expired')}
                            className={`text-[11px] font-medium underline-offset-2 hover:underline ${
                              upd.expired ? 'text-red-700' : 'text-slate-600'
                            }`}
                          >
                            {upd.expired ? 'Reopen (Unmark Expired)' : 'Mark Expired'}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-semibold text-navy-900">{upd.status}</span>
                          <button
                            type="button"
                            onClick={() => void handleToggleUpdateFlag(upd, 'status')}
                            className="text-[11px] font-medium text-gold-700 underline underline-offset-2 hover:text-navy-900"
                          >
                            {upd.status === 'Published' ? 'Unpublish' : 'Publish'}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {upd.officialApplicationUrl && (
                            <a
                              href={upd.officialApplicationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open official link for ${upd.title}`}
                              className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditUpdate(upd)}
                            aria-label={`Edit ${upd.title}`}
                            className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteUpdate(upd)}
                            aria-label={`Delete ${upd.title}`}
                            className="p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredUpdates.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-600">
                      No admission updates published yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
