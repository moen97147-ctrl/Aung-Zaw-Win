import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  clearMessengerSystemLogs,
  deleteMessengerStaff,
  fetchMessengerHandovers,
  fetchMessengerHistory,
  fetchMessengerStaff,
  fetchMessengerSystemLogs,
  fetchMessengerTestStatus,
  saveMessengerStaff,
  updateMessengerHandover,
} from '../../../services/messengerApi';
import type {
  MessengerHandoverItem,
  MessengerMessage,
  MessengerStaffMember,
  MessengerSystemLog,
  MessengerTestStatusData,
} from '../../../types/models';
import { exportToCsv, formatTimestamp, toTimestampMillis } from '../../../lib/format';

interface MessengerSupportHistorySystemTabProps {
  mode: 'support' | 'history' | 'system';
  onOpenConversation: (psid: string) => void;
}

function emptyStaff(): Omit<MessengerStaffMember, 'updatedAt'> {
  return {
    id: '',
    name: '',
    role: 'Solar Support Specialist',
    email: '',
    phone: '',
    active: true,
  };
}

export function MessengerSupportHistorySystemTab({
  mode,
  onOpenConversation,
}: MessengerSupportHistorySystemTabProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Support state
  const [handovers, setHandovers] = useState<MessengerHandoverItem[]>([]);
  const [staffList, setStaffList] = useState<MessengerStaffMember[]>([]);
  const [staffEditor, setStaffEditor] = useState<Omit<MessengerStaffMember, 'updatedAt'> | null>(
    null
  );
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(null);

  // Chat History state
  const [historyMessages, setHistoryMessages] = useState<MessengerMessage[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [senderFilter, setSenderFilter] = useState<'all' | 'customer' | 'ai' | 'staff'>('all');

  // System Settings state
  const [testStatus, setTestStatus] = useState<MessengerTestStatusData | null>(null);
  const [logs, setLogs] = useState<MessengerSystemLog[]>([]);
  const [pingingMeta, setPingingMeta] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const webhookUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('xingtaisolar.com')
      ? `${window.location.origin}/api/webhook`
      : 'https://xingtaisolar.com/api/webhook';

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      if (mode === 'support') {
        const [ho, st] = await Promise.all([fetchMessengerHandovers(), fetchMessengerStaff()]);
        setHandovers(ho);
        setStaffList(st);
      } else if (mode === 'history') {
        const msgs = await fetchMessengerHistory();
        setHistoryMessages(msgs);
      } else {
        const [st, sysLogs] = await Promise.all([
          fetchMessengerTestStatus(false),
          fetchMessengerSystemLogs(),
        ]);
        setTestStatus(st);
        setLogs(sysLogs);
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load records from MySQL.',
      });
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffEditor || !staffEditor.name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveMessengerStaff(staffEditor);
      setStaffEditor(null);
      await load();
      setFeedback({ type: 'ok', text: 'Staff member saved.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save staff member.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStaff = async (id: string) => {
    setSaving(true);
    try {
      await deleteMessengerStaff(id);
      setConfirmDeleteStaffId(null);
      await load();
      setFeedback({ type: 'ok', text: 'Staff member removed.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete staff member.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleHandoverUpdate = async (
    item: MessengerHandoverItem,
    status: 'open' | 'in_progress' | 'resolved',
    staffId?: string
  ) => {
    const resolvedStaffId = staffId !== undefined ? staffId : item.assignedStaffId;
    const member = staffList.find((s) => s.id === resolvedStaffId);
    setSaving(true);
    try {
      await updateMessengerHandover(item.id, {
        status,
        assignedStaffId: resolvedStaffId,
        assignedStaffName: member ? member.name : item.assignedStaffName,
      });
      await load();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update handover item.',
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return historyMessages.filter((m) => {
      if (senderFilter !== 'all' && m.senderType !== senderFilter) return false;
      if (!q) return true;
      return (
        m.psid.toLowerCase().includes(q) ||
        (m.customerName || '').toLowerCase().includes(q) ||
        m.messageText.toLowerCase().includes(q) ||
        m.intent.toLowerCase().includes(q)
      );
    });
  }, [historyMessages, historySearch, senderFilter]);

  const handleExportHistoryCsv = () => {
    exportToCsv(
      `xingtai-messenger-history-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Timestamp',
        'Customer Name',
        'PSID',
        'Sender Type',
        'Message',
        'Intent',
        'Confidence',
        'Handover Triggered',
        'Delivery Status',
      ],
      filteredHistory.map((m) => [
        m.createdAt ? new Date(toTimestampMillis(m.createdAt) || Date.now()).toISOString() : '',
        m.customerName || '',
        m.psid,
        m.senderType,
        m.messageText,
        m.intent,
        m.confidence,
        m.handoverTriggered ? 'Yes' : 'No',
        m.deliveryStatus,
      ])
    );
  };

  const handlePingMeta = async () => {
    setPingingMeta(true);
    setFeedback(null);
    try {
      const res = await fetchMessengerTestStatus(true);
      setTestStatus(res);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Meta Graph API check failed.',
      });
    } finally {
      setPingingMeta(false);
    }
  };

  const handleClearLogs = async () => {
    setSaving(true);
    try {
      await clearMessengerSystemLogs();
      setLogs([]);
      setFeedback({ type: 'ok', text: 'System logs cleared.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to clear logs.',
      });
    } finally {
      setSaving(false);
    }
  };

  const copyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      window.setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-md border px-4 py-2.5 text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#2391FF]" />
          Loading data...
        </div>
      ) : mode === 'support' ? (
        <div className="space-y-6">
          {/* Handover Escalation Queue */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#102D50] inline-flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#2391FF]" />
                  Human Support Handover Queue
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Conversations escalated by customer request, quotation inquiries, technical issues, or low AI confidence.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void load()}
                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-medium text-[#102D50]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>
            {handovers.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                No human handover requests yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {handovers.map((h) => (
                  <div
                    key={h.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#F8FAFC]"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-bold text-[#102D50]">
                          {h.customerName || `Customer (${h.psid.slice(-8)})`}
                        </span>
                        <span className="font-mono text-xs text-[#64748B]">{h.psid}</span>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            h.status === 'resolved'
                              ? 'text-emerald-700'
                              : h.status === 'in_progress'
                                ? 'text-[#2391FF]'
                                : 'text-amber-700'
                          }`}
                        >
                          · {h.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#102D50]">{h.reason}</div>
                      {h.summary && (
                        <p className="text-xs text-[#64748B] truncate max-w-2xl">
                          Last message: &ldquo;{h.summary}&rdquo;
                        </p>
                      )}
                      <div className="text-[11px] text-[#94A3B8] tabular-nums">
                        Created {formatTimestamp(h.createdAt, 'en')}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={h.assignedStaffId}
                        disabled={saving}
                        onChange={(e) =>
                          void handleHandoverUpdate(
                            h,
                            h.status === 'open' ? 'in_progress' : h.status,
                            e.target.value
                          )
                        }
                        className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#102D50]"
                      >
                        <option value="">Assign Staff...</option>
                        {staffList
                          .filter((s) => s.active)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                      </select>

                      {h.status !== 'resolved' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleHandoverUpdate(h, 'resolved')}
                          className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102D50] hover:bg-[#F1F5F9]"
                        >
                          Mark Resolved
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenConversation(h.psid)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#2391FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#197DE2]"
                      >
                        Open Chat <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Staff Directory */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#102D50]">
                  Customer Support Staff Directory
                </h3>
                <p className="text-xs text-[#64748B]">
                  Manage staff members who can be assigned Messenger conversations and handovers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStaffEditor(emptyStaff())}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#102D50] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B203A]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Staff
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {staffList.map((s) => (
                <div
                  key={s.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <div className="font-bold text-[#102D50]">
                      {s.name}{' '}
                      <span className="font-normal text-xs text-[#64748B]">
                        · {s.role} · {s.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B] font-mono">
                      {[s.email, s.phone].filter(Boolean).join(' · ') || 'No contact details'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const { updatedAt: _u, ...rest } = s;
                        setStaffEditor(rest);
                      }}
                      className="rounded border border-[#CBD5E1] px-2.5 py-1 text-xs font-medium text-[#102D50]"
                    >
                      Edit
                    </button>
                    {confirmDeleteStaffId === s.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDeleteStaff(s.id)}
                        className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStaffId(s.id)}
                        className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {staffEditor && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveStaff}
                className="w-full max-w-md rounded-lg bg-white border border-[#E2E8F0] shadow-xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-base font-bold text-[#102D50]">
                    {staffEditor.id ? 'Edit Support Staff' : 'Add Support Staff'}
                  </h4>
                  <button type="button" onClick={() => setStaffEditor(null)}>
                    <X className="w-4 h-4 text-[#64748B]" />
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={staffEditor.name}
                    onChange={(e) => setStaffEditor({ ...staffEditor, name: e.target.value })}
                    placeholder="Full Name *"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                  <input
                    type="text"
                    value={staffEditor.role}
                    onChange={(e) => setStaffEditor({ ...staffEditor, role: e.target.value })}
                    placeholder="Role"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                  <input
                    type="email"
                    value={staffEditor.email}
                    onChange={(e) => setStaffEditor({ ...staffEditor, email: e.target.value })}
                    placeholder="Email"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                  <input
                    type="text"
                    value={staffEditor.phone}
                    onChange={(e) => setStaffEditor({ ...staffEditor, phone: e.target.value })}
                    placeholder="Phone"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102D50]">
                    <input
                      type="checkbox"
                      checked={staffEditor.active}
                      onChange={(e) =>
                        setStaffEditor({ ...staffEditor, active: e.target.checked })
                      }
                    />
                    Active for Assignment
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStaffEditor(null)}
                    className="rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-[#2391FF] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Save Staff
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      ) : mode === 'history' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102D50] inline-flex items-center gap-2">
                <History className="w-5 h-5 text-[#2391FF]" />
                Messenger Chat History Archive
              </h2>
              <p className="text-xs text-[#64748B]">
                Search across customer inquiries, AI responses, human replies, and delivery statuses.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportHistoryCsv}
              disabled={filteredHistory.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] disabled:opacity-50 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search customer, PSID, message text, or intent..."
                className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#102D50]"
              />
            </div>
            <div className="flex gap-1">
              {(['all', 'customer', 'ai', 'staff'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSenderFilter(k)}
                  className={`rounded px-3 py-1.5 text-xs font-semibold capitalize ${
                    senderFilter === k
                      ? 'bg-[#102D50] text-white'
                      : 'bg-white border border-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase text-[#475569]">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Customer / PSID</th>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Intent / Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredHistory.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 tabular-nums text-[#64748B] whitespace-nowrap">
                      {new Date(toTimestampMillis(m.createdAt) || Date.now()).toLocaleString('en-GB', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#102D50]">
                        {m.customerName || 'Customer'}
                      </div>
                      <div className="font-mono text-[11px] text-[#64748B]">{m.psid}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold uppercase text-[#102D50]">
                      {m.senderType}
                    </td>
                    <td className="px-4 py-3 max-w-md text-[#102D50]">
                      <div className="line-clamp-2">{m.messageText}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">
                      {[m.intent, m.deliveryStatus].filter(Boolean).join(' · ')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenConversation(m.psid)}
                        className="font-semibold text-[#2391FF] hover:underline"
                      >
                        View Thread
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      No chat history records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* System Settings & Server Configuration Guide */
        <div className="space-y-6">
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#102D50] inline-flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#2391FF]" />
                  Server Secrets &amp; Meta Webhook Readiness
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  All API keys, Page Access Tokens, and App Secrets are stored strictly server-side in{' '}
                  <code className="font-mono text-[#102D50]">api/config.php</code> or PHP environment variables—never in frontend code.
                </p>
              </div>
              <button
                type="button"
                disabled={pingingMeta}
                onClick={() => void handlePingMeta()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2391FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
              >
                {pingingMeta ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                Test Meta Page Connection
              </button>
            </div>

            {/* Webhook Callback URL Box */}
            <div className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#102D50]">
                  Meta Messenger Webhook Callback URL
                </div>
                <div className="mt-1 font-mono text-xs text-[#102D50] break-all">
                  {webhookUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void copyWebhook()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] shrink-0"
              >
                {copiedWebhook ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedWebhook ? 'Copied' : 'Copy URL'}
              </button>
            </div>

            {testStatus && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(
                    [
                      ['GEMINI_API_KEY', testStatus.secrets.GEMINI_API_KEY],
                      ['META_APP_ID', testStatus.secrets.META_APP_ID],
                      ['META_APP_SECRET', testStatus.secrets.META_APP_SECRET],
                      ['META_PAGE_ID', testStatus.secrets.META_PAGE_ID],
                      ['META_PAGE_ACCESS_TOKEN', testStatus.secrets.META_PAGE_ACCESS_TOKEN],
                      ['META_VERIFY_TOKEN', testStatus.secrets.META_VERIFY_TOKEN],
                    ] as [string, boolean][]
                  ).map(([name, configured]) => (
                    <div
                      key={name}
                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono text-xs font-semibold text-[#102D50]">{name}</span>
                      {configured ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Configured
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <XCircle className="w-3.5 h-3.5" /> Missing
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="text-xs text-[#475569] font-mono">
                  Graph API Version: {testStatus.secrets.META_GRAPH_API_VERSION}
                </div>

                {testStatus.metaPing.checked && (
                  <div
                    className={`rounded-md border px-4 py-3 text-xs ${
                      testStatus.metaPing.connected
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {testStatus.metaPing.connected ? (
                      <div>
                        Connected to Facebook Page:{' '}
                        <strong>{testStatus.metaPing.pageName}</strong> (ID:{' '}
                        <span className="font-mono">{testStatus.metaPing.pageId}</span>)
                      </div>
                    ) : (
                      <div>Meta Graph API Connection Error: {testStatus.metaPing.error}</div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Step-by-Step Deployment Checklist */}
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5 text-xs text-[#334155]">
              <div className="font-bold text-[#102D50]">
                Setup Checklist (z.com Server + Meta Developer Console)
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
                <li>
                  Open <code className="font-mono text-[#102D50]">/public_html/xingtaisolar.com/api/config.php</code>{' '}
                  on your z.com File Manager and fill in <code className="font-mono">GEMINI_API_KEY</code>,{' '}
                  <code className="font-mono">META_APP_ID</code>,{' '}
                  <code className="font-mono">META_APP_SECRET</code>,{' '}
                  <code className="font-mono">META_PAGE_ID</code>,{' '}
                  <code className="font-mono">META_PAGE_ACCESS_TOKEN</code>,{' '}
                  <code className="font-mono">META_VERIFY_TOKEN</code>, and{' '}
                  <code className="font-mono">META_GRAPH_API_VERSION</code> (<code className="font-mono">v21.0</code>).
                </li>
                <li>
                  In <strong>Meta for Developers → Messenger → Webhooks</strong>, set Callback URL to{' '}
                  <code className="font-mono">{webhookUrl}</code> and Verify Token to match{' '}
                  <code className="font-mono">META_VERIFY_TOKEN</code>.
                </li>
                <li>
                  Subscribe your existing XING TAI Solar Facebook Page to{' '}
                  <code className="font-mono">messages</code> and{' '}
                  <code className="font-mono">messaging_postbacks</code> with{' '}
                  <code className="font-mono">pages_messaging</code> permission.
                </li>
                <li>
                  Keep <strong>Testing Mode ON</strong> until you verify answers in AI Agent Settings, then turn{' '}
                  <strong>Send Live Messenger Replies ON</strong>.
                </li>
              </ol>
            </div>
          </div>

          {/* System & Webhook Error Logs */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#102D50]">
                  Webhook, Gemini &amp; Meta API Logs
                </h3>
                <p className="text-xs text-[#64748B]">
                  Recent diagnostic events (tokens and secrets are automatically redacted).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void load()}
                  className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-medium text-[#102D50]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
                <button
                  type="button"
                  disabled={saving || logs.length === 0}
                  onClick={() => void handleClearLogs()}
                  className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Logs
                </button>
              </div>
            </div>
            <div className="divide-y divide-[#E2E8F0] max-h-[380px] overflow-y-auto">
              {logs.map((l) => (
                <div key={l.id} className="px-5 py-3 text-xs space-y-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono font-bold uppercase ${
                          l.level === 'error'
                            ? 'text-red-600'
                            : l.level === 'warn'
                              ? 'text-amber-700'
                              : 'text-[#2391FF]'
                        }`}
                      >
                        [{l.level}]
                      </span>
                      <span className="font-mono text-[#64748B]">{l.source}</span>
                      <span className="font-semibold text-[#102D50]">{l.event}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                      {new Date(toTimestampMillis(l.createdAt) || Date.now()).toLocaleString('en-GB')}
                    </span>
                  </div>
                  {l.details && (
                    <div className="font-mono text-[11px] text-[#475569] break-words">
                      {l.details}
                    </div>
                  )}
                </div>
              ))}
              {logs.length === 0 && (
                <div className="p-8 text-center text-xs text-[#64748B]">
                  No system events logged yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
