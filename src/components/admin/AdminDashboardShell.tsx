import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isExamArticle } from '../../data/examDirectory';
import { INITIAL_ARTICLES } from '../../data/seedData';
import {
  ArticleWritePayload,
  createArticle,
  DEFAULT_FOUNDER_PROFILE,
  DEFAULT_SITE_SETTINGS,
  deleteAd,
  deleteAnnouncement,
  deleteArticle,
  deleteEnquiry,
  deleteNewsletterSubscriber,
  getFounderProfile,
  getSiteSettings,
  listAdmissionRequests,
  listAllAdmissionUpdatesAdmin,
  listAllAdsAdmin,
  listAllAnnouncementsAdmin,
  listAllArticlesAdmin,
  listAllCoursesAdmin,
  listAllInstitutionsAdmin,
  listAllScholarshipsAdmin,
  listAllServicesAdmin,
  listEditorialAuditLogs,
  listEnquiries,
  listNewsletterSubscribers,
  listPaymentRecords,
  logEditorialAuditEvent,
  saveAd,
  saveAnnouncement,
  saveFounderProfile,
  saveSiteSettings,
  seedArticlesFromEditorialList,
  updateArticle,
  updateEnquiry,
  updateNewsletterSubscriberStatus,
  uploadImageToStorage,
} from '../../services/firestoreService';
import {
  AdmissionRequest,
  AdPlacement,
  AdsenseApprovalStatus,
  Advertisement,
  ALL_ARTICLE_CATEGORIES,
  Announcement,
  Article,
  ArticleCategory,
  ArticleStatus,
  DirectoryInstitution,
  EditorialAuditLog,
  EnquiryStatus,
  FounderProfile,
  InstitutionAdmissionUpdate,
  InstitutionCourse,
  NewsletterStatus,
  NewsletterSubscriber,
  PaidService,
  PaymentRecord,
  RouteState,
  Scholarship,
  SiteSettings,
  StudentEnquiry,
} from '../../types/content';
import { buildAdsTxtContent, isValidAdsensePublisherId } from '../../utils/adsense';
import { BRAND_LOGO_MARK, buildWhatsappLink, formatEditorialDate } from '../../utils/seo';
import { AnimatedCounter } from '../MotionPrimitives';
import { AdmissionRequestsPanel } from './AdmissionRequestsPanel';
import { ArticleEditorModal } from './ArticleEditorModal';
import { ContentPack2027Panel } from './ContentPack2027Panel';
import { ExamResultsManagementPanel } from './ExamResultsManagementPanel';
import { InstitutionsManagementPanel } from './InstitutionsManagementPanel';
import { PaymentsPanel } from './PaymentsPanel';
import { ScholarshipsManagementPanel } from './ScholarshipsManagementPanel';
import { ServicesManagementPanel } from './ServicesManagementPanel';
import {
  getEffectiveEditorialStatus,
  VerificationDashboardPanel,
} from './VerificationDashboardPanel';

type AdminSection =
  | { view: 'overview' }
  | { view: 'articles' }
  | { view: 'verification' }
  | { view: 'results_exams' }
  | { view: 'scholarships' }
  | { view: 'institutions' }
  | { view: 'category'; category: ArticleCategory }
  | { view: 'admissions_requests' }
  | { view: 'services' }
  | { view: 'payments' }
  | { view: 'enquiries' }
  | { view: 'newsletter' }
  | { view: 'website' };

type WebsiteTab = 'featured' | 'announcements' | 'ads' | 'contact' | 'founder';

interface AdminDashboardShellProps {
  onNavigate: (next: RouteState) => void;
  onContentChanged: () => Promise<void>;
}

export function AdminDashboardShell({ onNavigate, onContentChanged }: AdminDashboardShellProps) {
  const { user, isAdmin, signOutAdmin } = useAuth();

  const [section, setSection] = useState<AdminSection>({ view: 'overview' });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [articles, setArticles] = useState<Article[]>([]);
  const [auditLogs, setAuditLogs] = useState<EditorialAuditLog[]>([]);
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [directoryInstitutions, setDirectoryInstitutions] = useState<DirectoryInstitution[]>([]);
  const [institutionCourses, setInstitutionCourses] = useState<InstitutionCourse[]>([]);
  const [admissionUpdates, setAdmissionUpdates] = useState<InstitutionAdmissionUpdate[]>([]);
  const [admissionRequests, setAdmissionRequests] = useState<AdmissionRequest[]>([]);
  const [services, setServices] = useState<PaidService[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [enquiries, setEnquiries] = useState<StudentEnquiry[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [brevoConfigured, setBrevoConfigured] = useState<boolean | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [founderForm, setFounderForm] = useState<FounderProfile>(DEFAULT_FOUNDER_PROFILE);
  const [savingFounder, setSavingFounder] = useState(false);
  const [founderUploading, setFounderUploading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Article listing controls
  const [articleSearch, setArticleSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ArticleStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ArticleCategory>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  // Enquiry controls
  const [enquirySearch, setEnquirySearch] = useState('');
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState<'All' | EnquiryStatus>('All');
  const [selectedEnquiry, setSelectedEnquiry] = useState<StudentEnquiry | null>(null);
  const [enquiryNoteDraft, setEnquiryNoteDraft] = useState('');
  const [enquiryStatusDraft, setEnquiryStatusDraft] = useState<EnquiryStatus>('New');

  // Newsletter controls
  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [subscriberStatusFilter, setSubscriberStatusFilter] = useState<'All' | NewsletterStatus>('All');

  // Website management controls
  const [websiteTab, setWebsiteTab] = useState<WebsiteTab>('featured');
  const [newAnn, setNewAnn] = useState({ title: '', body: '', linkLabel: '', linkUrl: '', priority: 1, active: true });
  const [newAd, setNewAd] = useState<{
    label: string;
    placement: AdPlacement;
    sponsorName: string;
    imageUrl: string;
    targetUrl: string;
    active: boolean;
  }>({
    label: '',
    placement: 'homepage_banner',
    sponsorName: '',
    imageUrl: '',
    targetUrl: '',
    active: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [adUploading, setAdUploading] = useState(false);

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [
        arts,
        schList,
        instList,
        courseList,
        updList,
        admReqs,
        svcList,
        payList,
        enqs,
        subs,
        anns,
        adList,
        siteCfg,
        founderCfg,
      ] = await Promise.all([
        listAllArticlesAdmin(),
        listAllScholarshipsAdmin(),
        listAllInstitutionsAdmin(),
        listAllCoursesAdmin(),
        listAllAdmissionUpdatesAdmin(),
        listAdmissionRequests(),
        listAllServicesAdmin(),
        listPaymentRecords(),
        listEnquiries(),
        listNewsletterSubscribers(),
        listAllAnnouncementsAdmin(),
        listAllAdsAdmin(),
        getSiteSettings(),
        getFounderProfile(),
      ]);
      setArticles(arts);
      setScholarships(schList);
      setDirectoryInstitutions(instList);
      setInstitutionCourses(courseList);
      setAdmissionUpdates(updList);
      setAdmissionRequests(admReqs);
      setServices(svcList);
      setPayments(payList);
      setEnquiries(enqs);
      setSubscribers(subs);
      setAnnouncements(anns);
      setAds(adList);
      setSettings(siteCfg);
      setFounderForm(founderCfg);
      listEditorialAuditLogs()
        .then(setAuditLogs)
        .catch(() => setAuditLogs([]));
      fetch('/api/newsletter/status')
        .then((r) => r.json())
        .then((d: { brevoConfigured?: boolean }) => setBrevoConfigured(Boolean(d.brevoConfigured)))
        .catch(() => setBrevoConfigured(false));
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Failed to load dashboard data from Firestore. Verify security rules and connection.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const stats = useMemo(() => {
    return {
      published: articles.filter((a) => a.status === 'Published').length,
      drafts: articles.filter((a) => a.status === 'Draft').length,
      examUpdates: articles.filter((a) => isExamArticle(a)).length,
      scholarships: scholarships.length,
      institutions: directoryInstitutions.length,
      admissions: articles.filter((a) => a.category === 'Admission Updates').length,
      enquiries: enquiries.length,
      newEnquiries: enquiries.filter((e) => e.status === 'New').length,
      admissionRequests: admissionRequests.length,
      pendingRequests: admissionRequests.filter((r) => r.status === 'pending').length,
      paidServices: services.filter((s) => s.active).length,
      successfulPayments: payments.filter((p) => p.status === 'success').length,
      needsVerification: articles.filter((a) => {
        const st = getEffectiveEditorialStatus(a);
        return st === 'Unverified' || st === 'Under Review' || st === 'Needs Correction';
      }).length,
    };
  }, [articles, scholarships, directoryInstitutions, enquiries, admissionRequests, services, payments]);

  const filteredArticles = useMemo(() => {
    const q = articleSearch.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCat =
        section.view === 'category'
          ? a.category === section.category
          : categoryFilter === 'All' || a.category === categoryFilter;
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q) ||
        (a.tags?.some((t) => t.toLowerCase().includes(q)) ?? false);
      return matchCat && matchStatus && matchQ;
    });
  }, [articles, section, statusFilter, categoryFilter, articleSearch]);

  const filteredEnquiries = useMemo(() => {
    const q = enquirySearch.trim().toLowerCase();
    return enquiries.filter((e) => {
      const matchStatus = enquiryStatusFilter === 'All' || e.status === enquiryStatusFilter;
      const matchQ =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.subject.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [enquiries, enquirySearch, enquiryStatusFilter]);

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    return subscribers.filter((sub) => {
      const matchStatus = subscriberStatusFilter === 'All' || sub.status === subscriberStatusFilter;
      const matchQ = !q || sub.email.toLowerCase().includes(q) || sub.source.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [subscribers, subscriberSearch, subscriberStatusFilter]);

  const handleToggleSubscriberStatus = async (sub: NewsletterSubscriber) => {
    const nextStatus: NewsletterStatus = sub.status === 'subscribed' ? 'unsubscribed' : 'subscribed';
    try {
      await updateNewsletterSubscriberStatus(sub.id, nextStatus, sub.brevoSynced);
      notify('success', `Subscriber marked as ${nextStatus}.`);
      await refreshAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update subscriber.');
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    if (!window.confirm('Remove this subscriber record permanently?')) return;
    try {
      await deleteNewsletterSubscriber(id);
      notify('success', 'Subscriber record removed.');
      await refreshAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to remove subscriber.');
    }
  };

  const handleSaveArticle = async (payload: ArticleWritePayload, existingId?: string) => {
    if (!user) throw new Error('You must be signed in as admin.');
    const actorEmail = user.email || 'admin';
    if (existingId) {
      const prev = articles.find((a) => a.id === existingId);
      await updateArticle(existingId, payload, user.uid);
      const action =
        prev?.status !== 'Published' && payload.status === 'Published'
          ? 'published'
          : prev?.status === 'Published' && payload.status !== 'Published'
            ? 'unpublished'
            : payload.editorialStatus === 'Verified' && prev?.editorialStatus !== 'Verified'
              ? 'verified'
              : payload.editorialStatus === 'Approved for Publication' &&
                  prev?.editorialStatus !== 'Approved for Publication'
                ? 'approved'
                : payload.editorialStatus === 'Needs Correction' &&
                    prev?.editorialStatus !== 'Needs Correction'
                  ? 'correction_logged'
                  : payload.editorialStatus === 'Expired or Outdated' &&
                      prev?.editorialStatus !== 'Expired or Outdated'
                    ? 'expired_marked'
                    : 'updated';
      await logEditorialAuditEvent({
        articleId: existingId,
        articleTitle: payload.title,
        articleSlug: payload.slug,
        action,
        actorEmail,
        actorUid: user.uid,
        previousStatus: prev ? getEffectiveEditorialStatus(prev) : undefined,
        nextStatus: payload.editorialStatus || (payload.status === 'Published' ? 'Published' : 'Unverified'),
        previousPublicationStatus: prev?.status,
        nextPublicationStatus: payload.status,
        note: payload.correctionHistory?.[payload.correctionHistory.length - 1]?.note,
      });
      notify('success', 'Article updated in Firestore.');
    } else {
      const newId = await createArticle(payload, user.uid);
      await logEditorialAuditEvent({
        articleId: newId,
        articleTitle: payload.title,
        articleSlug: payload.slug,
        action: payload.status === 'Published' ? 'published' : 'created',
        actorEmail,
        actorUid: user.uid,
        nextStatus: payload.editorialStatus || (payload.status === 'Published' ? 'Published' : 'Unverified'),
        nextPublicationStatus: payload.status,
      });
      notify('success', payload.status === 'Published' ? 'Article published.' : 'Draft saved.');
    }
    await refreshAll();
    await onContentChanged();
  };

  const handleDeleteArticle = async (art: Article) => {
    if (!window.confirm(`Delete "${art.title}" permanently?`)) return;
    try {
      await deleteArticle(art.id);
      if (user) {
        await logEditorialAuditEvent({
          articleId: art.id,
          articleTitle: art.title,
          articleSlug: art.slug,
          action: 'deleted',
          actorEmail: user.email || 'admin',
          actorUid: user.uid,
          previousStatus: getEffectiveEditorialStatus(art),
          previousPublicationStatus: art.status,
        });
      }
      notify('success', 'Article deleted.');
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete article.');
    }
  };

  const handleToggleArticleStatus = async (art: Article) => {
    if (!user) return;
    const nextStatus: ArticleStatus = art.status === 'Published' ? 'Draft' : 'Published';
    const currentEditorial = getEffectiveEditorialStatus(art);
    if (
      nextStatus === 'Published' &&
      (currentEditorial === 'Unverified' ||
        currentEditorial === 'Under Review' ||
        currentEditorial === 'Needs Correction' ||
        currentEditorial === 'Expired or Outdated')
    ) {
      notify(
        'error',
        `Verify "${art.title}" in the editor first (current status: ${currentEditorial}).`
      );
      setEditingArticle(art);
      setEditorOpen(true);
      return;
    }
    try {
      const nextEditorialStatus = nextStatus === 'Published' ? 'Published' : 'Under Review';
      await updateArticle(
        art.id,
        {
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
          status: nextStatus,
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
          verificationStatus: art.verificationStatus || '',
          expired: Boolean(art.expired),
          editorialStatus: nextEditorialStatus,
          originalSourceName: art.originalSourceName || '',
          lastVerifiedDate: art.lastVerifiedDate || '',
          nextReviewDate: art.nextReviewDate || '',
          reviewerIdentity: art.reviewerIdentity || user.email || '',
          reviewerNotes: art.reviewerNotes || '',
          correctionHistory: art.correctionHistory || [],
        },
        user.uid
      );
      await logEditorialAuditEvent({
        articleId: art.id,
        articleTitle: art.title,
        articleSlug: art.slug,
        action: nextStatus === 'Published' ? 'published' : 'unpublished',
        actorEmail: user.email || 'admin',
        actorUid: user.uid,
        previousStatus: currentEditorial,
        nextStatus: nextEditorialStatus,
        previousPublicationStatus: art.status,
        nextPublicationStatus: nextStatus,
      });
      notify('success', `Article moved to ${nextStatus}.`);
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleSeedInitialArticles = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const count = await seedArticlesFromEditorialList(INITIAL_ARTICLES, user.uid);
      notify('success', `Imported ${count} editorial articles into Firestore.`);
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to import initial articles.');
    } finally {
      setSeeding(false);
    }
  };

  const handleOpenEnquiry = (enq: StudentEnquiry) => {
    setSelectedEnquiry(enq);
    setEnquiryStatusDraft(enq.status);
    setEnquiryNoteDraft(enq.adminNotes || '');
  };

  const handleSaveEnquiry = async () => {
    if (!selectedEnquiry) return;
    try {
      await updateEnquiry(selectedEnquiry.id, enquiryStatusDraft, enquiryNoteDraft);
      notify('success', 'Enquiry updated.');
      setSelectedEnquiry(null);
      await refreshAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update enquiry.');
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    if (!window.confirm('Delete this student enquiry permanently?')) return;
    try {
      await deleteEnquiry(id);
      notify('success', 'Enquiry removed.');
      setSelectedEnquiry(null);
      await refreshAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete enquiry.');
    }
  };

  const handleAddAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAnn.title.trim() || !newAnn.body.trim()) return;
    try {
      await saveAnnouncement(newAnn);
      setNewAnn({ title: '', body: '', linkLabel: '', linkUrl: '', priority: 1, active: true });
      notify('success', 'Announcement published.');
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save announcement.');
    }
  };

  const handleToggleAnnouncement = async (item: Announcement) => {
    try {
      await saveAnnouncement({ ...item, active: !item.active });
      notify('success', `Announcement ${!item.active ? 'activated' : 'hidden'}.`);
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await deleteAnnouncement(id);
      notify('success', 'Announcement deleted.');
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete announcement.');
    }
  };

  const handleAdImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdUploading(true);
    try {
      const url = await uploadImageToStorage(file, 'ads');
      setNewAd((prev) => ({ ...prev, imageUrl: url }));
      notify('success', 'Ad creative uploaded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Ad image upload failed.');
    } finally {
      setAdUploading(false);
    }
  };

  const handleAddAd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAd.label.trim()) return;
    try {
      await saveAd(newAd);
      setNewAd({
        label: '',
        placement: 'homepage_banner',
        sponsorName: '',
        imageUrl: '',
        targetUrl: '',
        active: true,
      });
      notify('success', 'Advertisement slot saved.');
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save ad slot.');
    }
  };

  const handleToggleAd = async (ad: Advertisement) => {
    try {
      await saveAd({ ...ad, active: !ad.active });
      notify('success', `Ad slot ${!ad.active ? 'activated' : 'paused'}.`);
      await refreshAll();
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to toggle ad.');
    }
  };

  const handleSaveSettings = async (e?: FormEvent) => {
    e?.preventDefault();
    setSavingSettings(true);
    try {
      await saveSiteSettings(settings);
      notify('success', 'Website settings saved to Firestore.');
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save website settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleFounderPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFounderUploading(true);
    try {
      const url = await uploadImageToStorage(file, 'founder');
      setFounderForm((prev) => ({
        ...prev,
        photoUrl: url,
        photoAlt: prev.photoAlt || `${prev.fullName}, ${prev.title}`,
      }));
      notify('success', 'Founder photograph uploaded. Click Save Founder Profile to publish.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Founder image upload failed.');
    } finally {
      setFounderUploading(false);
    }
  };

  const handleSaveFounder = async (e: FormEvent) => {
    e.preventDefault();
    if (!founderForm.fullName.trim() || !founderForm.title.trim()) {
      notify('error', 'Full name and title are required.');
      return;
    }
    setSavingFounder(true);
    try {
      await saveFounderProfile(founderForm);
      notify('success', 'Founder profile saved and updated on /founder.');
      await onContentChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save founder profile.');
    } finally {
      setSavingFounder(false);
    }
  };

  const toggleFeaturedId = (id: string) => {
    setSettings((prev) => {
      const exists = prev.featuredArticleIds.includes(id);
      if (exists) {
        return { ...prev, featuredArticleIds: prev.featuredArticleIds.filter((i) => i !== id) };
      }
      if (prev.featuredArticleIds.length >= 6) {
        notify('error', 'You can select up to 6 homepage featured articles.');
        return prev;
      }
      return { ...prev, featuredArticleIds: [...prev.featuredArticleIds, id] };
    });
  };

  const selectNav = (next: AdminSection) => {
    setSection(next);
    setSidebarOpen(false);
    setArticleSearch('');
  };

  const currentHeading =
    section.view === 'overview'
      ? 'Dashboard Overview'
      : section.view === 'articles'
        ? 'All Articles'
        : section.view === 'verification'
          ? 'Content Verification & Audit'
          : section.view === 'results_exams'
            ? 'Results & Exams'
          : section.view === 'scholarships'
          ? 'Scholarships Management'
          : section.view === 'institutions'
            ? 'Institutions Directory'
            : section.view === 'category'
            ? section.category
            : section.view === 'admissions_requests'
              ? 'Admission Requests'
              : section.view === 'services'
                ? 'Paid Services'
                : section.view === 'payments'
                  ? 'Payments'
                  : section.view === 'enquiries'
                    ? 'Student Enquiries'
                    : section.view === 'newsletter'
                      ? 'Newsletter Subscribers'
                      : 'Website Management';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <button
          type="button"
          onClick={() => selectNav({ view: 'overview' })}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-white p-0.5">
            <img
              src={BRAND_LOGO_MARK}
              alt="Edutech Consult"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="font-serif text-base font-bold tracking-tight text-white">Edutech Admin</span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="p-1.5 text-slate-300 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin dashboard navigation" className="flex-1 overflow-y-auto px-3 py-4 text-sm">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => selectNav({ view: 'overview' })}
            className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
              section.view === 'overview'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 text-gold-400" aria-hidden="true" />
            Overview
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'articles' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'articles'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-gold-400" aria-hidden="true" />
              All Articles
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">{articles.length}</span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'verification' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'verification'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Verification
            </span>
            {stats.needsVerification > 0 ? (
              <span className="bg-amber-500 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-navy-950">
                {stats.needsVerification}
              </span>
            ) : (
              <span className="font-mono text-xs tabular-nums text-slate-400">0</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'results_exams' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'results_exams'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ClipboardCheck className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Results &amp; Exams
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">{stats.examUpdates}</span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'scholarships' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'scholarships'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Award className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Scholarships
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">{scholarships.length}</span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'institutions' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'institutions'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Institutions
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {directoryInstitutions.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'admissions_requests' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'admissions_requests'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <GraduationCap className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Admission Requests
            </span>
            {stats.pendingRequests > 0 ? (
              <span className="bg-gold-500 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-navy-950">
                {stats.pendingRequests}
              </span>
            ) : (
              <span className="font-mono text-xs tabular-nums text-slate-400">{stats.admissionRequests}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'services' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'services'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Paid Services
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">{services.length}</span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'payments' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'payments'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CreditCard className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Payments
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">{payments.length}</span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'enquiries' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'enquiries'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Inbox className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Student Enquiries
            </span>
            {stats.newEnquiries > 0 && (
              <span className="bg-gold-500 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-navy-950">
                {stats.newEnquiries}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'newsletter' })}
            className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
              section.view === 'newsletter'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Newsletter
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {subscribers.filter((s) => s.status === 'subscribed').length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => selectNav({ view: 'website' })}
            className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
              section.view === 'website'
                ? 'bg-navy-800 font-semibold text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4 text-gold-400" aria-hidden="true" />
            Website Management
          </button>
        </div>

        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="px-3 text-xs font-semibold text-slate-400">Content Categories</p>
          <div className="mt-2 space-y-0.5">
            {ALL_ARTICLE_CATEGORIES.map((cat) => {
              const count = articles.filter((a) => a.category === cat).length;
              const active = section.view === 'category' && section.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => selectNav({ view: 'category', category: cat })}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? 'bg-navy-800 font-semibold text-white'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FolderOpen className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{cat}</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="border-t border-white/10 p-4 text-xs">
        <p className="truncate font-medium text-white">{user?.email}</p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="flex flex-1 items-center justify-center gap-1 border border-white/20 py-2 text-slate-200 hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Site
          </button>
          <button
            type="button"
            onClick={signOutAdmin}
            className="flex flex-1 items-center justify-center gap-1 bg-white/10 py-2 font-semibold text-white hover:bg-white/20"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  // Defense-in-depth: never render admin workspace if caller is not a verified admin
  if (!isAdmin) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="flex-1 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="shrink-0 p-2 text-navy-900 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden truncate text-xs text-slate-500 sm:block">Admin Console / {currentHeading}</p>
              <h1 className="truncate font-serif text-base font-bold text-navy-900 sm:text-lg">{currentHeading}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingArticle(null);
              setEditorOpen(true);
            }}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-800 sm:min-h-[40px] sm:gap-1.5 sm:px-4"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New</span>
            <span className="hidden sm:inline">Article</span>
          </button>
        </header>

        <div className="w-full min-w-0 flex-1 p-3 sm:p-6 lg:p-8">
          {toast && (
            <div
              role="status"
              className={`mb-5 flex items-center justify-between border px-4 py-3 text-sm ${
                toast.type === 'success'
                  ? 'border-gold-200 bg-gold-50 text-navy-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-gold-700" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                )}
                {toast.text}
              </span>
              <button type="button" onClick={() => setToast(null)} aria-label="Dismiss message">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loadError && (
            <div role="alert" className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">Error loading Firestore content</p>
              <p className="mt-1 break-all text-xs">{loadError}</p>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-24 animate-pulse border border-slate-200 bg-white" />
              ))}
            </div>
          ) : section.view === 'overview' ? (
            <div className="space-y-8">
              {/* Overview Metrics */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                {[
                  { label: 'Published Articles', value: stats.published },
                  { label: 'Draft Articles', value: stats.drafts },
                  { label: 'Scholarships', value: stats.scholarships },
                  { label: 'Institutions', value: stats.institutions },
                  { label: 'Admission Requests', value: stats.admissionRequests },
                  { label: 'Student Enquiries', value: stats.enquiries },
                ].map((card) => (
                  <div key={card.label} className="edutech-card-hover border border-slate-200 bg-white p-5">
                    <p className="text-xs text-slate-600">{card.label}</p>
                    <p className="mt-2 font-serif text-3xl font-bold tabular-nums text-navy-900">
                      <AnimatedCounter value={card.value} />
                    </p>
                  </div>
                ))}
              </div>

              {articles.length === 0 && (
                <div className="border border-gold-200 bg-gold-50 p-6">
                  <h2 className="font-serif text-xl font-bold text-navy-900">
                    Your Firestore database is ready and empty
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-slate-700">
                    Create your first article using the New Article button above, or import the starter Edutech Consult
                    editorial guides into Firestore once so you can edit and publish them live.
                  </p>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedInitialArticles}
                    className="mt-4 inline-flex min-h-[42px] items-center gap-2 bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                  >
                    {seeding ? 'Importing...' : 'Import Starter Editorial Articles'}
                  </button>
                </div>
              )}

              {/* Recent Articles & Enquiries Split */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="font-serif text-lg font-bold text-navy-900">Recent Articles</h2>
                    <button
                      type="button"
                      onClick={() => selectNav({ view: 'articles' })}
                      className="text-xs font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4"
                    >
                      Manage all
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {articles.slice(0, 5).map((art) => (
                      <div key={art.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-navy-900">{art.title}</p>
                          <p className="text-xs text-slate-600">
                            {art.category} · {art.status} · {formatEditorialDate(art.publishedAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingArticle(art);
                            setEditorOpen(true);
                          }}
                          className="shrink-0 text-xs font-semibold text-navy-900 hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                    {articles.length === 0 && (
                      <p className="px-5 py-8 text-center text-xs text-slate-500">No articles in Firestore yet.</p>
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="font-serif text-lg font-bold text-navy-900">Recent Student Enquiries</h2>
                    <button
                      type="button"
                      onClick={() => selectNav({ view: 'enquiries' })}
                      className="text-xs font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4"
                    >
                      Open inbox
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {enquiries.slice(0, 5).map((enq) => (
                      <button
                        key={enq.id}
                        type="button"
                        onClick={() => {
                          selectNav({ view: 'enquiries' });
                          handleOpenEnquiry(enq);
                        }}
                        className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-navy-900">{enq.name}</p>
                          <p className="truncate text-xs text-slate-600">{enq.subject}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-gold-700">{enq.status}</span>
                      </button>
                    ))}
                    {enquiries.length === 0 && (
                      <p className="px-5 py-8 text-center text-xs text-slate-500">
                        Student submissions from Contact Us and Consultation appear here.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : section.view === 'articles' || section.view === 'category' ? (
            <div className="w-full min-w-0 space-y-4">
              {section.view === 'articles' && user && (
                <ContentPack2027Panel
                  articles={articles}
                  authorUid={user.uid}
                  onImported={async () => {
                    await refreshAll();
                  }}
                  onNotify={notify}
                />
              )}
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  {(['All', 'Published', 'Draft', 'Scheduled'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold ${
                        statusFilter === status
                          ? 'bg-navy-900 text-white'
                          : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                  {section.view === 'articles' && (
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
                  )}
                </div>
                <div className="relative w-full lg:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="search"
                    value={articleSearch}
                    onChange={(e) => setArticleSearch(e.target.value)}
                    placeholder="Search title, tag, or author..."
                    aria-label="Search articles"
                    className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                      <th className="px-5 py-3">Title</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredArticles.map((art) => (
                      <tr key={art.id} className="hover:bg-slate-50">
                        <td className="max-w-md px-5 py-3.5">
                          <p className="font-medium text-navy-900 line-clamp-1">{art.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {art.author}
                            {art.featured ? ' · Featured' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700">{art.category}</td>
                        <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600">
                          {formatEditorialDate(art.publishedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`font-semibold ${
                                art.status === 'Published' ? 'text-navy-900' : 'text-slate-600'
                              }`}
                            >
                              {art.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleArticleStatus(art)}
                              className="text-[11px] font-medium text-gold-700 underline underline-offset-2 hover:text-navy-900"
                            >
                              {art.status === 'Published' ? 'Unpublish' : 'Publish'}
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onNavigate({ page: 'article', slug: art.slug })}
                              aria-label={`Preview ${art.title}`}
                              className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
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
                              className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(art)}
                              aria-label={`Delete ${art.title}`}
                              className="p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredArticles.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-600">
                          No articles found in this view. Click &ldquo;New Article&rdquo; to publish content.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : section.view === 'verification' ? (
            <VerificationDashboardPanel
              articles={articles}
              auditLogs={auditLogs}
              onEditArticle={(art) => {
                setEditingArticle(art);
                setEditorOpen(true);
              }}
            />
          ) : section.view === 'results_exams' ? (
            <ExamResultsManagementPanel
              articles={articles}
              authorUid={user?.uid || ''}
              onSaveArticle={handleSaveArticle}
              onDeleteArticle={handleDeleteArticle}
              onImported={async () => {
                await refreshAll();
              }}
              onNotify={notify}
              onNavigate={onNavigate}
            />
          ) : section.view === 'scholarships' ? (
            <ScholarshipsManagementPanel
              scholarships={scholarships}
              onRefresh={refreshAll}
              onNotify={notify}
              onNavigate={onNavigate}
            />
          ) : section.view === 'institutions' ? (
            <InstitutionsManagementPanel
              institutions={directoryInstitutions}
              courses={institutionCourses}
              admissionUpdates={admissionUpdates}
              onRefresh={refreshAll}
              onNotify={notify}
              onNavigate={onNavigate}
            />
          ) : section.view === 'admissions_requests' ? (
            <AdmissionRequestsPanel
              requests={admissionRequests}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          ) : section.view === 'services' ? (
            <ServicesManagementPanel
              services={services}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          ) : section.view === 'payments' ? (
            <PaymentsPanel
              payments={payments}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          ) : section.view === 'enquiries' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="min-w-0 space-y-4 xl:col-span-7">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap gap-2">
                    {(['All', 'New', 'In Review', 'Resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEnquiryStatusFilter(st)}
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold ${
                          enquiryStatusFilter === st
                            ? 'bg-navy-900 text-white'
                            : 'border border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="search"
                      value={enquirySearch}
                      onChange={(e) => setEnquirySearch(e.target.value)}
                      placeholder="Search student or subject..."
                      className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
                  {filteredEnquiries.map((enq) => (
                    <button
                      key={enq.id}
                      type="button"
                      onClick={() => handleOpenEnquiry(enq)}
                      className={`block w-full px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                        selectedEnquiry?.id === enq.id ? 'bg-navy-50' : ''
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-semibold text-navy-900">{enq.name}</p>
                        <span className="text-xs font-semibold text-gold-700">{enq.status}</span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-700">
                        {enq.subject} · {enq.source === 'consultation' ? 'Consultation' : 'Contact'}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{enq.message}</p>
                    </button>
                  ))}
                  {filteredEnquiries.length === 0 && (
                    <p className="px-5 py-10 text-center text-sm text-slate-600">No student enquiries match your filter.</p>
                  )}
                </div>
              </div>

              <div className="min-w-0 xl:col-span-5">
                {selectedEnquiry ? (
                  <div className="border border-slate-200 bg-white p-6">
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                      <div>
                        <p className="text-xs font-semibold text-gold-700">
                          {selectedEnquiry.source === 'consultation' ? 'Consultation Request' : 'Contact Enquiry'}
                        </p>
                        <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900">{selectedEnquiry.name}</h2>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {selectedEnquiry.email}
                          {selectedEnquiry.phone ? ` · ${selectedEnquiry.phone}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiry(null)}
                        aria-label="Close enquiry detail"
                        className="p-1 text-slate-500 hover:text-navy-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 space-y-3 text-sm">
                      <p>
                        <span className="font-semibold text-navy-900">Topic:</span> {selectedEnquiry.subject}
                      </p>
                      {selectedEnquiry.targetInstitution && (
                        <p>
                          <span className="font-semibold text-navy-900">Target School / Course:</span>{' '}
                          {selectedEnquiry.targetInstitution}
                        </p>
                      )}
                      <div className="border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                        {selectedEnquiry.message}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        <a
                          href={`mailto:${selectedEnquiry.email}?subject=${encodeURIComponent(`Re: ${selectedEnquiry.subject}`)}`}
                          className="border border-navy-900 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-50"
                        >
                          Reply by Email
                        </a>
                        {selectedEnquiry.phone && (
                          <a
                            href={buildWhatsappLink(
                              selectedEnquiry.phone,
                              `Hello ${selectedEnquiry.name}, regarding your Edutech Consult enquiry: `
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-navy-900"
                          >
                            Message on WhatsApp
                          </a>
                        )}
                      </div>

                      <div className="border-t border-slate-200 pt-4">
                        <label htmlFor="enq-status" className="mb-1 block text-xs font-semibold text-slate-800">
                          Status
                        </label>
                        <select
                          id="enq-status"
                          value={enquiryStatusDraft}
                          onChange={(e) => setEnquiryStatusDraft(e.target.value as EnquiryStatus)}
                          className="h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                        >
                          <option value="New">New</option>
                          <option value="In Review">In Review</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="enq-notes" className="mb-1 block text-xs font-semibold text-slate-800">
                          Internal Admin Notes
                        </label>
                        <textarea
                          id="enq-notes"
                          rows={3}
                          maxLength={2000}
                          value={enquiryNoteDraft}
                          onChange={(e) => setEnquiryNoteDraft(e.target.value)}
                          placeholder="Track follow-up actions privately..."
                          className="w-full border border-slate-300 p-3 text-sm"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteEnquiry(selectedEnquiry.id)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Delete Enquiry
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEnquiry}
                          className="min-h-[40px] bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                        >
                          Save Update
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    Select a student enquiry from the inbox to inspect details and update its status.
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Website Management */
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
                {(
                  [
                    { id: 'featured', label: 'Featured Articles' },
                    { id: 'announcements', label: 'Announcements' },
                    { id: 'ads', label: 'Advertisement Spaces' },
                    { id: 'contact', label: 'Contact & WhatsApp' },
                    { id: 'founder', label: 'Founder Profile' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWebsiteTab(t.id)}
                    className={`min-h-[40px] px-4 py-2 text-xs font-semibold ${
                      websiteTab === t.id
                        ? 'bg-navy-900 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {websiteTab === 'featured' && (
                <div className="border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-xl font-bold text-navy-900">Homepage Featured Articles</h2>
                      <p className="mt-1 text-xs text-slate-600 tabular-nums">
                        Select up to 6 published articles to highlight on the homepage ({settings.featuredArticleIds.length}/6 selected).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={savingSettings}
                      onClick={() => void handleSaveSettings()}
                      className="min-h-[40px] bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      {savingSettings ? 'Saving...' : 'Save Featured Selection'}
                    </button>
                  </div>

                  <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
                    {articles
                      .filter((a) => a.status === 'Published')
                      .map((art) => {
                        const checked = settings.featuredArticleIds.includes(art.id);
                        return (
                          <label
                            key={art.id}
                            className="flex cursor-pointer items-center justify-between gap-4 py-3 hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFeaturedId(art.id)}
                                className="h-4 w-4 accent-navy-900"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-navy-900">{art.title}</p>
                                <p className="text-xs text-slate-500">{art.category}</p>
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    {articles.filter((a) => a.status === 'Published').length === 0 && (
                      <p className="py-8 text-center text-sm text-slate-500">
                        Publish articles first to select homepage features.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {websiteTab === 'announcements' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <form onSubmit={handleAddAnnouncement} className="min-w-0 space-y-4 border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
                    <h2 className="font-serif text-xl font-bold text-navy-900">New Announcement</h2>
                    <input
                      required
                      maxLength={140}
                      placeholder="Headline (e.g., 2026/2027 Post-UTME Calendar)"
                      value={newAnn.title}
                      onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-sm"
                    />
                    <textarea
                      required
                      maxLength={400}
                      rows={3}
                      placeholder="Short announcement notice..."
                      value={newAnn.body}
                      onChange={(e) => setNewAnn({ ...newAnn, body: e.target.value })}
                      className="w-full border border-slate-300 p-3 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        placeholder="Link label (optional)"
                        value={newAnn.linkLabel}
                        onChange={(e) => setNewAnn({ ...newAnn, linkLabel: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={newAnn.priority}
                        onChange={(e) => setNewAnn({ ...newAnn, priority: Number(e.target.value) })}
                        className="h-10 w-full border border-slate-300 px-3 text-xs tabular-nums"
                        aria-label="Priority"
                      />
                    </div>
                    <input
                      placeholder="Link URL (optional, e.g., https://... or #/admissions)"
                      value={newAnn.linkUrl}
                      onChange={(e) => setNewAnn({ ...newAnn, linkUrl: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-xs"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] w-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      Add Announcement
                    </button>
                  </form>

                  <div className="min-w-0 divide-y divide-slate-200 border border-slate-200 bg-white lg:col-span-7">
                    {announcements.map((ann) => (
                      <div key={ann.id} className="flex items-start justify-between gap-4 p-5">
                        <div>
                          <p className="text-xs font-semibold text-gold-700">
                            Priority {ann.priority} · {ann.active ? 'Active' : 'Hidden'}
                          </p>
                          <h3 className="mt-1 font-serif text-lg font-bold text-navy-900">{ann.title}</h3>
                          <p className="mt-1 text-sm text-slate-700">{ann.body}</p>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1 text-right text-xs">
                          <button
                            type="button"
                            onClick={() => handleToggleAnnouncement(ann)}
                            className="font-semibold text-navy-900 hover:underline"
                          >
                            {ann.active ? 'Hide' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAnnouncement(ann.id)}
                            className="text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                    {announcements.length === 0 && (
                      <p className="p-8 text-center text-sm text-slate-500">No active site announcements yet.</p>
                    )}
                  </div>
                </div>
              )}

              {websiteTab === 'ads' && (
                <div className="space-y-6">
                  {/* Google AdSense Settings (Honest, Verification-Ready, Consent-Gated) */}
                  <form
                    onSubmit={handleSaveSettings}
                    className="space-y-5 border border-slate-200 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                          Google AdSense Configuration
                        </p>
                        <h2 className="mt-1 font-serif text-xl font-bold text-navy-900">
                          AdSense Verification &amp; Post-Approval Settings
                        </h2>
                        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
                          Enter your Google AdSense Publisher ID (<span className="font-mono">ca-pub-XXXXXXXXXXXXXXXX</span>) to automatically inject the verification meta tag in <span className="font-mono">&lt;head&gt;</span> and serve <span className="font-mono">/ads.txt</span>. Auto Ads remain strictly disabled until you mark status as Approved and visitors grant advertising cookie consent. No fake ads are ever displayed.
                        </p>
                      </div>
                      <span
                        className={`shrink-0 border px-2.5 py-1 text-xs font-semibold ${
                          settings.adsenseApprovalStatus === 'approved'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : settings.adsenseApprovalStatus === 'pending_review'
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-300 bg-slate-100 text-slate-700'
                        }`}
                      >
                        {settings.adsenseApprovalStatus === 'approved'
                          ? 'Approved'
                          : settings.adsenseApprovalStatus === 'pending_review'
                            ? 'Pending Review'
                            : 'Not Applied Yet'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor="cfg-adsense-id"
                          className="mb-1 block text-xs font-semibold text-slate-800"
                        >
                          AdSense Publisher ID
                        </label>
                        <input
                          id="cfg-adsense-id"
                          type="text"
                          value={settings.adsensePublisherId || ''}
                          onChange={(e) =>
                            setSettings({ ...settings, adsensePublisherId: e.target.value.trim() })
                          }
                          placeholder="ca-pub-1234567890123456"
                          className="h-10 w-full border border-slate-300 px-3 font-mono text-sm focus:border-navy-900 focus:outline-none"
                        />
                        {settings.adsensePublisherId &&
                          !isValidAdsensePublisherId(settings.adsensePublisherId) && (
                            <p className="mt-1 text-xs text-red-700">
                              Format must match <span className="font-mono">ca-pub-</span> followed by 10–20 digits.
                            </p>
                          )}
                      </div>

                      <div>
                        <label
                          htmlFor="cfg-adsense-status"
                          className="mb-1 block text-xs font-semibold text-slate-800"
                        >
                          Approval Status
                        </label>
                        <select
                          id="cfg-adsense-status"
                          value={settings.adsenseApprovalStatus || 'not_applied'}
                          onChange={(e) => {
                            const nextStatus = e.target.value as AdsenseApprovalStatus;
                            setSettings({
                              ...settings,
                              adsenseApprovalStatus: nextStatus,
                              adsenseAutoAdsEnabled:
                                nextStatus === 'approved' ? Boolean(settings.adsenseAutoAdsEnabled) : false,
                            });
                          }}
                          className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                        >
                          <option value="not_applied">Not Applied Yet</option>
                          <option value="pending_review">Pending Google Review</option>
                          <option value="approved">Approved by Google</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3 border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          disabled={
                            settings.adsenseApprovalStatus !== 'approved' ||
                            !isValidAdsensePublisherId(settings.adsensePublisherId)
                          }
                          checked={Boolean(settings.adsenseAutoAdsEnabled)}
                          onChange={(e) =>
                            setSettings({ ...settings, adsenseAutoAdsEnabled: e.target.checked })
                          }
                          className="mt-0.5 h-4 w-4 accent-navy-900 disabled:opacity-50"
                        />
                        <span>
                          <strong className="text-navy-900">Enable Google AdSense Auto Ads Script</strong>{' '}
                          (only available after approval with a valid Publisher ID; loads strictly after visitor cookie consent).
                        </span>
                      </label>
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        <strong>Safe Placement Policy:</strong> Ads are never placed inside headers, mobile drawers, navigation menus, or next to download/apply/consultation buttons.
                      </p>
                      <div className="border-t border-slate-200 pt-3">
                        <p className="font-semibold text-navy-900">
                          Generated <span className="font-mono">/ads.txt</span> output:
                        </p>
                        <pre className="mt-1 max-w-full overflow-x-auto whitespace-pre-wrap break-all border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-800">
                          {buildAdsTxtContent(settings.adsensePublisherId).trim()}
                        </pre>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={
                        savingSettings ||
                        (Boolean(settings.adsensePublisherId) &&
                          !isValidAdsensePublisherId(settings.adsensePublisherId))
                      }
                      className="min-h-[42px] bg-navy-900 px-6 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                    >
                      {savingSettings ? 'Saving...' : 'Save AdSense Settings'}
                    </button>
                  </form>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <form onSubmit={handleAddAd} className="min-w-0 space-y-4 border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
                      <h2 className="font-serif text-xl font-bold text-navy-900">Add Direct Sponsored Slot</h2>
                      <p className="text-xs text-slate-600">
                        Optional direct sponsor banners (only render when real sponsor image/link is active; clearly labeled Sponsored).
                      </p>
                    <input
                      required
                      maxLength={120}
                      placeholder="Slot label"
                      value={newAd.label}
                      onChange={(e) => setNewAd({ ...newAd, label: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-sm"
                    />
                    <select
                      value={newAd.placement}
                      onChange={(e) => setNewAd({ ...newAd, placement: e.target.value as AdPlacement })}
                      className="h-10 w-full border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="homepage_banner">Homepage Banner</option>
                      <option value="sidebar_slot">Sidebar Slot</option>
                      <option value="article_inline">Article Inline</option>
                    </select>
                    <input
                      placeholder="Sponsor name"
                      value={newAd.sponsorName}
                      onChange={(e) => setNewAd({ ...newAd, sponsorName: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-sm"
                    />
                    <input
                      placeholder="Target URL (https://...)"
                      value={newAd.targetUrl}
                      onChange={(e) => setNewAd({ ...newAd, targetUrl: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-sm"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-2 border border-navy-900 px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-50">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {adUploading ? 'Uploading...' : 'Upload Ad Creative'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleAdImageUpload}
                        className="sr-only"
                      />
                    </label>
                    {newAd.imageUrl && (
                      <p className="truncate font-mono text-[11px] text-slate-600">{newAd.imageUrl}</p>
                    )}
                    <button
                      type="submit"
                      className="min-h-[40px] w-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      Save Ad Slot
                    </button>
                  </form>

                  <div className="min-w-0 divide-y divide-slate-200 border border-slate-200 bg-white lg:col-span-7">
                    {ads.map((ad) => (
                      <div key={ad.id} className="flex items-start justify-between gap-4 p-5">
                        <div>
                          <p className="text-xs font-semibold text-gold-700">
                            {ad.placement.replace('_', ' ')} · {ad.active ? 'Active' : 'Paused'}
                          </p>
                          <h3 className="mt-1 font-serif text-lg font-bold text-navy-900">{ad.label}</h3>
                          {ad.sponsorName && <p className="text-xs text-slate-600">Sponsor: {ad.sponsorName}</p>}
                        </div>
                        <div className="flex shrink-0 flex-col gap-1 text-right text-xs">
                          <button
                            type="button"
                            onClick={() => handleToggleAd(ad)}
                            className="font-semibold text-navy-900 hover:underline"
                          >
                            {ad.active ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteAd(ad.id);
                              await refreshAll();
                              await onContentChanged();
                            }}
                            className="text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                    {ads.length === 0 && (
                      <p className="p-8 text-center text-sm text-slate-500">No direct sponsored placements configured yet.</p>
                    )}
                  </div>
                  </div>
                </div>
              )}

              {websiteTab === 'contact' && (
                <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-5 border border-slate-200 bg-white p-6">
                  <h2 className="font-serif text-xl font-bold text-navy-900">Contact &amp; WhatsApp Details</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="cfg-name" className="mb-1 block text-xs font-semibold text-slate-800">
                        Site Name
                      </label>
                      <input
                        id="cfg-name"
                        required
                        value={settings.siteName}
                        onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cfg-email" className="mb-1 block text-xs font-semibold text-slate-800">
                        Contact Email
                      </label>
                      <input
                        id="cfg-email"
                        required
                        type="email"
                        value={settings.contactEmail}
                        onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cfg-wa" className="mb-1 block text-xs font-semibold text-slate-800">
                        WhatsApp Number
                      </label>
                      <input
                        id="cfg-wa"
                        required
                        value={settings.whatsappNumber}
                        onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="cfg-hours" className="mb-1 block text-xs font-semibold text-slate-800">
                        Office Hours
                      </label>
                      <input
                        id="cfg-hours"
                        value={settings.officeHours}
                        onChange={(e) => setSettings({ ...settings, officeHours: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cfg-loc" className="mb-1 block text-xs font-semibold text-slate-800">
                      Office Locations
                    </label>
                    <input
                      id="cfg-loc"
                      value={settings.officeLocations}
                      onChange={(e) => setSettings({ ...settings, officeLocations: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-wamsg" className="mb-1 block text-xs font-semibold text-slate-800">
                      Default WhatsApp Greeting Message
                    </label>
                    <textarea
                      id="cfg-wamsg"
                      rows={2}
                      value={settings.whatsappDefaultMessage}
                      onChange={(e) => setSettings({ ...settings, whatsappDefaultMessage: e.target.value })}
                      className="w-full border border-slate-300 p-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-news" className="mb-1 block text-xs font-semibold text-slate-800">
                      Newsletter Headline
                    </label>
                    <input
                      id="cfg-news"
                      value={settings.newsletterHeadline}
                      onChange={(e) => setSettings({ ...settings, newsletterHeadline: e.target.value })}
                      className="h-10 w-full border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="min-h-[42px] bg-navy-900 px-6 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                  >
                    {savingSettings ? 'Saving...' : 'Save Website Settings'}
                  </button>
                </form>
              )}

              {websiteTab === 'founder' && (
                <form
                  onSubmit={handleSaveFounder}
                  className="max-w-3xl space-y-5 border border-slate-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h2 className="font-serif text-xl font-bold text-navy-900">Founder Profile Page</h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Manage the public profile shown at <span className="font-mono">/founder</span> and the homepage
                        teaser. Leave biography or photograph blank until you have verified details ready.
                      </p>
                    </div>
                    <a
                      href="/founder"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate({ page: 'founder' });
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-navy-900"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View Public Page
                    </a>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="fnd-name" className="mb-1 block text-xs font-semibold text-slate-800">
                        Full Name *
                      </label>
                      <input
                        id="fnd-name"
                        required
                        maxLength={120}
                        value={founderForm.fullName}
                        onChange={(e) => setFounderForm({ ...founderForm, fullName: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="fnd-title" className="mb-1 block text-xs font-semibold text-slate-800">
                        Title / Role *
                      </label>
                      <input
                        id="fnd-title"
                        required
                        maxLength={140}
                        value={founderForm.title}
                        onChange={(e) => setFounderForm({ ...founderForm, title: e.target.value })}
                        className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-800">Founder Photograph (optional)</p>
                    <div className="flex flex-wrap items-center gap-4">
                      {founderForm.photoUrl ? (
                        <img
                          src={founderForm.photoUrl}
                          alt={founderForm.photoAlt || founderForm.fullName}
                          referrerPolicy="no-referrer"
                          className="h-20 w-20 border border-slate-200 object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center border border-dashed border-slate-300 bg-white text-[11px] text-slate-500">
                          No photo
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          {founderUploading ? 'Uploading...' : 'Upload Portrait'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleFounderPhotoUpload}
                            className="sr-only"
                          />
                        </label>
                        {founderForm.photoUrl && (
                          <button
                            type="button"
                            onClick={() => setFounderForm({ ...founderForm, photoUrl: '' })}
                            className="border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="url"
                      placeholder="Or paste an image URL (https://...)"
                      value={founderForm.photoUrl}
                      onChange={(e) => setFounderForm({ ...founderForm, photoUrl: e.target.value })}
                      className="mt-2 h-10 w-full border border-slate-300 bg-white px-3 text-xs focus:border-navy-900 focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={180}
                      placeholder="Image alt text (e.g., Obasa Toheeb O., Founder and Director of Edutech Consult)"
                      value={founderForm.photoAlt || ''}
                      onChange={(e) => setFounderForm({ ...founderForm, photoAlt: e.target.value })}
                      className="h-10 w-full border border-slate-300 bg-white px-3 text-xs focus:border-navy-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="fnd-bio" className="mb-1 block text-xs font-semibold text-slate-800">
                      Biography (blank paragraphs separate blocks)
                    </label>
                    <textarea
                      id="fnd-bio"
                      rows={5}
                      maxLength={5000}
                      placeholder="Add verified biography details when ready. Leave blank to display an honest awaiting-publication notice."
                      value={founderForm.biography}
                      onChange={(e) => setFounderForm({ ...founderForm, biography: e.target.value })}
                      className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="fnd-mission" className="mb-1 block text-xs font-semibold text-slate-800">
                        Mission Statement
                      </label>
                      <textarea
                        id="fnd-mission"
                        rows={3}
                        maxLength={1000}
                        value={founderForm.mission}
                        onChange={(e) => setFounderForm({ ...founderForm, mission: e.target.value })}
                        className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="fnd-vision" className="mb-1 block text-xs font-semibold text-slate-800">
                        Vision Statement
                      </label>
                      <textarea
                        id="fnd-vision"
                        rows={3}
                        maxLength={1000}
                        value={founderForm.vision}
                        onChange={(e) => setFounderForm({ ...founderForm, vision: e.target.value })}
                        className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 border border-slate-200 bg-slate-50 p-4">
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-navy-900">
                      <input
                        type="checkbox"
                        checked={Boolean(founderForm.showPublicContact)}
                        onChange={(e) =>
                          setFounderForm({ ...founderForm, showPublicContact: e.target.checked })
                        }
                        className="h-4 w-4 accent-navy-900"
                      />
                      Display optional public contact &amp; social links on /founder
                    </label>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="email"
                        placeholder="Public email (optional)"
                        value={founderForm.publicEmail || ''}
                        onChange={(e) => setFounderForm({ ...founderForm, publicEmail: e.target.value })}
                        className="h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Public phone (optional)"
                        value={founderForm.publicPhone || ''}
                        onChange={(e) => setFounderForm({ ...founderForm, publicPhone: e.target.value })}
                        className="h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                      />
                      <input
                        type="url"
                        placeholder="LinkedIn URL (optional)"
                        value={founderForm.linkedinUrl || ''}
                        onChange={(e) => setFounderForm({ ...founderForm, linkedinUrl: e.target.value })}
                        className="h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                      />
                      <input
                        type="url"
                        placeholder="X / Twitter URL (optional)"
                        value={founderForm.twitterUrl || ''}
                        onChange={(e) => setFounderForm({ ...founderForm, twitterUrl: e.target.value })}
                        className="h-10 w-full border border-slate-300 bg-white px-3 text-xs"
                      />
                      <input
                        type="url"
                        placeholder="Personal website URL (optional)"
                        value={founderForm.websiteUrl || ''}
                        onChange={(e) => setFounderForm({ ...founderForm, websiteUrl: e.target.value })}
                        className="h-10 w-full border border-slate-300 bg-white px-3 text-xs sm:col-span-2"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingFounder || founderUploading}
                    className="min-h-[42px] bg-brand-green px-6 py-2 text-sm font-semibold text-white hover:bg-brand-green-dark disabled:opacity-60"
                  >
                    {savingFounder ? 'Saving...' : 'Save Founder Profile'}
                  </button>
                </form>
              )}
            </div>
          )}

          {!loading && section.view === 'newsletter' && (
            <div className="space-y-5">
              <div className="border border-slate-200 bg-white p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-navy-900">Email Service Status</h2>
                    <p className="mt-1 text-xs text-slate-600">
                      {brevoConfigured === null
                        ? 'Checking server email configuration...'
                        : brevoConfigured
                          ? 'Brevo API credentials are configured on the server. New signups sync automatically.'
                          : 'Brevo API key is not configured yet. Signups are still stored securely in Firestore without duplicates; add BREVO_API_KEY and BREVO_LIST_ID in server Secrets to enable live dispatch.'}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-navy-900">
                    {brevoConfigured ? 'Brevo Connected' : 'Firestore Only'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-80">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={subscriberSearch}
                    onChange={(e) => setSubscriberSearch(e.target.value)}
                    placeholder="Search subscriber email..."
                    aria-label="Search newsletter subscribers"
                    className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <select
                  value={subscriberStatusFilter}
                  onChange={(e) => setSubscriberStatusFilter(e.target.value as 'All' | NewsletterStatus)}
                  aria-label="Filter subscribers by status"
                  className="h-10 border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="subscribed">Subscribed</option>
                  <option value="unsubscribed">Unsubscribed</option>
                </select>
              </div>

              <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Consent</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Brevo Sync</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubscribers.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-navy-900">{sub.email}</td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-600">{sub.source}</td>
                        <td className="px-4 py-3 text-xs text-slate-700">{sub.consent ? 'Confirmed' : 'Pending'}</td>
                        <td className="px-4 py-3 text-xs font-semibold capitalize text-navy-900">{sub.status}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{sub.brevoSynced ? 'Synced' : 'Pending'}</td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                          {sub.createdAtIso ? formatEditorialDate(sub.createdAtIso.slice(0, 10)) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-xs">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => handleToggleSubscriberStatus(sub)}
                              className="font-semibold text-navy-900 hover:underline"
                            >
                              {sub.status === 'subscribed' ? 'Unsubscribe' : 'Reactivate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(sub.id)}
                              className="text-red-700 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredSubscribers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                          No newsletter subscribers match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {editorOpen && (
        <ArticleEditorModal
          initialArticle={editingArticle}
          defaultCategory={section.view === 'category' ? section.category : 'Admission Updates'}
          reviewerEmail={user?.email || ''}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveArticle}
        />
      )}
    </div>
  );
}
