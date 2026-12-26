import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  DirectoryInstitution,
  InstitutionAdmissionUpdate,
  InstitutionCourse,
  RouteState,
  SiteSettings,
} from '../types/content';
import {
  buildConsultationUrl,
  formatDirectoryDate,
  getAdmissionUpdateTiming,
  mapToConsultationInstitutionType,
} from '../utils/institutionStatus';
import { buildWhatsappLink, WHATSAPP_DISPLAY_NUMBER } from '../utils/seo';

interface InstitutionDetailViewProps {
  institution: DirectoryInstitution;
  courses: InstitutionCourse[];
  admissionUpdates: InstitutionAdmissionUpdate[];
  onNavigate: (next: RouteState) => void;
  isDraftPreview?: boolean;
  siteSettings?: SiteSettings;
}

function UnconfirmedNotice({ label }: { label: string }) {
  return (
    <p className="inline-flex items-center gap-1.5 text-xs italic text-slate-600">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
      <span>{label} — awaiting official confirmation.</span>
    </p>
  );
}

export function InstitutionDetailView({
  institution,
  courses,
  admissionUpdates,
  onNavigate,
  isDraftPreview,
  siteSettings,
}: InstitutionDetailViewProps) {
  const [courseSearch, setCourseSearch] = useState('');
  const [showExpiredUpdates, setShowExpiredUpdates] = useState(false);

  const waNumber = siteSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;
  const consultationInstType = mapToConsultationInstitutionType(institution.type);

  const postUtmeAssistUrl = buildConsultationUrl({
    institutionName: institution.name,
    institutionType: consultationInstType,
    service: 'Post-UTME registration',
  });
  const generalGuidanceUrl = buildConsultationUrl({
    institutionName: institution.name,
    institutionType: consultationInstType,
    service: 'General admission consultation',
  });

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.courseName.toLowerCase().includes(q) ||
        (c.faculty?.toLowerCase().includes(q) ?? false) ||
        c.award.toLowerCase().includes(q)
    );
  }, [courses, courseSearch]);

  const enrichedUpdates = useMemo(
    () =>
      admissionUpdates.map((u) => ({
        update: u,
        timing: getAdmissionUpdateTiming(u),
      })),
    [admissionUpdates]
  );

  const visibleUpdates = useMemo(
    () => enrichedUpdates.filter((e) => showExpiredUpdates || !e.timing.isExpired),
    [enrichedUpdates, showExpiredUpdates]
  );

  const expiredCount = useMemo(
    () => enrichedUpdates.filter((e) => e.timing.isExpired).length,
    [enrichedUpdates]
  );

  return (
    <article className="bg-white">
      {isDraftPreview && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-950">
          Administrator Draft Preview — This institution profile is not publicly visible until published.
        </div>
      )}

      {/* Header */}
      <header className="border-b border-slate-200 bg-navy-50/60 py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'universities' })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-gold-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Institution Directory
          </button>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
            {institution.logoUrl ? (
              <img
                src={institution.logoUrl}
                alt={institution.logoAlt || `${institution.name} logo`}
                referrerPolicy="no-referrer"
                className="h-20 w-20 shrink-0 border border-slate-200 bg-white object-contain p-2"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-slate-200 bg-white text-navy-900">
                <Building2 className="h-9 w-9 text-gold-700" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-gold-700">{institution.type}</span>
                <span className="text-slate-300">·</span>
                <span
                  className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold ${
                    institution.verificationStatus === 'Verified'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {institution.verificationStatus === 'Verified' ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  )}
                  {institution.verificationStatus}
                </span>
              </div>

              <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-navy-900 sm:text-4xl lg:text-5xl">
                {institution.name}
                {institution.shortName ? (
                  <span className="ml-2 font-sans text-lg font-medium text-slate-600">
                    ({institution.shortName})
                  </span>
                ) : null}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-gold-700" aria-hidden="true" />
                  {institution.city}, {institution.state}
                </span>
                {institution.officialWebsiteUrl && (
                  <a
                    href={institution.officialWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-navy-700"
                  >
                    <Globe className="h-4 w-4 text-gold-700" aria-hidden="true" />
                    Official Website
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Main Left Column */}
          <div className="min-w-0 space-y-10 lg:col-span-8">
            {/* Overview */}
            <section>
              <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                Institution Overview
              </h2>
              <div className="mt-4">
                {institution.overview ? (
                  <p className="whitespace-pre-line break-words text-base leading-relaxed text-slate-800">
                    {institution.overview}
                  </p>
                ) : (
                  <UnconfirmedNotice label="Institutional overview" />
                )}
              </div>
            </section>

            {/* Admission Updates Linked to This Institution */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-900 pb-2">
                <h2 className="font-serif text-2xl font-bold text-navy-900">
                  Admission Updates ({visibleUpdates.length})
                </h2>
                {expiredCount > 0 && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={showExpiredUpdates}
                      onChange={(e) => setShowExpiredUpdates(e.target.checked)}
                      className="h-3.5 w-3.5 accent-navy-900"
                    />
                    Show expired ({expiredCount})
                  </label>
                )}
              </div>

              {visibleUpdates.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600">
                  No active admission announcements published for this institution yet. Always check the official
                  institution portal for current updates.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {visibleUpdates.map(({ update: u, timing }) => (
                    <div
                      key={u.id}
                      className={`border p-5 ${
                        timing.isExpired ? 'border-slate-200 bg-slate-50' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-gold-700">
                          {u.category} · {u.admissionYear}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`border px-2 py-0.5 text-[11px] font-semibold ${
                              u.verified
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-amber-200 bg-amber-50 text-amber-900'
                            }`}
                          >
                            {u.verified ? 'Verified' : 'Awaiting Confirmation'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold ${
                              timing.isExpired
                                ? 'border-slate-300 bg-slate-100 text-slate-600'
                                : timing.isClosingSoon
                                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                                  : 'border-navy-200 bg-navy-50 text-navy-900'
                            }`}
                          >
                            {timing.isClosingSoon && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                            {timing.isExpired && <Clock className="h-3 w-3" aria-hidden="true" />}
                            {timing.shortLabel}
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-2 break-words font-serif text-xl font-bold text-navy-900">{u.title}</h3>
                      <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-700">{u.summary}</p>
                      <div className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">
                        {u.details}
                      </div>
                      {(u.openingDate || u.deadline) && (
                        <p className="mt-3 font-mono text-xs tabular-nums text-slate-600">
                          {u.openingDate ? `Opens: ${formatDirectoryDate(u.openingDate)} · ` : ''}
                          {u.deadline ? `Deadline: ${formatDirectoryDate(u.deadline)} (${timing.label})` : ''}
                        </p>
                      )}
                      {!timing.isExpired && u.officialApplicationUrl && (
                        <a
                          href={u.officialApplicationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                        >
                          Open Official Announcement Portal
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Admission Requirements */}
            <section className="space-y-6">
              <h2 className="border-b border-navy-900 pb-2 font-serif text-2xl font-bold text-navy-900">
                Admission Requirements &amp; Screening
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-900">
                    JAMB / UTME Requirement
                  </h3>
                  <div className="mt-2">
                    {institution.jambRequirement ? (
                      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-800">
                        {institution.jambRequirement}
                      </p>
                    ) : (
                      <UnconfirmedNotice label="JAMB requirement" />
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-900">
                    O&apos;Level Requirement
                  </h3>
                  <div className="mt-2">
                    {institution.oLevelRequirement ? (
                      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-800">
                        {institution.oLevelRequirement}
                      </p>
                    ) : (
                      <UnconfirmedNotice label="O'Level requirement" />
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-lg font-bold text-navy-900">General Admission Criteria</h3>
                <div className="mt-2">
                  {institution.admissionRequirements ? (
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-800 sm:text-base">
                      {institution.admissionRequirements}
                    </p>
                  ) : (
                    <UnconfirmedNotice label="General admission criteria" />
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-serif text-lg font-bold text-navy-900">Post-UTME Screening Information</h3>
                <div className="mt-2">
                  {institution.postUtmeInfo ? (
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-800 sm:text-base">
                      {institution.postUtmeInfo}
                    </p>
                  ) : (
                    <UnconfirmedNotice label="Post-UTME screening details" />
                  )}
                </div>
              </div>
            </section>

            {/* Available Courses & Programmes */}
            <section>
              <div className="flex flex-col justify-between gap-3 border-b border-navy-900 pb-2 sm:flex-row sm:items-end">
                <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-navy-900">
                  <BookOpen className="h-5 w-5 text-gold-700" aria-hidden="true" />
                  Available Courses &amp; Programmes ({courses.length})
                </h2>
                {courses.length > 4 && (
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="search"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      placeholder="Filter courses or faculty..."
                      className="h-9 w-full border border-slate-300 bg-white pl-8 pr-3 text-xs focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {courses.length === 0 ? (
                <div className="mt-4">
                  <UnconfirmedNotice label="Course and programme catalogue" />
                </div>
              ) : filteredCourses.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600">No courses match “{courseSearch}”.</p>
              ) : (
                <div className="mt-4 w-full min-w-0 max-w-full overflow-x-auto border border-slate-200">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
                        <th className="px-4 py-3">Course / Programme</th>
                        <th className="px-4 py-3">Award</th>
                        <th className="px-4 py-3">UTME / O&apos;Level Notes</th>
                        <th className="px-4 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredCourses.map((crs) => (
                        <tr key={crs.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-navy-900">{crs.courseName}</p>
                            <p className="text-xs text-slate-600">
                              {[crs.faculty, crs.duration].filter(Boolean).join(' · ') || 'Details awaiting confirmation'}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-900">{crs.award}</td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {crs.utmeSubjects && (
                              <p>
                                <strong>UTME:</strong> {crs.utmeSubjects}
                              </p>
                            )}
                            {crs.oLevelRequirement && (
                              <p className="mt-0.5">
                                <strong>O&apos;Level:</strong> {crs.oLevelRequirement}
                              </p>
                            )}
                            {crs.jambCutOffNote && (
                              <p className="mt-0.5">
                                <strong>Cut-off note:</strong> {crs.jambCutOffNote}
                              </p>
                            )}
                            {!crs.utmeSubjects && !crs.oLevelRequirement && !crs.jambCutOffNote && (
                              <span className="italic text-slate-500">Awaiting confirmation</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right text-xs">
                            <span
                              className={`inline-block border px-2 py-0.5 text-[11px] font-semibold ${
                                crs.verified
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-amber-200 bg-amber-50 text-amber-900'
                              }`}
                            >
                              {crs.verified ? 'Verified' : 'Awaiting'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Sticky Right Sidebar */}
          <aside className="min-w-0 space-y-6 lg:col-span-4">
            <div className="border border-slate-200 bg-slate-50 p-6 lg:sticky lg:top-24">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
                Key Dates &amp; Official Links
              </p>

              <dl className="mt-4 divide-y divide-slate-200 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Type</dt>
                  <dd className="text-right font-semibold text-navy-900">{institution.type}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Location</dt>
                  <dd className="text-right font-semibold text-navy-900">
                    {institution.city}, {institution.state}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="flex items-center gap-1.5 text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    Opening Date
                  </dt>
                  <dd className="text-right font-mono text-xs font-semibold tabular-nums text-navy-900">
                    {formatDirectoryDate(institution.openingDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="flex items-center gap-1.5 text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    Closing Date
                  </dt>
                  <dd className="text-right font-mono text-xs font-semibold tabular-nums text-navy-900">
                    {formatDirectoryDate(institution.closingDate)}
                  </dd>
                </div>
              </dl>

              {/* Official External Links */}
              <div className="mt-5 space-y-2.5">
                {institution.officialApplicationUrl ? (
                  <a
                    href={institution.officialApplicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-gold-500 px-4 py-2.5 text-sm font-bold text-navy-950 hover:bg-gold-400"
                  >
                    Official Application Portal
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="border border-slate-200 bg-white px-3 py-2.5 text-center text-xs italic text-slate-600">
                    Official application link awaiting confirmation
                  </p>
                )}

                {institution.officialWebsiteUrl && (
                  <a
                    href={institution.officialWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                  >
                    Visit Official Website
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              {/* Student Support Integration -> Existing Consultation System */}
              <div className="mt-6 border-t border-slate-200 pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy-900">
                  Need Admission Help?
                </p>
                <div className="mt-3 space-y-2.5">
                  <a
                    href={postUtmeAssistUrl}
                    className="inline-flex min-h-[42px] w-full items-center justify-center bg-navy-900 px-4 py-2 text-center text-xs font-semibold text-white hover:bg-navy-800"
                  >
                    Get Post-UTME Registration Assistance
                  </a>
                  <a
                    href={generalGuidanceUrl}
                    className="inline-flex min-h-[40px] w-full items-center justify-center border border-navy-900 bg-white px-4 py-2 text-center text-xs font-semibold text-navy-900 hover:bg-navy-50"
                  >
                    Request Admission Guidance
                  </a>
                  <a
                    href={buildWhatsappLink(
                      waNumber,
                      `Hello Edutech Consult, I have a question about admission into ${institution.name}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                    Ask a Question on WhatsApp
                  </a>
                </div>
              </div>

              {/* Contact Info */}
              {(institution.contactEmail || institution.contactPhone || institution.contactAddress) && (
                <div className="mt-6 space-y-2 border-t border-slate-200 pt-5 text-xs text-slate-700">
                  <p className="font-semibold uppercase tracking-[0.1em] text-navy-900">
                    Public Contact Information
                  </p>
                  {institution.contactEmail && (
                    <p className="flex items-center gap-2 break-all">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                      {institution.contactEmail}
                    </p>
                  )}
                  {institution.contactPhone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                      {institution.contactPhone}
                    </p>
                  )}
                  {institution.contactAddress && (
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                      {institution.contactAddress}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-5 flex items-start gap-2 border-t border-slate-200 pt-4 text-[11px] leading-relaxed text-slate-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                <p>
                  Edutech Consult is an independent advisory platform. Always confirm final deadlines, fees, and portal
                  rules directly on the institution’s official website.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
