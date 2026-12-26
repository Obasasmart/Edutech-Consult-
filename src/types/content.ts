export const ALL_ARTICLE_CATEGORIES = [
  'Admission Updates',
  'Scholarships',
  'WAEC Updates',
  'NECO Updates',
  'JAMB Updates',
  'GCE Updates',
  'NABTEB Updates',
  'Other Examinations',
  'Universities',
  'Polytechnics',
  'Colleges of Education',
  'Educational Resources',
] as const;

export type ArticleCategory = (typeof ALL_ARTICLE_CATEGORIES)[number];

export interface CategoryMeta {
  category: ArticleCategory;
  label: string;
  slug: string;
  description: string;
}

export const CATEGORY_DIRECTORY: CategoryMeta[] = [
  {
    category: 'Admission Updates',
    label: 'Admission Updates',
    slug: 'admission-updates',
    description: 'Post-UTME announcements, cut-off marks, Direct Entry notices, and admission screening guides.',
  },
  {
    category: 'Scholarships',
    label: 'Scholarships',
    slug: 'scholarships',
    description: 'Undergraduate, postgraduate, and technical scholarship opportunities for Nigerian students.',
  },
  {
    category: 'WAEC Updates',
    label: 'WAEC',
    slug: 'waec',
    description: 'WASSCE registration dates, result checking instructions, and syllabus updates.',
  },
  {
    category: 'NECO Updates',
    label: 'NECO',
    slug: 'neco',
    description: 'NECO SSCE schedules, token verification steps, and official release updates.',
  },
  {
    category: 'JAMB Updates',
    label: 'JAMB',
    slug: 'jamb',
    description: 'UTME registration, CAPS admission status guides, O-level upload rules, and change-of-course steps.',
  },
  {
    category: 'GCE Updates',
    label: 'GCE',
    slug: 'gce',
    description: 'WAEC GCE and NECO GCE private candidate timetables, registration, and results guides.',
  },
  {
    category: 'NABTEB Updates',
    label: 'NABTEB',
    slug: 'nabteb',
    description: 'NABTEB NBC/NTC technical examination updates, result checking guides, and registration notices.',
  },
  {
    category: 'Other Examinations',
    label: 'Other Examinations',
    slug: 'other-examinations',
    description: 'Verified notices and guidelines for other Nigerian national and professional examinations.',
  },
  {
    category: 'Universities',
    label: 'Universities',
    slug: 'universities',
    description: 'Federal, state, and private university admission profiles, rankings, and faculty updates.',
  },
  {
    category: 'Polytechnics',
    label: 'Polytechnics',
    slug: 'polytechnics',
    description: 'ND and HND admission notices, screening rules, and technical education pathways.',
  },
  {
    category: 'Colleges of Education',
    label: 'Colleges of Education',
    slug: 'colleges-of-education',
    description: 'NCE admission guides, accredited colleges, and Direct Entry progression requirements.',
  },
  {
    category: 'Educational Resources',
    label: 'Educational Resources',
    slug: 'educational-resources',
    description: 'Study timetables, subject combination guides, exam strategies, and verification checklists.',
  },
];

export function getCategoryMeta(category: ArticleCategory): CategoryMeta {
  return CATEGORY_DIRECTORY.find((c) => c.category === category) || CATEGORY_DIRECTORY[0];
}

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORY_DIRECTORY.find((c) => c.slug === slug.toLowerCase());
}

export type ArticleStatus = 'Published' | 'Draft' | 'Scheduled';

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
  ordered?: boolean;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: ArticleCategory;
  author: string;
  authorRole: string;
  authorUid?: string;
  publishedAt: string; // ISO date YYYY-MM-DD
  updatedAt?: string;
  seoTitle?: string;
  metaDescription?: string;
  tags?: string[];
  readTimeMinutes: number;
  status: ArticleStatus;
  featured?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  institution?: string;
  deadline?: string;
  pullQuote?: string;
  keyFacts: { label: string; value: string }[];
  sections: ArticleSection[];
  bodyContent?: string;
  officialReference?: { label: string; url: string };
  examBoard?: ExamBoardOption;
  announcementType?: ExamAnnouncementType;
  verificationStatus?: ExamVerificationStatus;
  expired?: boolean;
  editorialStatus?: EditorialVerificationStatus;
  originalSourceName?: string;
  lastVerifiedDate?: string; // ISO date YYYY-MM-DD
  nextReviewDate?: string; // ISO date YYYY-MM-DD
  reviewerIdentity?: string;
  reviewerNotes?: string;
  correctionHistory?: CorrectionHistoryEntry[];
}

export const EDITORIAL_VERIFICATION_STATUSES = [
  'Unverified',
  'Under Review',
  'Verified',
  'Approved for Publication',
  'Published',
  'Needs Correction',
  'Expired or Outdated',
] as const;

export type EditorialVerificationStatus = (typeof EDITORIAL_VERIFICATION_STATUSES)[number];

export interface CorrectionHistoryEntry {
  date: string; // ISO date or timestamp string
  reviewer: string;
  note: string;
  previousStatus?: string;
  nextStatus?: string;
}

export type EditorialAuditAction =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'verified'
  | 'approved'
  | 'published'
  | 'unpublished'
  | 'correction_logged'
  | 'expired_marked'
  | 'draft_pack_imported'
  | 'deleted';

export interface EditorialAuditLog {
  id: string;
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
  createdAtIso?: string;
}

export const OFFICIAL_NIGERIAN_SOURCES = [
  { label: 'JAMB Official Portal', url: 'https://www.jamb.gov.ng/' },
  { label: 'JAMB IBASS Portal', url: 'https://ibass.jamb.gov.ng/' },
  { label: 'JAMB e-Facility', url: 'https://efacility.jamb.gov.ng/' },
  { label: 'WAEC Nigeria', url: 'https://www.waecnigeria.org/' },
  { label: 'NECO Official Portal', url: 'https://neco.gov.ng/' },
  { label: 'Federal Ministry of Education', url: 'https://education.gov.ng/' },
  { label: 'NABTEB Official Portal', url: 'https://nabteb.gov.ng/' },
] as const;

export const EXAM_BOARD_OPTIONS = [
  'WAEC',
  'NECO',
  'WAEC GCE',
  'NECO GCE',
  'JAMB UTME',
  'NABTEB',
  'Other',
] as const;

export type ExamBoardOption = (typeof EXAM_BOARD_OPTIONS)[number];

export const EXAM_ANNOUNCEMENT_TYPES = [
  'Result Release',
  'Registration Notice',
  'Timetable Update',
  'Postponement',
  'Official Notice',
  'Result-Checking Guide',
  'General Update',
] as const;

export type ExamAnnouncementType = (typeof EXAM_ANNOUNCEMENT_TYPES)[number];

export const EXAM_VERIFICATION_STATUSES = [
  'Confirmed',
  'Unverified Report',
] as const;

export type ExamVerificationStatus = (typeof EXAM_VERIFICATION_STATUSES)[number];

export const EXAM_ARTICLE_CATEGORIES: readonly ArticleCategory[] = [
  'WAEC Updates',
  'NECO Updates',
  'JAMB Updates',
  'GCE Updates',
  'NABTEB Updates',
  'Other Examinations',
];

export type InstitutionType =
  | 'Federal University'
  | 'State University'
  | 'Private University'
  | 'Polytechnic';

export interface Institution {
  id: string;
  name: string;
  shortName: string;
  type: InstitutionType;
  state: string;
  city: string;
  foundedYear: number;
  jambBenchmark: number;
  popularCourses: string[];
  admissionNote: string;
  websiteLabel: string;
  websiteUrl: string;
}

export interface ScholarshipRecord {
  id: string;
  title: string;
  provider: string;
  level: 'Undergraduate' | 'Postgraduate' | 'TVET / Polytechnic';
  coverage: string;
  deadlineLabel: string;
  eligibilitySummary: string;
  articleSlug: string;
  region: 'Nigeria' | 'International';
}

export interface ExamGuide {
  id: string;
  body: 'JAMB' | 'WAEC' | 'NECO' | 'NABTEB';
  title: string;
  summary: string;
  steps: string[];
  articleSlug: string;
  updatedLabel: string;
  officialUrl?: string;
  officialLabel?: string;
}

export interface StudyResource {
  id: string;
  title: string;
  subjectArea: string;
  format: 'Reading Guide' | 'Syllabus Checklist' | 'Subject Combination' | 'Past Question Strategy';
  summary: string;
  level: 'UTME' | 'O-Level' | 'Post-UTME' | 'Direct Entry';
  articleSlug: string;
}

export type EnquiryStatus = 'New' | 'In Review' | 'Resolved';
export type EnquirySource = 'contact' | 'consultation';

export interface StudentEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  targetInstitution?: string;
  message: string;
  source: EnquirySource;
  status: EnquiryStatus;
  adminNotes: string;
  createdAtIso?: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  linkUrl?: string;
  linkLabel?: string;
  active: boolean;
  priority: number;
}

export type AdPlacement = 'homepage_banner' | 'sidebar_slot' | 'article_inline';

export interface Advertisement {
  id: string;
  label: string;
  placement: AdPlacement;
  sponsorName?: string;
  imageUrl?: string;
  targetUrl?: string;
  active: boolean;
}

export type AdsenseApprovalStatus = 'not_applied' | 'pending_review' | 'approved';

export interface SiteSettings {
  siteName: string;
  contactEmail: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  officeHours: string;
  officeLocations: string;
  featuredArticleIds: string[];
  newsletterHeadline: string;
  adsensePublisherId?: string;
  adsenseApprovalStatus?: AdsenseApprovalStatus;
  adsenseAutoAdsEnabled?: boolean;
}

export type NewsletterSource = 'homepage' | 'article' | 'footer';
export type NewsletterStatus = 'subscribed' | 'unsubscribed';

export interface NewsletterSubscriber {
  id: string;
  email: string;
  source: NewsletterSource;
  consent: boolean;
  status: NewsletterStatus;
  brevoSynced: boolean;
  createdAtIso?: string;
}

export const ADMISSION_INSTITUTION_TYPES = [
  'University',
  'Polytechnic',
  'College of Education',
] as const;

export type AdmissionInstitutionType = (typeof ADMISSION_INSTITUTION_TYPES)[number];

export const OLEVEL_EXAM_TYPES = [
  'WAEC',
  'NECO',
  'WAEC & NECO',
  'GCE',
  'NABTEB',
  'Awaiting Result',
] as const;

export type OLevelExamType = (typeof OLEVEL_EXAM_TYPES)[number];

export const ADMISSION_SERVICE_TYPES = [
  'Post-UTME registration',
  'Direct Entry registration',
  'Change of institution/course guidance',
  'Admission eligibility assessment',
  'O-Level result upload guidance',
  'Admission status guidance',
  'General admission consultation',
] as const;

export type AdmissionServiceType = (typeof ADMISSION_SERVICE_TYPES)[number];

export const ADMISSION_REQUEST_STATUSES = [
  'pending',
  'contacted',
  'in_progress',
  'completed',
  'cancelled',
] as const;

export type AdmissionRequestStatus = (typeof ADMISSION_REQUEST_STATUSES)[number];

export interface AdmissionRequest {
  id: string;
  referenceNumber: string;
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
  status: AdmissionRequestStatus;
  adminNotes: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface ConsultationServicePackage {
  id: string;
  title: string;
  priceLabel: string;
  description: string;
  serviceType: AdmissionServiceType;
  deliverables: string[];
  turnaround: string;
}

export const CONSULTATION_PACKAGES: ConsultationServicePackage[] = [
  {
    id: 'eligibility-review',
    title: 'Admission Eligibility Assessment',
    priceLabel: '₦5,000',
    description:
      'Review your UTME score, O-level grades, subject combination, and catchment eligibility for your target school.',
    serviceType: 'Admission eligibility assessment',
    deliverables: [
      'UTME & O-level subject combination check',
      'Realistic first-choice & alternative course options',
      'Written WhatsApp & email advisory summary',
    ],
    turnaround: 'Within 24 hours',
  },
  {
    id: 'post-utme-guidance',
    title: 'Post-UTME & Screening Guidance',
    priceLabel: '₦7,500',
    description:
      'Step-by-step guidance on screening portals, required documents, aggregate calculations, and deadlines.',
    serviceType: 'Post-UTME registration',
    deliverables: [
      'Screening checklist & document verification guide',
      'Aggregate score estimate based on published criteria',
      'Pre-submission error check with an advisor',
    ],
    turnaround: 'Same day – 24 hrs',
  },
  {
    id: 'change-of-course',
    title: 'Change of Institution / Course Guidance',
    priceLabel: '₦6,000',
    description:
      'Strategic advice before changing your institution or course on JAMB to avoid wasting a screening window.',
    serviceType: 'Change of institution/course guidance',
    deliverables: [
      'Shortlist of up to 3 realistic institution/course pairs',
      'O-level compatibility check for each option',
      'Clear walkthrough of the official JAMB change process',
    ],
    turnaround: 'Within 24 hours',
  },
  {
    id: 'direct-entry',
    title: 'Direct Entry Advisory Session',
    priceLabel: '₦10,000',
    description:
      'Tailored guidance for OND, HND, NCE, JUPEB, and IJMB candidates navigating transcript and portal requirements.',
    serviceType: 'Direct Entry registration',
    deliverables: [
      'Institution-specific DE requirement breakdown',
      'Transcript timeline & document checklist',
      '30-minute one-on-one WhatsApp consultation',
    ],
    turnaround: 'Scheduled within 48 hrs',
  },
  {
    id: 'olevel-caps',
    title: 'O-Level Upload & Admission Status Check',
    priceLabel: '₦4,000',
    description:
      'Help diagnosing awaiting-result uploads, CAPS transfer prompts, and admission status milestones.',
    serviceType: 'O-Level result upload guidance',
    deliverables: [
      'Step-by-step official upload checklist (no password shared)',
      'Guidance on responding to CAPS transfer notifications',
      'Clear explanation of current admission list stages',
    ],
    turnaround: 'Same day – 24 hrs',
  },
  {
    id: 'general-consultation',
    title: '1-on-1 General Admission Consultation',
    priceLabel: '₦8,000',
    description:
      'Private session covering universities, polytechnics, colleges of education, or scholarship readiness.',
    serviceType: 'General admission consultation',
    deliverables: [
      '30-minute private advisory call or WhatsApp session',
      'Personalised admission action plan',
      '7-day follow-up Q&A via WhatsApp',
    ],
    turnaround: 'Scheduled within 24–48 hrs',
  },
];

export type PaymentStatus =
  | 'pending'
  | 'success'
  | 'failed'
  | 'abandoned'
  | 'reversed'
  | 'amount_mismatch';

export interface PaidService {
  id: string;
  name: string;
  description: string;
  priceNgn: number;
  serviceType: AdmissionServiceType;
  turnaround: string;
  deliverables: string[];
  active: boolean;
  sortOrder: number;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface PaymentRecord {
  id: string; // Paystack transaction reference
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
  createdAtIso?: string;
}

export const SCHOLARSHIP_CATEGORIES = [
  'Nigerian scholarships',
  'International scholarships',
  'Undergraduate scholarships',
  'Postgraduate scholarships',
  'Fully funded scholarships',
  'Government scholarships',
  'University scholarships',
  'Private and corporate scholarships',
] as const;

export type ScholarshipCategory = (typeof SCHOLARSHIP_CATEGORIES)[number];

export const SCHOLARSHIP_STUDY_LEVELS = [
  'Secondary School',
  'Undergraduate',
  'Postgraduate',
  'PhD',
  'Multiple Levels',
] as const;

export type ScholarshipStudyLevel = (typeof SCHOLARSHIP_STUDY_LEVELS)[number];

export const SCHOLARSHIP_FUNDING_TYPES = [
  'Fully Funded',
  'Partially Funded',
] as const;

export type ScholarshipFundingType = (typeof SCHOLARSHIP_FUNDING_TYPES)[number];

export type ScholarshipStatus = 'Draft' | 'Published';

export interface Scholarship {
  id: string;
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
  openingDate?: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  requiredDocuments?: string; // newline-separated list
  applicationProcedure: string;
  officialApplicationUrl: string;
  seoTitle?: string;
  metaDescription?: string;
  featured: boolean;
  status: ScholarshipStatus;
  authorUid?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
] as const;

export const DIRECTORY_INSTITUTION_TYPES = [
  'Federal University',
  'State University',
  'Private University',
  'Federal Polytechnic',
  'State Polytechnic',
  'College of Education',
  'Other Tertiary Institution',
] as const;

export type DirectoryInstitutionType = (typeof DIRECTORY_INSTITUTION_TYPES)[number];

export const COURSE_AWARD_TYPES = [
  'B.Sc',
  'B.Eng',
  'B.A',
  'LL.B',
  'MBBS',
  'B.Pharm',
  'B.Tech',
  'B.Ed',
  'ND',
  'HND',
  'NCE',
  'Certificate / Diploma',
  'Other',
] as const;

export type CourseAwardType = (typeof COURSE_AWARD_TYPES)[number];

export const ADMISSION_UPDATE_CATEGORIES = [
  'Post-UTME Registration',
  'Admission Screening Update',
  'Admission List',
  'Supplementary Admission',
  'Direct Entry Update',
  'Departmental Cut-Off Mark',
] as const;

export type AdmissionUpdateCategory = (typeof ADMISSION_UPDATE_CATEGORIES)[number];

export type VerificationStatus = 'Verified' | 'Awaiting Confirmation';
export type RecordPublicationStatus = 'Draft' | 'Published';

export interface DirectoryInstitution {
  id: string;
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
  openingDate?: string; // YYYY-MM-DD
  closingDate?: string; // YYYY-MM-DD
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  verificationStatus: VerificationStatus;
  status: RecordPublicationStatus;
  seoTitle?: string;
  metaDescription?: string;
  authorUid?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface InstitutionCourse {
  id: string;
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
  authorUid?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface InstitutionAdmissionUpdate {
  id: string;
  slug: string;
  institutionId: string;
  institutionSlug: string;
  institutionName: string;
  state: string;
  admissionYear: string; // e.g., 2026/2027
  category: AdmissionUpdateCategory;
  title: string;
  summary: string;
  details: string;
  openingDate?: string; // YYYY-MM-DD
  deadline?: string; // YYYY-MM-DD
  officialApplicationUrl?: string;
  verified: boolean;
  expired: boolean;
  status: RecordPublicationStatus;
  authorUid?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface FounderProfile {
  fullName: string;
  title: string;
  photoUrl?: string;
  photoAlt?: string;
  biography: string;
  mission: string;
  vision: string;
  showPublicContact: boolean;
  publicEmail?: string;
  publicPhone?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  websiteUrl?: string;
  updatedAtIso?: string;
}

export interface RouteState {
  page:
    | 'home'
    | 'admissions'
    | 'scholarships'
    | 'scholarship'
    | 'results'
    | 'universities'
    | 'institution'
    | 'resources'
    | 'category'
    | 'consultation'
    | 'about'
    | 'founder'
    | 'contact'
    | 'privacy-policy'
    | 'terms'
    | 'disclaimer'
    | 'article'
    | 'search'
    | 'unsubscribe'
    | 'admin';
  slug?: string;
  categorySlug?: string;
  examSlug?: string;
  query?: string;
}
