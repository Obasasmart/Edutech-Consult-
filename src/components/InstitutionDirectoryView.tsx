import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  ADMISSION_UPDATE_CATEGORIES,
  AdmissionUpdateCategory,
  DIRECTORY_INSTITUTION_TYPES,
  DirectoryInstitution,
  DirectoryInstitutionType,
  InstitutionAdmissionUpdate,
  NIGERIAN_STATES,
  RouteState,
} from '../types/content';
import {
  buildConsultationUrl,
  formatDirectoryDate,
  getAdmissionUpdateTiming,
  mapToConsultationInstitutionType,
} from '../utils/institutionStatus';

interface InstitutionDirectoryViewProps {
  institutions: DirectoryInstitution[];
  admissionUpdates: InstitutionAdmissionUpdate[];
  onNavigate: (next: RouteState) => void;
  initialTab?: 'institutions' | 'updates';
}

export function InstitutionDirectoryView({
  institutions,
  admissionUpdates,
  onNavigate,
  initialTab = 'institutions',
}: InstitutionDirectoryViewProps) {
  const [activeTab, setActiveTab] = useState<'institutions' | 'updates'>(initialTab);

  // Institution Directory Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | DirectoryInstitutionType>('All');
  const [stateFilter, setStateFilter] = useState<'All' | string>('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Admission Updates Filters
  const [updateSearch, setUpdateSearch] = useState('');
  const [updateInstFilter, setUpdateInstFilter] = useState<'All' | string>('All');
  const [updateStateFilter, setUpdateStateFilter] = useState<'All' | string>('All');
  const [updateYearFilter, setUpdateYearFilter] = useState<'All' | string>('All');
  const [updateCategoryFilter, setUpdateCategoryFilter] = useState<'All' | AdmissionUpdateCategory>('All');
  const [showExpiredUpdates, setShowExpiredUpdates] = useState(false);

  const availableStates = useMemo(() => {
    const set = new Set<string>(NIGERIAN_STATES);
    institutions.forEach((i) => set.add(i.state));
    return Array.from(set).sort();
  }, [institutions]);

  const availableUpdateYears = useMemo(() => {
    const set = new Set<string>();
    admissionUpdates.forEach((u) => {
      if (u.admissionYear) set.add(u.admissionYear);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [admissionUpdates]);

  const availableUpdateInstitutions = useMemo(() => {
    const map = new Map<string, string>();
    admissionUpdates.forEach((u) => map.set(u.institutionId, u.institutionName));
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [admissionUpdates]);

  const filteredInstitutions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (typeFilter !== 'All' && inst.type !== typeFilter) return false;
      if (stateFilter !== 'All' && inst.state !== stateFilter) return false;
      if (verifiedOnly && inst.verificationStatus !== 'Verified') return false;
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        (inst.shortName?.toLowerCase().includes(q) ?? false) ||
        inst.state.toLowerCase().includes(q) ||
        inst.city.toLowerCase().includes(q) ||
        inst.type.toLowerCase().includes(q)
      );
    });
  }, [institutions, searchQuery, typeFilter, stateFilter, verifiedOnly]);

  const enrichedUpdates = useMemo(
    () =>
      admissionUpdates.map((u) => ({
        update: u,
        timing: getAdmissionUpdateTiming(u),
      })),
    [admissionUpdates]
  );

  const expiredUpdateCount = useMemo(
    () => enrichedUpdates.filter((e) => e.timing.isExpired).length,
    [enrichedUpdates]
  );

  const filteredUpdates = useMemo(() => {
    const q = updateSearch.trim().toLowerCase();
    return enrichedUpdates
      .filter(({ update: u, timing }) => {
        if (!showExpiredUpdates && timing.isExpired) return false;
        if (updateInstFilter !== 'All' && u.institutionId !== updateInstFilter) return false;
        if (updateStateFilter !== 'All' && u.state !== updateStateFilter) return false;
        if (updateYearFilter !== 'All' && u.admissionYear !== updateYearFilter) return false;
        if (updateCategoryFilter !== 'All' && u.category !== updateCategoryFilter) return false;
        if (!q) return true;
        return (
          u.title.toLowerCase().includes(q) ||
          u.institutionName.toLowerCase().includes(q) ||
          u.state.toLowerCase().includes(q) ||
          u.category.toLowerCase().includes(q) ||
          u.summary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.timing.isExpired !== b.timing.isExpired) return a.timing.isExpired ? 1 : -1;
        return (b.update.updatedAtIso || b.update.createdAtIso || '').localeCompare(
          a.update.updatedAtIso || a.update.createdAtIso || ''
        );
      });
  }, [
    enrichedUpdates,
    showExpiredUpdates,
    updateInstFilter,
    updateStateFilter,
    updateYearFilter,
    updateCategoryFilter,
    updateSearch,
  ]);

  const clearInstitutionFilters = () => {
    setSearchQuery('');
    setTypeFilter('All');
    setStateFilter('All');
    setVerifiedOnly(false);
  };

  const clearUpdateFilters = () => {
    setUpdateSearch('');
    setUpdateInstFilter('All');
    setUpdateStateFilter('All');
    setUpdateYearFilter('All');
    setUpdateCategoryFilter('All');
  };

  return (
    <div>
      {/* Header Banner */}
      <div className="border-b border-slate-200 bg-navy-50/70 py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
            Nigerian Tertiary Directory
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl">
            Institutions &amp; Admission Information
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
            Browse federal, state, and private universities, polytechnics, colleges of education, and recognized
            tertiary institutions across Nigeria. Records clearly distinguish verified official details from items
            awaiting confirmation.
          </p>

          {/* Primary Switch Tabs */}
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Directory sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'institutions'}
              onClick={() => setActiveTab('institutions')}
              className={`min-h-[42px] px-5 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'institutions'
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-800 hover:border-navy-900'
              }`}
            >
              Institution Directory ({institutions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'updates'}
              onClick={() => setActiveTab('updates')}
              className={`min-h-[42px] px-5 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'updates'
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-800 hover:border-navy-900'
              }`}
            >
              Admission Updates ({enrichedUpdates.filter((e) => !e.timing.isExpired).length} active)
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {activeTab === 'institutions' ? (
          <div className="space-y-8">
            {/* Search & Filters */}
            <div className="space-y-4 border-b border-slate-200 pb-6">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-lg">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search institution name, acronym, city, or state..."
                    aria-label="Search institutions"
                    className="h-12 w-full border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-navy-900 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    aria-label="Filter by state"
                    className="h-12 w-full max-w-full border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-navy-900 focus:outline-none sm:w-auto"
                  >
                    <option value="All">All States</option>
                    {availableStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex h-12 cursor-pointer items-center gap-2 border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-navy-900">
                    <input
                      type="checkbox"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                      className="h-4 w-4 accent-navy-900"
                    />
                    Verified only
                  </label>
                </div>
              </div>

              {/* Type Filter Pills */}
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by institution type">
                <button
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === 'All'}
                  onClick={() => setTypeFilter('All')}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    typeFilter === 'All'
                      ? 'bg-navy-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                  }`}
                >
                  All Types
                </button>
                {DIRECTORY_INSTITUTION_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={typeFilter === t}
                    onClick={() => setTypeFilter(t)}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      typeFilter === t
                        ? 'bg-navy-900 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 text-xs text-slate-600">
              <p className="tabular-nums">
                Showing <span className="font-semibold text-navy-900">{filteredInstitutions.length}</span>{' '}
                {filteredInstitutions.length === 1 ? 'institution' : 'institutions'}
              </p>
              {(searchQuery || typeFilter !== 'All' || stateFilter !== 'All' || verifiedOnly) && (
                <button
                  type="button"
                  onClick={clearInstitutionFilters}
                  className="font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4"
                >
                  Reset filters
                </button>
              )}
            </div>

            {institutions.length === 0 ? (
              <div className="border border-slate-200 bg-slate-50 p-10 text-center">
                <Building2 className="mx-auto h-10 w-10 text-gold-700" aria-hidden="true" />
                <h2 className="mt-4 font-serif text-2xl font-bold text-navy-900">
                  Institution profiles are being verified
                </h2>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                  Edutech Consult publishes only verified institutional records, admission requirements, and official
                  application links. No placeholder or fabricated data is shown here.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'consultation' })}
                    className="inline-flex min-h-[42px] items-center gap-2 bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                  >
                    Request Admission Guidance
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : filteredInstitutions.length === 0 ? (
              <div className="border border-slate-200 bg-slate-50 p-10 text-center">
                <p className="font-serif text-xl font-semibold text-navy-900">No matching institutions found</p>
                <p className="mt-2 text-sm text-slate-600">Try clearing your filters or searching by another state.</p>
                <button
                  type="button"
                  onClick={clearInstitutionFilters}
                  className="mt-4 inline-flex min-h-[40px] items-center border border-navy-900 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-900 hover:text-white"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredInstitutions.map((inst) => {
                  const updatesCount = enrichedUpdates.filter(
                    (e) => e.update.institutionId === inst.id && !e.timing.isExpired
                  ).length;
                  return (
                    <article
                      key={inst.id}
                      className="flex flex-col justify-between border border-slate-200 bg-white p-6 transition-colors hover:border-navy-900"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          {inst.logoUrl ? (
                            <img
                              src={inst.logoUrl}
                              alt={inst.logoAlt || `${inst.name} logo`}
                              referrerPolicy="no-referrer"
                              className="h-12 w-12 shrink-0 border border-slate-200 object-contain p-1"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-slate-200 bg-navy-50 text-navy-900">
                              <Building2 className="h-5 w-5 text-gold-700" aria-hidden="true" />
                            </div>
                          )}

                          <span
                            className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold ${
                              inst.verificationStatus === 'Verified'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-amber-200 bg-amber-50 text-amber-900'
                            }`}
                          >
                            {inst.verificationStatus === 'Verified' ? (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                            )}
                            {inst.verificationStatus}
                          </span>
                        </div>

                        <p className="mt-4 text-xs font-semibold text-gold-700">{inst.type}</p>
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'institution', slug: inst.slug })}
                          className="group mt-1 block w-full text-left"
                        >
                          <h2 className="font-serif text-xl font-bold leading-snug text-navy-900 group-hover:text-navy-700">
                            {inst.name}
                            {inst.shortName ? (
                              <span className="ml-1 font-sans text-xs font-medium text-slate-600">
                                ({inst.shortName})
                              </span>
                            ) : null}
                          </h2>
                        </button>

                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-700" aria-hidden="true" />
                          {inst.city}, {inst.state}
                        </p>

                        {inst.overview ? (
                          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-700">
                            {inst.overview}
                          </p>
                        ) : (
                          <p className="mt-3 text-xs italic text-slate-500">
                            Detailed profile overview awaiting confirmation.
                          </p>
                        )}
                      </div>

                      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
                        <div className="flex items-center justify-between gap-2 text-slate-600">
                          <span className="tabular-nums">
                            {inst.closingDate
                              ? `Closing: ${formatDirectoryDate(inst.closingDate)}`
                              : 'Dates: Awaiting confirmation'}
                          </span>
                          {updatesCount > 0 && (
                            <span className="font-semibold text-emerald-700">
                              {updatesCount} active {updatesCount === 1 ? 'update' : 'updates'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'institution', slug: inst.slug })}
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                          >
                            View Profile
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          {inst.officialWebsiteUrl && (
                            <a
                              href={inst.officialWebsiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Official website for ${inst.name}`}
                              className="inline-flex min-h-[38px] items-center justify-center border border-slate-300 px-3 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ---------------- Admission Updates Tab ---------------- */
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 border-b border-slate-200 pb-6 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative min-w-0 sm:col-span-2 lg:col-span-2">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={updateSearch}
                  onChange={(e) => setUpdateSearch(e.target.value)}
                  placeholder="Search admission notice, institution, keyword..."
                  aria-label="Search admission updates"
                  className="h-11 w-full min-w-0 border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <select
                value={updateInstFilter}
                onChange={(e) => setUpdateInstFilter(e.target.value)}
                aria-label="Filter updates by institution"
                className="h-11 w-full max-w-full border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Institutions</option>
                {availableUpdateInstitutions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={updateStateFilter}
                onChange={(e) => setUpdateStateFilter(e.target.value)}
                aria-label="Filter updates by state"
                className="h-11 w-full max-w-full border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All States</option>
                {availableStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={updateYearFilter}
                onChange={(e) => setUpdateYearFilter(e.target.value)}
                aria-label="Filter updates by admission year"
                className="h-11 w-full max-w-full border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none"
              >
                <option value="All">All Years</option>
                {availableUpdateYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setUpdateCategoryFilter('All')}
                  className={`min-h-[34px] px-3 py-1 text-xs font-semibold ${
                    updateCategoryFilter === 'All'
                      ? 'bg-navy-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                  }`}
                >
                  All Categories
                </button>
                {ADMISSION_UPDATE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setUpdateCategoryFilter(cat)}
                    className={`min-h-[34px] px-3 py-1 text-xs font-semibold ${
                      updateCategoryFilter === cat
                        ? 'bg-navy-900 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:border-navy-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {expiredUpdateCount > 0 && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={showExpiredUpdates}
                    onChange={(e) => setShowExpiredUpdates(e.target.checked)}
                    className="h-4 w-4 accent-navy-900"
                  />
                  Include expired ({expiredUpdateCount})
                </label>
              )}
            </div>

            {admissionUpdates.length === 0 ? (
              <div className="border border-slate-200 bg-slate-50 p-10 text-center">
                <Calendar className="mx-auto h-10 w-10 text-gold-700" aria-hidden="true" />
                <h2 className="mt-4 font-serif text-2xl font-bold text-navy-900">
                  No verified admission announcements published yet
                </h2>
                <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
                  Post-UTME announcements, screening updates, admission lists, Direct Entry notices, and departmental
                  cut-off updates appear here once verified and published by administrators.
                </p>
              </div>
            ) : filteredUpdates.length === 0 ? (
              <div className="border border-slate-200 bg-slate-50 p-10 text-center">
                <p className="font-serif text-xl font-semibold text-navy-900">No matching admission updates</p>
                <button
                  type="button"
                  onClick={clearUpdateFilters}
                  className="mt-4 inline-flex min-h-[40px] items-center border border-navy-900 px-4 py-2 text-xs font-semibold text-navy-900"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredUpdates.map(({ update: u, timing }) => (
                  <article
                    key={u.id}
                    className={`border bg-white p-5 sm:p-6 ${
                      timing.isExpired ? 'border-slate-200 opacity-85' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-gold-700">{u.category}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono font-semibold text-navy-900">{u.admissionYear}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-600">{u.state}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-semibold ${
                            u.verified
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-900'
                          }`}
                        >
                          {u.verified ? (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                          )}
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

                    <h2 className="mt-3 font-serif text-2xl font-bold text-navy-900">{u.title}</h2>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'institution', slug: u.institutionSlug })}
                      className="mt-1 text-xs font-semibold text-navy-900 underline decoration-gold-600 underline-offset-4 hover:text-navy-700"
                    >
                      {u.institutionName}
                    </button>

                    <p className="mt-3 text-sm leading-relaxed text-slate-700">{u.summary}</p>
                    {u.deadline && (
                      <p className="mt-2 font-mono text-xs tabular-nums text-slate-600">
                        Deadline: <strong className="text-navy-900">{formatDirectoryDate(u.deadline)}</strong> —{' '}
                        {timing.label}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                      {!timing.isExpired && u.officialApplicationUrl && (
                        <a
                          href={u.officialApplicationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 hover:bg-gold-400"
                        >
                          Official Portal
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <a
                        href={buildConsultationUrl({
                          institutionName: u.institutionName,
                          institutionType: mapToConsultationInstitutionType(
                            institutions.find((i) => i.id === u.institutionId)?.type || 'Federal University'
                          ),
                          service:
                            u.category === 'Post-UTME Registration'
                              ? 'Post-UTME registration'
                              : u.category === 'Direct Entry Update'
                                ? 'Direct Entry registration'
                                : 'Admission status guidance',
                        })}
                        className="inline-flex min-h-[38px] items-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                      >
                        Request Admission Guidance
                      </a>
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'institution', slug: u.institutionSlug })}
                        className="inline-flex min-h-[38px] items-center gap-1.5 border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:border-navy-900"
                      >
                        View Institution Profile
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
