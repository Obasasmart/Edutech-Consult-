import type { ExamProfile } from '../data/examDirectory';
import { Article, DirectoryInstitution, Scholarship } from '../types/content';

export function formatEditorialDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let node = document.querySelector(`meta[${attr}="${key}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attr, key);
    document.head.appendChild(node);
  }
  node.setAttribute('content', content);
}

function upsertCanonical(url: string) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function updatePageSeo(params: {
  title: string;
  description: string;
  article?: Article | null;
  scholarship?: Scholarship | null;
  institution?: DirectoryInstitution | null;
  exam?: ExamProfile | null;
}) {
  const effectiveTitle =
    params.exam?.seoTitle?.trim() ||
    params.institution?.seoTitle?.trim() ||
    params.scholarship?.seoTitle?.trim() ||
    params.article?.seoTitle?.trim() ||
    params.title;
  const effectiveDescription =
    params.exam?.metaDescription?.trim() ||
    params.institution?.metaDescription?.trim() ||
    params.scholarship?.metaDescription?.trim() ||
    params.article?.metaDescription?.trim() ||
    params.description;
  const fullTitle = `${effectiveTitle} | Edutech Consult`;
  const canonicalPath = params.exam
    ? `/results/${encodeURIComponent(params.exam.slug)}`
    : params.institution
      ? `/institution/${encodeURIComponent(params.institution.slug)}`
      : params.scholarship
        ? `/scholarship/${encodeURIComponent(params.scholarship.slug)}`
        : params.article
          ? `/article/${encodeURIComponent(params.article.slug)}`
          : window.location.pathname || '/';
  const canonicalUrl = `${window.location.origin}${canonicalPath}`;

  document.title = fullTitle;
  upsertCanonical(canonicalUrl);

  upsertMeta('name', 'description', effectiveDescription);
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', effectiveDescription);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta(
    'property',
    'og:type',
    params.article || params.scholarship ? 'article' : 'website'
  );
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', effectiveDescription);

  const imageSource =
    params.institution?.logoUrl ||
    params.scholarship?.featuredImageUrl ||
    params.article?.imageUrl;
  if (imageSource) {
    const absImg = imageSource.startsWith('http')
      ? imageSource
      : `${window.location.origin}${imageSource}`;
    upsertMeta('property', 'og:image', absImg);
    upsertMeta('name', 'twitter:image', absImg);
  }

  if (params.article) {
    upsertMeta('property', 'article:published_time', params.article.publishedAt);
    upsertMeta('property', 'article:section', params.article.category);
  } else if (params.scholarship) {
    upsertMeta('property', 'article:published_time', params.scholarship.openingDate || params.scholarship.createdAtIso?.slice(0, 10) || '');
    upsertMeta('property', 'article:section', 'Scholarships');
  }

  const existingArticleLd = document.getElementById('edutech-article-schema');
  if (existingArticleLd) {
    existingArticleLd.remove();
  }
  const existingScholarshipLd = document.getElementById('edutech-scholarship-schema');
  if (existingScholarshipLd) {
    existingScholarshipLd.remove();
  }
  const existingInstitutionLd = document.getElementById('edutech-institution-schema');
  if (existingInstitutionLd) {
    existingInstitutionLd.remove();
  }
  const existingExamLd = document.getElementById('edutech-exam-schema');
  if (existingExamLd) {
    existingExamLd.remove();
  }

  if (params.article) {
    const script = document.createElement('script');
    script.id = 'edutech-article-schema';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      headline: effectiveTitle,
      description: effectiveDescription,
      datePublished: params.article.publishedAt,
      dateModified: params.article.updatedAt || params.article.publishedAt,
      articleSection: params.article.category,
      keywords: params.article.tags?.join(', ') || undefined,
      image: params.article.imageUrl || undefined,
      author: {
        '@type': 'Person',
        name: params.article.author,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Edutech Consult',
      },
    });
    document.head.appendChild(script);
  }

  if (params.scholarship) {
    const sch = params.scholarship;
    const script = document.createElement('script');
    script.id = 'edutech-scholarship-schema';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': canonicalUrl,
          url: canonicalUrl,
          name: effectiveTitle,
          description: effectiveDescription,
          dateModified: sch.updatedAtIso?.slice(0, 10) || sch.createdAtIso?.slice(0, 10) || undefined,
        },
        {
          '@type': 'EducationalOccupationalProgram',
          name: sch.title,
          description: effectiveDescription,
          educationalLevel: sch.studyLevel,
          provider: {
            '@type': 'Organization',
            name: sch.institution,
          },
          applicationStartDate: sch.openingDate || undefined,
          applicationDeadline: sch.deadline,
          areaServed: sch.country,
          url: sch.officialApplicationUrl,
          image: sch.featuredImageUrl || undefined,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${window.location.origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Scholarships',
              item: `${window.location.origin}/scholarships`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: sch.title,
              item: canonicalUrl,
            },
          ],
        },
      ],
    });
    document.head.appendChild(script);
  }

  if (params.institution) {
    const inst = params.institution;
    const isUniversity = inst.type.includes('University');
    const script = document.createElement('script');
    script.id = 'edutech-institution-schema';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': isUniversity ? 'CollegeOrUniversity' : 'EducationalOrganization',
          '@id': canonicalUrl,
          name: inst.name,
          alternateName: inst.shortName || undefined,
          description: effectiveDescription,
          url: inst.officialWebsiteUrl || canonicalUrl,
          logo: inst.logoUrl || undefined,
          email: inst.contactEmail || undefined,
          telephone: inst.contactPhone || undefined,
          address: {
            '@type': 'PostalAddress',
            streetAddress: inst.contactAddress || undefined,
            addressLocality: inst.city,
            addressRegion: inst.state,
            addressCountry: 'NG',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${window.location.origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Institutions Directory',
              item: `${window.location.origin}/universities`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: inst.name,
              item: canonicalUrl,
            },
          ],
        },
      ],
    });
    document.head.appendChild(script);
  }

  if (params.exam) {
    const ex = params.exam;
    const script = document.createElement('script');
    script.id = 'edutech-exam-schema';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': canonicalUrl,
          url: canonicalUrl,
          name: effectiveTitle,
          description: effectiveDescription,
        },
        {
          '@type': 'FAQPage',
          mainEntity: ex.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${window.location.origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Results Centre',
              item: `${window.location.origin}/results`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: ex.shortTitle,
              item: canonicalUrl,
            },
          ],
        },
      ],
    });
    document.head.appendChild(script);
  }
}

export function normalizeWhatsappDigits(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('0')) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsappLink(phone: string, message: string): string {
  const digits = normalizeWhatsappDigits(phone) || '2348001234567';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_DISPLAY_NUMBER = '+234 800 123 4567';
export const WHATSAPP_LINK = (message: string) =>
  `https://wa.me/2348001234567?text=${encodeURIComponent(message)}`;

export const WHATSAPP_CHANNEL_URL =
  'https://whatsapp.com/channel/0029VbBp3Mc8PgsPjlgash45';

export const BRAND_TAGLINE = 'Empowering Students. Connecting Opportunities.';
export const BRAND_LOGO_FULL = '/assets/aistudio/Edutech_Consult_Education_Logo_75163bd5.png';
export const BRAND_LOGO_MARK = '/edutech-logo-mark.png';
export const BRAND_LOGO_OG = '/edutech-logo-og.jpg';

