import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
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
const DEFAULT_OG_IMAGE = '/src/assets/images/hero_campus_students_1798180179741.jpg';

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
  '/contact': {
    title: 'Contact Us | Edutech Consult',
    description: 'Reach the Edutech Consult advisory desks in Lagos and Abuja or message us directly on WhatsApp.',
  },
  '/search': {
    title: 'Search Archive | Edutech Consult',
    description: 'Search Edutech Consult articles, admission updates, scholarships, universities, and study resources.',
  },
  '/unsubscribe': {
    title: 'Newsletter Unsubscribe | Edutech Consult',
    description: 'Manage or unsubscribe your email address from the Edutech Consult weekly education briefing.',
  },
  '/admin': {
    title: 'Admin Dashboard | Edutech Consult',
    description: 'Protected administrator console for Edutech Consult.',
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

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const articleCache = new Map<string, CacheEntry<PublishedArticleMeta | null>>();
let sitemapCache: CacheEntry<Array<{ slug: string; publishedAt: string }>> | null = null;
const CACHE_TTL_MS = 60 * 1000;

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
    jsonLd?: unknown;
  }
): string {
  const cleanTitle = escapeHtml(meta.title);
  const cleanDesc = escapeHtml(meta.description);
  const cleanUrl = escapeHtml(meta.canonicalUrl);
  const cleanImg = escapeHtml(meta.ogImage);

  // Replace existing default title & social meta tags cleanly
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${cleanTitle}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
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

// Simple in-memory sliding-window rate limiter for public newsletter routes
const rateHits = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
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

function getBrevoConfig() {
  const apiKey = stripOuterQuotes(process.env.BREVO_API_KEY || '');
  const listRaw = stripOuterQuotes(process.env.BREVO_LIST_ID || '');
  const normalizedList = listRaw.replace(/^#/, '').trim();
  const parsedListId = /^\d+$/.test(normalizedList) ? Number(normalizedList) : undefined;
  const senderEmail = stripOuterQuotes(process.env.BREVO_SENDER_EMAIL || '').toLowerCase();
  const senderValid = senderEmail.length > 4 && EMAIL_RE.test(senderEmail);

  return {
    configured: apiKey.length > 10,
    apiKey,
    listRawPresent: listRaw.length > 0,
    listId: parsedListId,
    senderPresent: senderEmail.length > 0,
    senderEmail: senderValid ? senderEmail : undefined,
  };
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

  // Catch unknown /api/* paths cleanly as JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, message: 'API endpoint not found.' });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Dynamic XML sitemap (public pages, 10 categories, and published articles only)
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const articles = await fetchPublishedArticleSlugs();
    const urls: Array<{ loc: string; lastmod?: string }> = [
      { loc: `${baseUrl}/` },
      { loc: `${baseUrl}/admissions` },
      { loc: `${baseUrl}/scholarships` },
      { loc: `${baseUrl}/results` },
      { loc: `${baseUrl}/universities` },
      { loc: `${baseUrl}/resources` },
      { loc: `${baseUrl}/consultation` },
      { loc: `${baseUrl}/about` },
      { loc: `${baseUrl}/contact` },
      ...Object.keys(CATEGORY_SEO).map((slug) => ({ loc: `${baseUrl}/category/${slug}` })),
      ...articles.map((a) => ({
        loc: `${baseUrl}/article/${encodeURIComponent(a.slug)}`,
        lastmod: a.publishedAt || undefined,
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
      const articleMatch = urlPath.match(/^\/article\/([^/]+)\/?$/);
      const categoryMatch = urlPath.match(/^\/category\/([^/]+)\/?$/);

      let html = template;
      if (articleMatch) {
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
