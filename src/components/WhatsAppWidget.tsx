import { useState } from 'react';
import { Bell, ExternalLink, MessageCircle, X } from 'lucide-react';
import { SiteSettings } from '../types/content';
import { buildWhatsappLink, WHATSAPP_CHANNEL_URL, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

const QUICK_TOPICS = [
  'Hello Edutech Consult, I need help understanding Post-UTME screening requirements.',
  'Hello Edutech Consult, I have a question about JAMB CAPS and O-level result upload.',
  'Hello Edutech Consult, I would like guidance on eligible scholarships for Nigerian students.',
];

export function WhatsAppWidget({ siteSettings }: { siteSettings?: SiteSettings }) {
  const [open, setOpen] = useState(false);
  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const waDefault =
    siteSettings?.whatsappDefaultMessage || 'Hello Edutech Consult, I would like admission consultation details.';

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp Student Support"
          className="animate-dropdown-enter mb-1 w-80 max-w-[calc(100vw-2rem)] border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-start justify-between bg-navy-900 px-4 py-3.5 text-white">
            <div>
              <p className="font-serif text-base font-semibold">WhatsApp Advisory Desk</p>
              <p className="mt-0.5 text-xs tabular-nums text-slate-300">Support: {waNumber}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp support panel"
              className="p-1 text-slate-300 transition-colors hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="p-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Chat directly with our advisory team for personal support, or follow our broadcast channel for daily
              updates.
            </p>
            <div className="mt-3 space-y-2">
              {QUICK_TOPICS.map((topic, idx) => (
                <a
                  key={idx}
                  href={buildWhatsappLink(waNumber, topic)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 border border-slate-200 px-3 py-2 text-xs text-slate-800 transition-colors hover:border-navy-900 hover:bg-navy-50"
                >
                  <span className="line-clamp-2">
                    {idx === 0
                      ? 'Post-UTME screening help'
                      : idx === 1
                        ? 'JAMB CAPS & O-level upload'
                        : 'Scholarship eligibility guidance'}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-navy-700" aria-hidden="true" />
                </a>
              ))}
            </div>
            <a
              href={buildWhatsappLink(waNumber, waDefault)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3.5 flex min-h-[40px] w-full items-center justify-center gap-2 bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
            >
              <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Chat with Customer Support
            </a>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex min-h-[38px] w-full items-center justify-center gap-2 bg-brand-green px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-green-dark"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Follow Our WhatsApp Channel
            </a>
          </div>
        </div>
      )}

      {/* Floating WhatsApp Channel Button (separate from customer support chat) */}
      <a
        href={WHATSAPP_CHANNEL_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Follow Edutech Consult WhatsApp Channel"
        title="Follow Our WhatsApp Channel"
        className="flex h-10 items-center gap-2 bg-brand-green px-3.5 text-xs font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:bg-brand-green-dark active:scale-[0.98]"
      >
        <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden whitespace-nowrap sm:inline">WhatsApp Channel</span>
      </a>

      {/* Existing Customer Support WhatsApp Chat Toggle */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close WhatsApp support options' : 'Contact Edutech Consult support on WhatsApp'}
        aria-expanded={open}
        className="flex h-11 items-center gap-2 bg-navy-900 px-3.5 text-xs font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:bg-navy-800 active:scale-[0.98] sm:h-12 sm:px-4 sm:text-sm"
      >
        <MessageCircle className="h-4 w-4 text-gold-400 sm:h-5 sm:w-5" aria-hidden="true" />
        <span className="hidden whitespace-nowrap sm:inline">Support Chat</span>
      </button>
    </div>
  );
}

