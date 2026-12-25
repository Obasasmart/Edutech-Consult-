import { useState } from 'react';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import { SiteSettings } from '../types/content';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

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
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp Student Support"
          className="mb-3 w-80 max-w-[calc(100vw-2rem)] border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-start justify-between bg-navy-900 px-4 py-3.5 text-white">
            <div>
              <p className="font-serif text-base font-semibold">WhatsApp Advisory Desk</p>
              <p className="mt-0.5 text-xs tabular-nums text-slate-300">{waNumber}</p>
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
              Choose a conversation starter below to open WhatsApp with a pre-filled inquiry to our advisory team.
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
              className="mt-4 flex min-h-[40px] w-full items-center justify-center gap-2 bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Open WhatsApp Chat
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close WhatsApp contact options' : 'Contact Edutech Consult on WhatsApp'}
        aria-expanded={open}
        className="flex h-12 items-center gap-2.5 bg-navy-900 px-4 text-sm font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.02] hover:bg-navy-800"
      >
        <MessageCircle className="h-5 w-5 text-gold-400" aria-hidden="true" />
        <span className="hidden whitespace-nowrap sm:inline">WhatsApp</span>
      </button>
    </div>
  );
}
