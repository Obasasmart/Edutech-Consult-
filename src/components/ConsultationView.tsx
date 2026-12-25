import { FormEvent, useState } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { submitEnquiry } from '../services/firestoreService';
import { SiteSettings } from '../types/content';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

const CONSULTATION_TRACKS = [
  {
    number: '01',
    title: 'UTME & Post-UTME Strategy Review',
    description:
      'Review your UTME score, O-level grades, and catchment status to evaluate realistic first-choice and course-change options.',
  },
  {
    number: '02',
    title: 'JAMB CAPS & O-Level Clearance Check',
    description:
      'Walk through subject combination rules, awaiting-result uploads, name discrepancies, and programme transfer approvals.',
  },
  {
    number: '03',
    title: 'Scholarship Application Readiness',
    description:
      'Organise transcripts, personal statements, referee letters, and eligibility checklists for local and international awards.',
  },
  {
    number: '04',
    title: 'Direct Entry & Transfer Planning',
    description:
      'Clarify transcript dispatch schedules and screening requirements for OND, HND, NCE, JUPEB, and IJMB candidates.',
  },
];

export function ConsultationView({ siteSettings }: { siteSettings?: SiteSettings }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [track, setTrack] = useState(CONSULTATION_TRACKS[0].title);
  const [institution, setInstitution] = useState('');
  const [examScore, setExamScore] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [briefReady, setBriefReady] = useState(false);

  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;

  const compiledMessage = [
    `Hello Edutech Consult, I would like to request an admission consultation.`,
    `Name: ${fullName}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    `Focus: ${track}`,
    institution ? `Target Institution / Course: ${institution}` : null,
    examScore ? `UTME / O-Level Summary: ${examScore}` : null,
    notes ? `Question: ${notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setError('Please enter your name, email address, and WhatsApp phone number.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await submitEnquiry({
        name: fullName,
        email,
        phone,
        subject: track,
        targetInstitution: institution,
        message: [examScore ? `Score/Status: ${examScore}` : null, notes || 'Requested consultation guidance.']
          .filter(Boolean)
          .join('\n'),
        source: 'consultation',
      });
      setBriefReady(true);
    } catch {
      setError('Unable to save your consultation request right now. Please try again or reach us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="border-b border-slate-200 bg-navy-900 py-14 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">Student Advisory Services</p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">
            Structured admission consultation for Nigerian students.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Make informed decisions before submitting JAMB changes or scholarship documents. Submit your consultation
            request securely below — no payment is collected online.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif text-2xl font-bold text-navy-900">How We Can Support You</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              All sessions focus strictly on transparent academic guidance based on published examination and
              university policies.
            </p>
            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {CONSULTATION_TRACKS.map((item) => (
                <div key={item.number} className="py-5">
                  <p className="font-mono text-xs font-medium text-gold-700">{item.number}.</p>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-navy-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-serif text-2xl font-bold text-navy-900">Request a Consultation</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Requests are logged privately inside the Edutech Consult administrator inbox for follow-up. No online
              payment is charged.
            </p>

            {error && (
              <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="cons-name" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Student Full Name
                  </label>
                  <input
                    id="cons-name"
                    required
                    maxLength={120}
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setBriefReady(false);
                    }}
                    placeholder="e.g., Zainab Bello"
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cons-email" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Email Address
                  </label>
                  <input
                    id="cons-email"
                    required
                    maxLength={160}
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setBriefReady(false);
                    }}
                    placeholder="e.g., zainab@email.com"
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="cons-phone" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    WhatsApp / Phone Number
                  </label>
                  <input
                    id="cons-phone"
                    required
                    maxLength={40}
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setBriefReady(false);
                    }}
                    placeholder="e.g., 0803 000 0000"
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cons-track" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Consultation Area
                  </label>
                  <select
                    id="cons-track"
                    value={track}
                    onChange={(e) => {
                      setTrack(e.target.value);
                      setBriefReady(false);
                    }}
                    className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {CONSULTATION_TRACKS.map((t) => (
                      <option key={t.number} value={t.title}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="cons-inst" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Target University / Course
                  </label>
                  <input
                    id="cons-inst"
                    maxLength={160}
                    type="text"
                    value={institution}
                    onChange={(e) => {
                      setInstitution(e.target.value);
                      setBriefReady(false);
                    }}
                    placeholder="e.g., UNILAG — Computer Science"
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cons-score" className="mb-1.5 block text-xs font-semibold text-slate-800">
                    UTME Score / O-Level Status (optional)
                  </label>
                  <input
                    id="cons-score"
                    type="text"
                    value={examScore}
                    onChange={(e) => {
                      setExamScore(e.target.value);
                      setBriefReady(false);
                    }}
                    placeholder="e.g., 268 UTME, 5 WAEC credits"
                    className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cons-notes" className="mb-1.5 block text-xs font-semibold text-slate-800">
                  Specific Question or Challenge
                </label>
                <textarea
                  id="cons-notes"
                  rows={4}
                  maxLength={3500}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    setBriefReady(false);
                  }}
                  placeholder="Outline what you would like help reviewing..."
                  className="w-full border border-slate-300 p-3.5 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[46px] items-center gap-2 bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {submitting ? 'Submitting request...' : 'Submit Consultation Request'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            {briefReady && (
              <div role="status" className="mt-6 border border-gold-200 bg-gold-50 p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <CheckCircle2 className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  Your consultation request has been saved for review
                </p>
                <pre className="mt-3 whitespace-pre-wrap border border-slate-200 bg-white p-3.5 font-sans text-xs leading-relaxed text-slate-800">
                  {compiledMessage}
                </pre>
                <a
                  href={buildWhatsappLink(waNumber, compiledMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 bg-navy-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                >
                  <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
                  Also Send via WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
