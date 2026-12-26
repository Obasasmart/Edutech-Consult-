import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  deleteService,
  saveService,
  seedDefaultPaidServices,
} from '../../services/firestoreService';
import {
  ADMISSION_SERVICE_TYPES,
  AdmissionServiceType,
  PaidService,
} from '../../types/content';

interface ServicesManagementPanelProps {
  services: PaidService[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

interface ServiceDraft {
  id?: string;
  name: string;
  description: string;
  priceNgn: string;
  serviceType: AdmissionServiceType;
  turnaround: string;
  deliverablesText: string;
  sortOrder: string;
  active: boolean;
}

const EMPTY_DRAFT: ServiceDraft = {
  name: '',
  description: '',
  priceNgn: '5000',
  serviceType: ADMISSION_SERVICE_TYPES[0],
  turnaround: 'Within 24 hours',
  deliverablesText: '',
  sortOrder: '1',
  active: true,
};

function formatNgn(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function ServicesManagementPanel({
  services,
  onRefresh,
  onNotify,
}: ServicesManagementPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<ServiceDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateForm = () => {
    setDraft({
      ...EMPTY_DRAFT,
      sortOrder: String(services.length + 1),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (svc: PaidService) => {
    setDraft({
      id: svc.id,
      name: svc.name,
      description: svc.description,
      priceNgn: String(svc.priceNgn),
      serviceType: svc.serviceType,
      turnaround: svc.turnaround || '',
      deliverablesText: (svc.deliverables || []).join('\n'),
      sortOrder: String(svc.sortOrder ?? 1),
      active: svc.active,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = draft.name.trim();
    const description = draft.description.trim();
    const priceNum = Number(draft.priceNgn);
    const sortNum = Number(draft.sortOrder);

    if (name.length < 3) {
      setFormError('Service name must be at least 3 characters.');
      return;
    }
    if (description.length < 10) {
      setFormError('Please enter a clear service description (at least 10 characters).');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 100 || priceNum > 10000000) {
      setFormError('Price must be between ₦100 and ₦10,000,000.');
      return;
    }

    const deliverables = draft.deliverablesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSaving(true);
    try {
      await saveService({
        id: draft.id,
        name,
        description,
        priceNgn: Math.round(priceNum),
        serviceType: draft.serviceType,
        turnaround: draft.turnaround.trim(),
        deliverables,
        active: draft.active,
        sortOrder: Number.isFinite(sortNum) ? Math.max(0, Math.round(sortNum)) : 1,
      });
      onNotify('success', draft.id ? 'Paid service updated.' : 'Paid service created.');
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (svc: PaidService) => {
    try {
      await saveService({
        id: svc.id,
        name: svc.name,
        description: svc.description,
        priceNgn: svc.priceNgn,
        serviceType: svc.serviceType,
        turnaround: svc.turnaround,
        deliverables: svc.deliverables,
        active: !svc.active,
        sortOrder: svc.sortOrder,
      });
      onNotify('success', `"${svc.name}" marked as ${!svc.active ? 'active' : 'inactive'}.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update service status.');
    }
  };

  const handleDelete = async (svc: PaidService) => {
    if (!window.confirm(`Delete "${svc.name}" permanently? Past payment records remain untouched.`)) {
      return;
    }
    try {
      await deleteService(svc.id);
      onNotify('success', 'Service deleted.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete service.');
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const count = await seedDefaultPaidServices();
      onNotify(
        'success',
        count > 0
          ? `Imported ${count} default consultation service${count === 1 ? '' : 's'}.`
          : 'All 6 default consultation services are already in Firestore.'
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to import default services.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-xl font-bold text-navy-900">Paid Consultation Services</h2>
          <p className="mt-1 text-xs text-slate-600">
            Manage services, Naira pricing, and active status. Paystack checkout always reads the authoritative price
            from active services stored here.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {services.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedDefaults()}
              className="inline-flex min-h-[40px] items-center justify-center border border-navy-900 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-50 disabled:opacity-60"
            >
              {seeding ? 'Importing...' : 'Import 6 Default Services'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Paid Service
          </button>
        </div>
      </div>

      {formOpen && (
        <div className="border border-navy-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h3 className="font-serif text-lg font-bold text-navy-900">
              {draft.id ? 'Edit Paid Service' : 'Create Paid Service'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close service form"
              className="p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {formError && (
            <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {formError}
            </p>
          )}

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="svc-name" className="mb-1 block text-xs font-semibold text-slate-800">
                  Service Name *
                </label>
                <input
                  id="svc-name"
                  type="text"
                  required
                  maxLength={140}
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Admission Eligibility Assessment"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="svc-price" className="mb-1 block text-xs font-semibold text-slate-800">
                  Price (NGN ₦) *
                </label>
                <input
                  id="svc-price"
                  type="number"
                  required
                  min={100}
                  max={10000000}
                  step={50}
                  value={draft.priceNgn}
                  onChange={(e) => setDraft((prev) => ({ ...prev, priceNgn: e.target.value }))}
                  className="h-10 w-full border border-slate-300 px-3 font-mono text-sm tabular-nums focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="svc-desc" className="mb-1 block text-xs font-semibold text-slate-800">
                Description *
              </label>
              <textarea
                id="svc-desc"
                rows={3}
                required
                maxLength={1000}
                value={draft.description}
                onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Explain clearly what this advisory service covers."
                className="w-full border border-slate-300 p-3 text-sm focus:border-navy-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="svc-type" className="mb-1 block text-xs font-semibold text-slate-800">
                  Assistance Category *
                </label>
                <select
                  id="svc-type"
                  value={draft.serviceType}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, serviceType: e.target.value as AdmissionServiceType }))
                  }
                  className="h-10 w-full border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
                >
                  {ADMISSION_SERVICE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="svc-turnaround" className="mb-1 block text-xs font-semibold text-slate-800">
                  Typical Response Time
                </label>
                <input
                  id="svc-turnaround"
                  type="text"
                  maxLength={80}
                  value={draft.turnaround}
                  onChange={(e) => setDraft((prev) => ({ ...prev, turnaround: e.target.value }))}
                  placeholder="e.g., Within 24 hours"
                  className="h-10 w-full border border-slate-300 px-3 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="svc-order" className="mb-1 block text-xs font-semibold text-slate-800">
                  Display Order
                </label>
                <input
                  id="svc-order"
                  type="number"
                  min={0}
                  max={1000}
                  value={draft.sortOrder}
                  onChange={(e) => setDraft((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className="h-10 w-full border border-slate-300 px-3 font-mono text-sm tabular-nums focus:border-navy-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="svc-deliverables" className="mb-1 block text-xs font-semibold text-slate-800">
                Deliverables <span className="font-normal text-slate-500">(one per line, up to 8)</span>
              </label>
              <textarea
                id="svc-deliverables"
                rows={3}
                value={draft.deliverablesText}
                onChange={(e) => setDraft((prev) => ({ ...prev, deliverablesText: e.target.value }))}
                placeholder={'UTME & O-level subject combination check\nWritten WhatsApp & email advisory summary'}
                className="w-full border border-slate-300 p-3 text-xs focus:border-navy-900 focus:outline-none"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft((prev) => ({ ...prev, active: e.target.checked }))}
                className="h-4 w-4 accent-navy-900"
              />
              Active (visible on Consultation page and available for Paystack checkout)
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[40px] items-center justify-center bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : draft.id ? 'Update Service' : 'Create Service'}
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex min-h-[40px] items-center justify-center border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-900"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
              <th className="px-5 py-3">Service Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price (NGN)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {services.map((svc) => (
              <tr key={svc.id} className="hover:bg-slate-50">
                <td className="max-w-md px-5 py-3.5">
                  <p className="font-semibold text-navy-900">{svc.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{svc.description}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Order #{svc.sortOrder}
                    {svc.turnaround ? ` · ${svc.turnaround}` : ''}
                    {svc.deliverables.length > 0 ? ` · ${svc.deliverables.length} deliverables` : ''}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-700">{svc.serviceType}</td>
                <td className="px-4 py-3.5 font-mono text-sm font-bold tabular-nums text-navy-900">
                  {formatNgn(svc.priceNgn)}
                </td>
                <td className="px-4 py-3.5 text-xs">
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className={`font-semibold ${svc.active ? 'text-emerald-700' : 'text-slate-500'}`}
                    >
                      {svc.active ? 'Active' : 'Inactive'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(svc)}
                      className="text-[11px] font-medium text-gold-700 underline underline-offset-2 hover:text-navy-900"
                    >
                      {svc.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(svc)}
                      aria-label={`Edit ${svc.name}`}
                      className="p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(svc)}
                      aria-label={`Delete ${svc.name}`}
                      className="p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-600">
                  No paid services in Firestore yet. Click &ldquo;Import 6 Default Services&rdquo; or add a custom service.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
