import { useMemo, useState } from 'react';
import { Mail, MessageCircle, Search, Trash2, X } from 'lucide-react';
import { deleteAdmissionRequest, updateAdmissionRequest } from '../../services/firestoreService';
import {
  ADMISSION_REQUEST_STATUSES,
  ADMISSION_SERVICE_TYPES,
  AdmissionRequest,
  AdmissionRequestStatus,
} from '../../types/content';
import { buildWhatsappLink, formatEditorialDate } from '../../utils/seo';

const STATUS_LABELS: Record<AdmissionRequestStatus, string> = {
  pending: 'Pending',
  contacted: 'Contacted',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_STYLE: Record<AdmissionRequestStatus, string> = {
  pending: 'bg-gold-50 text-gold-800 border-gold-200',
  contacted: 'bg-navy-50 text-navy-900 border-navy-200',
  in_progress: 'bg-blue-50 text-blue-900 border-blue-200',
  completed: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-300',
};

interface AdmissionRequestsPanelProps {
  requests: AdmissionRequest[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function AdmissionRequestsPanel({
  requests,
  onRefresh,
  onNotify,
}: AdmissionRequestsPanelProps) {
  const [searchText, setSearchText] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AdmissionRequestStatus>('All');

  const [selected, setSelected] = useState<AdmissionRequest | null>(null);
  const [statusDraft, setStatusDraft] = useState<AdmissionRequestStatus>('pending');
  const [notesDraft, setNotesDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const institutions = useMemo(() => {
    const unique = Array.from(
      new Set(requests.map((r) => r.preferredInstitution.trim()).filter(Boolean))
    );
    return unique.sort((a, b) => a.localeCompare(b));
  }, [requests]);

  const counts = useMemo(() => {
    const map: Record<AdmissionRequestStatus, number> = {
      pending: 0,
      contacted: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const r of requests) {
      map[r.status] = (map[r.status] || 0) + 1;
    }
    return map;
  }, [requests]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return requests.filter((r) => {
      const okName =
        !q ||
        r.fullName.toLowerCase().includes(q) ||
        r.referenceNumber.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.preferredCourse.toLowerCase().includes(q);
      const okInst =
        institutionFilter === 'All' ||
        r.preferredInstitution.trim().toLowerCase() === institutionFilter.toLowerCase();
      const okService = serviceFilter === 'All' || r.serviceType === serviceFilter;
      const okStatus = statusFilter === 'All' || r.status === statusFilter;
      return okName && okInst && okService && okStatus;
    });
  }, [requests, searchText, institutionFilter, serviceFilter, statusFilter]);

  const openRequest = (req: AdmissionRequest) => {
    setSelected(req);
    setStatusDraft(req.status);
    setNotesDraft(req.adminNotes || '');
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await updateAdmissionRequest(selected.id, statusDraft, notesDraft);
      onNotify('success', `Updated ${selected.referenceNumber} (${STATUS_LABELS[statusDraft]}).`);
      setSelected({ ...selected, status: statusDraft, adminNotes: notesDraft });
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update admission request.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (req: AdmissionRequest) => {
    if (!window.confirm(`Delete admission request ${req.referenceNumber} (${req.fullName}) permanently?`)) {
      return;
    }
    try {
      await deleteAdmissionRequest(req.id);
      onNotify('success', `Deleted request ${req.referenceNumber}.`);
      setSelected(null);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete request.');
    }
  };

  const buildStudentWaMessage = (req: AdmissionRequest) =>
    [
      `Hello ${req.fullName},`,
      `This is Edutech Consult regarding your admission assistance request (${req.referenceNumber}) for ${req.serviceType}.`,
      `Target: ${req.preferredInstitution} — ${req.preferredCourse}.`,
      `How would you like to proceed with your advisory session?`,
    ].join('\n');

  return (
    <div className="space-y-6">
      {/* Status Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {ADMISSION_REQUEST_STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(active ? 'All' : st)}
              className={`border p-4 text-left transition-colors ${
                active ? 'border-navy-900 bg-navy-900 text-white' : 'border-slate-200 bg-white hover:border-navy-900'
              }`}
            >
              <p className={`text-xs ${active ? 'text-slate-200' : 'text-slate-600'}`}>{STATUS_LABELS[st]}</p>
              <p className={`mt-1 font-serif text-2xl font-bold tabular-nums ${active ? 'text-white' : 'text-navy-900'}`}>
                {counts[st]}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 border border-slate-200 bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search student name or reference..."
            aria-label="Search admission requests"
            className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by institution"
          value={institutionFilter}
          onChange={(e) => setInstitutionFilter(e.target.value)}
          className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none md:col-span-3"
        >
          <option value="All">All Institutions</option>
          {institutions.map((inst) => (
            <option key={inst} value={inst}>
              {inst}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by service type"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none md:col-span-3"
        >
          <option value="All">All Service Types</option>
          {ADMISSION_SERVICE_TYPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by request status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | AdmissionRequestStatus)}
          className="h-10 border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-navy-900 focus:outline-none md:col-span-2"
        >
          <option value="All">All Statuses</option>
          {ADMISSION_REQUEST_STATUSES.map((st) => (
            <option key={st} value={st}>
              {STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {/* Master-Detail Requests Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-6">
          <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
            {filtered.map((req) => {
              const isSelected = selected?.id === req.id;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => openRequest(req)}
                  className={`block w-full px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                    isSelected ? 'bg-navy-50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-gold-700">{req.referenceNumber}</p>
                      <p className="mt-0.5 truncate font-semibold text-navy-900">{req.fullName}</p>
                    </div>
                    <span
                      className={`shrink-0 border px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[req.status]}`}
                    >
                      {STATUS_LABELS[req.status]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-700">{req.serviceType}</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {req.preferredInstitution} · {req.preferredCourse}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                    {req.createdAtIso ? formatEditorialDate(req.createdAtIso.slice(0, 10)) : 'Pending sync'} ·{' '}
                    {req.institutionType}
                  </p>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-5 py-12 text-center text-sm text-slate-500">
                No admission assistance requests match your filters.
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 xl:col-span-6">
          {selected ? (
            <div className="border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-gold-700">{selected.referenceNumber}</p>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900">{selected.fullName}</h2>
                  <p className="mt-1 text-xs text-slate-600">{selected.serviceType}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close request details"
                  className="p-1 text-slate-500 hover:text-navy-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Contact Actions */}
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={buildWhatsappLink(selected.whatsappPhone, buildStudentWaMessage(selected))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 bg-navy-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                  Chat Student on WhatsApp ({selected.whatsappPhone})
                </a>
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(
                    `Edutech Consult — Admission Request ${selected.referenceNumber}`
                  )}`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-navy-900 px-3.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-50"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Reply by Email
                </a>
              </div>

              {/* Student Details */}
              <dl className="mt-5 grid grid-cols-1 gap-x-4 gap-y-3 border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Email Address</dt>
                  <dd className="mt-0.5 break-all font-medium text-navy-900">{selected.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">WhatsApp Number</dt>
                  <dd className="mt-0.5 font-mono font-medium text-navy-900">{selected.whatsappPhone}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Preferred Institution</dt>
                  <dd className="mt-0.5 font-medium text-navy-900">
                    {selected.preferredInstitution} ({selected.institutionType})
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Preferred Course</dt>
                  <dd className="mt-0.5 font-medium text-navy-900">{selected.preferredCourse}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">O&apos;Level Exam Type</dt>
                  <dd className="mt-0.5 font-medium text-navy-900">{selected.oLevelExamType}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Consent Confirmed</dt>
                  <dd className="mt-0.5 font-medium text-navy-900">{selected.consent ? 'Yes' : 'No'}</dd>
                </div>
                {selected.jambRegNumber && (
                  <div>
                    <dt className="text-slate-500">JAMB Reg Number</dt>
                    <dd className="mt-0.5 font-mono font-medium text-navy-900">{selected.jambRegNumber}</dd>
                  </div>
                )}
                {typeof selected.utmeScore === 'number' && (
                  <div>
                    <dt className="text-slate-500">UTME Score</dt>
                    <dd className="mt-0.5 font-mono font-medium text-navy-900">{selected.utmeScore}</dd>
                  </div>
                )}
                {selected.selectedPackage && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Selected Consultation Package</dt>
                    <dd className="mt-0.5 font-medium text-navy-900">{selected.selectedPackage}</dd>
                  </div>
                )}
              </dl>

              {selected.additionalInfo && (
                <div className="mt-4">
                  <p className="mb-1 text-xs font-semibold text-slate-800">Student Enquiry Details</p>
                  <div className="whitespace-pre-wrap break-words border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                    {selected.additionalInfo}
                  </div>
                </div>
              )}

              {/* Admin Status & Private Notes */}
              <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
                <div>
                  <label htmlFor="adm-req-status" className="mb-1 block text-xs font-semibold text-slate-800">
                    Request Status
                  </label>
                  <select
                    id="adm-req-status"
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value as AdmissionRequestStatus)}
                    className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                  >
                    {ADMISSION_REQUEST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="adm-req-notes" className="mb-1 block text-xs font-semibold text-slate-800">
                    Private Administrative Notes <span className="font-normal text-slate-500">(admin-only)</span>
                  </label>
                  <textarea
                    id="adm-req-notes"
                    rows={4}
                    maxLength={3000}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Record follow-up calls, verified requirements, or next steps privately..."
                    className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleDelete(selected)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Request
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="min-h-[40px] bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Update'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Select a student admission request on the left to view full contact information, open WhatsApp, update
              status, or add private administrative notes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
