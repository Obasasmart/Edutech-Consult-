import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { RouteState } from '../types/content';

export interface CookieConsentState {
  essential: true;
  advertising: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'edutech_cookie_consent_v1';

export function readCookieConsent(): CookieConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.advertising !== 'boolean') return null;
    return {
      essential: true,
      advertising: parsed.advertising,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveCookieConsent(advertising: boolean): CookieConsentState {
  const next: CookieConsentState = {
    essential: true,
    advertising,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private browsing)
  }
  return next;
}

interface CookieConsentBannerProps {
  forceOpen?: boolean;
  onCloseForceOpen?: () => void;
  onConsentChange: (consent: CookieConsentState) => void;
  onNavigate: (next: RouteState) => void;
}

export function CookieConsentBanner({
  forceOpen = false,
  onCloseForceOpen,
  onConsentChange,
  onNavigate,
}: CookieConsentBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      setVisible(true);
    } else {
      onConsentChange(existing);
    }
    // Run once on mount to initialize banner visibility cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (forceOpen) setVisible(true);
  }, [forceOpen]);

  if (!visible) return null;

  const choose = (advertising: boolean) => {
    const saved = saveCookieConsent(advertising);
    onConsentChange(saved);
    setVisible(false);
    onCloseForceOpen?.();
  };

  return (
    <div
      role="region"
      aria-label="Cookie and advertising consent"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-navy-800 bg-navy-950/95 px-4 py-4 text-white shadow-2xl backdrop-blur-sm sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-slate-200 sm:text-sm">
            <p className="font-semibold text-white">Your Privacy &amp; Cookie Preferences</p>
            <p className="mt-0.5 text-xs text-slate-300">
              We use essential storage for site functionality and, only if you consent, advertising cookies (such as
              Google AdSense after approval) to support free educational guides. Read our{' '}
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  setVisible(false);
                  onCloseForceOpen?.();
                  onNavigate({ page: 'privacy-policy' });
                }}
                className="font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300"
              >
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => choose(false)}
            className="min-h-[40px] border border-white/30 bg-transparent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => choose(true)}
            className="min-h-[40px] bg-gold-500 px-5 py-2 text-xs font-semibold text-navy-950 transition-colors hover:bg-gold-400"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
