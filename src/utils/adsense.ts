import { SiteSettings } from '../types/content';

export const ADSENSE_PUBLISHER_ID_RE = /^ca-pub-\d{10,20}$/;

export function isValidAdsensePublisherId(value?: string): boolean {
  if (!value) return false;
  return ADSENSE_PUBLISHER_ID_RE.test(value.trim());
}

/**
 * Safely manages the Google AdSense account verification meta tag and,
 * strictly AFTER approval + explicit user advertising consent, loads the
 * official AdSense Auto Ads script using the validated publisher ID only.
 * Never injects arbitrary raw HTML or scripts.
 */
export function syncAdsenseHeadAndScript(
  settings: SiteSettings | undefined,
  advertisingConsentGranted: boolean
) {
  if (typeof document === 'undefined') return;

  const publisherId = (settings?.adsensePublisherId || '').trim();
  const validId = isValidAdsensePublisherId(publisherId);

  // 1. Account verification meta tag (safe for AdSense review & verification)
  let meta = document.querySelector('meta[name="google-adsense-account"]');
  if (validId) {
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'google-adsense-account');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', publisherId);
  } else if (meta) {
    meta.remove();
  }

  // 2. Official AdSense script — ONLY load when approved + Auto Ads enabled + consent given
  const shouldLoadScript =
    validId &&
    settings?.adsenseApprovalStatus === 'approved' &&
    Boolean(settings?.adsenseAutoAdsEnabled) &&
    advertisingConsentGranted;

  const existingScript = document.getElementById('edutech-adsense-script');
  if (shouldLoadScript) {
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'edutech-adsense-script';
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        publisherId
      )}`;
      document.head.appendChild(script);
    }
  } else if (existingScript) {
    existingScript.remove();
  }
}

export function buildAdsTxtContent(publisherId?: string): string {
  const clean = (publisherId || '').trim();
  if (!isValidAdsensePublisherId(clean)) {
    return '# Google AdSense not yet configured. Add a valid ca-pub-XXXXXXXXXXXXXXXX Publisher ID in Admin > Website Management > AdSense Settings after approval.\n';
  }
  const numericPub = clean.replace(/^ca-/, '');
  return `google.com, ${numericPub}, DIRECT, f08c47fec0942fa0\n`;
}
