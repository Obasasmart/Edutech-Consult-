import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { syncVerifiedPaymentsToFirestore } from '../../services/firestoreService';
import { PaymentRecord, PaymentStatus } from '../../types/content';
import { formatEditorialDate } from '../../utils/seo';

interface PaymentsPanelProps {
  payments: PaymentRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

interface PaystackPublicStatus {
  paystackConfigured: boolean;
  mode: 'test' | 'live' | 'unconfigured';
}

function formatNgn(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

function formatPaymentDate(iso?: string): string {
  if (!iso) return '—';
  const datePart = iso.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return formatEditorialDate(datePart);
  }
  return iso;
}

const STATUS_STYLE: Record<PaymentStatus, { label: string; className: string }> = {
  success: { label: 'Successful', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  failed: { label: 'Failed', className: 'bg-red-50 text-red-800 border-red-200' },
  abandoned: { label: 'Cancelled', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  reversed: { label: 'Reversed', className: 'bg-slate-100 text-slate-700 border-slate-300' },
  amount_mismatch: { label: 'Mismatch Alert', className: 'bg-red-100 text-red-900 border-red-300' },
};

export function PaymentsPanel({ payments, onRefresh, onNotify }: PaymentsPanelProps) {
  const { user } = useAuth();
  const [statusInfo, setStatusInfo] = useState<PaystackPublicStatus>({
    paystackConfigured: false,
    mode: 'unconfigured',
  });
  const [syncing, setSyncing] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d: Partial<PaystackPublicStatus>) => {
        setStatusInfo({
          paystackConfigured: Boolean(d.paystackConfigured),
          mode: d.mode === 'live' ? 'live' : d.mode === 'test' ? 'test' : 'unconfigured',
        });
      })
      .catch(() => {
        // Keep unconfigured safely
      });
  }, []);

  const webhookUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/api/payments/webhook` : '/api/payments/webhook';

  const metrics = useMemo(() => {
    let successfulCount = 0;
    let pendingCount = 0;
    let failedCount = 0;
    let totalRevenueNgn = 0;

    for (const p of payments) {
      if (p.status === 'success') {
        successfulCount += 1;
        totalRevenueNgn += Number(p.amountNgn || 0);
      } else if (p.status === 'pending') {
        pendingCount += 1;
      } else if (p.status === 'failed' || p.status === 'abandoned' || p.status === 'amount_mismatch') {
        failedCount += 1;
      }
    }

    return { successfulCount, pendingCount, failedCount, totalRevenueNgn };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const matchStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchQ =
        !q ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentEmail.toLowerCase().includes(q) ||
        p.serviceName.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        (p.admissionReference || '').toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [payments, search, statusFilter]);

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      window.setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSyncFromPaystack = async () => {
    if (!user) {
      onNotify('error', 'Administrator sign-in is required to sync transactions.');
      return;
    }
    setSyncing(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/payments/admin/transactions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        paystackConfigured?: boolean;
        message?: string;
        transactions?: Array<{
          reference: string;
          studentName: string;
          studentEmail: string;
          studentPhone?: string;
          serviceId: string;
          serviceName: string;
          amountKobo: number;
          amountNgn: number;
          currency: 'NGN';
          status: PaymentStatus;
          admissionRequestId?: string;
          admissionReference?: string;
          gatewayResponse?: string;
          channel?: string;
          mode: 'test' | 'live';
          paidAtIso?: string;
          verifiedAtIso?: string;
        }>;
      };
      if (!res.ok || !data.ok) {
        onNotify('error', data.message || 'Could not sync transactions from Paystack.');
        return;
      }
      if (!data.paystackConfigured) {
        onNotify('error', 'Add PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY in server secrets first.');
        return;
      }
      const list = Array.isArray(data.transactions) ? data.transactions : [];
      const synced = await syncVerifiedPaymentsToFirestore(list);
      onNotify(
        'success',
        `Checked ${list.length} Paystack transaction${list.length === 1 ? '' : 's'} — ${synced} record${
          synced === 1 ? '' : 's'
        } added or updated in Firestore.`
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to sync transactions.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Gateway Status & Webhook Box */}
      <div className="border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-xl font-bold text-navy-900">Paystack Payment Gateway</h2>
              <span
                className={`border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                  statusInfo.mode === 'test'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : statusInfo.mode === 'live'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-slate-300 bg-slate-100 text-slate-700'
                }`}
              >
                {statusInfo.mode === 'test'
                  ? 'Test Mode'
                  : statusInfo.mode === 'live'
                    ? 'Live Mode'
                    : 'Not Configured'}
              </span>
            </div>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600">
              {statusInfo.paystackConfigured
                ? 'Server-side Paystack verification and HMAC-SHA512 webhook verification are active. Card numbers and CVV are never stored.'
                : 'Add PAYSTACK_SECRET_KEY (sk_test_...) and PAYSTACK_PUBLIC_KEY (pk_test_...) in AI Studio Secrets to enable real Paystack Test mode checkout.'}
            </p>
          </div>
          <button
            type="button"
            disabled={syncing || !statusInfo.paystackConfigured}
            onClick={() => void handleSyncFromPaystack()}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncing ? 'Syncing...' : 'Sync Verified Transactions'}
          </button>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
          <div className="min-w-0 text-xs text-slate-700">
            <span className="font-semibold text-navy-900">Webhook URL (charge.success): </span>
            <code className="break-all bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">{webhookUrl}</code>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyWebhook()}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 border border-slate-300 px-3 py-1 text-xs font-semibold text-navy-900 hover:border-navy-900"
          >
            {copiedWebhook ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy URL
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Total Revenue (Verified)</p>
          <p className="mt-2 font-serif text-3xl font-bold tabular-nums text-navy-900">
            {formatNgn(metrics.totalRevenueNgn)}
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Successful Payments</p>
          <p className="mt-2 font-serif text-3xl font-bold tabular-nums text-emerald-700">
            {metrics.successfulCount}
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Pending Payments</p>
          <p className="mt-2 font-serif text-3xl font-bold tabular-nums text-amber-700">
            {metrics.pendingCount}
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Failed / Cancelled</p>
          <p className="mt-2 font-serif text-3xl font-bold tabular-nums text-red-700">
            {metrics.failedCount}
          </p>
        </div>
      </div>

      {/* Security Notice */}
      <p className="flex items-center gap-2 text-xs text-slate-600">
        <ShieldCheck className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
        Financial records are strictly administrator-only in Firestore and verified amounts/references cannot be modified.
      </p>

      {/* Search & Status Filters */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, service, or reference..."
            aria-label="Search payment records"
            className="h-10 w-full border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-navy-900 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | PaymentStatus)}
          aria-label="Filter payments by status"
          className="h-10 border border-slate-300 bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="success">Successful</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="abandoned">Cancelled / Abandoned</option>
          <option value="reversed">Reversed</option>
          <option value="amount_mismatch">Mismatch Alert</option>
        </select>
      </div>

      {/* Payments Table */}
      <div className="w-full min-w-0 max-w-full overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-navy-50 text-xs font-semibold text-navy-900">
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Service Purchased</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Transaction Ref</th>
              <th className="px-4 py-3">Enquiry Ref</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.map((p) => {
              const badge = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-navy-900">{p.studentName}</p>
                    <p className="text-xs text-slate-600">{p.studentEmail}</p>
                    {p.studentPhone && <p className="text-[11px] text-slate-500">{p.studentPhone}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-800">
                    <p className="font-medium">{p.serviceName}</p>
                    <p className="mt-0.5 uppercase text-[11px] text-slate-500">
                      {p.mode}
                      {p.channel ? ` · ${p.channel}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-sm font-bold tabular-nums text-navy-900">
                    {formatNgn(p.amountNgn)}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-700">{p.reference}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                    {p.admissionReference || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <span className={`inline-block border px-2 py-0.5 font-semibold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600">
                    {formatPaymentDate(p.paidAtIso || p.verifiedAtIso || p.createdAtIso)}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-600">
                  {payments.length === 0
                    ? 'No verified Paystack payment records yet. Once students check out in Test or Live mode, click “Sync Verified Transactions” to load them here.'
                    : 'No payment records match your search or filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
