export const ALL_ARTICLE_CATEGORIES = [
  'Admission Updates',
  'Scholarships',
  'WAEC Updates',
  'NECO Updates',
  'JAMB Updates',
  'GCE Updates',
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
}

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

export interface SiteSettings {
  siteName: string;
  contactEmail: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  officeHours: string;
  officeLocations: string;
  featuredArticleIds: string[];
  newsletterHeadline: string;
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

export interface RouteState {
  page:
    | 'home'
    | 'admissions'
    | 'scholarships'
    | 'results'
    | 'universities'
    | 'resources'
    | 'category'
    | 'consultation'
    | 'about'
    | 'contact'
    | 'article'
    | 'search'
    | 'unsubscribe'
    | 'admin';
  slug?: string;
  categorySlug?: string;
  query?: string;
}
