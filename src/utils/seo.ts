import { Article } from '../types/content';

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
}) {
  const effectiveTitle = params.article?.seoTitle?.trim() || params.title;
  const effectiveDescription = params.article?.metaDescription?.trim() || params.description;
  const fullTitle = `${effectiveTitle} | Edutech Consult`;
  const canonicalPath = params.article
    ? `/article/${encodeURIComponent(params.article.slug)}`
    : window.location.pathname || '/';
  const canonicalUrl = `${window.location.origin}${canonicalPath}`;

  document.title = fullTitle;
  upsertCanonical(canonicalUrl);

  upsertMeta('name', 'description', effectiveDescription);
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', effectiveDescription);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:type', params.article ? 'article' : 'website');
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', effectiveDescription);

  if (params.article?.imageUrl) {
    const absImg = params.article.imageUrl.startsWith('http')
      ? params.article.imageUrl
      : `${window.location.origin}${params.article.imageUrl}`;
    upsertMeta('property', 'og:image', absImg);
    upsertMeta('name', 'twitter:image', absImg);
  }

  if (params.article) {
    upsertMeta('property', 'article:published_time', params.article.publishedAt);
    upsertMeta('property', 'article:section', params.article.category);
  }

  const existingArticleLd = document.getElementById('edutech-article-schema');
  if (existingArticleLd) {
    existingArticleLd.remove();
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
}

export function buildWhatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '') || '2348001234567';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_DISPLAY_NUMBER = '+234 800 123 4567';
export const WHATSAPP_LINK = (message: string) =>
  `https://wa.me/2348001234567?text=${encodeURIComponent(message)}`;
