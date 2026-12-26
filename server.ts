import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

interface FirebaseClientConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

const rawConfig = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8')
) as FirebaseClientConfig;

const PROJECT_ID = rawConfig.projectId;
const DATABASE_ID = rawConfig.firestoreDatabaseId || '(default)';
const DEFAULT_OG_IMAGE = '/og-default.jpg';

const CATEGORY_SEO: Record<string, { label: string; description: string }> = {
  'admission-updates': {
    label: 'Admission Updates',
    description: 'Post-UTME announcements, cut-off marks, Direct Entry notices, and admission screening guides.',
  },
  scholarships: {
    label: 'Scholarships',
    description: 'Undergraduate, postgraduate, and technical scholarship opportunities for Nigerian students.',
  },
  waec: {
    label: 'WAEC',
    description: 'WASSCE registration dates, result checking instructions, and syllabus updates.',
  },
  neco: {
    label: 'NECO',
    description: 'NECO SSCE schedules, token verification steps, and official release updates.',
  },
  jamb: {
    label: 'JAMB',
    description: 'UTME registration, CAPS admission status guides, O-level upload rules, and change-of-course steps.',
  },
  gce: {
    label: 'GCE',
    description: 'WAEC GCE and NECO GCE private candidate timetables, registration, and results guides.',
  },
  nabteb: {
    label: 'NABTEB',
    description: 'NABTEB NBC/NTC technical examination updates, result checking guides, and registration notices.',
  },
  'other-examinations': {
    label: 'Other Examinations',
    description: 'Verified notices and guidelines for other Nigerian national and professional examinations.',
  },
  universities: {
    label: 'Universities',
    description: 'Federal, state, and private university admission profiles, rankings, and faculty updates.',
  },
  polytechnics: {
    label: 'Polytechnics',
    description: 'ND and HND admission notices, screening rules, and technical education pathways.',
  },
  'colleges-of-education': {
    label: 'Colleges of Education',
    description: 'NCE admission guides, accredited colleges, and Direct Entry progression requirements.',
  },
  'educational-resources': {
    label: 'Educational Resources',
    description: 'Study timetables, subject combination guides, exam strategies, and verification checklists.',
  },
};

const EXAM_SEO: Record<string, { shortTitle: string; title: string; description: string }> = {
  waec: {
    shortTitle: 'WAEC (WASSCE)',
    title: 'How to Check WAEC Results & Latest WASSCE Updates | Edutech Consult',
    description:
      'Official guide on how to check WAEC WASSCE results safely on waecdirect.org, registration steps, timetable guidance, and verified WAEC Nigeria updates.',
  },
  neco: {
    shortTitle: 'NECO (SSCE)',
    title: 'How to Check NECO Results & Latest SSCE Updates | Edutech Consult',
    description:
      'Learn how to check NECO SSCE results safely on results.neco.gov.ng, view official NECO Nigeria links, registration steps, and verified examination notices.',
  },
  'waec-gce': {
    shortTitle: 'WAEC GCE',
    title: 'WAEC GCE Registration, Results Guide & Updates | Edutech Consult',
    description:
      'Check WAEC GCE private candidate results safely on waecdirect.org, follow official registration steps on registration.waecdirect.org, and read verified GCE notices.',
  },
  'neco-gce': {
    shortTitle: 'NECO GCE',
    title: 'NECO GCE (SSCE External) Results Guide & Updates | Edutech Consult',
    description:
      'Official guide to checking NECO GCE (SSCE External) results on results.neco.gov.ng, registration details, examination guidelines, and verified notices.',
  },
  'jamb-utme': {
    shortTitle: 'JAMB UTME',
    title: 'How to Check JAMB Results, CAPS Guide & UTME Updates | Edutech Consult',
    description:
      'Verified guide on how to check JAMB UTME results via SMS (55019/66019) or efacility.jamb.gov.ng, access CAPS, upload O-Level grades, and follow JAMB updates.',
  },
  nabteb: {
    shortTitle: 'NABTEB',
    title: 'How to Check NABTEB Results & Latest Updates | Edutech Consult',
    description:
      'Official guide on how to check NABTEB NBC/NTC results safely on eworld.nabteb.gov.ng, view nabteb.gov.ng links, and read verified examination notices.',
  },
  'other-exams': {
    shortTitle: 'Other Examinations',
    title: 'Other Nigerian Examinations & Verified Result Notices | Edutech Consult',
    description:
      'Read verified announcements and safety guidelines for other recognized Nigerian examinations including IJMB, JUPEB, and council assessments.',
  },
};

const STATIC_ROUTE_SEO: Record<string, { title: string; description: string; noindex?: boolean }> = {
  '/': {
    title: 'Edutech Consult – Nigerian Admissions, Scholarships & Guides',
    description:
      'Explore verified Nigerian university admission updates, scholarships, WAEC/NECO/JAMB result guides, and expert consultation with Edutech Consult.',
  },
  '/admissions': {
    title: 'Admission Updates | Edutech Consult',
    description: 'Latest Nigerian university Post-UTME, Direct Entry, cut-off marks, and JAMB CAPS admission guides.',
  },
  '/scholarships': {
    title: 'Scholarships Directory | Edutech Consult',
    description:
      'Undergraduate and postgraduate scholarships for Nigerian students from national and international sponsors.',
  },
  '/results': {
    title: 'WAEC, NECO & JAMB Results Guides | Edutech Consult',
    description: 'Step-by-step guides for checking WAEC, NECO, NABTEB, and JAMB results safely and uploading to CAPS.',
  },
  '/universities': {
    title: 'Universities & Polytechnics Directory | Edutech Consult',
    description: 'Compare Nigerian federal, state, and private universities plus polytechnics by benchmark and courses.',
  },
  '/resources': {
    title: 'Study Resources & Subject Combinations | Edutech Consult',
    description: 'Structured study timetables, UTME subject combination guides, and O-level verification checklists.',
  },
  '/consultation': {
    title: 'Admission Consultation | Edutech Consult',
    description: 'Submit your student consultation request for clear, independent admission and scholarship guidance.',
  },
  '/about': {
    title: 'About Us | Edutech Consult',
    description:
      'Learn about Edutech Consult’s editorial standards and commitment to transparent Nigerian education support.',
  },
  '/founder': {
    title: 'Meet the Founder – Obasa Toheeb O. | Edutech Consult',
    description:
      'The person behind Edutech Consult. Learn about our leadership, mission, and vision for accessible Nigerian education guidance.',
  },
  '/contact': {
    title: 'Contact Us | Edutech Consult',
    description: 'Reach the Edutech Consult advisory desk by email, contact form, or WhatsApp.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Edutech Consult',
    description:
      'Privacy policy covering enquiry data, Brevo newsletters, Paystack payments, cookies, Google AdSense disclosures, and NDPA rights.',
  },
  '/terms': {
    title: 'Terms and Conditions | Edutech Consult',
    description:
      'Terms and conditions for using Edutech Consult educational guides, external links, and optional advisory services.',
  },
  '/disclaimer': {
    title: 'Disclaimer | Edutech Consult',
    description:
      'Editorial independence, official source verification, outcome disclaimer, and advertising disclosures for Edutech Consult.',
  },
  '/search': {
    title: 'Search Archive | Edutech Consult',
    description: 'Search Edutech Consult articles, admission updates, scholarships, universities, and study resources.',
    noindex: true,
  },
  '/unsubscribe': {
    title: 'Newsletter Unsubscribe | Edutech Consult',
    description: 'Manage or unsubscribe your email address from the Edutech Consult weekly education briefing.',
    noindex: true,
  },
  '/admin': {
    title: 'Admin Dashboard | Edutech Consult',
    description: 'Protected administrator console for Edutech Consult.',
    noindex: true,
  },
  '/admin/login': {
    title: 'Admin Login | Edutech Consult',
    description: 'Protected administrator sign-in for Edutech Consult.',
    noindex: true,
  },
};

interface PublishedArticleMeta {
  slug: string;
  title: string;
  seoTitle: string;
  excerpt: string;
  metaDescription: string;
  category: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  imageUrl: string;
  tags: string[];
}

interface PublishedScholarshipMeta {
  slug: string;
  title: string;
  seoTitle: string;
  shortDescription: string;
  metaDescription: string;
  institution: string;
  country: string;
  studyLevel: string;
  fundingType: string;
  openingDate: string;
  deadline: string;
  officialApplicationUrl: string;
  featuredImageUrl: string;
  updatedAt: string;
}

interface PublishedInstitutionMeta {
  slug: string;
  name: string;
  shortName: string;
  type: string;
  state: string;
  city: string;
  overview: string;
  seoTitle: string;
  metaDescription: string;
  logoUrl: string;
  officialWebsiteUrl: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  updatedAt: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const articleCache = new Map<string, CacheEntry<PublishedArticleMeta | null>>();
const scholarshipCache = new Map<string, CacheEntry<PublishedScholarshipMeta | null>>();
const institutionCache = new Map<string, CacheEntry<PublishedInstitutionMeta | null>>();
let sitemapCache: CacheEntry<Array<{ slug: string; publishedAt: string }>> | null = null;
let scholarshipSitemapCache: CacheEntry<Array<{ slug: string; updatedAt: string }>> | null = null;
let institutionSitemapCache: CacheEntry<Array<{ slug: string; updatedAt: string }>> | null = null;
let adsenseIdCache: CacheEntry<string> | null = null;
const CACHE_TTL_MS = 60 * 1000;
const ADSENSE_PUB_RE = /^ca-pub-\d{10,20}$/;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9-]{2,160}$/;

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeJsonLd(data: unknown): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
}

function getBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && (envUrl.startsWith('https://') || envUrl.startsWith('http://')) && !envUrl.includes('MY_APP_URL')) {
    return envUrl;
  }
  const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function toSafeAbsoluteUrl(rawUrl: string | undefined, baseUrl: string, fallbackPath: string): string {
  const val = (rawUrl || '').trim();
  if (val.startsWith('https://') || val.startsWith('http://')) {
    return val;
  }
  if (/^\/[a-zA-Z0-9_\-/.]+$/.test(val)) {
    return `${baseUrl}${val}`;
  }
  return `${baseUrl}${fallbackPath}`;
}

function readFirestoreString(fields: Record<string, unknown>, key: string): string {
  const entry = fields[key] as { stringValue?: string } | undefined;
  return typeof entry?.stringValue === 'string' ? entry.stringValue : '';
}

function readFirestoreStringArray(fields: Record<string, unknown>, key: string): string[] {
  const entry = fields[key] as { arrayValue?: { values?: Array<{ stringValue?: string }> } } | undefined;
  const values = entry?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values.map((v) => v?.stringValue).filter((v): v is string => typeof v === 'string');
}

async function fetchPublishedArticleMeta(slug: string): Promise<PublishedArticleMeta | null> {
  if (!SLUG_RE.test(slug)) return null;
  const cached = articleCache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'articles' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'Published' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slug },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) {
      articleCache.set(slug, { value: null, expiresAt: Date.now() + 15000 });
      return null;
    }

    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, unknown>; updateTime?: string } }>;
    const doc = rows.find((r) => r.document?.fields)?.document;
    if (!doc?.fields) {
      articleCache.set(slug, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const f = doc.fields;
    const status = readFirestoreString(f, 'status');
    // Double-check draft privacy defensively before returning metadata
    if (status !== 'Published') {
      articleCache.set(slug, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const meta: PublishedArticleMeta = {
      slug: readFirestoreString(f, 'slug') || slug,
      title: readFirestoreString(f, 'title'),
      seoTitle: readFirestoreString(f, 'seoTitle'),
      excerpt: readFirestoreString(f, 'excerpt'),
      metaDescription: readFirestoreString(f, 'metaDescription'),
      category: readFirestoreString(f, 'category') || 'Admission Updates',
      author: readFirestoreString(f, 'author') || 'Edutech Editorial Desk',
      publishedAt: readFirestoreString(f, 'publishedAt'),
      updatedAt: (doc.updateTime || '').slice(0, 10) || readFirestoreString(f, 'publishedAt'),
      imageUrl: readFirestoreString(f, 'imageUrl'),
      tags: readFirestoreStringArray(f, 'tags'),
    };
    articleCache.set(slug, { value: meta, expiresAt: Date.now() + CACHE_TTL_MS });
    return meta;
  } catch {
    return null;
  }
}

async function fetchPublishedArticleSlugs(): Promise<Array<{ slug: string; publishedAt: string }>> {
  if (sitemapCache && sitemapCache.expiresAt > Date.now()) {
    return sitemapCache.value;
  }
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'articles' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'Published' },
            },
          },
          select: {
            fields: [
              { fieldPath: 'slug' },
              { fieldPath: 'publishedAt' },
              { fieldPath: 'status' },
            ],
          },
          limit: 200,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) return [];
    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, unknown> } }>;
    const items = rows
      .map((r) => r.document?.fields)
      .filter((f): f is Record<string, unknown> => Boolean(f) && readFirestoreString(f!, 'status') === 'Published')
      .map((f) => ({
        slug: readFirestoreString(f, 'slug'),
        publishedAt: readFirestoreString(f, 'publishedAt'),
      }))
      .filter((item) => SLUG_RE.test(item.slug));

    sitemapCache = { value: items, expiresAt: Date.now() + CACHE_TTL_MS };
    return items;
  } catch {
    return [];
  }
}

async function fetchPublishedScholarshipMeta(slug: string): Promise<PublishedScholarshipMeta | null> {
  if (!SLUG_RE.test(slug)) return null;
  const cached = scholarshipCache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'scholarships' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'Published' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slug },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) {
      scholarshipCache.set(slug, { value: null, expiresAt: Date.now() + 15000 });
      return null;
    }

    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, unknown>; updateTime?: string } }>;
    const doc = rows.find((r) => r.document?.fields)?.document;
    if (!doc?.fields) {
      scholarshipCache.set(slug, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const f = doc.fields;
    // Double-check draft privacy defensively before returning metadata
    if (readFirestoreString(f, 'status') !== 'Published') {
      scholarshipCache.set(slug, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const meta: PublishedScholarshipMeta = {
      slug: readFirestoreString(f, 'slug') || slug,
      title: readFirestoreString(f, 'title'),
      seoTitle: readFirestoreString(f, 'seoTitle'),
      shortDescription: readFirestoreString(f, 'shortDescription'),
      metaDescription: readFirestoreString(f, 'metaDescription'),
      institution: readFirestoreString(f, 'institution'),
      country: readFirestoreString(f, 'country'),
      studyLevel: readFirestoreString(f, 'studyLevel'),
      fundingType: readFirestoreString(f, 'fundingType'),
      openingDate: readFirestoreString(f, 'openingDate'),
      deadline: readFirestoreString(f, 'deadline'),
      officialApplicationUrl: readFirestoreString(f, 'officialApplicationUrl'),
      featuredImageUrl: readFirestoreString(f, 'featuredImageUrl'),
      updatedAt: (doc.updateTime || '').slice(0, 10),
    };
    scholarshipCache.set(slug, { value: meta, expiresAt: Date.now() + CACHE_TTL_MS });
    return meta;
  } catch {
    return null;
  }
}

async function fetchPublishedScholarshipSlugs(): Promise<Array<{ slug: string; updatedAt: string }>> {
  if (scholarshipSitemapCache && scholarshipSitemapCache.expiresAt > Date.now()) {
    return scholarshipSitemapCache.value;
  }
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'scholarships' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'Published' },
            },
          },
          select: {
            fields: [
              { fieldPath: 'slug' },
              { fieldPath: 'status' },
            ],
          },
          limit: 200,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) return [];
    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, unknown>; updateTime?: string } }>;
    const items = rows
      .filter((r) => Boolean(r.document?.fields) && readFirestoreString(r.document!.fields!, 'status') === 'Published')
      .map((r) => ({
        slug: readFirestoreString(r.document!.fields!, 'slug'),
        updatedAt: (r.document?.updateTime || '').slice(0, 10),
      }))
      .filter((item) => SLUG_RE.test(item.slug));

    scholarshipSitemapCache = { value: items, expiresAt: Date.now() + CACHE_TTL_MS };
    return items;
  } catch {
    return [];
  }
}

async function fetchPublishedInstitutionMeta(slug: string): Promise<PublishedInstitutionMeta | null> {
  if (!SLUG_RE.test(slug)) return null;
  const cached = institutionCache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'institutions' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'Published' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slug },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) {
      institutionCache.set(slug, { value: null, expiresAt: Date.now() + 15000 });
      return null;
    }

    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, unknown>; updateTime?: string } }>;
    const doc = rows.find((r) => r.document?.fields)?.document;
    if (!doc?.fields) {
      institutionCache.set(slug, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const f = doc.fields;
    // Double-check draft privacy defensively before returning metadata
    if (readFirestoreString(f, 'status') !== 'Published') {
      institutionCache.set(slug, { value: null, expiresAt: Date.now() + CACHE_TTL_MS });
      return null;
    }

    const meta: PublishedInstitutionMeta = {
      slug: readFirestoreString(f, 'slug') || slug,
      name: readFirestoreString(f, 'name'),
      shortName: readFirestoreString(f, 'shortName'),
      type: readFirestoreString(f, 'type'),
      state: readFirestoreString(f, 'state'),
      city: readFirestoreString(f, 'city'),
      overview: readFirestoreString(f, 'overview'),
      seoTitle: readFirestoreString(f, 'seoTitle'),
      metaDescription: readFirestoreString(f, 'metaDescription'),
      logoUrl: readFirestoreString(f, 'logoUrl'),
      officialWebsiteUrl: readFirestoreString(f, 'officialWebsiteUrl'),
      contactEmail: readFirestoreString(f, 'contactEmail'),
      contactPhone: readFirestoreString(f, 'contactPhone'),
      contactAddress: readFirestoreString(f, 'contactAddress'),
      updatedAt: (doc.updateTime || '').slice(0, 10),
    };
    institutionCache.set(slug, { value: meta, expiresAt: Date.now() + CACHE_TTL_MS });
    return meta;
  } catch {
    return null;
  }
}

async function fetchPublishedInstitutionSlugs(): Promise<Array<{ slug: string; updatedAt: string }>> {
  if (institutionSitemapCache && institutionSitemapCache.expiresAt > Date.now()) {
    return institutionSitemapCache.value;
  }
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'institutions' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'Published' },
            },
          },
          select: {
            fields: [
              { fieldPath: 'slug' },
              { fieldPath: 'status' },
            ],
          },
          limit: 300,
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) return [];
    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, unknown>; updateTime?: string } }>;
    const items = rows
      .filter((r) => Boolean(r.document?.fields) && readFirestoreString(r.document!.fields!, 'status') === 'Published')
      .map((r) => ({
        slug: readFirestoreString(r.document!.fields!, 'slug'),
        updatedAt: (r.document?.updateTime || '').slice(0, 10),
      }))
      .filter((item) => SLUG_RE.test(item.slug));

    institutionSitemapCache = { value: items, expiresAt: Date.now() + CACHE_TTL_MS };
    return items;
  } catch {
    return [];
  }
}

function injectHeadMetadata(
  html: string,
  meta: {
    title: string;
    description: string;
    canonicalUrl: string;
    ogType: 'website' | 'article';
    ogImage: string;
    noindex?: boolean;
    publishedTime?: string;
    articleSection?: string;
    adsensePublisherId?: string;
    jsonLd?: unknown;
  }
): string {
  const cleanTitle = escapeHtml(meta.title);
  const cleanDesc = escapeHtml(meta.description);
  const cleanUrl = escapeHtml(meta.canonicalUrl);
  const cleanImg = escapeHtml(meta.ogImage);
  const cleanAdsense =
    meta.adsensePublisherId && ADSENSE_PUB_RE.test(meta.adsensePublisherId)
      ? escapeHtml(meta.adsensePublisherId)
      : '';

  // Replace existing default title & social meta tags cleanly
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${cleanTitle}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<meta\s+name="google-adsense-account"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:type"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:title"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:description"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:url"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:image"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:title"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:description"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:image"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '');

  const injectedLines = [
    `<meta name="description" content="${cleanDesc}" />`,
    cleanAdsense ? `<meta name="google-adsense-account" content="${cleanAdsense}" />` : '',
    `<link rel="canonical" href="${cleanUrl}" />`,
    meta.noindex ? `<meta name="robots" content="noindex, nofollow" />` : '',
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:title" content="${cleanTitle}" />`,
    `<meta property="og:description" content="${cleanDesc}" />`,
    `<meta property="og:url" content="${cleanUrl}" />`,
    `<meta property="og:image" content="${cleanImg}" />`,
    meta.publishedTime ? `<meta property="article:published_time" content="${escapeHtml(meta.publishedTime)}" />` : '',
    meta.articleSection ? `<meta property="article:section" content="${escapeHtml(meta.articleSection)}" />` : '',
    `<meta name="twitter:title" content="${cleanTitle}" />`,
    `<meta name="twitter:description" content="${cleanDesc}" />`,
    `<meta name="twitter:image" content="${cleanImg}" />`,
    meta.jsonLd
      ? `<script type="application/ld+json" id="edutech-article-schema">${escapeJsonLd(meta.jsonLd)}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  out = out.replace('</head>', `    ${injectedLines}\n  </head>`);
  return out;
}

async function fetchAdsensePublisherId(): Promise<string> {
  if (adsenseIdCache && adsenseIdCache.expiresAt > Date.now()) {
    return adsenseIdCache.value;
  }
  const envFallback = (process.env.ADSENSE_PUBLISHER_ID || '').trim();
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}/documents/site_settings/main`;
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) {
      const val = ADSENSE_PUB_RE.test(envFallback) ? envFallback : '';
      adsenseIdCache = { value: val, expiresAt: Date.now() + 20_000 };
      return val;
    }
    const doc = (await response.json()) as { fields?: Record<string, unknown> };
    const stored = doc.fields ? readFirestoreString(doc.fields, 'adsensePublisherId').trim() : '';
    const effective = ADSENSE_PUB_RE.test(stored)
      ? stored
      : ADSENSE_PUB_RE.test(envFallback)
        ? envFallback
        : '';
    adsenseIdCache = { value: effective, expiresAt: Date.now() + CACHE_TTL_MS };
    return effective;
  } catch {
    const val = ADSENSE_PUB_RE.test(envFallback) ? envFallback : '';
    adsenseIdCache = { value: val, expiresAt: Date.now() + 15_000 };
    return val;
  }
}

// Simple in-memory sliding-window rate limiter for public newsletter routes
const rateHits = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  // Periodically prune expired IP buckets to keep memory bounded
  if (rateHits.size > 500) {
    for (const [key, timestamps] of rateHits.entries()) {
      const fresh = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
      if (fresh.length === 0) rateHits.delete(key);
      else rateHits.set(key, fresh);
    }
  }
  const hits = (rateHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_MAX_REQUESTS) {
    rateHits.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateHits.set(ip, hits);
  return false;
}

function stripOuterQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const DEFAULT_ADMIN_NOTIFICATION_EMAIL = 'toheebomolade123@gmail.com';

function getBrevoConfig() {
  const apiKey = stripOuterQuotes(process.env.BREVO_API_KEY || '');
  const listRaw = stripOuterQuotes(process.env.BREVO_LIST_ID || '');
  const normalizedList = listRaw.replace(/^#/, '').trim();
  const parsedListId = /^\d+$/.test(normalizedList) ? Number(normalizedList) : undefined;
  const senderEmail = stripOuterQuotes(process.env.BREVO_SENDER_EMAIL || '').toLowerCase();
  const senderValid = senderEmail.length > 4 && EMAIL_RE.test(senderEmail);
  const adminEmailRaw = stripOuterQuotes(process.env.ADMIN_NOTIFICATION_EMAIL || '').toLowerCase();
  const adminEmailValid = adminEmailRaw.length > 4 && EMAIL_RE.test(adminEmailRaw);

  return {
    configured: apiKey.length > 10,
    apiKey,
    listRawPresent: listRaw.length > 0,
    listId: parsedListId,
    senderPresent: senderEmail.length > 0,
    senderEmail: senderValid ? senderEmail : undefined,
    adminNotificationEmail: adminEmailValid
      ? adminEmailRaw
      : DEFAULT_ADMIN_NOTIFICATION_EMAIL || (senderValid ? senderEmail : undefined),
  };
}

const ADMISSION_INSTITUTION_TYPE_SET = new Set(['University', 'Polytechnic', 'College of Education']);
const OLEVEL_TYPE_SET = new Set(['WAEC', 'NECO', 'WAEC & NECO', 'GCE', 'NABTEB', 'Awaiting Result']);
const ADMISSION_SERVICE_SET = new Set([
  'Post-UTME registration',
  'Direct Entry registration',
  'Change of institution/course guidance',
  'Admission eligibility assessment',
  'O-Level result upload guidance',
  'Admission status guidance',
  'General admission consultation',
]);
const ADMISSION_REF_RE = /^ETC-[A-Z0-9]{6,12}$/;

function normalizeWaDigits(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

async function sendBrevoTransactionalEmail(params: {
  apiKey: string;
  senderEmail: string;
  toEmail: string;
  toName?: string;
  replyToEmail?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}): Promise<{ sent: boolean; errorCode?: string }> {
  try {
    const body: Record<string, unknown> = {
      sender: { name: 'Edutech Consult', email: params.senderEmail },
      to: [params.toName ? { email: params.toEmail, name: params.toName } : { email: params.toEmail }],
      subject: params.subject,
      htmlContent: params.htmlContent,
      textContent: params.textContent,
    };
    if (params.replyToEmail && EMAIL_RE.test(params.replyToEmail)) {
      body.replyTo = { email: params.replyToEmail };
    }
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': params.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return { sent: true };
    const errBody = (await res.json().catch(() => ({}))) as { code?: string };
    console.error('Brevo email HTTP status:', res.status, 'code:', errBody.code || 'unknown');
    return { sent: false, errorCode: errBody.code || `http_${res.status}` };
  } catch {
    return { sent: false, errorCode: 'network_error' };
  }
}

function buildWelcomeEmailHtml(unsubscribeUrl: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E2E8F0;">
            <tr>
              <td style="background:#0F2942;padding:24px 28px;">
                <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#D4AF37;font-weight:bold;">
                  Edutech Consult
                </p>
                <h1 style="margin:8px 0 0 0;font-family:Georgia,serif;font-size:24px;color:#FFFFFF;line-height:1.25;">
                  Welcome to the Weekly Education Briefing
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;font-size:15px;line-height:1.6;color:#334155;">
                <p style="margin:0 0 16px 0;">Thank you for subscribing to Edutech Consult.</p>
                <p style="margin:0 0 16px 0;">
                  You will receive concise updates covering Nigerian university admissions, Post-UTME screening notices,
                  scholarship opportunities, and WAEC, NECO, and JAMB result guides.
                </p>
                <p style="margin:0 0 24px 0;font-size:13px;color:#475569;">
                  Reminder: Edutech Consult is an independent education information and advisory platform. Always verify
                  official deadlines and application requirements on institutional portals.
                </p>
                <p style="margin:0;border-top:1px solid #E2E8F0;padding-top:16px;font-size:12px;color:#64748B;">
                  You received this email because you subscribed with consent at Edutech Consult.
                  <br />
                  To stop receiving future emails, visit
                  <a href="${escapeHtml(unsubscribeUrl)}" style="color:#0F2942;font-weight:bold;">Unsubscribe</a>.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendWelcomeEmail(
  apiKey: string,
  senderEmail: string,
  recipientEmail: string,
  baseUrl: string
): Promise<{ sent: boolean; errorCode?: string }> {
  const unsubscribeUrl = `${baseUrl}/unsubscribe`;
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Edutech Consult', email: senderEmail },
        to: [{ email: recipientEmail }],
        subject: 'Welcome to Edutech Consult Weekly Briefing',
        htmlContent: buildWelcomeEmailHtml(unsubscribeUrl),
        textContent:
          `Thank you for subscribing to Edutech Consult.\n\n` +
          `You will receive concise updates on Nigerian university admissions, scholarships, and WAEC/NECO/JAMB exam guides.\n\n` +
          `To unsubscribe anytime, visit: ${unsubscribeUrl}`,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      return { sent: true };
    }
    const errBody = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
    console.error('Brevo welcome email HTTP status:', res.status, 'code:', errBody.code || 'unknown');
    return { sent: false, errorCode: errBody.code || `http_${res.status}` };
  } catch {
    return { sent: false, errorCode: 'network_error' };
  }
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  // Baseline HTTP security headers (omit X-Frame-Options to remain compatible with embedded previews)
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  // ---------- Paystack Server-Side Config & Verification Helpers ----------
  const processedPaymentRefs = new Set<string>();
  const pendingPaymentIntents = new Map<
    string,
    {
      reference: string;
      serviceId: string;
      serviceName: string;
      expectedAmountKobo: number;
      studentName: string;
      studentEmail: string;
      studentPhone: string;
      admissionRequestId?: string;
      admissionReference?: string;
    }
  >();

  let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

  function getPaystackConfig() {
    const secretKey = stripOuterQuotes(process.env.PAYSTACK_SECRET_KEY || '');
    const publicKey = stripOuterQuotes(process.env.PAYSTACK_PUBLIC_KEY || '');
    const validSecret = secretKey.startsWith('sk_test_') || secretKey.startsWith('sk_live_');
    const validPublic = publicKey.startsWith('pk_test_') || publicKey.startsWith('pk_live_');
    const mode: 'test' | 'live' | 'unconfigured' = !validSecret
      ? 'unconfigured'
      : secretKey.startsWith('sk_live_')
        ? 'live'
        : 'test';
    return {
      configured: validSecret,
      secretKey: validSecret ? secretKey : '',
      publicKey: validPublic ? publicKey : '',
      mode,
    };
  }

  async function fetchFirebasePublicCerts(): Promise<Record<string, string>> {
    if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
      return cachedCerts.certs;
    }
    const res = await fetch(
      'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
      { signal: AbortSignal.timeout(6000) }
    );
    if (!res.ok) throw new Error('Unable to fetch Firebase public keys');
    const certs = (await res.json()) as Record<string, string>;
    const cc = res.headers.get('cache-control') || '';
    const maxAgeMatch = cc.match(/max-age=(\d+)/);
    const maxAgeMs = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]) * 1000, 3600_000) : 1800_000;
    cachedCerts = { certs, expiresAt: Date.now() + maxAgeMs };
    return certs;
  }

  async function verifyAdminBearerToken(req: Request): Promise<{ uid: string; email: string } | null> {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    try {
      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
        alg?: string;
        kid?: string;
      };
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
        aud?: string;
        iss?: string;
        sub?: string;
        email?: string;
        email_verified?: boolean;
        exp?: number;
        iat?: number;
      };
      if (header.alg !== 'RS256' || !header.kid) return null;
      const nowSec = Math.floor(Date.now() / 1000);
      if (
        payload.aud !== PROJECT_ID ||
        payload.iss !== `https://securetoken.google.com/${PROJECT_ID}` ||
        !payload.sub ||
        typeof payload.exp !== 'number' ||
        payload.exp <= nowSec ||
        typeof payload.iat !== 'number' ||
        payload.iat > nowSec + 300 ||
        payload.email_verified !== true ||
        !payload.email
      ) {
        return null;
      }

      const certs = await fetchFirebasePublicCerts();
      const cert = certs[header.kid];
      if (!cert) return null;

      const verifier = crypto.createVerify('RSA-SHA256');
      verifier.update(`${parts[0]}.${parts[1]}`);
      verifier.end();
      const sigOk = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
      if (!sigOk) return null;

      if (payload.email.toLowerCase() === 'toheebomolade123@gmail.com') {
        return { uid: payload.sub, email: payload.email.toLowerCase() };
      }

      // Check Firestore /admins/{uid} using caller's own verified ID token (respects firestore.rules)
      const adminDocRes = await fetch(
        `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${encodeURIComponent(
          DATABASE_ID
        )}/documents/admins/${encodeURIComponent(payload.sub)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(5000),
        }
      );
      if (adminDocRes.ok) {
        return { uid: payload.sub, email: payload.email.toLowerCase() };
      }
      return null;
    } catch {
      return null;
    }
  }

  async function fetchActiveServiceFromFirestore(
    serviceId: string
  ): Promise<{ id: string; name: string; priceNgn: number } | null> {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(serviceId)) return null;
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${encodeURIComponent(
        DATABASE_ID
      )}/documents/services/${encodeURIComponent(serviceId)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return null;
      const doc = (await res.json()) as {
        fields?: Record<
          string,
          { stringValue?: string; booleanValue?: boolean; integerValue?: string; doubleValue?: number }
        >;
      };
      const f = doc.fields || {};
      if (f.active?.booleanValue !== true) return null;
      const name = f.name?.stringValue?.trim() || '';
      const rawPrice =
        typeof f.priceNgn?.doubleValue === 'number'
          ? f.priceNgn.doubleValue
          : f.priceNgn?.integerValue
            ? Number(f.priceNgn.integerValue)
            : NaN;
      if (!name || !Number.isFinite(rawPrice) || rawPrice < 100 || rawPrice > 10000000) {
        return null;
      }
      return { id: serviceId, name, priceNgn: Math.round(rawPrice) };
    } catch {
      return null;
    }
  }

  const PAYMENT_REF_RE = /^ETC-PAY-[A-Za-z0-9_-]{6,40}$/;

  interface VerifiedPaystackResult {
    reference: string;
    verified: boolean;
    status: 'pending' | 'success' | 'failed' | 'abandoned' | 'reversed' | 'amount_mismatch';
    amountKobo: number;
    amountNgn: number;
    currency: string;
    serviceId: string;
    serviceName: string;
    studentName: string;
    studentEmail: string;
    studentPhone?: string;
    admissionRequestId?: string;
    admissionReference?: string;
    gatewayResponse?: string;
    channel?: string;
    mode: 'test' | 'live';
    paidAtIso?: string;
    verifiedAtIso: string;
  }

  async function verifyPaystackTransaction(
    reference: string,
    secretKey: string,
    mode: 'test' | 'live'
  ): Promise<VerifiedPaystackResult | null> {
    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(9000),
      }
    );
    if (!res.ok) return null;

    const json = (await res.json().catch(() => ({}))) as {
      status?: boolean;
      data?: {
        reference?: string;
        status?: string;
        amount?: number;
        currency?: string;
        gateway_response?: string;
        channel?: string;
        paid_at?: string | null;
        customer?: { email?: string; first_name?: string; last_name?: string; phone?: string };
        metadata?: Record<string, unknown>;
      };
    };

    const tx = json.data;
    if (!json.status || !tx || !tx.reference) return null;

    const meta = (tx.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}) as Record<
      string,
      unknown
    >;
    const cached = pendingPaymentIntents.get(reference);
    const amountKobo = typeof tx.amount === 'number' && Number.isFinite(tx.amount) ? Math.round(tx.amount) : 0;
    const expectedRaw =
      typeof meta.expectedAmountKobo === 'number'
        ? meta.expectedAmountKobo
        : cached?.expectedAmountKobo;
    const currency = typeof tx.currency === 'string' ? tx.currency.toUpperCase() : '';
    const refMatches = tx.reference === reference;
    const currencyOk = currency === 'NGN';
    const amountOk =
      typeof expectedRaw === 'number' && expectedRaw > 0
        ? amountKobo === Math.round(expectedRaw)
        : amountKobo > 0;

    let normalizedStatus: VerifiedPaystackResult['status'] = 'pending';
    const psStatus = (tx.status || '').toLowerCase();
    if (psStatus === 'success') {
      normalizedStatus = refMatches && currencyOk && amountOk ? 'success' : 'amount_mismatch';
    } else if (psStatus === 'failed') {
      normalizedStatus = 'failed';
    } else if (psStatus === 'abandoned') {
      normalizedStatus = 'abandoned';
    } else if (psStatus === 'reversed') {
      normalizedStatus = 'reversed';
    } else {
      normalizedStatus = 'pending';
    }

    const metaStr = (k: string, max: number) =>
      typeof meta[k] === 'string' ? (meta[k] as string).trim().slice(0, max) : '';

    return {
      reference: tx.reference,
      verified: normalizedStatus === 'success',
      status: normalizedStatus,
      amountKobo,
      amountNgn: Math.round(amountKobo / 100),
      currency: currency || 'NGN',
      serviceId: metaStr('serviceId', 128) || cached?.serviceId || 'service',
      serviceName: metaStr('serviceName', 160) || cached?.serviceName || 'Admission Consultation',
      studentName:
        metaStr('studentName', 120) ||
        cached?.studentName ||
        [tx.customer?.first_name, tx.customer?.last_name].filter(Boolean).join(' ').trim() ||
        'Student',
      studentEmail: (metaStr('studentEmail', 160) || cached?.studentEmail || tx.customer?.email || '').toLowerCase(),
      studentPhone: metaStr('studentPhone', 30) || cached?.studentPhone || tx.customer?.phone || undefined,
      admissionRequestId: metaStr('admissionRequestId', 128) || cached?.admissionRequestId || undefined,
      admissionReference: metaStr('admissionReference', 32) || cached?.admissionReference || undefined,
      gatewayResponse: typeof tx.gateway_response === 'string' ? tx.gateway_response.slice(0, 240) : undefined,
      channel: typeof tx.channel === 'string' ? tx.channel.slice(0, 60) : undefined,
      mode,
      paidAtIso: typeof tx.paid_at === 'string' ? tx.paid_at.slice(0, 40) : undefined,
      verifiedAtIso: new Date().toISOString(),
    };
  }

  async function sendPaymentEmailsOnce(result: VerifiedPaystackResult) {
    if (result.status !== 'success') return { duplicate: true, emailsSent: false };
    if (processedPaymentRefs.has(result.reference)) {
      return { duplicate: true, emailsSent: false };
    }
    processedPaymentRefs.add(result.reference);

    const brevo = getBrevoConfig();
    if (!brevo.configured || !brevo.senderEmail) {
      return { duplicate: false, emailsSent: false };
    }

    const amountFormatted = `₦${result.amountNgn.toLocaleString('en-NG')}`;
    const studentHtml = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;"><tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E2E8F0;">
        <tr><td style="background:#0F2942;padding:24px 28px;">
          <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#D4AF37;font-weight:bold;">Edutech Consult</p>
          <h1 style="margin:8px 0 0 0;font-family:Georgia,serif;font-size:22px;color:#FFFFFF;">Payment Confirmed</h1>
        </td></tr>
        <tr><td style="padding:28px;font-size:14px;line-height:1.65;color:#334155;">
          <p style="margin:0 0 12px 0;">Hello <strong>${escapeHtml(result.studentName)}</strong>,</p>
          <p style="margin:0 0 16px 0;">Your payment has been verified securely with Paystack. Here is your receipt summary:</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-size:13px;margin:0 0 18px 0;">
            <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Transaction Reference</td><td style="border-bottom:1px solid #E2E8F0;font-family:monospace;font-weight:bold;">${escapeHtml(result.reference)}</td></tr>
            ${result.admissionReference ? `<tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Enquiry Reference</td><td style="border-bottom:1px solid #E2E8F0;font-family:monospace;">${escapeHtml(result.admissionReference)}</td></tr>` : ''}
            <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Service Purchased</td><td style="border-bottom:1px solid #E2E8F0;font-weight:bold;">${escapeHtml(result.serviceName)}</td></tr>
            <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Amount Paid</td><td style="border-bottom:1px solid #E2E8F0;font-weight:bold;">${escapeHtml(amountFormatted)} (${escapeHtml(result.currency)})</td></tr>
          </table>
          <p style="margin:0;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:14px;">Reminder: Edutech Consult will never ask for your JAMB password, email password, or OTP codes.</p>
        </td></tr>
      </table></td></tr></table></body></html>`;

    const adminHtml = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 16px;"><tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E2E8F0;">
        <tr><td style="background:#0F2942;padding:20px 24px;">
          <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#D4AF37;font-weight:bold;">Paystack Payment Verified (${escapeHtml(result.mode.toUpperCase())})</p>
          <h1 style="margin:6px 0 0 0;font-family:Georgia,serif;font-size:20px;color:#FFFFFF;">${escapeHtml(amountFormatted)} — ${escapeHtml(result.studentName)}</h1>
        </td></tr>
        <tr><td style="padding:24px;font-size:13px;line-height:1.6;color:#334155;">
          <p style="margin:0 0 6px 0;"><strong>Reference:</strong> <code>${escapeHtml(result.reference)}</code></p>
          ${result.admissionReference ? `<p style="margin:0 0 6px 0;"><strong>Enquiry Ref:</strong> <code>${escapeHtml(result.admissionReference)}</code></p>` : ''}
          <p style="margin:0 0 6px 0;"><strong>Student Email:</strong> ${escapeHtml(result.studentEmail)}</p>
          <p style="margin:0 0 6px 0;"><strong>Service:</strong> ${escapeHtml(result.serviceName)}</p>
          <p style="margin:0;"><strong>Channel:</strong> ${escapeHtml(result.channel || 'Paystack')}</p>
        </td></tr>
      </table></td></tr></table></body></html>`;

    await Promise.all([
      result.studentEmail && EMAIL_RE.test(result.studentEmail)
        ? sendBrevoTransactionalEmail({
            apiKey: brevo.apiKey,
            senderEmail: brevo.senderEmail,
            toEmail: result.studentEmail,
            toName: result.studentName,
            subject: `Payment Receipt (${result.reference}) — Edutech Consult`,
            htmlContent: studentHtml,
            textContent: `Hello ${result.studentName},\n\nPayment verified: ${amountFormatted} (${result.currency}) for ${result.serviceName}.\nReference: ${result.reference}\n${result.admissionReference ? `Enquiry Ref: ${result.admissionReference}\n` : ''}\nEdutech Consult`,
          })
        : Promise.resolve({ sent: false }),
      brevo.adminNotificationEmail
        ? sendBrevoTransactionalEmail({
            apiKey: brevo.apiKey,
            senderEmail: brevo.senderEmail,
            toEmail: brevo.adminNotificationEmail,
            subject: `[Payment ${result.mode.toUpperCase()}] ${amountFormatted} — ${result.reference}`,
            htmlContent: adminHtml,
            textContent: `Verified Paystack payment (${result.mode})\nAmount: ${amountFormatted}\nStudent: ${result.studentName} (${result.studentEmail})\nService: ${result.serviceName}\nReference: ${result.reference}`,
          })
        : Promise.resolve({ sent: false }),
    ]);

    return { duplicate: false, emailsSent: true };
  }

  // Paystack Webhook MUST receive exact raw JSON bytes for HMAC-SHA512 signature check
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    async (req: Request, res: Response) => {
      const ps = getPaystackConfig();
      if (!ps.configured) {
        res.status(503).json({ ok: false, message: 'Paystack webhook not configured.' });
        return;
      }

      const signature = req.headers['x-paystack-signature'];
      const rawBody = req.body;
      if (typeof signature !== 'string' || !Buffer.isBuffer(rawBody) || rawBody.length === 0) {
        res.status(401).json({ ok: false, message: 'Missing webhook signature.' });
        return;
      }

      const expectedHex = crypto.createHmac('sha512', ps.secretKey).update(rawBody).digest('hex');
      const sigBuf = Buffer.from(signature, 'utf8');
      const expectedBuf = Buffer.from(expectedHex, 'utf8');
      if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        res.status(401).json({ ok: false, message: 'Invalid webhook signature.' });
        return;
      }

      let event: { event?: string; data?: { reference?: string } } = {};
      try {
        event = JSON.parse(rawBody.toString('utf8')) as { event?: string; data?: { reference?: string } };
      } catch {
        res.status(400).json({ ok: false, message: 'Malformed webhook payload.' });
        return;
      }

      const ref = typeof event.data?.reference === 'string' ? event.data.reference.trim() : '';
      if (event.event === 'charge.success' && PAYMENT_REF_RE.test(ref)) {
        if (processedPaymentRefs.has(ref)) {
          res.status(200).json({ received: true, duplicate: true });
          return;
        }
        try {
          const verified = await verifyPaystackTransaction(
            ref,
            ps.secretKey,
            ps.mode === 'live' ? 'live' : 'test'
          );
          if (verified && verified.status === 'success') {
            await sendPaymentEmailsOnce(verified);
            res.status(200).json({ received: true, verified: true, status: 'success' });
            return;
          }
          res.status(200).json({
            received: true,
            verified: false,
            status: verified?.status || 'unverified',
          });
          return;
        } catch {
          res.status(500).json({ ok: false, message: 'Webhook verification retry requested.' });
          return;
        }
      }

      res.status(200).json({ received: true });
    }
  );

  app.use(express.json({ limit: '32kb' }));

  // Newsletter Provider Status (booleans only — never reveals secret values)
  app.get('/api/newsletter/status', (_req: Request, res: Response) => {
    const brevo = getBrevoConfig();
    res.json({
      provider: brevo.configured ? 'brevo' : 'firestore-only',
      brevoConfigured: brevo.configured,
      listConfigured: typeof brevo.listId === 'number',
      senderConfigured: Boolean(brevo.senderEmail),
    });
  });

  // Newsletter Subscribe via Brevo REST API (server-side secret boundary)
  app.post('/api/newsletter/subscribe', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        message: 'Too many subscription attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    // Honeypot check to silently drop automated spam
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(200).json({ ok: true, brevoConfigured: false, brevoSynced: false, status: 'subscribed' });
      return;
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const consent = body.consent === true;
    const source =
      body.source === 'article' || body.source === 'footer' ? body.source : 'homepage';

    if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
      res.status(400).json({
        ok: false,
        message: 'Please enter a valid email address.',
      });
      return;
    }

    if (!consent) {
      res.status(400).json({
        ok: false,
        message: 'Please tick the consent box to receive Edutech Consult email briefings.',
      });
      return;
    }

    const brevo = getBrevoConfig();
    if (!brevo.configured) {
      res.status(202).json({
        ok: true,
        brevoConfigured: false,
        brevoSynced: false,
        source,
        message:
          'Email saved securely to the Edutech Consult subscriber list. Live Brevo email dispatch is awaiting BREVO_API_KEY configuration in server secrets.',
      });
      return;
    }

    try {
      const contactPayload: Record<string, unknown> = {
        email,
        updateEnabled: false,
        emailBlacklisted: false,
      };
      if (typeof brevo.listId === 'number') {
        contactPayload.listIds = [brevo.listId];
      }

      const brevoRes = await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST',
        headers: {
          'api-key': brevo.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(contactPayload),
        signal: AbortSignal.timeout(8000),
      });

      if (brevoRes.status === 201 || brevoRes.status === 204) {
        // Verify contact exists and check membership in configured Brevo list
        let contactVerified = false;
        let inConfiguredList = false;
        try {
          const checkRes = await fetch(
            `https://api.brevo.com/v3/contacts/${encodeURIComponent(email)}`,
            {
              method: 'GET',
              headers: {
                'api-key': brevo.apiKey,
                Accept: 'application/json',
              },
              signal: AbortSignal.timeout(6000),
            }
          );
          if (checkRes.ok) {
            const checkData = (await checkRes.json().catch(() => ({}))) as { listIds?: number[] };
            contactVerified = true;
            if (typeof brevo.listId === 'number' && Array.isArray(checkData.listIds)) {
              inConfiguredList = checkData.listIds.includes(brevo.listId);
            }
          }
        } catch {
          // Leave verification flags false if read-back times out
        }

        // Send welcome email from configured verified sender address
        let welcomeEmailSent = false;
        let welcomeEmailError: string | undefined;
        if (brevo.senderEmail) {
          const welcomeResult = await sendWelcomeEmail(
            brevo.apiKey,
            brevo.senderEmail,
            email,
            getBaseUrl(req)
          );
          welcomeEmailSent = welcomeResult.sent;
          welcomeEmailError = welcomeResult.errorCode;
        }

        res.status(201).json({
          ok: true,
          brevoConfigured: true,
          brevoSynced: true,
          contactVerified,
          listConfigured: typeof brevo.listId === 'number',
          inConfiguredList,
          welcomeEmailSent,
          welcomeEmailError,
          status: 'subscribed',
          message: welcomeEmailSent
            ? 'Thank you for subscribing! Check your inbox for a welcome email from Edutech Consult.'
            : 'Thank you for subscribing to the Edutech Consult weekly education briefing.',
        });
        return;
      }

      const errData = (await brevoRes.json().catch(() => ({}))) as { code?: string; message?: string };
      if (brevoRes.status === 400 && errData.code === 'duplicate_parameter') {
        res.status(409).json({
          ok: false,
          duplicate: true,
          brevoConfigured: true,
          message: 'This email address is already subscribed to Edutech Consult updates.',
        });
        return;
      }

      console.error(
        'Brevo subscribe HTTP status:',
        brevoRes.status,
        'code:',
        errData.code || 'unknown'
      );

      let userMessage =
        'Our email service could not process your subscription right now. Please try again shortly.';
      if (brevoRes.status === 401 || brevoRes.status === 403) {
        userMessage =
          'Email service authorization failed. Please verify BREVO_API_KEY in server secrets.';
      } else if (brevoRes.status === 404 || errData.code === 'document_not_found') {
        userMessage =
          'Configured Brevo contact list was not found. Please verify BREVO_LIST_ID in server secrets.';
      }

      res.status(502).json({
        ok: false,
        brevoConfigured: true,
        errorCode: errData.code || `http_${brevoRes.status}`,
        message: userMessage,
      });
    } catch {
      res.status(502).json({
        ok: false,
        brevoConfigured: true,
        errorCode: 'network_error',
        message: 'Unable to reach the email service right now. Please try again shortly.',
      });
    }
  });

  // Newsletter Unsubscribe via Brevo REST API
  app.post('/api/newsletter/unsubscribe', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        message: 'Too many requests. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
      res.status(400).json({
        ok: false,
        message: 'Please enter a valid email address.',
      });
      return;
    }

    const brevo = getBrevoConfig();
    if (!brevo.configured) {
      res.status(200).json({
        ok: true,
        brevoConfigured: false,
        message:
          'Live Brevo email dispatch is not yet configured. If you previously signed up in the subscriber list, contact our advisory desk for manual removal.',
      });
      return;
    }

    try {
      const updateRes = await fetch(`https://api.brevo.com/v3/contacts/${encodeURIComponent(email)}`, {
        method: 'PUT',
        headers: {
          'api-key': brevo.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          emailBlacklisted: true,
          ...(typeof brevo.listId === 'number' ? { unlinkListIds: [brevo.listId] } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      });

      // Return uniform confirmation for 204 and 404 to avoid disclosing subscription status
      if (updateRes.status === 204 || updateRes.status === 404) {
        res.status(200).json({
          ok: true,
          brevoConfigured: true,
          message: 'If this email address was subscribed, it has been unsubscribed from future Edutech Consult briefings.',
        });
        return;
      }

      console.error('Brevo unsubscribe HTTP status:', updateRes.status);
      res.status(502).json({
        ok: false,
        brevoConfigured: true,
        message: 'Could not process unsubscribe right now. Please try again later.',
      });
    } catch {
      res.status(502).json({
        ok: false,
        brevoConfigured: true,
        message: 'Unable to reach the email service right now. Please try again shortly.',
      });
    }
  });

  // Student Admission Assistance Notifications via Brevo (student confirmation + admin alert)
  app.post('/api/admissions/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        message: 'Too many requests. Please wait a few minutes before submitting again.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(200).json({ ok: true, brevoConfigured: false, studentEmailSent: false, adminEmailSent: false });
      return;
    }

    const str = (key: string, max: number) =>
      typeof body[key] === 'string' ? (body[key] as string).trim().slice(0, max) : '';

    const referenceNumber = str('referenceNumber', 20).toUpperCase();
    const fullName = str('fullName', 120);
    const email = str('email', 160).toLowerCase();
    const whatsappPhone = str('whatsappPhone', 30);
    const preferredInstitution = str('preferredInstitution', 160);
    const institutionType = str('institutionType', 40);
    const preferredCourse = str('preferredCourse', 160);
    const jambRegNumber = str('jambRegNumber', 24).toUpperCase();
    const oLevelExamType = str('oLevelExamType', 30);
    const serviceType = str('serviceType', 80);
    const selectedPackage = str('selectedPackage', 120);
    const additionalInfo = str('additionalInfo', 4000);
    const consent = body.consent === true;
    const rawScore = body.utmeScore;
    const utmeScore =
      typeof rawScore === 'number' && Number.isFinite(rawScore) && rawScore >= 0 && rawScore <= 400
        ? Math.round(rawScore)
        : undefined;

    if (
      !consent ||
      !ADMISSION_REF_RE.test(referenceNumber) ||
      fullName.length < 2 ||
      !EMAIL_RE.test(email) ||
      whatsappPhone.length < 7 ||
      preferredInstitution.length < 2 ||
      !ADMISSION_INSTITUTION_TYPE_SET.has(institutionType) ||
      preferredCourse.length < 2 ||
      !OLEVEL_TYPE_SET.has(oLevelExamType) ||
      !ADMISSION_SERVICE_SET.has(serviceType)
    ) {
      res.status(400).json({
        ok: false,
        message: 'Invalid admission request details. Please verify all required fields and consent.',
      });
      return;
    }

    const brevo = getBrevoConfig();
    if (!brevo.configured || !brevo.senderEmail) {
      res.status(200).json({
        ok: true,
        brevoConfigured: false,
        studentEmailSent: false,
        adminEmailSent: false,
      });
      return;
    }

    const baseUrl = getBaseUrl(req);
    const waDigits = normalizeWaDigits(whatsappPhone);
    const waLink = waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Hello ${fullName}, thank you for contacting Edutech Consult regarding your admission request (${referenceNumber}) for ${serviceType}.`
        )}`
      : '';

    const studentHtml = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#FFFFFF;border:1px solid #E2E8F0;">
          <tr><td style="background:#0F2942;padding:24px 28px;">
            <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#D4AF37;font-weight:bold;">Edutech Consult</p>
            <h1 style="margin:8px 0 0 0;font-family:Georgia,serif;font-size:22px;color:#FFFFFF;">Admission Assistance Request Received</h1>
          </td></tr>
          <tr><td style="padding:28px;font-size:14px;line-height:1.65;color:#334155;">
            <p style="margin:0 0 12px 0;">Hello <strong>${escapeHtml(fullName)}</strong>,</p>
            <p style="margin:0 0 16px 0;">We have received your request for admission guidance. Please keep your reference number below for follow-up:</p>
            <div style="background:#FFFBEB;border:1px solid #FDE68A;padding:14px 18px;margin:0 0 20px 0;">
              <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#92400E;font-weight:bold;">Enquiry Reference Number</p>
              <p style="margin:4px 0 0 0;font-family:monospace;font-size:18px;font-weight:bold;color:#0F2942;">${escapeHtml(referenceNumber)}</p>
            </div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-size:13px;margin:0 0 20px 0;">
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;width:40%;">Service Requested</td><td style="border-bottom:1px solid #E2E8F0;color:#0F172A;font-weight:bold;">${escapeHtml(serviceType)}</td></tr>
              ${selectedPackage ? `<tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Selected Consultation</td><td style="border-bottom:1px solid #E2E8F0;color:#0F172A;">${escapeHtml(selectedPackage)}</td></tr>` : ''}
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Preferred Institution</td><td style="border-bottom:1px solid #E2E8F0;color:#0F172A;">${escapeHtml(preferredInstitution)} (${escapeHtml(institutionType)})</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Preferred Course</td><td style="border-bottom:1px solid #E2E8F0;color:#0F172A;">${escapeHtml(preferredCourse)}</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">O-Level Exam Type</td><td style="border-bottom:1px solid #E2E8F0;color:#0F172A;">${escapeHtml(oLevelExamType)}</td></tr>
            </table>
            <p style="margin:0 0 12px 0;font-size:13px;color:#475569;"><strong>Important notice:</strong> This confirmation records your enquiry only. No official admission application has been submitted and no online payment has been collected.</p>
            <p style="margin:0;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:14px;">Security reminder: Edutech Consult will <strong>never</strong> ask for your JAMB password, email password, or OTP codes.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

    const studentText = [
      `Hello ${fullName},`,
      '',
      `We have received your Edutech Consult admission assistance request.`,
      `Reference Number: ${referenceNumber}`,
      `Service: ${serviceType}`,
      selectedPackage ? `Selected Package: ${selectedPackage}` : null,
      `Institution: ${preferredInstitution} (${institutionType})`,
      `Course: ${preferredCourse}`,
      `O-Level Exam: ${oLevelExamType}`,
      '',
      `Important: This confirms receipt of your enquiry only. No official application has been submitted and no online payment has been charged.`,
      `Security reminder: Never share your JAMB password, email password, or OTP codes.`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const adminHtml = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFFFF;border:1px solid #E2E8F0;">
          <tr><td style="background:#0F2942;padding:20px 24px;">
            <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#D4AF37;font-weight:bold;">New Student Admission Request</p>
            <h1 style="margin:6px 0 0 0;font-family:Georgia,serif;font-size:20px;color:#FFFFFF;">${escapeHtml(referenceNumber)} — ${escapeHtml(fullName)}</h1>
          </td></tr>
          <tr><td style="padding:24px;font-size:13px;line-height:1.6;color:#334155;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="border-collapse:collapse;margin-bottom:16px;">
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;width:36%;">Student Name</td><td style="border-bottom:1px solid #E2E8F0;font-weight:bold;color:#0F172A;">${escapeHtml(fullName)}</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Email</td><td style="border-bottom:1px solid #E2E8F0;">${escapeHtml(email)}</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">WhatsApp Phone</td><td style="border-bottom:1px solid #E2E8F0;">${escapeHtml(whatsappPhone)}</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Service Requested</td><td style="border-bottom:1px solid #E2E8F0;font-weight:bold;">${escapeHtml(serviceType)}</td></tr>
              ${selectedPackage ? `<tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Package</td><td style="border-bottom:1px solid #E2E8F0;">${escapeHtml(selectedPackage)}</td></tr>` : ''}
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Preferred Institution</td><td style="border-bottom:1px solid #E2E8F0;">${escapeHtml(preferredInstitution)} (${escapeHtml(institutionType)})</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">Preferred Course</td><td style="border-bottom:1px solid #E2E8F0;">${escapeHtml(preferredCourse)}</td></tr>
              <tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">O-Level Exam Type</td><td style="border-bottom:1px solid #E2E8F0;">${escapeHtml(oLevelExamType)}</td></tr>
              ${jambRegNumber ? `<tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">JAMB Reg No.</td><td style="border-bottom:1px solid #E2E8F0;font-family:monospace;">${escapeHtml(jambRegNumber)}</td></tr>` : ''}
              ${typeof utmeScore === 'number' ? `<tr><td style="border-bottom:1px solid #E2E8F0;color:#64748B;">UTME Score</td><td style="border-bottom:1px solid #E2E8F0;font-family:monospace;">${utmeScore}</td></tr>` : ''}
            </table>
            ${additionalInfo ? `<div style="background:#F8FAFC;border:1px solid #E2E8F0;padding:12px;margin-bottom:18px;white-space:pre-wrap;">${escapeHtml(additionalInfo)}</div>` : ''}
            <p style="margin:0;">
              <a href="${escapeHtml(`${baseUrl}/admin`)}" style="display:inline-block;background:#0F2942;color:#FFFFFF;text-decoration:none;padding:10px 16px;font-weight:bold;margin-right:8px;">Open Admin Dashboard</a>
              ${waLink ? `<a href="${escapeHtml(waLink)}" style="display:inline-block;border:1px solid #0F2942;color:#0F2942;text-decoration:none;padding:9px 16px;font-weight:bold;">Chat on WhatsApp</a>` : ''}
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

    const adminText = [
      `New Admission Assistance Request: ${referenceNumber}`,
      `Student: ${fullName}`,
      `Email: ${email}`,
      `WhatsApp: ${whatsappPhone}`,
      `Service: ${serviceType}`,
      selectedPackage ? `Package: ${selectedPackage}` : null,
      `Institution: ${preferredInstitution} (${institutionType})`,
      `Course: ${preferredCourse}`,
      `O-Level: ${oLevelExamType}`,
      jambRegNumber ? `JAMB Reg No.: ${jambRegNumber}` : null,
      typeof utmeScore === 'number' ? `UTME Score: ${utmeScore}` : null,
      additionalInfo ? `\nDetails:\n${additionalInfo}` : null,
      `\nManage in Admin Dashboard: ${baseUrl}/admin`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const [studentRes, adminRes] = await Promise.all([
      sendBrevoTransactionalEmail({
        apiKey: brevo.apiKey,
        senderEmail: brevo.senderEmail,
        toEmail: email,
        toName: fullName,
        subject: `Request Received (${referenceNumber}) — Edutech Consult`,
        htmlContent: studentHtml,
        textContent: studentText,
      }),
      brevo.adminNotificationEmail
        ? sendBrevoTransactionalEmail({
            apiKey: brevo.apiKey,
            senderEmail: brevo.senderEmail,
            toEmail: brevo.adminNotificationEmail,
            replyToEmail: email,
            subject: `[Admission Request] ${referenceNumber} — ${fullName} (${serviceType})`,
            htmlContent: adminHtml,
            textContent: adminText,
          })
        : Promise.resolve({ sent: false }),
    ]);

    res.status(200).json({
      ok: true,
      brevoConfigured: true,
      studentEmailSent: studentRes.sent,
      adminEmailSent: adminRes.sent,
    });
  });

  // ---------- Paystack Payment Routes ----------
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const ps = getPaystackConfig();
    res.json({
      paystackConfigured: ps.configured,
      publicKey: ps.publicKey || null,
      mode: ps.mode,
      currency: 'NGN',
    });
  });

  app.post('/api/payments/initialize', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        message: 'Too many payment attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    const ps = getPaystackConfig();
    if (!ps.configured) {
      res.status(503).json({
        ok: false,
        paystackConfigured: false,
        message:
          'Online payment is not yet enabled. Your enquiry can still be submitted and confirmed via WhatsApp.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ ok: false, message: 'Invalid request.' });
      return;
    }

    const str = (key: string, max: number) =>
      typeof body[key] === 'string' ? (body[key] as string).trim().slice(0, max) : '';

    const serviceId = str('serviceId', 128);
    const fullName = str('fullName', 120);
    const email = str('email', 160).toLowerCase();
    const whatsappPhone = str('whatsappPhone', 30);
    const admissionRequestId = str('admissionRequestId', 128);
    const admissionReference = str('admissionReference', 32).toUpperCase();
    const consent = body.consent === true;

    if (!consent || !serviceId || fullName.length < 2 || !EMAIL_RE.test(email) || whatsappPhone.length < 7) {
      res.status(400).json({
        ok: false,
        message: 'Please provide a valid service, student name, email, phone number, and consent.',
      });
      return;
    }

    // Never trust client-sent amounts: always read authoritative price from Firestore active service
    const service = await fetchActiveServiceFromFirestore(serviceId);
    if (!service) {
      res.status(404).json({
        ok: false,
        message: 'Selected service is unavailable or inactive. Please refresh and choose an active service.',
      });
      return;
    }

    const amountKobo = Math.round(service.priceNgn * 100);
    const reference = `ETC-PAY-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const baseUrl = getBaseUrl(req);
    const callbackUrl = `${baseUrl}/consultation?payment_ref=${encodeURIComponent(reference)}`;

    try {
      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ps.secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: amountKobo,
          currency: 'NGN',
          reference,
          callback_url: callbackUrl,
          metadata: {
            serviceId: service.id,
            serviceName: service.name,
            expectedAmountKobo: amountKobo,
            studentName: fullName,
            studentEmail: email,
            studentPhone: whatsappPhone,
            admissionRequestId: admissionRequestId || undefined,
            admissionReference: admissionReference || undefined,
            mode: ps.mode,
          },
        }),
        signal: AbortSignal.timeout(9000),
      });

      const initData = (await initRes.json().catch(() => ({}))) as {
        status?: boolean;
        data?: { authorization_url?: string; access_code?: string; reference?: string };
      };

      if (!initRes.ok || !initData.status || !initData.data?.authorization_url) {
        console.error('Paystack initialize HTTP status:', initRes.status);
        res.status(502).json({
          ok: false,
          message: 'Unable to initialize Paystack checkout right now. Please try again shortly.',
        });
        return;
      }

      pendingPaymentIntents.set(reference, {
        reference,
        serviceId: service.id,
        serviceName: service.name,
        expectedAmountKobo: amountKobo,
        studentName: fullName,
        studentEmail: email,
        studentPhone: whatsappPhone,
        admissionRequestId: admissionRequestId || undefined,
        admissionReference: admissionReference || undefined,
      });

      res.status(200).json({
        ok: true,
        authorizationUrl: initData.data.authorization_url,
        accessCode: initData.data.access_code,
        reference: initData.data.reference || reference,
        amountNgn: service.priceNgn,
        amountKobo,
        currency: 'NGN',
        serviceName: service.name,
        mode: ps.mode,
      });
    } catch {
      res.status(502).json({
        ok: false,
        message: 'Could not reach Paystack right now. Please try again shortly.',
      });
    }
  });

  app.get('/api/payments/verify/:reference', async (req: Request, res: Response) => {
    const reference = String(req.params.reference || '').trim();
    if (!PAYMENT_REF_RE.test(reference)) {
      res.status(400).json({ ok: false, message: 'Invalid transaction reference format.' });
      return;
    }

    const ps = getPaystackConfig();
    if (!ps.configured) {
      res.status(503).json({ ok: false, message: 'Paystack verification is not configured.' });
      return;
    }

    try {
      const verified = await verifyPaystackTransaction(
        reference,
        ps.secretKey,
        ps.mode === 'live' ? 'live' : 'test'
      );
      if (!verified) {
        res.status(404).json({
          ok: false,
          verified: false,
          status: 'pending',
          message: 'Transaction reference could not be verified with Paystack yet.',
        });
        return;
      }

      if (verified.status === 'success') {
        await sendPaymentEmailsOnce(verified);
      }

      const httpStatus = verified.status === 'amount_mismatch' ? 409 : 200;
      res.status(httpStatus).json({
        ok: verified.status === 'success',
        verified: verified.verified,
        reference: verified.reference,
        status: verified.status,
        amountNgn: verified.amountNgn,
        amountKobo: verified.amountKobo,
        currency: verified.currency,
        serviceName: verified.serviceName,
        admissionReference: verified.admissionReference,
        paidAtIso: verified.paidAtIso,
        gatewayResponse: verified.gatewayResponse,
        mode: verified.mode,
      });
    } catch {
      res.status(502).json({
        ok: false,
        message: 'Unable to verify payment right now. Please try again shortly.',
      });
    }
  });

  app.get('/api/payments/admin/transactions', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      res.status(401).json({ ok: false, message: 'Administrator authentication required.' });
      return;
    }

    const ps = getPaystackConfig();
    if (!ps.configured) {
      res.status(200).json({
        ok: true,
        paystackConfigured: false,
        mode: 'unconfigured',
        transactions: [],
      });
      return;
    }

    try {
      const listRes = await fetch('https://api.paystack.co/transaction?perPage=100', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${ps.secretKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (!listRes.ok) {
        console.error('Paystack list transactions HTTP status:', listRes.status);
        res.status(502).json({
          ok: false,
          message: 'Could not retrieve transactions from Paystack right now.',
        });
        return;
      }

      const json = (await listRes.json().catch(() => ({}))) as {
        status?: boolean;
        data?: Array<{
          reference?: string;
          status?: string;
          amount?: number;
          currency?: string;
          gateway_response?: string;
          channel?: string;
          paid_at?: string | null;
          customer?: { email?: string; first_name?: string; last_name?: string; phone?: string };
          metadata?: Record<string, unknown>;
        }>;
      };

      const rawList = Array.isArray(json.data) ? json.data : [];
      const transactions = rawList
        .filter((tx) => typeof tx.reference === 'string' && tx.reference.length >= 8)
        .map((tx) => {
          const meta = (tx.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}) as Record<
            string,
            unknown
          >;
          const mStr = (k: string, max: number) =>
            typeof meta[k] === 'string' ? (meta[k] as string).trim().slice(0, max) : '';
          const amountKobo = typeof tx.amount === 'number' ? Math.round(tx.amount) : 0;
          const expected =
            typeof meta.expectedAmountKobo === 'number' ? Math.round(meta.expectedAmountKobo) : null;
          const currency = (tx.currency || 'NGN').toUpperCase();
          const psStatus = (tx.status || 'pending').toLowerCase();

          let status: VerifiedPaystackResult['status'] = 'pending';
          if (psStatus === 'success') {
            status =
              currency === 'NGN' && (expected === null || amountKobo === expected)
                ? 'success'
                : 'amount_mismatch';
          } else if (psStatus === 'failed') {
            status = 'failed';
          } else if (psStatus === 'abandoned') {
            status = 'abandoned';
          } else if (psStatus === 'reversed') {
            status = 'reversed';
          }

          return {
            reference: String(tx.reference),
            studentName:
              mStr('studentName', 120) ||
              [tx.customer?.first_name, tx.customer?.last_name].filter(Boolean).join(' ').trim() ||
              'Student',
            studentEmail: (mStr('studentEmail', 160) || tx.customer?.email || '').toLowerCase(),
            studentPhone: mStr('studentPhone', 30) || tx.customer?.phone || undefined,
            serviceId: mStr('serviceId', 128) || 'service',
            serviceName: mStr('serviceName', 160) || 'Admission Consultation',
            amountKobo,
            amountNgn: Math.round(amountKobo / 100),
            currency: 'NGN' as const,
            status,
            admissionRequestId: mStr('admissionRequestId', 128) || undefined,
            admissionReference: mStr('admissionReference', 32) || undefined,
            gatewayResponse:
              typeof tx.gateway_response === 'string' ? tx.gateway_response.slice(0, 240) : undefined,
            channel: typeof tx.channel === 'string' ? tx.channel.slice(0, 60) : undefined,
            mode: (ps.mode === 'live' ? 'live' : 'test') as 'test' | 'live',
            paidAtIso: typeof tx.paid_at === 'string' ? tx.paid_at.slice(0, 40) : undefined,
            verifiedAtIso: new Date().toISOString(),
          };
        });

      res.status(200).json({
        ok: true,
        paystackConfigured: true,
        mode: ps.mode,
        transactions,
      });
    } catch {
      res.status(502).json({
        ok: false,
        message: 'Unable to reach Paystack transaction API right now.',
      });
    }
  });

  // Catch unknown /api/* paths cleanly as JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, message: 'API endpoint not found.' });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res
      .type('text/plain')
      .send(
        `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /unsubscribe\nSitemap: ${baseUrl}/sitemap.xml\n`
      );
  });

  // Dynamic ads.txt (serves authorized seller record only after valid AdSense Publisher ID is saved)
  app.get('/ads.txt', async (_req: Request, res: Response) => {
    const pubId = await fetchAdsensePublisherId();
    if (!pubId) {
      res
        .type('text/plain')
        .send('# Google AdSense is not yet configured. Add a valid ca-pub-XXXXXXXXXXXXXXXX Publisher ID in Admin > Website Management > Advertisement Spaces after approval.\n');
      return;
    }
    res.type('text/plain').send(`google.com, ${pubId.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
  });

  // Dynamic XML sitemap (public pages, legal pages, categories, exams, published articles, scholarships, and institutions)
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const [articles, scholarships, institutions] = await Promise.all([
      fetchPublishedArticleSlugs(),
      fetchPublishedScholarshipSlugs(),
      fetchPublishedInstitutionSlugs(),
    ]);
    const urls: Array<{ loc: string; lastmod?: string }> = [
      { loc: `${baseUrl}/` },
      { loc: `${baseUrl}/admissions` },
      { loc: `${baseUrl}/scholarships` },
      { loc: `${baseUrl}/results` },
      { loc: `${baseUrl}/universities` },
      { loc: `${baseUrl}/resources` },
      { loc: `${baseUrl}/consultation` },
      { loc: `${baseUrl}/about` },
      { loc: `${baseUrl}/founder` },
      { loc: `${baseUrl}/contact` },
      { loc: `${baseUrl}/privacy-policy` },
      { loc: `${baseUrl}/terms` },
      { loc: `${baseUrl}/disclaimer` },
      ...Object.keys(EXAM_SEO).map((slug) => ({ loc: `${baseUrl}/results/${slug}` })),
      ...Object.keys(CATEGORY_SEO).map((slug) => ({ loc: `${baseUrl}/category/${slug}` })),
      ...articles.map((a) => ({
        loc: `${baseUrl}/article/${encodeURIComponent(a.slug)}`,
        lastmod: a.publishedAt || undefined,
      })),
      ...scholarships.map((s) => ({
        loc: `${baseUrl}/scholarship/${encodeURIComponent(s.slug)}`,
        lastmod: s.updatedAt || undefined,
      })),
      ...institutions.map((i) => ({
        loc: `${baseUrl}/institution/${encodeURIComponent(i.slug)}`,
        lastmod: i.updatedAt || undefined,
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeHtml(u.lastmod)}</lastmod>` : ''}</url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Mount Vite middleware in dev, static dist in prod
  let viteServer: import('vite').ViteDevServer | null = null;
  let prodTemplate = '';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    viteServer = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(viteServer.middlewares);
  } else {
    prodTemplate = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf8');
    app.use(express.static(distPath, { index: false }));
  }

  // Catch-all HTML route injecting server-side SEO & Open Graph tags for crawlers
  app.get('*', async (req: Request, res: Response) => {
    const rawPath = (req.originalUrl || req.url || '/').split('?')[0].split('#')[0];
    const urlPath = rawPath || '/';
    // Skip static-like asset requests that fell through
    if (/\.(js|css|jpg|jpeg|png|webp|gif|svg|ico|woff2?|map|json|txt|xml)$/i.test(urlPath)) {
      res.status(404).end();
      return;
    }

    try {
      let template: string;
      if (!isProd && viteServer) {
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
        template = await viteServer.transformIndexHtml(req.originalUrl, rawHtml);
      } else {
        template = prodTemplate;
      }

      const baseUrl = getBaseUrl(req);
      const adsensePublisherId = await fetchAdsensePublisherId();
      const articleMatch = urlPath.match(/^\/article\/([^/]+)\/?$/);
      const scholarshipMatch = urlPath.match(/^\/scholarship\/([^/]+)\/?$/);
      const institutionMatch = urlPath.match(/^\/institution\/([^/]+)\/?$/);
      const examMatch = urlPath.match(/^\/results\/([^/]+)\/?$/);
      const categoryMatch = urlPath.match(/^\/category\/([^/]+)\/?$/);

      let html = template;
      if (examMatch) {
        const examSlug = decodeURIComponent(examMatch[1]).toLowerCase();
        const examMeta = EXAM_SEO[examSlug];
        if (examMeta) {
          const canonical = `${baseUrl}/results/${encodeURIComponent(examSlug)}`;
          html = injectHeadMetadata(template, {
            title: examMeta.title,
            description: examMeta.description,
            canonicalUrl: canonical,
            ogType: 'website',
            ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebPage',
                  '@id': canonical,
                  url: canonical,
                  name: examMeta.title,
                  description: examMeta.description,
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
                    { '@type': 'ListItem', position: 2, name: 'Results Centre', item: `${baseUrl}/results` },
                    { '@type': 'ListItem', position: 3, name: examMeta.shortTitle, item: canonical },
                  ],
                },
              ],
            },
          });
        } else {
          html = injectHeadMetadata(template, {
            title: 'Examination Page Not Found | Edutech Consult',
            description: 'Browse verified WAEC, NECO, GCE, JAMB UTME, and NABTEB result guides on Edutech Consult.',
            canonicalUrl: `${baseUrl}${urlPath}`,
            ogType: 'website',
            ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
            noindex: true,
          });
        }
      } else if (institutionMatch) {
        const slug = decodeURIComponent(institutionMatch[1]);
        const instMeta = await fetchPublishedInstitutionMeta(slug);
        if (instMeta) {
          const seoTitle = instMeta.seoTitle.trim() || `${instMeta.name} (${instMeta.state}) – Admission & Courses`;
          const seoDesc =
            instMeta.metaDescription.trim() ||
            instMeta.overview.slice(0, 180).trim() ||
            `View verified admission requirements, courses, and updates for ${instMeta.name} in ${instMeta.city}, ${instMeta.state} State.`;
          const canonical = `${baseUrl}/institution/${encodeURIComponent(instMeta.slug)}`;
          const ogImage = toSafeAbsoluteUrl(instMeta.logoUrl, baseUrl, DEFAULT_OG_IMAGE);
          const isUniversity = instMeta.type.includes('University');
          html = injectHeadMetadata(template, {
            title: `${seoTitle} | Edutech Consult`,
            description: seoDesc,
            canonicalUrl: canonical,
            ogType: 'website',
            ogImage,
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': isUniversity ? 'CollegeOrUniversity' : 'EducationalOrganization',
                  '@id': canonical,
                  name: instMeta.name,
                  alternateName: instMeta.shortName || undefined,
                  description: seoDesc,
                  url: instMeta.officialWebsiteUrl || canonical,
                  logo: instMeta.logoUrl ? ogImage : undefined,
                  email: instMeta.contactEmail || undefined,
                  telephone: instMeta.contactPhone || undefined,
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: instMeta.contactAddress || undefined,
                    addressLocality: instMeta.city,
                    addressRegion: instMeta.state,
                    addressCountry: 'NG',
                  },
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
                    { '@type': 'ListItem', position: 2, name: 'Institutions Directory', item: `${baseUrl}/universities` },
                    { '@type': 'ListItem', position: 3, name: instMeta.name, item: canonical },
                  ],
                },
              ],
            },
          });
        } else {
          html = injectHeadMetadata(template, {
            title: 'Institution Profile | Edutech Consult',
            description: 'Explore Nigerian universities, polytechnics, colleges of education, and verified admission updates.',
            canonicalUrl: `${baseUrl}${urlPath}`,
            ogType: 'website',
            ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
            noindex: true,
          });
        }
      } else if (scholarshipMatch) {
        const slug = decodeURIComponent(scholarshipMatch[1]);
        const schMeta = await fetchPublishedScholarshipMeta(slug);
        if (schMeta) {
          const seoTitle = schMeta.seoTitle.trim() || schMeta.title;
          const seoDesc = schMeta.metaDescription.trim() || schMeta.shortDescription;
          const canonical = `${baseUrl}/scholarship/${encodeURIComponent(schMeta.slug)}`;
          const ogImage = toSafeAbsoluteUrl(schMeta.featuredImageUrl, baseUrl, DEFAULT_OG_IMAGE);
          html = injectHeadMetadata(template, {
            title: `${seoTitle} | Edutech Consult`,
            description: seoDesc,
            canonicalUrl: canonical,
            ogType: 'article',
            ogImage,
            publishedTime: schMeta.openingDate || schMeta.updatedAt || undefined,
            articleSection: 'Scholarships',
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebPage',
                  '@id': canonical,
                  url: canonical,
                  name: seoTitle,
                  description: seoDesc,
                  dateModified: schMeta.updatedAt || undefined,
                },
                {
                  '@type': 'EducationalOccupationalProgram',
                  name: schMeta.title,
                  description: seoDesc,
                  educationalLevel: schMeta.studyLevel,
                  provider: { '@type': 'Organization', name: schMeta.institution },
                  applicationStartDate: schMeta.openingDate || undefined,
                  applicationDeadline: schMeta.deadline,
                  areaServed: schMeta.country,
                  url: schMeta.officialApplicationUrl,
                  image: ogImage,
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
                    { '@type': 'ListItem', position: 2, name: 'Scholarships', item: `${baseUrl}/scholarships` },
                    { '@type': 'ListItem', position: 3, name: schMeta.title, item: canonical },
                  ],
                },
              ],
            },
          });
        } else {
          html = injectHeadMetadata(template, {
            title: 'Scholarship | Edutech Consult',
            description: 'Explore verified Nigerian and international scholarships on Edutech Consult.',
            canonicalUrl: `${baseUrl}${urlPath}`,
            ogType: 'website',
            ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
            noindex: true,
          });
        }
      } else if (articleMatch) {
        const slug = decodeURIComponent(articleMatch[1]);
        const articleMeta = await fetchPublishedArticleMeta(slug);
        if (articleMeta) {
          const seoTitle = articleMeta.seoTitle.trim() || articleMeta.title;
          const seoDesc = articleMeta.metaDescription.trim() || articleMeta.excerpt;
          const canonical = `${baseUrl}/article/${encodeURIComponent(articleMeta.slug)}`;
          const ogImage = toSafeAbsoluteUrl(articleMeta.imageUrl, baseUrl, DEFAULT_OG_IMAGE);
          html = injectHeadMetadata(template, {
            title: `${seoTitle} | Edutech Consult`,
            description: seoDesc,
            canonicalUrl: canonical,
            ogType: 'article',
            ogImage,
            publishedTime: articleMeta.publishedAt,
            articleSection: articleMeta.category,
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'Article',
              mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
              headline: seoTitle,
              description: seoDesc,
              datePublished: articleMeta.publishedAt,
              dateModified: articleMeta.updatedAt || articleMeta.publishedAt,
              articleSection: articleMeta.category,
              keywords: articleMeta.tags.length > 0 ? articleMeta.tags.join(', ') : undefined,
              image: ogImage,
              author: { '@type': 'Person', name: articleMeta.author },
              publisher: { '@type': 'Organization', name: 'Edutech Consult' },
            },
          });
        } else {
          html = injectHeadMetadata(template, {
            title: 'Article | Edutech Consult',
            description: 'Explore verified Nigerian university admission updates, scholarships, and exam guides.',
            canonicalUrl: `${baseUrl}${urlPath}`,
            ogType: 'website',
            ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
            noindex: true,
          });
        }
      } else if (categoryMatch) {
        const catSlug = decodeURIComponent(categoryMatch[1]).toLowerCase();
        const catMeta = CATEGORY_SEO[catSlug];
        if (catMeta) {
          html = injectHeadMetadata(template, {
            title: `${catMeta.label} | Edutech Consult`,
            description: catMeta.description,
            canonicalUrl: `${baseUrl}/category/${encodeURIComponent(catSlug)}`,
            ogType: 'website',
            ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
          });
        }
      } else {
        const routeMeta = STATIC_ROUTE_SEO[urlPath.replace(/\/+$/, '') || '/'] || STATIC_ROUTE_SEO['/'];
        html = injectHeadMetadata(template, {
          title: routeMeta.title,
          description: routeMeta.description,
          canonicalUrl: `${baseUrl}${urlPath === '/' ? '/' : urlPath}`,
          ogType: 'website',
          ogImage: `${baseUrl}${DEFAULT_OG_IMAGE}`,
          noindex: routeMeta.noindex,
        });
      }

      if (adsensePublisherId && !html.includes('name="google-adsense-account"')) {
        html = html.replace(
          '</head>',
          `    <meta name="google-adsense-account" content="${escapeHtml(adsensePublisherId)}" />\n  </head>`
        );
      }

      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
    } catch (err) {
      if (!isProd && viteServer && err instanceof Error) {
        viteServer.ssrFixStacktrace(err);
      }
      console.error('SSR render error:', err instanceof Error ? err.message : String(err));
      res.status(500).send('Internal server error');
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Edutech Consult server running on http://localhost:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

void createServer();
