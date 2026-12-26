import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase/config';
import {
  AdmissionInstitutionType,
  AdmissionRequest,
  AdmissionRequestStatus,
  AdmissionServiceType,
  AdmissionUpdateCategory,
  AdPlacement,
  Advertisement,
  Announcement,
  Article,
  ArticleCategory,
  ArticleStatus,
  CONSULTATION_PACKAGES,
  CourseAwardType,
  DirectoryInstitution,
  DirectoryInstitutionType,
  EnquirySource,
  EnquiryStatus,
  ExamAnnouncementType,
  ExamBoardOption,
  ExamVerificationStatus,
  FounderProfile,
  InstitutionAdmissionUpdate,
  InstitutionCourse,
  NewsletterSource,
  NewsletterStatus,
  NewsletterSubscriber,
  OLevelExamType,
  PaidService,
  PaymentRecord,
  PaymentStatus,
  RecordPublicationStatus,
  Scholarship,
  ScholarshipCategory,
  ScholarshipFundingType,
  ScholarshipStatus,
  ScholarshipStudyLevel,
  CorrectionHistoryEntry,
  EDITORIAL_VERIFICATION_STATUSES,
  EditorialAuditAction,
  EditorialAuditLog,
  EditorialVerificationStatus,
  SiteSettings,
  StudentEnquiry,
  VerificationStatus,
} from '../types/content';

export interface ArticleWritePayload {
  title: string;
  slug: string;
  excerpt: string;
  category: ArticleCategory;
  author: string;
  authorRole?: string;
  publishedAt: string;
  seoTitle?: string;
  metaDescription?: string;
  tags?: string[];
  readTimeMinutes: number;
  status: ArticleStatus;
  featured: boolean;
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  institution?: string;
  deadline?: string;
  bodyContent: string;
  officialUrl?: string;
  officialLabel?: string;
  examBoard?: ExamBoardOption | '';
  announcementType?: ExamAnnouncementType | '';
  verificationStatus?: ExamVerificationStatus | '';
  expired?: boolean;
  editorialStatus?: EditorialVerificationStatus;
  originalSourceName?: string;
  lastVerifiedDate?: string;
  nextReviewDate?: string;
  reviewerIdentity?: string;
  reviewerNotes?: string;
  correctionHistory?: CorrectionHistoryEntry[];
}

export interface EnquiryWritePayload {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  targetInstitution?: string;
  message: string;
  source: EnquirySource;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'Edutech Consult',
  contactEmail: 'advisory@edutechconsult.ng',
  whatsappNumber: '+234 800 123 4567',
  whatsappDefaultMessage: 'Hello Edutech Consult, I would like admission guidance.',
  officeHours: 'Mon–Sat, 8:30am – 6:00pm WAT',
  officeLocations: 'Online Student Advisory Desk (Nigeria)',
  featuredArticleIds: [],
  newsletterHeadline: 'Receive Nigerian admission & scholarship alerts',
  adsensePublisherId: '',
  adsenseApprovalStatus: 'not_applied',
  adsenseAutoAdsEnabled: false,
};

export const DEFAULT_FOUNDER_PROFILE: FounderProfile = {
  fullName: 'Obasa Toheeb O.',
  title: 'Founder and Director, Edutech Consult',
  photoUrl: '',
  photoAlt: 'Obasa Toheeb O., Founder and Director of Edutech Consult',
  biography: '',
  mission: 'Helping students access reliable educational information and opportunities.',
  vision: 'Making educational guidance and opportunities more accessible to students.',
  showPublicContact: false,
  publicEmail: '',
  publicPhone: '',
  linkedinUrl: '',
  twitterUrl: '',
  websiteUrl: '',
};

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (cleaned || `article-${Date.now()}`).slice(0, 150);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toSafeUrl(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (val.startsWith('https://') || val.startsWith('http://') || /^\/[a-zA-Z0-9_\-/.]+$/.test(val)) {
    return val.slice(0, 1000);
  }
  return '';
}

function bodyTextToSections(bodyContent: string) {
  const blocks = bodyContent
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return [{ heading: 'Overview', paragraphs: [''] }];
  }

  const sections: { heading: string; paragraphs: string[] }[] = [];
  let current = { heading: 'Overview', paragraphs: [] as string[] };

  for (const block of blocks) {
    if (block.startsWith('## ')) {
      if (current.paragraphs.length > 0) {
        sections.push(current);
      }
      current = { heading: block.replace(/^##\s+/, '').trim(), paragraphs: [] };
    } else {
      current.paragraphs.push(block);
    }
  }
  if (current.paragraphs.length > 0 || sections.length === 0) {
    sections.push(current);
  }
  return sections;
}

function docToArticle(id: string, data: Record<string, unknown>): Article {
  const bodyContent = typeof data.bodyContent === 'string' ? data.bodyContent : '';
  const officialUrl = typeof data.officialUrl === 'string' ? data.officialUrl : '';
  const officialLabel = typeof data.officialLabel === 'string' ? data.officialLabel : '';
  const institution = typeof data.institution === 'string' && data.institution ? data.institution : undefined;
  const deadline = typeof data.deadline === 'string' && data.deadline ? data.deadline : undefined;
  const publishedAt = typeof data.publishedAt === 'string' ? data.publishedAt : new Date().toISOString().slice(0, 10);
  const category = (data.category as ArticleCategory) || 'Admission Updates';
  const readTimeMinutes = typeof data.readTimeMinutes === 'number' ? data.readTimeMinutes : 4;
  const updatedAtTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString().slice(0, 10) : undefined;

  return {
    id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled Article',
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    category,
    author: typeof data.author === 'string' ? data.author : 'Edutech Editorial Desk',
    authorRole: typeof data.authorRole === 'string' ? data.authorRole : 'Education Editor',
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : undefined,
    publishedAt,
    updatedAt: updatedAtTs,
    seoTitle: typeof data.seoTitle === 'string' ? data.seoTitle : '',
    metaDescription: typeof data.metaDescription === 'string' ? data.metaDescription : '',
    tags: Array.isArray(data.tags) ? data.tags.filter((t): t is string => typeof t === 'string') : [],
    readTimeMinutes,
    status: (data.status as ArticleStatus) || 'Draft',
    featured: Boolean(data.featured),
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    imageAlt: typeof data.imageAlt === 'string' && data.imageAlt ? data.imageAlt : undefined,
    imageCaption: typeof data.imageCaption === 'string' && data.imageCaption ? data.imageCaption : undefined,
    institution,
    deadline,
    bodyContent,
    keyFacts: [
      { label: 'Category', value: category },
      ...(institution ? [{ label: 'Institution', value: institution }] : []),
      ...(deadline ? [{ label: 'Deadline', value: deadline }] : []),
      { label: 'Published', value: publishedAt },
      { label: 'Read Time', value: `${readTimeMinutes} min` },
    ],
    sections: bodyTextToSections(bodyContent),
    officialReference: officialUrl
      ? { label: officialLabel || 'Official Portal', url: officialUrl }
      : undefined,
    examBoard:
      typeof data.examBoard === 'string' && data.examBoard
        ? (data.examBoard as ExamBoardOption)
        : undefined,
    announcementType:
      typeof data.announcementType === 'string' && data.announcementType
        ? (data.announcementType as ExamAnnouncementType)
        : undefined,
    verificationStatus:
      typeof data.verificationStatus === 'string' && data.verificationStatus
        ? (data.verificationStatus as ExamVerificationStatus)
        : undefined,
    expired: Boolean(data.expired),
    editorialStatus:
      typeof data.editorialStatus === 'string' &&
      (EDITORIAL_VERIFICATION_STATUSES as readonly string[]).includes(data.editorialStatus)
        ? (data.editorialStatus as EditorialVerificationStatus)
        : undefined,
    originalSourceName:
      typeof data.originalSourceName === 'string' && data.originalSourceName
        ? data.originalSourceName
        : undefined,
    lastVerifiedDate:
      typeof data.lastVerifiedDate === 'string' && data.lastVerifiedDate
        ? data.lastVerifiedDate
        : undefined,
    nextReviewDate:
      typeof data.nextReviewDate === 'string' && data.nextReviewDate
        ? data.nextReviewDate
        : undefined,
    reviewerIdentity:
      typeof data.reviewerIdentity === 'string' && data.reviewerIdentity
        ? data.reviewerIdentity
        : undefined,
    reviewerNotes:
      typeof data.reviewerNotes === 'string' && data.reviewerNotes
        ? data.reviewerNotes
        : undefined,
    correctionHistory: Array.isArray(data.correctionHistory)
      ? data.correctionHistory
          .filter(
            (entry): entry is CorrectionHistoryEntry =>
              Boolean(entry) &&
              typeof entry === 'object' &&
              typeof (entry as CorrectionHistoryEntry).date === 'string' &&
              typeof (entry as CorrectionHistoryEntry).note === 'string'
          )
          .slice(-20)
      : [],
  };
}

function sanitizeCorrectionHistory(entries?: CorrectionHistoryEntry[]): CorrectionHistoryEntry[] {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && typeof entry.note === 'string' && entry.note.trim().length > 0)
    .slice(-20)
    .map((entry) => {
      const clean: CorrectionHistoryEntry = {
        date: (entry.date || new Date().toISOString().slice(0, 10)).slice(0, 32),
        reviewer: (entry.reviewer || 'Editorial Desk').trim().slice(0, 120),
        note: entry.note.trim().slice(0, 500),
      };
      if (entry.previousStatus) clean.previousStatus = entry.previousStatus.slice(0, 40);
      if (entry.nextStatus) clean.nextStatus = entry.nextStatus.slice(0, 40);
      return clean;
    });
}

function buildArticleDocumentData(payload: ArticleWritePayload, authorUid: string, isCreate: boolean) {
  const cleanTags = (payload.tags || [])
    .map((t) => t.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 10);

  const validEditorialStatus: EditorialVerificationStatus | '' =
    payload.editorialStatus &&
    (EDITORIAL_VERIFICATION_STATUSES as readonly string[]).includes(payload.editorialStatus)
      ? payload.editorialStatus
      : '';

  const base: Record<string, unknown> = {
    slug: sanitizeSlug(payload.slug || payload.title),
    title: payload.title.trim().slice(0, 180),
    excerpt: payload.excerpt.trim().slice(0, 500),
    category: payload.category,
    author: (payload.author || 'Edutech Editorial Desk').trim().slice(0, 100),
    authorRole: (payload.authorRole || 'Education Editor').trim().slice(0, 100),
    publishedAt: (payload.publishedAt || new Date().toISOString().slice(0, 10)).slice(0, 32),
    seoTitle: (payload.seoTitle || '').trim().slice(0, 120),
    metaDescription: (payload.metaDescription || '').trim().slice(0, 260),
    tags: cleanTags,
    readTimeMinutes: Math.min(120, Math.max(1, Math.round(Number(payload.readTimeMinutes) || 4))),
    status: payload.status,
    featured: Boolean(payload.featured),
    imageUrl: toSafeUrl(payload.imageUrl),
    imageAlt: (payload.imageAlt || '').trim().slice(0, 240),
    imageCaption: (payload.imageCaption || '').trim().slice(0, 280),
    institution: (payload.institution || '').trim().slice(0, 140),
    deadline: (payload.deadline || '').trim().slice(0, 120),
    bodyContent: (payload.bodyContent || '').slice(0, 40000),
    officialUrl: toSafeUrl(payload.officialUrl).slice(0, 500),
    officialLabel: (payload.officialLabel || '').trim().slice(0, 120),
    examBoard: payload.examBoard || '',
    announcementType: payload.announcementType || '',
    verificationStatus: payload.verificationStatus || '',
    expired: Boolean(payload.expired),
    editorialStatus: validEditorialStatus || (payload.status === 'Published' ? 'Published' : 'Unverified'),
    originalSourceName: (payload.originalSourceName || '').trim().slice(0, 180),
    lastVerifiedDate: (payload.lastVerifiedDate || '').trim().slice(0, 32),
    nextReviewDate: (payload.nextReviewDate || '').trim().slice(0, 32),
    reviewerIdentity: (payload.reviewerIdentity || '').trim().slice(0, 120),
    reviewerNotes: (payload.reviewerNotes || '').trim().slice(0, 3000),
    correctionHistory: sanitizeCorrectionHistory(payload.correctionHistory),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    base.authorUid = authorUid;
    base.createdAt = serverTimestamp();
  }
  return base;
}

/* ---------- Public Queries ---------- */
export async function listPublishedArticles(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), where('status', '==', 'Published'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToArticle(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribePublishedArticles(
  onData: (articles: Article[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'articles';
  const q = query(collection(db, path), where('status', '==', 'Published'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => docToArticle(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function ensureUniqueSlug(rawSlug: string, excludeId?: string): Promise<string> {
  const base = sanitizeSlug(rawSlug);
  const path = 'articles';
  let candidate = base;
  let counter = 2;

  while (counter <= 20) {
    const q = query(collection(db, path), where('slug', '==', candidate), limit(2));
    const snap = await getDocs(q);
    const conflict = snap.docs.find((d) => d.id !== excludeId);
    if (!conflict) return candidate;
    candidate = `${base.slice(0, 140)}-${counter}`;
    counter += 1;
  }
  return `${base.slice(0, 130)}-${Date.now().toString().slice(-5)}`;
}

export async function getArticleBySlugAdmin(slug: string): Promise<Article | null> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), where('slug', '==', slug), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return docToArticle(d.id, d.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listActiveAnnouncements(): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(10));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          body: String(data.body || ''),
          linkUrl: typeof data.linkUrl === 'string' ? data.linkUrl : '',
          linkLabel: typeof data.linkLabel === 'string' ? data.linkLabel : '',
          active: Boolean(data.active),
          priority: Number(data.priority || 1),
        };
      })
      .sort((a, b) => a.priority - b.priority);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listActiveAds(): Promise<Advertisement[]> {
  const path = 'ads';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        label: String(data.label || ''),
        placement: (data.placement as AdPlacement) || 'homepage_banner',
        sponsorName: typeof data.sponsorName === 'string' ? data.sponsorName : '',
        imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
        targetUrl: typeof data.targetUrl === 'string' ? data.targetUrl : '',
        active: Boolean(data.active),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const path = 'site_settings/main';
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'main'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    const data = snap.data();
    return {
      siteName: String(data.siteName || DEFAULT_SITE_SETTINGS.siteName),
      contactEmail: String(data.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail),
      whatsappNumber: String(data.whatsappNumber || DEFAULT_SITE_SETTINGS.whatsappNumber),
      whatsappDefaultMessage: String(
        data.whatsappDefaultMessage || DEFAULT_SITE_SETTINGS.whatsappDefaultMessage
      ),
      officeHours: String(data.officeHours || DEFAULT_SITE_SETTINGS.officeHours),
      officeLocations: String(data.officeLocations || DEFAULT_SITE_SETTINGS.officeLocations),
      featuredArticleIds: Array.isArray(data.featuredArticleIds)
        ? data.featuredArticleIds.filter((i): i is string => typeof i === 'string').slice(0, 6)
        : [],
      newsletterHeadline: String(
        data.newsletterHeadline || DEFAULT_SITE_SETTINGS.newsletterHeadline
      ),
      adsensePublisherId:
        typeof data.adsensePublisherId === 'string' ? data.adsensePublisherId.trim() : '',
      adsenseApprovalStatus:
        data.adsenseApprovalStatus === 'pending_review' || data.adsenseApprovalStatus === 'approved'
          ? data.adsenseApprovalStatus
          : 'not_applied',
      adsenseAutoAdsEnabled: Boolean(data.adsenseAutoAdsEnabled),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/* ---------- Public Enquiry Submission ---------- */
export async function submitEnquiry(payload: EnquiryWritePayload): Promise<string> {
  const id = makeDocId('enq');
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 160),
      phone: (payload.phone || '').trim().slice(0, 40),
      subject: payload.subject.trim().slice(0, 160),
      targetInstitution: (payload.targetInstitution || '').trim().slice(0, 160),
      message: payload.message.trim().slice(0, 4000),
      source: payload.source,
      status: 'New',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

/* ---------- Admin Queries & Mutations ---------- */
export async function listAllArticlesAdmin(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToArticle(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createArticle(payload: ArticleWritePayload, authorUid: string): Promise<string> {
  const id = makeDocId('art');
  const path = `articles/${id}`;
  try {
    const uniqueSlug = await ensureUniqueSlug(payload.slug || payload.title);
    await setDoc(
      doc(db, 'articles', id),
      buildArticleDocumentData({ ...payload, slug: uniqueSlug }, authorUid, true)
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateArticle(
  id: string,
  payload: ArticleWritePayload,
  authorUid: string
): Promise<void> {
  const path = `articles/${id}`;
  try {
    const uniqueSlug = await ensureUniqueSlug(payload.slug || payload.title, id);
    await updateDoc(
      doc(db, 'articles', id),
      buildArticleDocumentData({ ...payload, slug: uniqueSlug }, authorUid, false)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteArticle(id: string): Promise<void> {
  const path = `articles/${id}`;
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listEnquiries(): Promise<StudentEnquiry[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const createdAtIso =
          data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
        return {
          id: d.id,
          name: String(data.name || ''),
          email: String(data.email || ''),
          phone: typeof data.phone === 'string' ? data.phone : '',
          subject: String(data.subject || ''),
          targetInstitution: typeof data.targetInstitution === 'string' ? data.targetInstitution : '',
          message: String(data.message || ''),
          source: (data.source as EnquirySource) || 'contact',
          status: (data.status as EnquiryStatus) || 'New',
          adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : '',
          createdAtIso,
        };
      })
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateEnquiry(id: string, status: EnquiryStatus, adminNotes: string): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status,
      adminNotes: adminNotes.slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteEnquiry(id: string): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listAllAnnouncementsAdmin(): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          body: String(data.body || ''),
          linkUrl: typeof data.linkUrl === 'string' ? data.linkUrl : '',
          linkLabel: typeof data.linkLabel === 'string' ? data.linkLabel : '',
          active: Boolean(data.active),
          priority: Number(data.priority || 1),
        };
      })
      .sort((a, b) => a.priority - b.priority);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveAnnouncement(item: Omit<Announcement, 'id'> & { id?: string }): Promise<string> {
  const id = item.id || makeDocId('ann');
  const path = `announcements/${id}`;
  const isNew = !item.id;
  try {
    const data: Record<string, unknown> = {
      title: item.title.trim().slice(0, 140),
      body: item.body.trim().slice(0, 400),
      linkUrl: toSafeUrl(item.linkUrl).slice(0, 500),
      linkLabel: (item.linkLabel || '').trim().slice(0, 80),
      active: Boolean(item.active),
      priority: Math.min(100, Math.max(1, Math.round(Number(item.priority) || 1))),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'announcements', id), data);
    } else {
      await updateDoc(doc(db, 'announcements', id), data);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listAllAdsAdmin(): Promise<Advertisement[]> {
  const path = 'ads';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        label: String(data.label || ''),
        placement: (data.placement as AdPlacement) || 'homepage_banner',
        sponsorName: typeof data.sponsorName === 'string' ? data.sponsorName : '',
        imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
        targetUrl: typeof data.targetUrl === 'string' ? data.targetUrl : '',
        active: Boolean(data.active),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveAd(item: Omit<Advertisement, 'id'> & { id?: string }): Promise<string> {
  const id = item.id || makeDocId('ad');
  const path = `ads/${id}`;
  const isNew = !item.id;
  try {
    const data: Record<string, unknown> = {
      label: item.label.trim().slice(0, 120),
      placement: item.placement,
      sponsorName: (item.sponsorName || '').trim().slice(0, 120),
      imageUrl: toSafeUrl(item.imageUrl),
      targetUrl: toSafeUrl(item.targetUrl).slice(0, 500),
      active: Boolean(item.active),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'ads', id), data);
    } else {
      await updateDoc(doc(db, 'ads', id), data);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteAd(id: string): Promise<void> {
  const path = `ads/${id}`;
  try {
    await deleteDoc(doc(db, 'ads', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'site_settings/main';
  try {
    await setDoc(doc(db, 'site_settings', 'main'), {
      siteName: settings.siteName.trim().slice(0, 100),
      contactEmail: settings.contactEmail.trim().slice(0, 160),
      whatsappNumber: settings.whatsappNumber.trim().slice(0, 40),
      whatsappDefaultMessage: (settings.whatsappDefaultMessage || '').trim().slice(0, 300),
      officeHours: (settings.officeHours || '').trim().slice(0, 140),
      officeLocations: (settings.officeLocations || '').trim().slice(0, 240),
      featuredArticleIds: settings.featuredArticleIds.slice(0, 6),
      newsletterHeadline: (settings.newsletterHeadline || '').trim().slice(0, 160),
      adsensePublisherId: /^ca-pub-\d{10,20}$/.test((settings.adsensePublisherId || '').trim())
        ? (settings.adsensePublisherId || '').trim()
        : '',
      adsenseApprovalStatus:
        settings.adsenseApprovalStatus === 'pending_review' ||
        settings.adsenseApprovalStatus === 'approved'
          ? settings.adsenseApprovalStatus
          : 'not_applied',
      adsenseAutoAdsEnabled:
        settings.adsenseApprovalStatus === 'approved' && Boolean(settings.adsenseAutoAdsEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getFounderProfile(): Promise<FounderProfile> {
  const path = 'founder_profile/main';
  try {
    const snap = await getDoc(doc(db, 'founder_profile', 'main'));
    if (!snap.exists()) return DEFAULT_FOUNDER_PROFILE;
    const data = snap.data();
    const updatedAtIso =
      data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
    return {
      fullName: String(data.fullName || DEFAULT_FOUNDER_PROFILE.fullName),
      title: String(data.title || DEFAULT_FOUNDER_PROFILE.title),
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
      photoAlt:
        typeof data.photoAlt === 'string' && data.photoAlt.trim()
          ? data.photoAlt.trim()
          : `${String(data.fullName || DEFAULT_FOUNDER_PROFILE.fullName)}, ${String(data.title || DEFAULT_FOUNDER_PROFILE.title)}`,
      biography: typeof data.biography === 'string' ? data.biography : '',
      mission:
        typeof data.mission === 'string' && data.mission.trim()
          ? data.mission
          : DEFAULT_FOUNDER_PROFILE.mission,
      vision:
        typeof data.vision === 'string' && data.vision.trim()
          ? data.vision
          : DEFAULT_FOUNDER_PROFILE.vision,
      showPublicContact: Boolean(data.showPublicContact),
      publicEmail: typeof data.publicEmail === 'string' ? data.publicEmail : '',
      publicPhone: typeof data.publicPhone === 'string' ? data.publicPhone : '',
      linkedinUrl: typeof data.linkedinUrl === 'string' ? data.linkedinUrl : '',
      twitterUrl: typeof data.twitterUrl === 'string' ? data.twitterUrl : '',
      websiteUrl: typeof data.websiteUrl === 'string' ? data.websiteUrl : '',
      updatedAtIso,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveFounderProfile(profile: FounderProfile): Promise<void> {
  const path = 'founder_profile/main';
  try {
    await setDoc(doc(db, 'founder_profile', 'main'), {
      fullName: (profile.fullName || DEFAULT_FOUNDER_PROFILE.fullName).trim().slice(0, 120),
      title: (profile.title || DEFAULT_FOUNDER_PROFILE.title).trim().slice(0, 140),
      photoUrl: toSafeUrl(profile.photoUrl),
      photoAlt: (profile.photoAlt || '').trim().slice(0, 200),
      biography: (profile.biography || '').trim().slice(0, 8000),
      mission: (profile.mission || '').trim().slice(0, 1000),
      vision: (profile.vision || '').trim().slice(0, 1000),
      showPublicContact: Boolean(profile.showPublicContact),
      publicEmail: (profile.publicEmail || '').trim().slice(0, 160),
      publicPhone: (profile.publicPhone || '').trim().slice(0, 40),
      linkedinUrl: toSafeUrl(profile.linkedinUrl).slice(0, 500),
      twitterUrl: toSafeUrl(profile.twitterUrl).slice(0, 500),
      websiteUrl: toSafeUrl(profile.websiteUrl).slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/* ---------- Firebase Storage Image Upload ---------- */
export async function uploadImageToStorage(
  file: File,
  folder: 'articles' | 'ads' | 'scholarships' | 'institutions' | 'founder',
  onProgress?: (percent: number) => void
): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, or GIF image files are allowed.');
  }
  if (file.size >= 5 * 1024 * 1024) {
    throw new Error('Image size must be smaller than 5 MB.');
  }

  const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, `${folder}/${safeName}`);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type });
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

/* ---------- Explicit One-Time Seed Action (Admin Only) ---------- */
export async function seedArticlesFromEditorialList(articles: Article[], authorUid: string): Promise<number> {
  let created = 0;
  for (const art of articles.slice(0, 10)) {
    const docId = art.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const path = `articles/${docId}`;
    try {
      const existingSnap = await getDoc(doc(db, 'articles', docId));
      if (existingSnap.exists()) continue;

      const bodyContent = art.sections
        .map((s) => `## ${s.heading}\n\n${s.paragraphs.join('\n\n')}`)
        .join('\n\n');

      await setDoc(
        doc(db, 'articles', docId),
        buildArticleDocumentData(
          {
            title: art.title,
            slug: art.slug,
            excerpt: art.excerpt,
            category: art.category,
            author: art.author,
            authorRole: art.authorRole,
            publishedAt: art.publishedAt,
            seoTitle: art.title.slice(0, 120),
            metaDescription: art.excerpt.slice(0, 260),
            tags: art.institution ? [art.institution.slice(0, 40)] : [],
            readTimeMinutes: art.readTimeMinutes,
            status: art.status,
            featured: Boolean(art.featured),
            imageUrl: art.imageUrl || '',
            imageAlt: art.imageAlt || '',
            imageCaption: art.imageCaption || '',
            institution: art.institution || '',
            deadline: art.deadline || '',
            bodyContent,
            officialUrl: art.officialReference?.url || '',
            officialLabel: art.officialReference?.label || '',
          },
          authorUid,
          true
        )
      );
      created += 1;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
  return created;
}

export interface DraftPackImportInput {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: ArticleCategory;
  author: string;
  authorRole?: string;
  publishedAt: string;
  seoTitle?: string;
  metaDescription?: string;
  tags?: string[];
  readTimeMinutes: number;
  institution?: string;
  deadline?: string;
  bodyContent: string;
  officialUrl?: string;
  officialLabel?: string;
  examBoard?: ExamBoardOption | '';
  announcementType?: ExamAnnouncementType | '';
  verificationStatus?: ExamVerificationStatus | '';
}

export async function importDraftArticlesPack(
  items: DraftPackImportInput[],
  authorUid: string
): Promise<{ created: number; skipped: number }> {
  let created = 0;
  let skipped = 0;

  for (const item of items) {
    const docId = item.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const path = `articles/${docId}`;
    try {
      const existingSnap = await getDoc(doc(db, 'articles', docId));
      if (existingSnap.exists()) {
        skipped += 1;
        continue;
      }

      const uniqueSlug = await ensureUniqueSlug(item.slug || item.title);
      await setDoc(
        doc(db, 'articles', docId),
        buildArticleDocumentData(
          {
            title: item.title,
            slug: uniqueSlug,
            excerpt: item.excerpt,
            category: item.category,
            author: item.author,
            authorRole: item.authorRole,
            publishedAt: item.publishedAt,
            seoTitle: item.seoTitle,
            metaDescription: item.metaDescription,
            tags: item.tags,
            readTimeMinutes: item.readTimeMinutes,
            status: 'Draft',
            featured: false,
            imageUrl: '',
            imageAlt: '',
            imageCaption: '',
            institution: item.institution || '',
            deadline: item.deadline || '',
            bodyContent: item.bodyContent,
            officialUrl: item.officialUrl || '',
            officialLabel: item.officialLabel || '',
            examBoard: item.examBoard || '',
            announcementType: item.announcementType || '',
            verificationStatus: 'Unverified Report',
            expired: false,
            editorialStatus: 'Unverified',
            originalSourceName: item.officialLabel || 'Content Pack 2027 (Requires Manual Verification)',
            reviewerNotes:
              'Imported as unverified draft from the 2027 Nigerian Education Content Pack. Confirm all dates, fees, titles, and cut-off marks against official .gov.ng / .edu.ng portals before publishing.',
          },
          authorUid,
          true
        )
      );
      created += 1;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  return { created, skipped };
}

/* ---------- Newsletter Subscribers (SHA-256 Deduplicated Doc IDs) ---------- */
async function hashEmailSha256(normalizedEmail: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizedEmail);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function saveNewsletterSubscriber(params: {
  email: string;
  source: NewsletterSource;
  consent: boolean;
  brevoSynced: boolean;
}): Promise<{ status: 'created' | 'duplicate' }> {
  const email = params.email.trim().toLowerCase().slice(0, 160);
  const id = await hashEmailSha256(email);
  const path = `newsletter_subscribers/${id}`;
  try {
    await setDoc(doc(db, 'newsletter_subscribers', id), {
      email,
      source: params.source,
      consent: params.consent === true,
      status: 'subscribed',
      brevoSynced: Boolean(params.brevoSynced),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { status: 'created' };
  } catch (err) {
    // Public users cannot overwrite an existing subscriber doc; rules deny duplicates
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission-denied') || msg.includes('already-exists')) {
      return { status: 'duplicate' };
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listNewsletterSubscribers(): Promise<NewsletterSubscriber[]> {
  const path = 'newsletter_subscribers';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const createdAtIso =
          data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
        return {
          id: d.id,
          email: String(data.email || ''),
          source: (data.source as NewsletterSource) || 'homepage',
          consent: Boolean(data.consent),
          status: (data.status as NewsletterStatus) || 'subscribed',
          brevoSynced: Boolean(data.brevoSynced),
          createdAtIso,
        };
      })
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateNewsletterSubscriberStatus(
  id: string,
  status: NewsletterStatus,
  brevoSynced: boolean
): Promise<void> {
  const path = `newsletter_subscribers/${id}`;
  try {
    await updateDoc(doc(db, 'newsletter_subscribers', id), {
      status,
      brevoSynced,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteNewsletterSubscriber(id: string): Promise<void> {
  const path = `newsletter_subscribers/${id}`;
  try {
    await deleteDoc(doc(db, 'newsletter_subscribers', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ---------- Student Admission Assistance & Consultation Requests ---------- */
export interface AdmissionRequestWritePayload {
  fullName: string;
  email: string;
  whatsappPhone: string;
  preferredInstitution: string;
  institutionType: AdmissionInstitutionType;
  preferredCourse: string;
  jambRegNumber?: string;
  utmeScore?: number;
  oLevelExamType: OLevelExamType;
  serviceType: AdmissionServiceType;
  selectedPackage?: string;
  additionalInfo?: string;
  consent: boolean;
}

export function generateAdmissionReference(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(8);
  window.crypto.getRandomValues(buf);
  const code = Array.from(buf, (b) => alphabet[b % alphabet.length]).join('');
  return `ETC-${code}`;
}

export async function submitAdmissionRequest(
  payload: AdmissionRequestWritePayload
): Promise<{ id: string; referenceNumber: string }> {
  const id = makeDocId('adm');
  const referenceNumber = generateAdmissionReference();
  const path = `admission_requests/${id}`;

  const docData: Record<string, unknown> = {
    referenceNumber,
    fullName: payload.fullName.trim().slice(0, 120),
    email: payload.email.trim().toLowerCase().slice(0, 160),
    whatsappPhone: payload.whatsappPhone.trim().slice(0, 30),
    preferredInstitution: payload.preferredInstitution.trim().slice(0, 160),
    institutionType: payload.institutionType,
    preferredCourse: payload.preferredCourse.trim().slice(0, 160),
    oLevelExamType: payload.oLevelExamType,
    serviceType: payload.serviceType,
    consent: payload.consent === true,
    status: 'pending',
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const reg = (payload.jambRegNumber || '').trim().toUpperCase().slice(0, 24);
  if (reg) docData.jambRegNumber = reg;

  if (
    typeof payload.utmeScore === 'number' &&
    Number.isFinite(payload.utmeScore) &&
    payload.utmeScore >= 0 &&
    payload.utmeScore <= 400
  ) {
    docData.utmeScore = Math.round(payload.utmeScore);
  }

  const pkg = (payload.selectedPackage || '').trim().slice(0, 120);
  if (pkg) docData.selectedPackage = pkg;

  const info = (payload.additionalInfo || '').trim().slice(0, 4000);
  if (info) docData.additionalInfo = info;

  try {
    await setDoc(doc(db, 'admission_requests', id), docData);
    return { id, referenceNumber };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listAdmissionRequests(): Promise<AdmissionRequest[]> {
  const path = 'admission_requests';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const createdAtIso =
          data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
        const updatedAtIso =
          data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
        return {
          id: d.id,
          referenceNumber: String(data.referenceNumber || d.id),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          whatsappPhone: String(data.whatsappPhone || ''),
          preferredInstitution: String(data.preferredInstitution || ''),
          institutionType: (data.institutionType as AdmissionInstitutionType) || 'University',
          preferredCourse: String(data.preferredCourse || ''),
          jambRegNumber: typeof data.jambRegNumber === 'string' ? data.jambRegNumber : undefined,
          utmeScore: typeof data.utmeScore === 'number' ? data.utmeScore : undefined,
          oLevelExamType: (data.oLevelExamType as OLevelExamType) || 'WAEC',
          serviceType: (data.serviceType as AdmissionServiceType) || 'General admission consultation',
          selectedPackage: typeof data.selectedPackage === 'string' ? data.selectedPackage : undefined,
          additionalInfo: typeof data.additionalInfo === 'string' ? data.additionalInfo : undefined,
          consent: Boolean(data.consent),
          status: (data.status as AdmissionRequestStatus) || 'pending',
          adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : '',
          createdAtIso,
          updatedAtIso,
        };
      })
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateAdmissionRequest(
  id: string,
  status: AdmissionRequestStatus,
  adminNotes: string
): Promise<void> {
  const path = `admission_requests/${id}`;
  try {
    await updateDoc(doc(db, 'admission_requests', id), {
      status,
      adminNotes: adminNotes.slice(0, 3000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAdmissionRequest(id: string): Promise<void> {
  const path = `admission_requests/${id}`;
  try {
    await deleteDoc(doc(db, 'admission_requests', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ---------- Paid Services Management (Admin-Managed, Active Public Read) ---------- */
function docToService(id: string, data: Record<string, unknown>): PaidService {
  const createdAtIso =
    data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
  const updatedAtIso =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
  return {
    id,
    name: String(data.name || ''),
    description: String(data.description || ''),
    priceNgn: Number(data.priceNgn || 0),
    serviceType: (data.serviceType as AdmissionServiceType) || 'General admission consultation',
    turnaround: typeof data.turnaround === 'string' ? data.turnaround : '',
    deliverables: Array.isArray(data.deliverables)
      ? data.deliverables.filter((x): x is string => typeof x === 'string').slice(0, 8)
      : [],
    active: Boolean(data.active),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 1,
    createdAtIso,
    updatedAtIso,
  };
}

export async function listActiveServices(): Promise<PaidService[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToService(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listAllServicesAdmin(): Promise<PaidService[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToService(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface PaidServiceWritePayload {
  id?: string;
  name: string;
  description: string;
  priceNgn: number;
  serviceType: AdmissionServiceType;
  turnaround?: string;
  deliverables?: string[];
  active: boolean;
  sortOrder: number;
}

export async function saveService(payload: PaidServiceWritePayload): Promise<string> {
  const id = payload.id || makeDocId('svc');
  const path = `services/${id}`;
  const isNew = !payload.id;
  const priceNgn = Math.min(10000000, Math.max(100, Math.round(Number(payload.priceNgn) || 0)));
  const cleanDeliverables = (payload.deliverables || [])
    .map((d) => d.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, 8);

  const data: Record<string, unknown> = {
    name: payload.name.trim().slice(0, 140),
    description: payload.description.trim().slice(0, 1000),
    priceNgn,
    serviceType: payload.serviceType,
    turnaround: (payload.turnaround || '').trim().slice(0, 80),
    deliverables: cleanDeliverables,
    active: Boolean(payload.active),
    sortOrder: Math.min(1000, Math.max(0, Math.round(Number(payload.sortOrder) || 1))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'services', id), data);
    } else {
      await updateDoc(doc(db, 'services', id), data);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteService(id: string): Promise<void> {
  const path = `services/${id}`;
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedDefaultPaidServices(): Promise<number> {
  let created = 0;
  for (let i = 0; i < CONSULTATION_PACKAGES.length; i += 1) {
    const pkg = CONSULTATION_PACKAGES[i];
    const id = `svc-${pkg.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
    const existing = await getDoc(doc(db, 'services', id));
    if (existing.exists()) continue;
    const numericPrice = Number(pkg.priceLabel.replace(/[^\d]/g, '')) || 5000;
    await setDoc(doc(db, 'services', id), {
      name: pkg.title.slice(0, 140),
      description: pkg.description.slice(0, 1000),
      priceNgn: numericPrice,
      serviceType: pkg.serviceType,
      turnaround: pkg.turnaround.slice(0, 80),
      deliverables: pkg.deliverables.slice(0, 8),
      active: true,
      sortOrder: i + 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    created += 1;
  }
  return created;
}

/* ---------- Verified Paystack Payment Records (Strictly Admin-Only) ---------- */
export async function listPaymentRecords(): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const createdAtIso =
          data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
        return {
          id: d.id,
          reference: String(data.reference || d.id),
          studentName: String(data.studentName || ''),
          studentEmail: String(data.studentEmail || ''),
          studentPhone: typeof data.studentPhone === 'string' ? data.studentPhone : undefined,
          serviceId: String(data.serviceId || ''),
          serviceName: String(data.serviceName || ''),
          amountKobo: Number(data.amountKobo || 0),
          amountNgn: Number(data.amountNgn || 0),
          currency: 'NGN' as const,
          status: (data.status as PaymentStatus) || 'pending',
          admissionRequestId:
            typeof data.admissionRequestId === 'string' ? data.admissionRequestId : undefined,
          admissionReference:
            typeof data.admissionReference === 'string' ? data.admissionReference : undefined,
          gatewayResponse:
            typeof data.gatewayResponse === 'string' ? data.gatewayResponse : undefined,
          channel: typeof data.channel === 'string' ? data.channel : undefined,
          mode: data.mode === 'live' ? ('live' as const) : ('test' as const),
          paidAtIso: typeof data.paidAtIso === 'string' ? data.paidAtIso : undefined,
          verifiedAtIso: typeof data.verifiedAtIso === 'string' ? data.verifiedAtIso : undefined,
          createdAtIso,
        };
      })
      .sort((a, b) =>
        (b.paidAtIso || b.verifiedAtIso || b.createdAtIso || '').localeCompare(
          a.paidAtIso || a.verifiedAtIso || a.createdAtIso || ''
        )
      );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function syncVerifiedPaymentsToFirestore(
  records: Array<{
    reference: string;
    studentName: string;
    studentEmail: string;
    studentPhone?: string;
    serviceId: string;
    serviceName: string;
    amountKobo: number;
    amountNgn: number;
    currency: 'NGN';
    status: PaymentStatus;
    admissionRequestId?: string;
    admissionReference?: string;
    gatewayResponse?: string;
    channel?: string;
    mode: 'test' | 'live';
    paidAtIso?: string;
    verifiedAtIso?: string;
  }>
): Promise<number> {
  let synced = 0;
  for (const rec of records) {
    const refId = rec.reference.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    if (refId.length < 8) continue;
    const path = `payments/${refId}`;
    try {
      const existing = await getDoc(doc(db, 'payments', refId));
      if (!existing.exists()) {
        const docData: Record<string, unknown> = {
          reference: refId,
          studentName: rec.studentName.trim().slice(0, 120) || 'Student',
          studentEmail: rec.studentEmail.trim().toLowerCase().slice(0, 160),
          serviceId: (rec.serviceId || 'service').slice(0, 128),
          serviceName: rec.serviceName.trim().slice(0, 160) || 'Consultation Service',
          amountKobo: Math.max(0, Math.round(rec.amountKobo)),
          amountNgn: Math.max(0, Math.round(rec.amountNgn)),
          currency: 'NGN',
          status: rec.status,
          mode: rec.mode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (rec.studentPhone) docData.studentPhone = rec.studentPhone.slice(0, 30);
        if (rec.admissionRequestId) docData.admissionRequestId = rec.admissionRequestId.slice(0, 128);
        if (rec.admissionReference) docData.admissionReference = rec.admissionReference.slice(0, 32);
        if (rec.gatewayResponse) docData.gatewayResponse = rec.gatewayResponse.slice(0, 240);
        if (rec.channel) docData.channel = rec.channel.slice(0, 60);
        if (rec.paidAtIso) docData.paidAtIso = rec.paidAtIso.slice(0, 40);
        if (rec.verifiedAtIso) docData.verifiedAtIso = rec.verifiedAtIso.slice(0, 40);
        await setDoc(doc(db, 'payments', refId), docData);
        synced += 1;
      } else {
        const prev = existing.data();
        // Only update status/metadata when server-verified status changed (immutable amount/currency/ref)
        if (prev.status !== rec.status || prev.paidAtIso !== rec.paidAtIso) {
          const updateData: Record<string, unknown> = {
            status: rec.status,
            updatedAt: serverTimestamp(),
          };
          if (rec.gatewayResponse) updateData.gatewayResponse = rec.gatewayResponse.slice(0, 240);
          if (rec.channel) updateData.channel = rec.channel.slice(0, 60);
          if (rec.paidAtIso) updateData.paidAtIso = rec.paidAtIso.slice(0, 40);
          if (rec.verifiedAtIso) updateData.verifiedAtIso = rec.verifiedAtIso.slice(0, 40);
          await updateDoc(doc(db, 'payments', refId), updateData);
          synced += 1;
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }
  return synced;
}

/* ---------- Dynamic Scholarships Management (Published Public Read, Admin-Only Write) ---------- */
export interface ScholarshipWritePayload {
  slug: string;
  title: string;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  shortDescription: string;
  fullDescription: string;
  eligibilityRequirements: string;
  benefits: string;
  country: string;
  institution: string;
  categories: ScholarshipCategory[];
  studyLevel: ScholarshipStudyLevel;
  fundingType: ScholarshipFundingType;
  openingDate?: string;
  deadline: string;
  requiredDocuments?: string;
  applicationProcedure: string;
  officialApplicationUrl: string;
  seoTitle?: string;
  metaDescription?: string;
  featured: boolean;
  status: ScholarshipStatus;
}

function docToScholarship(id: string, data: Record<string, unknown>): Scholarship {
  const createdAtIso =
    data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
  const updatedAtIso =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    featuredImageUrl: typeof data.featuredImageUrl === 'string' && data.featuredImageUrl ? data.featuredImageUrl : undefined,
    featuredImageAlt: typeof data.featuredImageAlt === 'string' ? data.featuredImageAlt : undefined,
    shortDescription: String(data.shortDescription || ''),
    fullDescription: String(data.fullDescription || ''),
    eligibilityRequirements: String(data.eligibilityRequirements || ''),
    benefits: String(data.benefits || ''),
    country: String(data.country || ''),
    institution: String(data.institution || ''),
    categories: Array.isArray(data.categories)
      ? (data.categories.filter((c): c is string => typeof c === 'string') as ScholarshipCategory[])
      : [],
    studyLevel: (data.studyLevel as ScholarshipStudyLevel) || 'Undergraduate',
    fundingType: (data.fundingType as ScholarshipFundingType) || 'Fully Funded',
    openingDate: typeof data.openingDate === 'string' && data.openingDate ? data.openingDate : undefined,
    deadline: String(data.deadline || ''),
    requiredDocuments: typeof data.requiredDocuments === 'string' ? data.requiredDocuments : undefined,
    applicationProcedure: String(data.applicationProcedure || ''),
    officialApplicationUrl: String(data.officialApplicationUrl || ''),
    seoTitle: typeof data.seoTitle === 'string' && data.seoTitle ? data.seoTitle : undefined,
    metaDescription:
      typeof data.metaDescription === 'string' && data.metaDescription ? data.metaDescription : undefined,
    featured: Boolean(data.featured),
    status: data.status === 'Published' ? 'Published' : 'Draft',
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : undefined,
    createdAtIso,
    updatedAtIso,
  };
}

function buildScholarshipDocumentData(
  payload: ScholarshipWritePayload,
  authorUid: string,
  isNew: boolean
): Record<string, unknown> {
  const safeAppUrl = toSafeUrl(payload.officialApplicationUrl).slice(0, 500);
  if (!safeAppUrl.startsWith('http://') && !safeAppUrl.startsWith('https://')) {
    throw new Error('Official application URL must start with https:// or http://.');
  }

  const data: Record<string, unknown> = {
    slug: payload.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 160),
    title: payload.title.trim().slice(0, 180),
    shortDescription: payload.shortDescription.trim().slice(0, 400),
    fullDescription: payload.fullDescription.trim().slice(0, 20000),
    eligibilityRequirements: payload.eligibilityRequirements.trim().slice(0, 8000),
    benefits: payload.benefits.trim().slice(0, 6000),
    country: payload.country.trim().slice(0, 100),
    institution: payload.institution.trim().slice(0, 160),
    categories: payload.categories.slice(0, 8),
    studyLevel: payload.studyLevel,
    fundingType: payload.fundingType,
    deadline: payload.deadline.trim().slice(0, 16),
    applicationProcedure: payload.applicationProcedure.trim().slice(0, 8000),
    officialApplicationUrl: safeAppUrl,
    featured: Boolean(payload.featured),
    status: payload.status,
    updatedAt: serverTimestamp(),
  };

  if (payload.featuredImageUrl && payload.featuredImageUrl.trim()) {
    data.featuredImageUrl = toSafeUrl(payload.featuredImageUrl).slice(0, 1000);
  } else if (!isNew) {
    data.featuredImageUrl = '';
  }
  if (payload.featuredImageAlt && payload.featuredImageAlt.trim()) {
    data.featuredImageAlt = payload.featuredImageAlt.trim().slice(0, 240);
  } else if (!isNew) {
    data.featuredImageAlt = '';
  }
  if (payload.openingDate && /^\d{4}-\d{2}-\d{2}$/.test(payload.openingDate.trim())) {
    data.openingDate = payload.openingDate.trim();
  } else if (!isNew) {
    data.openingDate = '';
  }
  if (payload.requiredDocuments && payload.requiredDocuments.trim()) {
    data.requiredDocuments = payload.requiredDocuments.trim().slice(0, 4000);
  } else if (!isNew) {
    data.requiredDocuments = '';
  }
  if (payload.seoTitle && payload.seoTitle.trim()) {
    data.seoTitle = payload.seoTitle.trim().slice(0, 120);
  } else if (!isNew) {
    data.seoTitle = '';
  }
  if (payload.metaDescription && payload.metaDescription.trim()) {
    data.metaDescription = payload.metaDescription.trim().slice(0, 260);
  } else if (!isNew) {
    data.metaDescription = '';
  }

  if (isNew) {
    data.authorUid = authorUid;
    data.createdAt = serverTimestamp();
  }

  return data;
}

export function subscribePublishedScholarships(
  onData: (items: Scholarship[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'scholarships';
  const q = query(collection(db, path), where('status', '==', 'Published'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => docToScholarship(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return a.deadline.localeCompare(b.deadline);
        });
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function listAllScholarshipsAdmin(): Promise<Scholarship[]> {
  const path = 'scholarships';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToScholarship(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAtIso || b.createdAtIso || '').localeCompare(a.updatedAtIso || a.createdAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getScholarshipBySlugAdmin(slug: string): Promise<Scholarship | null> {
  const path = 'scholarships';
  try {
    const q = query(collection(db, path), where('slug', '==', slug), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return docToScholarship(d.id, d.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createScholarship(
  payload: ScholarshipWritePayload,
  authorUid: string
): Promise<string> {
  const id = makeDocId('sch');
  const path = `scholarships/${id}`;
  try {
    await setDoc(doc(db, 'scholarships', id), buildScholarshipDocumentData(payload, authorUid, true));
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateScholarship(
  id: string,
  payload: ScholarshipWritePayload,
  authorUid: string
): Promise<void> {
  const path = `scholarships/${id}`;
  try {
    await updateDoc(doc(db, 'scholarships', id), buildScholarshipDocumentData(payload, authorUid, false));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteScholarship(id: string): Promise<void> {
  const path = `scholarships/${id}`;
  try {
    await deleteDoc(doc(db, 'scholarships', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ---------- Nigerian Institution Directory (Published Public Read, Admin-Only Write) ---------- */
export interface DirectoryInstitutionWritePayload {
  slug: string;
  name: string;
  shortName?: string;
  type: DirectoryInstitutionType;
  state: string;
  city: string;
  logoUrl?: string;
  logoAlt?: string;
  officialWebsiteUrl?: string;
  officialApplicationUrl?: string;
  overview?: string;
  admissionRequirements?: string;
  jambRequirement?: string;
  oLevelRequirement?: string;
  postUtmeInfo?: string;
  openingDate?: string;
  closingDate?: string;
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  verificationStatus: VerificationStatus;
  status: RecordPublicationStatus;
  seoTitle?: string;
  metaDescription?: string;
}

function docToDirectoryInstitution(id: string, data: Record<string, unknown>): DirectoryInstitution {
  const createdAtIso =
    data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
  const updatedAtIso =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
  const opt = (k: string) =>
    typeof data[k] === 'string' && (data[k] as string).trim() ? (data[k] as string).trim() : undefined;
  return {
    id,
    slug: String(data.slug || id),
    name: String(data.name || ''),
    shortName: opt('shortName'),
    type: (data.type as DirectoryInstitutionType) || 'Federal University',
    state: String(data.state || ''),
    city: String(data.city || ''),
    logoUrl: opt('logoUrl'),
    logoAlt: opt('logoAlt'),
    officialWebsiteUrl: opt('officialWebsiteUrl'),
    officialApplicationUrl: opt('officialApplicationUrl'),
    overview: opt('overview'),
    admissionRequirements: opt('admissionRequirements'),
    jambRequirement: opt('jambRequirement'),
    oLevelRequirement: opt('oLevelRequirement'),
    postUtmeInfo: opt('postUtmeInfo'),
    openingDate: opt('openingDate'),
    closingDate: opt('closingDate'),
    contactEmail: opt('contactEmail'),
    contactPhone: opt('contactPhone'),
    contactAddress: opt('contactAddress'),
    verificationStatus:
      data.verificationStatus === 'Verified' ? 'Verified' : 'Awaiting Confirmation',
    status: data.status === 'Published' ? 'Published' : 'Draft',
    seoTitle: opt('seoTitle'),
    metaDescription: opt('metaDescription'),
    authorUid: opt('authorUid'),
    createdAtIso,
    updatedAtIso,
  };
}

function buildDirectoryInstitutionData(
  payload: DirectoryInstitutionWritePayload,
  authorUid: string,
  isNew: boolean
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    slug: payload.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 160),
    name: payload.name.trim().slice(0, 180),
    type: payload.type,
    state: payload.state.trim().slice(0, 60),
    city: payload.city.trim().slice(0, 80),
    verificationStatus: payload.verificationStatus,
    status: payload.status,
    updatedAt: serverTimestamp(),
  };

  const setOptText = (key: string, val: string | undefined, maxLen: number) => {
    const cleaned = (val || '').trim().slice(0, maxLen);
    if (cleaned) {
      data[key] = cleaned;
    } else if (!isNew) {
      data[key] = '';
    }
  };

  const setOptUrl = (key: string, val: string | undefined, maxLen: number) => {
    const raw = (val || '').trim();
    if (raw) {
      data[key] = toSafeUrl(raw).slice(0, maxLen);
    } else if (!isNew) {
      data[key] = '';
    }
  };

  const setOptDate = (key: string, val: string | undefined) => {
    const raw = (val || '').trim();
    if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      data[key] = raw;
    } else if (!isNew) {
      data[key] = '';
    }
  };

  setOptText('shortName', payload.shortName, 32);
  setOptUrl('logoUrl', payload.logoUrl, 1000);
  setOptText('logoAlt', payload.logoAlt, 200);
  setOptUrl('officialWebsiteUrl', payload.officialWebsiteUrl, 500);
  setOptUrl('officialApplicationUrl', payload.officialApplicationUrl, 500);
  setOptText('overview', payload.overview, 10000);
  setOptText('admissionRequirements', payload.admissionRequirements, 8000);
  setOptText('jambRequirement', payload.jambRequirement, 2000);
  setOptText('oLevelRequirement', payload.oLevelRequirement, 2000);
  setOptText('postUtmeInfo', payload.postUtmeInfo, 6000);
  setOptDate('openingDate', payload.openingDate);
  setOptDate('closingDate', payload.closingDate);
  setOptText('contactEmail', payload.contactEmail, 160);
  setOptText('contactPhone', payload.contactPhone, 60);
  setOptText('contactAddress', payload.contactAddress, 300);
  setOptText('seoTitle', payload.seoTitle, 120);
  setOptText('metaDescription', payload.metaDescription, 260);

  if (isNew) {
    data.authorUid = authorUid;
    data.createdAt = serverTimestamp();
  }
  return data;
}

export function subscribePublishedInstitutions(
  onData: (items: DirectoryInstitution[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'institutions'), where('status', '==', 'Published'), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => docToDirectoryInstitution(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function listAllInstitutionsAdmin(): Promise<DirectoryInstitution[]> {
  const path = 'institutions';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToDirectoryInstitution(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getInstitutionBySlugAdmin(slug: string): Promise<DirectoryInstitution | null> {
  const path = 'institutions';
  try {
    const q = query(collection(db, path), where('slug', '==', slug), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return docToDirectoryInstitution(d.id, d.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createInstitution(
  payload: DirectoryInstitutionWritePayload,
  authorUid: string
): Promise<string> {
  const id = makeDocId('inst');
  const path = `institutions/${id}`;
  try {
    await setDoc(doc(db, 'institutions', id), buildDirectoryInstitutionData(payload, authorUid, true));
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateInstitution(
  id: string,
  payload: DirectoryInstitutionWritePayload,
  authorUid: string
): Promise<void> {
  const path = `institutions/${id}`;
  try {
    await updateDoc(doc(db, 'institutions', id), buildDirectoryInstitutionData(payload, authorUid, false));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteInstitution(id: string): Promise<void> {
  const path = `institutions/${id}`;
  try {
    await deleteDoc(doc(db, 'institutions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ---------- Institution Courses & Programmes ---------- */
export interface InstitutionCourseWritePayload {
  institutionId: string;
  institutionSlug: string;
  institutionName: string;
  courseName: string;
  faculty?: string;
  award: CourseAwardType;
  duration?: string;
  utmeSubjects?: string;
  oLevelRequirement?: string;
  jambCutOffNote?: string;
  verified: boolean;
  status: RecordPublicationStatus;
}

function docToInstitutionCourse(id: string, data: Record<string, unknown>): InstitutionCourse {
  const createdAtIso =
    data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
  const updatedAtIso =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
  const opt = (k: string) =>
    typeof data[k] === 'string' && (data[k] as string).trim() ? (data[k] as string).trim() : undefined;
  return {
    id,
    institutionId: String(data.institutionId || ''),
    institutionSlug: String(data.institutionSlug || ''),
    institutionName: String(data.institutionName || ''),
    courseName: String(data.courseName || ''),
    faculty: opt('faculty'),
    award: (data.award as CourseAwardType) || 'B.Sc',
    duration: opt('duration'),
    utmeSubjects: opt('utmeSubjects'),
    oLevelRequirement: opt('oLevelRequirement'),
    jambCutOffNote: opt('jambCutOffNote'),
    verified: Boolean(data.verified),
    status: data.status === 'Published' ? 'Published' : 'Draft',
    authorUid: opt('authorUid'),
    createdAtIso,
    updatedAtIso,
  };
}

function buildInstitutionCourseData(
  payload: InstitutionCourseWritePayload,
  authorUid: string,
  isNew: boolean
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    institutionId: payload.institutionId.trim().slice(0, 128),
    institutionSlug: payload.institutionSlug.trim().slice(0, 160),
    institutionName: payload.institutionName.trim().slice(0, 180),
    courseName: payload.courseName.trim().slice(0, 160),
    award: payload.award,
    verified: Boolean(payload.verified),
    status: payload.status,
    updatedAt: serverTimestamp(),
  };

  const setOptText = (key: string, val: string | undefined, maxLen: number) => {
    const cleaned = (val || '').trim().slice(0, maxLen);
    if (cleaned) data[key] = cleaned;
    else if (!isNew) data[key] = '';
  };

  setOptText('faculty', payload.faculty, 140);
  setOptText('duration', payload.duration, 60);
  setOptText('utmeSubjects', payload.utmeSubjects, 500);
  setOptText('oLevelRequirement', payload.oLevelRequirement, 1000);
  setOptText('jambCutOffNote', payload.jambCutOffNote, 500);

  if (isNew) {
    data.authorUid = authorUid;
    data.createdAt = serverTimestamp();
  }
  return data;
}

export async function listPublishedCoursesByInstitution(
  institutionId: string
): Promise<InstitutionCourse[]> {
  const path = 'institution_courses';
  try {
    const q = query(
      collection(db, path),
      where('institutionId', '==', institutionId),
      where('status', '==', 'Published'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToInstitutionCourse(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.courseName.localeCompare(b.courseName));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listAllCoursesAdmin(): Promise<InstitutionCourse[]> {
  const path = 'institution_courses';
  try {
    const q = query(collection(db, path), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToInstitutionCourse(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.institutionName.localeCompare(b.institutionName) || a.courseName.localeCompare(b.courseName));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createInstitutionCourse(
  payload: InstitutionCourseWritePayload,
  authorUid: string
): Promise<string> {
  const id = makeDocId('crs');
  const path = `institution_courses/${id}`;
  try {
    await setDoc(doc(db, 'institution_courses', id), buildInstitutionCourseData(payload, authorUid, true));
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateInstitutionCourse(
  id: string,
  payload: InstitutionCourseWritePayload,
  authorUid: string
): Promise<void> {
  const path = `institution_courses/${id}`;
  try {
    await updateDoc(doc(db, 'institution_courses', id), buildInstitutionCourseData(payload, authorUid, false));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteInstitutionCourse(id: string): Promise<void> {
  const path = `institution_courses/${id}`;
  try {
    await deleteDoc(doc(db, 'institution_courses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ---------- Institution Admission Updates ---------- */
export interface InstitutionAdmissionUpdateWritePayload {
  slug: string;
  institutionId: string;
  institutionSlug: string;
  institutionName: string;
  state: string;
  admissionYear: string;
  category: AdmissionUpdateCategory;
  title: string;
  summary: string;
  details: string;
  openingDate?: string;
  deadline?: string;
  officialApplicationUrl?: string;
  verified: boolean;
  expired: boolean;
  status: RecordPublicationStatus;
}

function docToAdmissionUpdate(id: string, data: Record<string, unknown>): InstitutionAdmissionUpdate {
  const createdAtIso =
    data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
  const updatedAtIso =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined;
  const opt = (k: string) =>
    typeof data[k] === 'string' && (data[k] as string).trim() ? (data[k] as string).trim() : undefined;
  return {
    id,
    slug: String(data.slug || id),
    institutionId: String(data.institutionId || ''),
    institutionSlug: String(data.institutionSlug || ''),
    institutionName: String(data.institutionName || ''),
    state: String(data.state || ''),
    admissionYear: String(data.admissionYear || ''),
    category: (data.category as AdmissionUpdateCategory) || 'Post-UTME Registration',
    title: String(data.title || ''),
    summary: String(data.summary || ''),
    details: String(data.details || ''),
    openingDate: opt('openingDate'),
    deadline: opt('deadline'),
    officialApplicationUrl: opt('officialApplicationUrl'),
    verified: Boolean(data.verified),
    expired: Boolean(data.expired),
    status: data.status === 'Published' ? 'Published' : 'Draft',
    authorUid: opt('authorUid'),
    createdAtIso,
    updatedAtIso,
  };
}

function buildAdmissionUpdateData(
  payload: InstitutionAdmissionUpdateWritePayload,
  authorUid: string,
  isNew: boolean
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    slug: payload.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 160),
    institutionId: payload.institutionId.trim().slice(0, 128),
    institutionSlug: payload.institutionSlug.trim().slice(0, 160),
    institutionName: payload.institutionName.trim().slice(0, 180),
    state: payload.state.trim().slice(0, 60),
    admissionYear: payload.admissionYear.trim().slice(0, 20),
    category: payload.category,
    title: payload.title.trim().slice(0, 180),
    summary: payload.summary.trim().slice(0, 500),
    details: payload.details.trim().slice(0, 15000),
    verified: Boolean(payload.verified),
    expired: Boolean(payload.expired),
    status: payload.status,
    updatedAt: serverTimestamp(),
  };

  const op = (payload.openingDate || '').trim();
  if (op && /^\d{4}-\d{2}-\d{2}$/.test(op)) data.openingDate = op;
  else if (!isNew) data.openingDate = '';

  const dl = (payload.deadline || '').trim();
  if (dl && /^\d{4}-\d{2}-\d{2}$/.test(dl)) data.deadline = dl;
  else if (!isNew) data.deadline = '';

  const url = (payload.officialApplicationUrl || '').trim();
  if (url) data.officialApplicationUrl = toSafeUrl(url).slice(0, 500);
  else if (!isNew) data.officialApplicationUrl = '';

  if (isNew) {
    data.authorUid = authorUid;
    data.createdAt = serverTimestamp();
  }
  return data;
}

export function subscribePublishedAdmissionUpdates(
  onData: (items: InstitutionAdmissionUpdate[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'admission_updates'), where('status', '==', 'Published'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => docToAdmissionUpdate(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.updatedAtIso || b.createdAtIso || '').localeCompare(a.updatedAtIso || a.createdAtIso || ''));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function listAllAdmissionUpdatesAdmin(): Promise<InstitutionAdmissionUpdate[]> {
  const path = 'admission_updates';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToAdmissionUpdate(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAtIso || b.createdAtIso || '').localeCompare(a.updatedAtIso || a.createdAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createAdmissionUpdate(
  payload: InstitutionAdmissionUpdateWritePayload,
  authorUid: string
): Promise<string> {
  const id = makeDocId('upd');
  const path = `admission_updates/${id}`;
  try {
    await setDoc(doc(db, 'admission_updates', id), buildAdmissionUpdateData(payload, authorUid, true));
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAdmissionUpdate(
  id: string,
  payload: InstitutionAdmissionUpdateWritePayload,
  authorUid: string
): Promise<void> {
  const path = `admission_updates/${id}`;
  try {
    await updateDoc(doc(db, 'admission_updates', id), buildAdmissionUpdateData(payload, authorUid, false));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAdmissionUpdate(id: string): Promise<void> {
  const path = `admission_updates/${id}`;
  try {
    await deleteDoc(doc(db, 'admission_updates', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ---------- Immutable Editorial Verification Audit Logs (Admin-Only) ---------- */
export interface EditorialAuditLogInput {
  articleId: string;
  articleTitle: string;
  articleSlug?: string;
  action: EditorialAuditAction;
  actorEmail: string;
  actorUid: string;
  previousStatus?: string;
  nextStatus?: string;
  previousPublicationStatus?: string;
  nextPublicationStatus?: string;
  note?: string;
}

export async function logEditorialAuditEvent(input: EditorialAuditLogInput): Promise<void> {
  const id = makeDocId('audit');
  const path = `editorial_audit_logs/${id}`;
  try {
    const payload: Record<string, unknown> = {
      articleId: input.articleId.slice(0, 128),
      articleTitle: input.articleTitle.trim().slice(0, 180) || 'Untitled Article',
      action: input.action,
      actorEmail: input.actorEmail.trim().slice(0, 160),
      actorUid: input.actorUid.slice(0, 128),
      createdAt: serverTimestamp(),
    };
    if (input.articleSlug) payload.articleSlug = input.articleSlug.slice(0, 160);
    if (input.previousStatus) payload.previousStatus = input.previousStatus.slice(0, 40);
    if (input.nextStatus) payload.nextStatus = input.nextStatus.slice(0, 40);
    if (input.previousPublicationStatus) {
      payload.previousPublicationStatus = input.previousPublicationStatus.slice(0, 40);
    }
    if (input.nextPublicationStatus) {
      payload.nextPublicationStatus = input.nextPublicationStatus.slice(0, 40);
    }
    if (input.note && input.note.trim()) payload.note = input.note.trim().slice(0, 600);
    await setDoc(doc(db, 'editorial_audit_logs', id), payload);
  } catch (err) {
    // Log silently on audit failure only when not breaking primary UI error paths
    console.warn('Editorial audit log write warning:', path, err instanceof Error ? err.message : String(err));
  }
}

export async function listEditorialAuditLogs(): Promise<EditorialAuditLog[]> {
  const path = 'editorial_audit_logs';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const createdAtIso =
          data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : undefined;
        return {
          id: d.id,
          articleId: String(data.articleId || ''),
          articleTitle: String(data.articleTitle || 'Untitled Article'),
          articleSlug: typeof data.articleSlug === 'string' ? data.articleSlug : undefined,
          action: (data.action as EditorialAuditAction) || 'updated',
          actorEmail: String(data.actorEmail || ''),
          actorUid: String(data.actorUid || ''),
          previousStatus: typeof data.previousStatus === 'string' ? data.previousStatus : undefined,
          nextStatus: typeof data.nextStatus === 'string' ? data.nextStatus : undefined,
          previousPublicationStatus:
            typeof data.previousPublicationStatus === 'string'
              ? data.previousPublicationStatus
              : undefined,
          nextPublicationStatus:
            typeof data.nextPublicationStatus === 'string' ? data.nextPublicationStatus : undefined,
          note: typeof data.note === 'string' ? data.note : undefined,
          createdAtIso,
        };
      })
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
