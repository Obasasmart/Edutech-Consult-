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
  AdPlacement,
  Advertisement,
  Announcement,
  Article,
  ArticleCategory,
  ArticleStatus,
  EnquirySource,
  EnquiryStatus,
  NewsletterSource,
  NewsletterStatus,
  NewsletterSubscriber,
  SiteSettings,
  StudentEnquiry,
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
  officeLocations: 'Victoria Island, Lagos · Wuse II, Abuja',
  featuredArticleIds: [],
  newsletterHeadline: 'Receive Nigerian admission & scholarship alerts',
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
  };
}

function buildArticleDocumentData(payload: ArticleWritePayload, authorUid: string, isCreate: boolean) {
  const cleanTags = (payload.tags || [])
    .map((t) => t.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 10);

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
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/* ---------- Firebase Storage Image Upload ---------- */
export async function uploadImageToStorage(
  file: File,
  folder: 'articles' | 'ads',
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

