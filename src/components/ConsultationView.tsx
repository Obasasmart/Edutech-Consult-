import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { listActiveServices, submitAdmissionRequest } from '../services/firestoreService';
import {
  ADMISSION_INSTITUTION_TYPES,
  ADMISSION_SERVICE_TYPES,
  AdmissionInstitutionType,
  AdmissionServiceType,
  CONSULTATION_PACKAGES,
  OLEVEL_EXAM_TYPES,
  OLevelExamType,
  PaidService,
  PaymentStatus,
  SiteSettings,
} from '../types/content';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatNgn(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

interface PaystackPublicConfig {
  paystackConfigured: boolean;
  publicKey: string | null;
  mode: 'test' | 'live' | 'unconfigured';
  currency: 'NGN';
}

interface PaymentVerificationState {
  loading: boolean;
  reference: string;
  status?: PaymentStatus;
  amountNgn?: number;
  serviceName?: string;
  admissionReference?: string;
  gatewayResponse?: string;
  paidAtIso?: string;
  mode?: 'test' | 'live';
  error?: string;
}

interface SubmissionResult {
  admissionRequestId: string;
  referenceNumber: string;
  fullName: string;
  email: string;
  whatsappPhone: string;
  serviceType: AdmissionServiceType;
  preferredInstitution: string;
  preferredCourse: string;
  selectedService?: PaidService;
  selectedPackageLabel?: string;
  studentEmailSent: boolean;
  whatsappSummary: string;
}

export function ConsultationView({ siteSettings }: { siteSettings?: SiteSettings }) {
  const formSectionRef = useRef<HTMLDivElement>(null);

  const [services, setServices] = useState<PaidService[]>([]);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [paystackConfig, setPaystackConfig] = useState<PaystackPublicConfig>({
    paystackConfigured: false,
    publicKey: null,
    mode: 'unconfigured',
    currency: 'NGN',
  });
  const [paymentVerification, setPaymentVerification] = useState<PaymentVerificationState | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [preferredInstitution, setPreferredInstitution] = useState('');
  const [institutionType, setInstitutionType] = useState<AdmissionInstitutionType>('University');
  const [preferredCourse, setPreferredCourse] = useState('');
  const [jambRegNumber, setJambRegNumber] = useState('');
  const [utmeScoreInput, setUtmeScoreInput] = useState('');
  const [oLevelExamType, setOLevelExamType] = useState<OLevelExamType>('WAEC');
  const [serviceType, setServiceType] = useState<AdmissionServiceType>(ADMISSION_SERVICE_TYPES[0]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [fallbackPackageLabel, setFallbackPackageLabel] = useState<string>('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [initializingPayment, setInitializingPayment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  useEffect(() => {
    let active = true;
    listActiveServices()
      .then((list) => {
        if (active) setServices(list);
      })
      .catch(() => {
        if (active) setServices([]);
      })
      .finally(() => {
        if (active) setServicesLoaded(true);
      });

    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((data: Partial<PaystackPublicConfig>) => {
        if (!active) return;
        setPaystackConfig({
          paystackConfigured: Boolean(data.paystackConfigured),
          publicKey: typeof data.publicKey === 'string' ? data.publicKey : null,
          mode:
            data.mode === 'live'
              ? 'live'
              : data.mode === 'test'
                ? 'test'
                : 'unconfigured',
          currency: 'NGN',
        });
      })
      .catch(() => {
        // Leave Paystack unconfigured safely if status endpoint is unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qInst = (params.get('institution') || '').trim();
    const qType = (params.get('institutionType') || '').trim();
    const qService = (params.get('service') || '').trim();

    if (qInst) {
      setPreferredInstitution(qInst.slice(0, 160));
    }
    if (qType && (ADMISSION_INSTITUTION_TYPES as readonly string[]).includes(qType)) {
      setInstitutionType(qType as AdmissionInstitutionType);
    }
    if (qService && (ADMISSION_SERVICE_TYPES as readonly string[]).includes(qService)) {
      setServiceType(qService as AdmissionServiceType);
    }
    if (qInst || qType || qService) {
      window.setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('payment_ref') || params.get('reference') || '').trim();
    if (!ref) return;

    let active = true;
    setPaymentVerification({ loading: true, reference: ref });

    fetch(`/api/payments/verify/${encodeURIComponent(ref)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          status?: PaymentStatus;
          amountNgn?: number;
          serviceName?: string;
          admissionReference?: string;
          gatewayResponse?: string;
          paidAtIso?: string;
          mode?: 'test' | 'live';
          message?: string;
        };
        if (!active) return;
        if (res.status === 409 || data.status === 'amount_mismatch') {
          setPaymentVerification({
            loading: false,
            reference: ref,
            status: 'amount_mismatch',
            amountNgn: data.amountNgn,
            serviceName: data.serviceName,
            admissionReference: data.admissionReference,
            error:
              'Transaction amount or currency mismatch detected. Our team has been flagged to review this payment manually.',
          });
          return;
        }
        if (!res.ok && !data.status) {
          setPaymentVerification({
            loading: false,
            reference: ref,
            error: data.message || 'We could not verify this payment reference yet. Please refresh shortly or contact support.',
          });
          return;
        }
        setPaymentVerification({
          loading: false,
          reference: ref,
          status: data.status || 'pending',
          amountNgn: data.amountNgn,
          serviceName: data.serviceName,
          admissionReference: data.admissionReference,
          gatewayResponse: data.gatewayResponse,
          paidAtIso: data.paidAtIso,
          mode: data.mode,
        });
      })
      .catch(() => {
        if (!active) return;
        setPaymentVerification({
          loading: false,
          reference: ref,
          error: 'Network error while verifying payment with the server. Please refresh to try again.',
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDismissPaymentBanner = () => {
    setPaymentVerification(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('payment_ref');
    url.searchParams.delete('reference');
    url.searchParams.delete('trxref');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  };

  const handleSelectPaidService = (svc: PaidService) => {
    setSelectedServiceId(svc.id);
    setFallbackPackageLabel('');
    setServiceType(svc.serviceType);
    setResult(null);
    setError(null);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectFallbackPackage = (pkg: { title: string; priceLabel: string; serviceType: AdmissionServiceType }) => {
    setSelectedServiceId('');
    setServiceType(pkg.serviceType);
    setFallbackPackageLabel(`${pkg.title} (${pkg.priceLabel})`);
    setResult(null);
    setError(null);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyReference = async (refNum: string) => {
    try {
      await navigator.clipboard.writeText(refNum);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const startPaystackCheckout = async (params: {
    serviceId: string;
    fullName: string;
    email: string;
    whatsappPhone: string;
    admissionRequestId: string;
    admissionReference: string;
  }) => {
    setInitializingPayment(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: params.serviceId,
          fullName: params.fullName,
          email: params.email,
          whatsappPhone: params.whatsappPhone,
          admissionRequestId: params.admissionRequestId,
          admissionReference: params.admissionReference,
          consent: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        authorizationUrl?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.authorizationUrl) {
        setError(
          data.message ||
            'Could not launch Paystack checkout right now. Your enquiry is already saved — you can retry or message us on WhatsApp.'
        );
        return false;
      }
      window.location.assign(data.authorizationUrl);
      return true;
    } catch {
      setError(
        'Network error while connecting to Paystack checkout. Your enquiry is saved safely — please retry or message us on WhatsApp.'
      );
      return false;
    } finally {
      setInitializingPayment(false);
    }
  };

  const submitEnquiryAndOptionallyPay = async (proceedToPayment: boolean) => {
    setError(null);

    if (websiteHoneypot.trim().length > 0) {
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = whatsappPhone.trim();
    const cleanInst = preferredInstitution.trim();
    const cleanCourse = preferredCourse.trim();
    const cleanReg = jambRegNumber.trim().toUpperCase();
    const cleanScoreRaw = utmeScoreInput.trim();
    const cleanInfo = additionalInfo.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Please enter a valid email address so we can send your confirmation.');
      return;
    }
    const phoneDigits = cleanPhone.replace(/[^\d]/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError('Please enter a valid WhatsApp phone number (e.g., 0803 000 0000).');
      return;
    }
    if (cleanInst.length < 2) {
      setError('Please enter your preferred institution.');
      return;
    }
    if (cleanCourse.length < 2) {
      setError('Please enter your preferred course of study.');
      return;
    }

    let parsedScore: number | undefined;
    if (cleanScoreRaw !== '') {
      const n = Number(cleanScoreRaw);
      if (!Number.isFinite(n) || n < 0 || n > 400) {
        setError('UTME score must be a number between 0 and 400 (or leave it blank).');
        return;
      }
      parsedScore = Math.round(n);
    }

    if (!consent) {
      setError('Please confirm your consent so Edutech Consult can process your enquiry.');
      return;
    }

    if (proceedToPayment && (!selectedService || !paystackConfig.paystackConfigured)) {
      setError('Online payment requires an active service and configured Paystack gateway.');
      return;
    }

    const packageLabel = selectedService
      ? `${selectedService.name} (${formatNgn(selectedService.priceNgn)})`
      : fallbackPackageLabel;

    setSubmitting(true);
    try {
      const saved = await submitAdmissionRequest({
        fullName: cleanName,
        email: cleanEmail,
        whatsappPhone: cleanPhone,
        preferredInstitution: cleanInst,
        institutionType,
        preferredCourse: cleanCourse,
        jambRegNumber: cleanReg || undefined,
        utmeScore: parsedScore,
        oLevelExamType,
        serviceType,
        selectedPackage: packageLabel || undefined,
        additionalInfo: cleanInfo || undefined,
        consent: true,
      });

      let studentEmailSent = false;
      try {
        const notifyRes = await fetch('/api/admissions/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referenceNumber: saved.referenceNumber,
            fullName: cleanName,
            email: cleanEmail,
            whatsappPhone: cleanPhone,
            preferredInstitution: cleanInst,
            institutionType,
            preferredCourse: cleanCourse,
            jambRegNumber: cleanReg || undefined,
            utmeScore: parsedScore,
            oLevelExamType,
            serviceType,
            selectedPackage: packageLabel || undefined,
            additionalInfo: cleanInfo || undefined,
            consent: true,
          }),
        });
        if (notifyRes.ok) {
          const notifyData = (await notifyRes.json()) as { studentEmailSent?: boolean };
          studentEmailSent = Boolean(notifyData.studentEmailSent);
        }
      } catch {
        // Request is already saved safely in Firestore even if email dispatch times out
      }

      const whatsappSummary = [
        `Hello Edutech Consult, I have submitted an admission assistance request.`,
        `Reference: ${saved.referenceNumber}`,
        `Name: ${cleanName}`,
        `Service: ${serviceType}`,
        packageLabel ? `Package: ${packageLabel}` : null,
        `Institution: ${cleanInst} (${institutionType})`,
        `Course: ${cleanCourse}`,
        `O-Level: ${oLevelExamType}`,
        typeof parsedScore === 'number' ? `UTME Score: ${parsedScore}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      setResult({
        admissionRequestId: saved.id,
        referenceNumber: saved.referenceNumber,
        fullName: cleanName,
        email: cleanEmail,
        whatsappPhone: cleanPhone,
        serviceType,
        preferredInstitution: cleanInst,
        preferredCourse: cleanCourse,
        selectedService: selectedService || undefined,
        selectedPackageLabel: packageLabel || undefined,
        studentEmailSent,
        whatsappSummary,
      });

      if (proceedToPayment && selectedService && paystackConfig.paystackConfigured) {
        setSubmitting(false);
        await startPaystackCheckout({
          serviceId: selectedService.id,
          fullName: cleanName,
          email: cleanEmail,
          whatsappPhone: cleanPhone,
          admissionRequestId: saved.id,
          admissionReference: saved.referenceNumber,
        });
        return;
      }

      setFullName('');
      setEmail('');
      setWhatsappPhone('');
      setPreferredInstitution('');
      setPreferredCourse('');
      setJambRegNumber('');
      setUtmeScoreInput('');
      setAdditionalInfo('');
      setSelectedServiceId('');
      setFallbackPackageLabel('');
      setConsent(false);
    } catch {
      setError(
        'We could not submit your request right now. Please check your internet connection and try again, or message us on WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitEnquiryAndOptionallyPay(false);
  };

  const showDynamicServices = services.length > 0;
  const activePackageLabel = selectedService
    ? `${selectedService.name} (${formatNgn(selectedService.priceNgn)})`
    : fallbackPackageLabel;

  return (
    <div>
      {/* Server-Verified Paystack Callback Status Banner */}
      {paymentVerification && (
        <section className="border-b border-slate-200 bg-white py-5">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              role="status"
              className={`flex flex-col justify-between gap-4 border p-5 sm:flex-row sm:items-start ${
                paymentVerification.loading
                  ? 'border-slate-200 bg-slate-50 text-navy-900'
                  : paymentVerification.status === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : paymentVerification.status === 'amount_mismatch'
                      ? 'border-red-300 bg-red-50 text-red-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {paymentVerification.loading ? (
                  <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-navy-900" aria-hidden="true" />
                ) : paymentVerification.status === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                )}
                <div className="space-y-1 text-sm">
                  {paymentVerification.loading ? (
                    <>
                      <p className="font-bold">Verifying your payment securely with Paystack…</p>
                      <p className="text-xs opacity-80">
                        Reference: <span className="font-mono">{paymentVerification.reference}</span>
                      </p>
                    </>
                  ) : paymentVerification.status === 'success' ? (
                    <>
                      <p className="font-bold">
                        Payment Verified Successfully
                        {paymentVerification.mode === 'test' ? ' (Test Mode)' : ''}
                      </p>
                      <p className="text-xs leading-relaxed">
                        {paymentVerification.amountNgn ? `${formatNgn(paymentVerification.amountNgn)} ` : ''}
                        confirmed for <strong>{paymentVerification.serviceName || 'Admission Consultation'}</strong>.
                        Reference: <span className="font-mono font-semibold">{paymentVerification.reference}</span>
                        {paymentVerification.admissionReference
                          ? ` · Enquiry Ref: ${paymentVerification.admissionReference}`
                          : ''}
                        . A receipt email will be sent to your address shortly.
                      </p>
                    </>
                  ) : paymentVerification.status === 'amount_mismatch' ? (
                    <>
                      <p className="font-bold">Payment Verification Alert</p>
                      <p className="text-xs leading-relaxed">
                        {paymentVerification.error} Reference:{' '}
                        <span className="font-mono font-semibold">{paymentVerification.reference}</span>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-bold">
                        {paymentVerification.status === 'abandoned'
                          ? 'Checkout Cancelled or Incomplete'
                          : paymentVerification.status === 'failed'
                            ? 'Payment Failed'
                            : 'Payment Status: Pending Confirmation'}
                      </p>
                      <p className="text-xs leading-relaxed">
                        {paymentVerification.error ||
                          paymentVerification.gatewayResponse ||
                          'Your payment has not been confirmed as successful. You have not been marked as paid.'}{' '}
                        Reference: <span className="font-mono font-semibold">{paymentVerification.reference}</span>
                      </p>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissPaymentBanner}
                aria-label="Dismiss payment status"
                className="inline-flex shrink-0 items-center gap-1 self-end border border-current/20 bg-white/70 px-3 py-1.5 text-xs font-semibold hover:bg-white sm:self-start"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Dismiss
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Hero Banner */}
      <section className="border-b border-slate-200 bg-navy-900 py-14 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">
            Student Admission Assistance &amp; Consultation
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">
            Guided admission support for Nigerian students.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Select a consultation service below, submit your admission enquiry, and{' '}
            {paystackConfig.paystackConfigured
              ? 'complete your payment securely via Paystack.'
              : 'connect with our advisory desk directly on WhatsApp.'}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="inline-flex min-h-[44px] items-center gap-2 bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-950 transition-colors hover:bg-gold-400"
            >
              Request Admission Assistance
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href={buildWhatsappLink(
                waNumber,
                'Hello Edutech Consult, I would like to enquire about your admission consultation services.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Consultation Services Directory */}
      <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
                Advisory Packages
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-navy-900">
                Consultation Services &amp; Transparent Fees
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
                Choose a service below to pre-fill your admission request.{' '}
                {paystackConfig.paystackConfigured && showDynamicServices
                  ? `Payments are processed securely in Naira via Paystack${
                      paystackConfig.mode === 'test' ? ' (Test Mode)' : ''
                    } and verified server-side.`
                  : 'Submit your enquiry to receive a reference number or message our advisory desk directly on WhatsApp.'}
              </p>
            </div>
            {paystackConfig.paystackConfigured ? (
              <p className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900">
                <Lock className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                {paystackConfig.mode === 'test'
                  ? 'Paystack Test Mode Active'
                  : 'Secured by Paystack'}
              </p>
            ) : (
              <p className="text-xs font-medium text-slate-600">
                Online checkout awaiting Paystack activation
              </p>
            )}
          </div>

          {!servicesLoaded ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 animate-pulse border border-slate-200 bg-white" />
              ))}
            </div>
          ) : showDynamicServices ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {services.map((svc) => {
                const isSelected = selectedServiceId === svc.id;
                return (
                  <article
                    key={svc.id}
                    className={`flex flex-col justify-between border bg-white p-6 transition-colors ${
                      isSelected ? 'border-2 border-navy-900 shadow-sm' : 'border-slate-200 hover:border-navy-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-4">
                        <h3 className="font-serif text-xl font-bold leading-snug text-navy-900">{svc.name}</h3>
                        <span className="shrink-0 font-serif text-2xl font-bold tabular-nums text-navy-900">
                          {formatNgn(svc.priceNgn)}
                        </span>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-700">{svc.description}</p>
                      {svc.deliverables.length > 0 && (
                        <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
                          {svc.deliverables.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-4">
                      {svc.turnaround && (
                        <p className="mb-3 flex items-center gap-1.5 text-xs text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                          Typical response: {svc.turnaround}
                        </p>
                      )}
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => handleSelectPaidService(svc)}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 bg-navy-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                        >
                          {paystackConfig.paystackConfigured ? (
                            <>
                              <CreditCard className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                              {isSelected ? 'Selected' : 'Select & Proceed'}
                            </>
                          ) : (
                            <>
                              {isSelected ? 'Selected' : 'Select Service'}
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </>
                          )}
                        </button>
                        <a
                          href={buildWhatsappLink(
                            waNumber,
                            `Hello Edutech Consult, I would like to enquire about "${svc.name}" (${formatNgn(svc.priceNgn)}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-slate-50"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-10 space-y-4">
              <p className="border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                Showing indicative consultation packages. Online payment will activate once services are published from the Admin Dashboard and Paystack keys are configured.
              </p>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {CONSULTATION_PACKAGES.map((pkg) => (
                  <article
                    key={pkg.id}
                    className="flex flex-col justify-between border border-slate-200 bg-white p-6 transition-colors hover:border-navy-900"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-4">
                        <h3 className="font-serif text-xl font-bold leading-snug text-navy-900">{pkg.title}</h3>
                        <span className="shrink-0 font-serif text-2xl font-bold tabular-nums text-navy-900">
                          {pkg.priceLabel}
                        </span>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-700">{pkg.description}</p>
                      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
                        {pkg.deliverables.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-4">
                      <p className="mb-3 flex items-center gap-1.5 text-xs text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                        Typical response: {pkg.turnaround}
                      </p>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => handleSelectFallbackPackage(pkg)}
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 bg-navy-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                        >
                          Select Service
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <a
                          href={buildWhatsappLink(
                            waNumber,
                            `Hello Edutech Consult, I would like to enquire about "${pkg.title}" (${pkg.priceLabel}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-slate-50"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Admission Assistance Form Section */}
      <section ref={formSectionRef} id="admission-request-form" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Security & Process Column */}
          <div className="min-w-0 space-y-6 lg:col-span-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">How It Works</p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-navy-900">
                Submit Your Admission Request
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                Provide your basic academic target details below. After submission you will receive a unique enquiry
                reference number and a confirmation email.
              </p>
            </div>

            <ol className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
              <li className="py-4">
                <p className="font-mono text-xs font-semibold text-gold-700">01. Select &amp; Submit Enquiry</p>
                <p className="mt-1 text-slate-700">
                  Choose a service package and fill out your preferred school, course, and contact details.
                </p>
              </li>
              <li className="py-4">
                <p className="font-mono text-xs font-semibold text-gold-700">02. Reference &amp; Optional Checkout</p>
                <p className="mt-1 text-slate-700">
                  Save your <span className="font-mono text-xs">ETC-...</span> reference. When online payment is active, you can pay securely via Paystack.
                </p>
              </li>
              <li className="py-4">
                <p className="font-mono text-xs font-semibold text-gold-700">03. Server Verification &amp; Review</p>
                <p className="mt-1 text-slate-700">
                  Payments are verified server-side with Paystack, and our advisory team follows up via email and WhatsApp.
                </p>
              </li>
            </ol>

            <div className="border border-navy-200 bg-navy-50/70 p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <ShieldCheck className="h-4 w-4 text-gold-700" aria-hidden="true" />
                Candidate Safety Reminder
              </p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
                <li>Never enter your <strong>JAMB password</strong>, <strong>email password</strong>, or <strong>OTP codes</strong>.</li>
                <li>Edutech Consult never stores debit card numbers or CVV codes — checkout runs on Paystack.</li>
                <li>Submitting this form does <strong>not</strong> submit an official admission application or guarantee admission.</li>
              </ul>
            </div>
          </div>

          {/* Right Form / Success Card */}
          <div className="min-w-0 border border-slate-200 bg-white p-5 sm:p-8 lg:col-span-8">
            {result ? (
              <div role="status" className="space-y-6">
                <div className="border-b border-slate-200 pb-5">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Request Submitted Successfully
                  </p>
                  <h3 className="mt-2 font-serif text-3xl font-bold text-navy-900">
                    Thank you, {result.fullName}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    Your admission assistance enquiry has been saved securely for review by the Edutech Consult team.
                    {result.studentEmailSent
                      ? ` A confirmation email has been sent to ${result.email}.`
                      : ` Please save your reference number below for follow-up.`}
                  </p>
                </div>

                <div className="flex flex-col justify-between gap-4 border border-gold-200 bg-gold-50 p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-gold-800">
                      Your Unique Enquiry Reference Number
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-navy-900">
                      {result.referenceNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyReference(result.referenceNumber)}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 border border-navy-900 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-50"
                  >
                    {copiedRef ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Reference
                      </>
                    )}
                  </button>
                </div>

                {error && (
                  <p role="alert" className="border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
                    {error}
                  </p>
                )}

                <dl className="grid grid-cols-1 gap-4 border border-slate-200 bg-slate-50 p-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-slate-500">Service Requested</dt>
                    <dd className="mt-0.5 font-semibold text-navy-900">{result.serviceType}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Preferred Institution</dt>
                    <dd className="mt-0.5 font-semibold text-navy-900">{result.preferredInstitution}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Preferred Course</dt>
                    <dd className="mt-0.5 font-semibold text-navy-900">{result.preferredCourse}</dd>
                  </div>
                  {result.selectedPackageLabel && (
                    <div>
                      <dt className="text-xs text-slate-500">Selected Consultation</dt>
                      <dd className="mt-0.5 font-semibold text-navy-900">{result.selectedPackageLabel}</dd>
                    </div>
                  )}
                </dl>

                {result.selectedService && paystackConfig.paystackConfigured && (
                  <div className="flex flex-col justify-between gap-4 border border-navy-200 bg-navy-50 p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-navy-900">
                        Ready to Pay Online{paystackConfig.mode === 'test' ? ' (Test Mode)' : ''}
                      </p>
                      <p className="mt-1 text-sm text-slate-700">
                        Complete payment of{' '}
                        <strong className="font-serif text-lg tabular-nums text-navy-900">
                          {formatNgn(result.selectedService.priceNgn)}
                        </strong>{' '}
                        for {result.selectedService.name} via Paystack.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={initializingPayment}
                      onClick={() =>
                        void startPaystackCheckout({
                          serviceId: result.selectedService!.id,
                          fullName: result.fullName,
                          email: result.email,
                          whatsappPhone: result.whatsappPhone,
                          admissionRequestId: result.admissionRequestId,
                          admissionReference: result.referenceNumber,
                        })
                      }
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-60"
                    >
                      {initializingPayment ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      )}
                      {initializingPayment ? 'Redirecting…' : `Pay ${formatNgn(result.selectedService.priceNgn)}`}
                    </button>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-slate-600">
                  Notice: This records an advisory enquiry only. No official admission application has been submitted
                  on your behalf.
                </p>

                <div className="flex flex-wrap gap-3">
                  <a
                    href={buildWhatsappLink(waNumber, result.whatsappSummary)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
                  >
                    <MessageCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
                    Continue on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setError(null);
                    }}
                    className="inline-flex min-h-[44px] items-center border border-slate-300 px-5 py-2.5 text-sm font-semibold text-navy-900 hover:border-navy-900"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="border-b border-slate-200 pb-4">
                  <h3 className="font-serif text-2xl font-bold text-navy-900">
                    Admission Assistance Request Form
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Fields marked with <span className="text-red-700">*</span> are required. All personal information
                    is strictly private and visible only to authorised administrators.
                  </p>
                </div>

                {activePackageLabel && (
                  <div className="mt-4 flex items-center justify-between gap-3 border border-gold-200 bg-gold-50 px-4 py-2.5 text-xs text-navy-900">
                    <span>
                      Selected consultation: <strong className="font-semibold">{activePackageLabel}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedServiceId('');
                        setFallbackPackageLabel('');
                      }}
                      className="font-semibold underline hover:text-navy-700"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {error && (
                  <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
                    {error}
                  </p>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                  {/* Honeypot field hidden from human users */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="adm-website">Website</label>
                    <input
                      id="adm-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={websiteHoneypot}
                      onChange={(e) => setWebsiteHoneypot(e.target.value)}
                    />
                  </div>

                  {showDynamicServices && (
                    <div>
                      <label htmlFor="adm-paid-service" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Paid Consultation Service <span className="font-normal text-slate-500">(optional)</span>
                      </label>
                      <select
                        id="adm-paid-service"
                        value={selectedServiceId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedServiceId(id);
                          setFallbackPackageLabel('');
                          const found = services.find((s) => s.id === id);
                          if (found) setServiceType(found.serviceType);
                        }}
                        className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      >
                        <option value="">General Enquiry (No service selected yet)</option>
                        {services.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.name} — {formatNgn(svc.priceNgn)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="adm-name" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Student Full Name <span className="text-red-700">*</span>
                      </label>
                      <input
                        id="adm-name"
                        type="text"
                        required
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Zainab Bello"
                        className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-email" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Email Address <span className="text-red-700">*</span>
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g., zainab@email.com"
                        className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="adm-phone" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        WhatsApp Phone Number <span className="text-red-700">*</span>
                      </label>
                      <input
                        id="adm-phone"
                        type="tel"
                        required
                        maxLength={30}
                        value={whatsappPhone}
                        onChange={(e) => setWhatsappPhone(e.target.value)}
                        placeholder="e.g., 0803 000 0000"
                        className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-service" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Type of Assistance Required <span className="text-red-700">*</span>
                      </label>
                      <select
                        id="adm-service"
                        required
                        value={serviceType}
                        onChange={(e) => setServiceType(e.target.value as AdmissionServiceType)}
                        className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      >
                        {ADMISSION_SERVICE_TYPES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="adm-institution" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Preferred Institution <span className="text-red-700">*</span>
                      </label>
                      <input
                        id="adm-institution"
                        type="text"
                        required
                        maxLength={160}
                        value={preferredInstitution}
                        onChange={(e) => setPreferredInstitution(e.target.value)}
                        placeholder="e.g., University of Lagos (UNILAG)"
                        className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-inst-type" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Institution Type <span className="text-red-700">*</span>
                      </label>
                      <select
                        id="adm-inst-type"
                        required
                        value={institutionType}
                        onChange={(e) => setInstitutionType(e.target.value as AdmissionInstitutionType)}
                        className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      >
                        {ADMISSION_INSTITUTION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="adm-course" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        Preferred Course of Study <span className="text-red-700">*</span>
                      </label>
                      <input
                        id="adm-course"
                        type="text"
                        required
                        maxLength={160}
                        value={preferredCourse}
                        onChange={(e) => setPreferredCourse(e.target.value)}
                        placeholder="e.g., Computer Science"
                        className="h-11 w-full border border-slate-300 px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-olevel" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        O&apos;Level Examination Type <span className="text-red-700">*</span>
                      </label>
                      <select
                        id="adm-olevel"
                        required
                        value={oLevelExamType}
                        onChange={(e) => setOLevelExamType(e.target.value as OLevelExamType)}
                        className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                      >
                        {OLEVEL_EXAM_TYPES.map((exam) => (
                          <option key={exam} value={exam}>
                            {exam}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="adm-jamb-reg" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        JAMB Registration Number <span className="font-normal text-slate-500">(optional)</span>
                      </label>
                      <input
                        id="adm-jamb-reg"
                        type="text"
                        maxLength={24}
                        value={jambRegNumber}
                        onChange={(e) => setJambRegNumber(e.target.value)}
                        placeholder="e.g., 202612345678AB"
                        className="h-11 w-full border border-slate-300 px-3.5 font-mono text-sm uppercase focus:border-navy-900 focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Registration number only — never enter your JAMB password.
                      </p>
                    </div>
                    <div>
                      <label htmlFor="adm-utme" className="mb-1.5 block text-xs font-semibold text-slate-800">
                        UTME Score <span className="font-normal text-slate-500">(optional, 0–400)</span>
                      </label>
                      <input
                        id="adm-utme"
                        type="number"
                        min={0}
                        max={400}
                        inputMode="numeric"
                        value={utmeScoreInput}
                        onChange={(e) => setUtmeScoreInput(e.target.value)}
                        placeholder="e.g., 268"
                        className="h-11 w-full border border-slate-300 px-3.5 font-mono text-sm tabular-nums focus:border-navy-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="adm-info" className="mb-1.5 block text-xs font-semibold text-slate-800">
                      Enquiry or Additional Information <span className="font-normal text-slate-500">(optional)</span>
                    </label>
                    <textarea
                      id="adm-info"
                      rows={4}
                      maxLength={4000}
                      value={additionalInfo}
                      onChange={(e) => setAdditionalInfo(e.target.value)}
                      placeholder="Describe your O-level grades, admission stage, or specific question. Do NOT include any passwords or OTP codes."
                      className="w-full border border-slate-300 p-3.5 text-sm focus:border-navy-900 focus:outline-none"
                    />
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-navy-900"
                    />
                    <span>
                      I consent to Edutech Consult securely storing and processing the details above solely to review
                      and respond to my admission assistance enquiry. I have not included any passwords or OTP codes,
                      and I understand that this does not submit an official admission application.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {selectedService && paystackConfig.paystackConfigured && (
                      <button
                        type="button"
                        disabled={submitting || initializingPayment}
                        onClick={() => void submitEnquiryAndOptionallyPay(true)}
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-gold-500 px-6 py-2.5 text-sm font-semibold text-navy-950 transition-colors hover:bg-gold-400 disabled:opacity-60"
                      >
                        {submitting || initializingPayment ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                        )}
                        {initializingPayment
                          ? 'Launching Paystack…'
                          : `Submit & Pay ${formatNgn(selectedService.priceNgn)}`}
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || initializingPayment}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
                    >
                      {submitting && !initializingPayment ? 'Submitting request...' : 'Submit Enquiry Only'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <a
                      href={buildWhatsappLink(
                        waNumber,
                        `Hello Edutech Consult, I would like admission guidance for ${preferredInstitution || 'my preferred institution'} (${serviceType}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[46px] items-center gap-2 border border-slate-300 px-5 py-2.5 text-sm font-semibold text-navy-900 hover:border-navy-900"
                    >
                      <MessageCircle className="h-4 w-4 text-gold-700" aria-hidden="true" />
                      Ask on WhatsApp
                    </a>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

