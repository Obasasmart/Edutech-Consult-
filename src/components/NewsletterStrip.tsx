import { FormEvent, useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { saveNewsletterSubscriber } from '../services/firestoreService';

interface NewsletterStripProps {
  heading?: string;
  description?: string;
  source?: 'homepage' | 'article' | 'footer';
}

export function NewsletterStrip({
  heading = 'Get Verified Examination Updates by Email',
  description = 'Subscribe to our education briefing for confirmed WAEC, NECO, JAMB, and NABTEB result notices, registration alerts, and admission guides.',
  source = 'article',
}: NewsletterStripProps) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<
    'idle' | 'submitting' | 'error' | 'duplicate' | 'subscribed' | 'saved_no_brevo'
  >('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || cleaned.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setState('error');
      setMessage('Please enter a valid email address to subscribe.');
      return;
    }
    if (!consent) {
      setState('error');
      setMessage('Please confirm consent to receive Edutech Consult email briefings.');
      return;
    }

    setState('submitting');
    setMessage('');

    try {
      const apiRes = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleaned,
          consent: true,
          source,
          website: honeypot,
        }),
      });
      const data = (await apiRes.json().catch(() => ({}))) as {
        ok?: boolean;
        duplicate?: boolean;
        brevoSynced?: boolean;
        message?: string;
      };

      if (apiRes.status === 409 || data.duplicate) {
        setState('duplicate');
        setMessage(
          data.message || 'This email address is already subscribed to Edutech Consult updates.'
        );
        return;
      }

      if (!apiRes.ok || !data.ok) {
        setState('error');
        setMessage(
          data.message || 'Unable to complete your subscription right now. Please try again shortly.'
        );
        return;
      }

      const dbResult = await saveNewsletterSubscriber({
        email: cleaned,
        source,
        consent: true,
        brevoSynced: Boolean(data.brevoSynced),
      });

      if (dbResult.status === 'duplicate' && !data.brevoSynced) {
        setState('duplicate');
        setMessage('This email address is already on the Edutech Consult subscriber list.');
        return;
      }

      setEmail('');
      setConsent(false);
      if (data.brevoSynced) {
        setState('subscribed');
        setMessage(
          data.message || 'Thank you for subscribing to the Edutech Consult weekly education briefing.'
        );
      } else {
        setState('saved_no_brevo');
        setMessage(
          data.message ||
            'Your email has been saved securely to our subscriber list. Live email dispatch activates once Brevo credentials are configured.'
        );
      }
    } catch {
      setState('error');
      setMessage('Network issue while subscribing. Please check your connection and try again.');
    }
  };

  return (
    <section className="border-t border-slate-200 bg-navy-950 py-14 text-white">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-gold-400">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          Weekly Education Briefing
        </p>
        <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">{heading}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          {description}
        </p>

        <form onSubmit={handleSubmit} className="mx-auto mt-7 max-w-xl space-y-3 text-left" noValidate>
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            aria-hidden="true"
            className="hidden"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor={`newsletter-email-${source}`} className="sr-only">
              Email address
            </label>
            <input
              id={`newsletter-email-${source}`}
              type="email"
              required
              maxLength={160}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="h-12 flex-1 border border-white/25 bg-white px-4 text-sm text-navy-950 placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={state === 'submitting'}
              className="min-h-[48px] shrink-0 bg-gold-500 px-6 text-sm font-semibold text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-60"
            >
              {state === 'submitting' ? 'Subscribing...' : 'Subscribe'}
            </button>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-gold-500"
            />
            <span>
              I agree to receive verified Nigerian examination and admission updates from Edutech Consult. You can unsubscribe anytime.
            </span>
          </label>

          {message && (
            <div
              role="status"
              className={`flex items-start gap-2 border px-3.5 py-2.5 text-xs ${
                state === 'subscribed' || state === 'saved_no_brevo'
                  ? 'border-gold-400/50 bg-navy-900 text-gold-200'
                  : state === 'duplicate'
                    ? 'border-white/30 bg-navy-900 text-slate-200'
                    : 'border-red-300/60 bg-red-950/60 text-red-100'
              }`}
            >
              {(state === 'subscribed' || state === 'saved_no_brevo') && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
              )}
              <span>{message}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
