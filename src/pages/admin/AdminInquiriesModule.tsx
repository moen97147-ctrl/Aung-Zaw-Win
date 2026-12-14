import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  Paperclip,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Inquiry, InquiryStatus } from '../../types/models';
import {
  deleteInquiryAdmin,
  downloadPrivateCareerFile,
  updateInquiryAdmin,
} from '../../services/api';
import { exportToCsv, formatCompactMMK, formatTimestamp } from '../../lib/format';

interface AdminInquiriesModuleProps {
  inquiries: Inquiry[];
  onReload: () => Promise<void>;
}

const STATUSES: { value: InquiryStatus; label: string; style: string }[] = [
  { value: 'new', label: 'New', style: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'contacted', label: 'Contacted', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'quoted', label: 'Quoted', style: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'approved', label: 'Approved', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'completed', label: 'Completed', style: 'bg-slate-100 text-slate-700 border-slate-300' },
  { value: 'cancelled', label: 'Cancelled', style: 'bg-red-50 text-red-700 border-red-200' },
];

function getStatusStyle(status: InquiryStatus): string {
  return STATUSES.find((s) => s.value === status)?.style || 'bg-slate-100 text-slate-700 border-slate-200';
}

export function AdminInquiriesModule({ inquiries, onReload }: AdminInquiriesModuleProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [draftStatus, setDraftStatus] = useState<InquiryStatus>('new');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftQuoteMMK, setDraftQuoteMMK] = useState(0);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openDetail = (item: Inquiry) => {
    setSelected(item);
    setDraftStatus(item.status);
    setDraftNotes(item.adminNotes || '');
    setDraftQuoteMMK(item.quotedAmountMMK || 0);
    setConfirmDeleteId(null);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (
        i.referenceNumber.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q) ||
        i.phone.toLowerCase().includes(q) ||
        i.cityTownship.toLowerCase().includes(q) ||
        i.productName.toLowerCase().includes(q) ||
        i.productModel.toLowerCase().includes(q)
      );
    });
  }, [inquiries, search, statusFilter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: inquiries.length };
    for (const s of STATUSES) map[s.value] = 0;
    for (const i of inquiries) map[i.status] = (map[i.status] || 0) + 1;
    return map;
  }, [inquiries]);

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateInquiryAdmin(selected.id, {
        status: draftStatus,
        adminNotes: draftNotes,
        quotedAmountMMK: draftQuoteMMK,
      });
      await onReload();
      setSelected({
        ...selected,
        status: draftStatus,
        adminNotes: draftNotes,
        quotedAmountMMK: draftQuoteMMK,
      });
      setFeedback({ type: 'ok', text: `Inquiry ${selected.referenceNumber} updated.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update inquiry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await deleteInquiryAdmin(id);
      if (selected?.id === id) setSelected(null);
      setConfirmDeleteId(null);
      await onReload();
      setFeedback({ type: 'ok', text: 'Inquiry deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete inquiry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Reference',
      'Date',
      'Type',
      'Status',
      'Customer Name',
      'Phone',
      'Email',
      'City / Township',
      'Product',
      'Model',
      'Quantity',
      'Required Service',
      'Estimated Capacity',
      'Quoted Amount (MMK)',
      'Message',
      'Admin Notes',
    ];
    const rows = filtered.map((i) => [
      i.referenceNumber,
      formatTimestamp(i.createdAt, 'en'),
      i.inquiryType,
      i.status,
      i.customerName,
      i.phone,
      i.email,
      i.cityTownship,
      i.productName,
      i.productModel,
      i.quantity,
      i.requiredService,
      i.estimatedCapacity,
      i.quotedAmountMMK || 0,
      i.message,
      i.adminNotes,
    ]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportToCsv(`xingtai-inquiries-${dateStamp}.csv`, headers, rows);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] pb-2 flex-1">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded transition ${
              statusFilter === 'all' ? 'bg-[#102D50] text-white' : 'text-[#475569] hover:bg-[#E2E8F0]/60'
            }`}
          >
            All <span className="font-mono tabular-nums">({counts.all})</span>
          </button>
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setStatusFilter(s.value)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded transition ${
                statusFilter === s.value ? 'bg-[#102D50] text-white' : 'text-[#475569] hover:bg-[#E2E8F0]/60'
              }`}
            >
              {s.label} <span className="font-mono tabular-nums">({counts[s.value] || 0})</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#102D50] hover:bg-[#F5F7FA] disabled:opacity-50 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-md border px-4 py-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by reference (XT-...), customer name, phone, township, or product..."
          className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
        />
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[820px]">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#475569]">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Township</th>
              <th className="px-4 py-3">Product / Scope</th>
              <th className="px-4 py-3 text-right">Quoted (MMK)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[#64748B]">
                  No inquiries match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((inq) => (
                <tr
                  key={inq.id}
                  onClick={() => openDetail(inq)}
                  className="hover:bg-[#F8FAFC] cursor-pointer"
                >
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#102D50]">
                    {inq.referenceNumber}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#102D50]">{inq.customerName}</div>
                    <div className="text-xs font-mono text-[#64748B]">{inq.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">{inq.cityTownship}</td>
                  <td className="px-4 py-3 text-xs text-[#102D50] max-w-[220px] truncate">
                    {inq.productName || inq.requiredService || inq.inquiryType.replace('_', ' ')}
                    {inq.quantity > 0 && inq.productName ? ` × ${inq.quantity}` : ''}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-[#102D50]">
                    {inq.quotedAmountMMK > 0 ? formatCompactMMK(inq.quotedAmountMMK) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold capitalize ${getStatusStyle(
                        inq.status
                      )}`}
                    >
                      {inq.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums">
                    {formatTimestamp(inq.createdAt, 'en')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetail(inq);
                      }}
                      className="text-xs font-semibold text-[#2391FF] hover:underline"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Inquiry Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#0B203A]/50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-2xl max-h-[92vh] rounded-lg bg-white border border-[#E2E8F0] shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4">
              <div className="min-w-0">
                <div className="font-mono text-xs text-[#2391FF] font-semibold">{selected.referenceNumber}</div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">{selected.customerName}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1 shrink-0">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:p-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Phone</div>
                  <a href={`tel:${selected.phone}`} className="font-mono font-semibold text-[#102D50] hover:text-[#2391FF]">
                    {selected.phone}
                  </a>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Email</div>
                  <div className="text-[#102D50] break-all">{selected.email || '—'}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">City / Township</div>
                  <div className="text-[#102D50]">{selected.cityTownship}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Submitted</div>
                  <div className="text-[#102D50] tabular-nums">{formatTimestamp(selected.createdAt, 'en')}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Inquiry Type</div>
                  <div className="text-[#102D50] capitalize">{selected.inquiryType.replace('_', ' ')}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Estimated Capacity</div>
                  <div className="text-[#102D50]">{selected.estimatedCapacity || '—'}</div>
                </div>
                {selected.productName && (
                  <div className="sm:col-span-2">
                    <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Product &amp; Quantity</div>
                    <div className="font-medium text-[#102D50] break-words">
                      {selected.productName}{' '}
                      {selected.productModel ? <span className="font-mono text-xs">({selected.productModel})</span> : ''}{' '}
                      · Qty <span className="font-mono tabular-nums">{selected.quantity}</span>
                    </div>
                  </div>
                )}
                {selected.requiredService && (
                  <div className="sm:col-span-2">
                    <div className="text-[11px] uppercase tracking-wider text-[#64748B]">Required Service</div>
                    <div className="text-[#102D50] break-words">{selected.requiredService}</div>
                  </div>
                )}
              </div>

              {selected.message && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Customer Message
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] p-3 text-sm text-[#334155] whitespace-pre-wrap leading-relaxed">
                    {selected.message}
                  </div>
                </div>
              )}

              {selected.attachmentUrl && (
                <div className="flex items-center justify-between rounded-md border border-[#E2E8F0] px-3.5 py-2.5">
                  <div className="inline-flex items-center gap-2 text-xs text-[#102D50] truncate">
                    <Paperclip className="w-4 h-4 text-[#2391FF] shrink-0" />
                    <span className="truncate">{selected.attachmentName || 'Attachment'}</span>
                  </div>
                  {selected.attachmentUrl.startsWith('inquiries/') ? (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadPrivateCareerFile(
                          selected.attachmentUrl,
                          selected.attachmentName || 'inquiry-attachment'
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:underline shrink-0"
                    >
                      Download <Download className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <a
                      href={selected.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:underline shrink-0"
                    >
                      Open <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              <div className="border-t border-[#E2E8F0] pt-4 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">
                  Admin Quotation Tracking
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">Status</label>
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as InquiryStatus)}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">Quoted Amount (MMK)</label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={draftQuoteMMK}
                      onChange={(e) => setDraftQuoteMMK(Number(e.target.value) || 0)}
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">Internal Admin Notes</label>
                  <textarea
                    rows={4}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Site visit date, follow-up call summary, quoted package details..."
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFC]">
              {confirmDeleteId === selected.id ? (
                <div className="inline-flex flex-wrap items-center gap-2">
                  <span className="text-xs text-red-700 font-medium">Confirm delete?</span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete(selected.id)}
                    className="rounded bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Yes, Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selected.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Inquiry
                </button>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="flex-1 sm:flex-none rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#102D50]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
