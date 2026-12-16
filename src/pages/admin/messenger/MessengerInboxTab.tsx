import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  fetchMessengerConversationThread,
  fetchMessengerConversations,
  fetchMessengerStaff,
  sendMessengerManualReply,
  updateMessengerConversationMode,
} from '../../../services/messengerApi';
import type {
  AppTimestamp,
  MessengerConversation,
  MessengerHandoverItem,
  MessengerMessage,
  MessengerStaffMember,
} from '../../../types/models';
import { formatTimestamp, toTimestampMillis } from '../../../lib/format';

interface MessengerInboxTabProps {
  initialPsid?: string | null;
}

type FilterKey = 'all' | 'ai_active' | 'human_handover' | 'resolved' | 'unread';

function formatClockTime(ts: AppTimestamp | undefined): string {
  const ms = toTimestampMillis(ts);
  if (!ms) return '';
  return new Date(ms).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MessengerInboxTab({ initialPsid }: MessengerInboxTabProps) {
  const [conversations, setConversations] = useState<MessengerConversation[]>([]);
  const [staffList, setStaffList] = useState<MessengerStaffMember[]>([]);
  const [selectedPsid, setSelectedPsid] = useState<string | null>(initialPsid || null);
  const [threadConv, setThreadConv] = useState<MessengerConversation | null>(null);
  const [messages, setMessages] = useState<MessengerMessage[]>([]);
  const [handovers, setHandovers] = useState<MessengerHandoverItem[]>([]);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [replyStaffName, setReplyStaffName] = useState('XING TAI Support Staff');
  const [notesDraft, setNotesDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [savingMode, setSavingMode] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadList = useCallback(async (silent = false) => {
    if (!silent) setLoadingList(true);
    try {
      const [convs, staff] = await Promise.all([
        fetchMessengerConversations(),
        fetchMessengerStaff(),
      ]);
      setConversations(convs);
      setStaffList(staff.filter((s) => s.active));
      setSelectedPsid((prev) => {
        if (prev && convs.some((c) => c.psid === prev)) return prev;
        return convs[0]?.psid || null;
      });
    } catch (err) {
      if (!silent) {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load Messenger conversations.',
        });
      }
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, []);

  const loadThread = useCallback(async (psid: string, silent = false) => {
    if (!silent) setLoadingThread(true);
    try {
      const res = await fetchMessengerConversationThread(psid);
      setThreadConv(res.conversation);
      setMessages(res.messages);
      setHandovers(res.handovers);
      setNotesDraft(res.conversation.staffNotes || '');
      setConversations((prev) =>
        prev.map((c) => (c.psid === psid ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      if (!silent) {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load conversation thread.',
        });
      }
    } finally {
      if (!silent) setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    void loadList(false);
  }, [loadList]);

  useEffect(() => {
    if (initialPsid) {
      setSelectedPsid(initialPsid);
    }
  }, [initialPsid]);

  useEffect(() => {
    if (selectedPsid) {
      void loadThread(selectedPsid, false);
    } else {
      setThreadConv(null);
      setMessages([]);
      setHandovers([]);
    }
  }, [selectedPsid, loadThread]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadList(true);
      if (selectedPsid) {
        void loadThread(selectedPsid, true);
      }
    }, 8000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, selectedPsid, loadList, loadThread]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (filter === 'unread' && c.unreadCount <= 0) return false;
      if (filter !== 'all' && filter !== 'unread' && c.status !== filter) return false;
      if (!q) return true;
      return (
        c.customerName.toLowerCase().includes(q) ||
        c.psid.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
      );
    });
  }, [conversations, search, filter]);

  const isSandbox = threadConv ? threadConv.psid.startsWith('test_') : false;
  const canSendReply = Boolean(threadConv && (isSandbox || threadConv.within24hWindow));

  const handleModeUpdate = async (updates: Parameters<typeof updateMessengerConversationMode>[1], message: string) => {
    if (!threadConv) return;
    setSavingMode(true);
    setFeedback(null);
    try {
      await updateMessengerConversationMode(threadConv.psid, updates);
      await Promise.all([loadList(true), loadThread(threadConv.psid, true)]);
      setFeedback({ type: 'ok', text: message });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update conversation state.',
      });
    } finally {
      setSavingMode(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!threadConv || !replyText.trim() || !canSendReply) return;
    setSending(true);
    setFeedback(null);
    try {
      const res = await sendMessengerManualReply(
        threadConv.psid,
        replyText.trim(),
        replyStaffName.trim() || 'XING TAI Staff'
      );
      setReplyText('');
      await Promise.all([loadList(true), loadThread(threadConv.psid, true)]);
      if (res.deliveryStatus === 'failed') {
        setFeedback({
          type: 'err',
          text: `Saved in inbox, but Meta Send API returned an error: ${res.apiError || 'Unknown error'}`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text:
            res.deliveryStatus === 'simulated'
              ? 'Manual staff reply saved to Sandbox conversation. AI auto-reply is paused for this thread.'
              : 'Reply sent to Facebook Messenger. AI auto-reply is now paused until you click Resume AI.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to send manual reply.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`rounded-md border px-4 py-2.5 text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden min-h-[620px]">
        {/* Left Conversation List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] flex flex-col">
          <div className="p-3.5 border-b border-[#E2E8F0] space-y-2.5 bg-[#F8FAFC]">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, PSID, message..."
                  className="w-full rounded-md border border-[#CBD5E1] bg-white pl-8 pr-3 py-1.5 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  void loadList(false);
                  if (selectedPsid) void loadThread(selectedPsid, true);
                }}
                className="p-1.5 rounded-md border border-[#CBD5E1] bg-white text-[#102D50] hover:bg-[#F1F5F9]"
                title="Refresh conversations"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'ai_active', label: 'AI' },
                    { id: 'human_handover', label: 'Human' },
                    { id: 'unread', label: 'Unread' },
                    { id: 'resolved', label: 'Resolved' },
                  ] as { id: FilterKey; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                      filter === f.id
                        ? 'bg-[#102D50] text-white'
                        : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#102D50]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                />
                Live (8s)
              </label>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0] max-h-[340px] lg:max-h-[580px]">
            {loadingList && conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                <Loader2 className="w-5 h-5 animate-spin text-[#2391FF] mx-auto mb-2" />
                Loading inbox...
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                No conversations match your filter.
              </div>
            ) : (
              filteredConversations.map((c) => {
                const active = selectedPsid === c.psid;
                return (
                  <button
                    key={c.psid}
                    type="button"
                    onClick={() => setSelectedPsid(c.psid)}
                    className={`w-full px-4 py-3 text-left transition ${
                      active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#102D50] truncate">
                        {c.customerName || `Customer (${c.psid.slice(-8)})`}
                      </span>
                      <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                        {formatTimestamp(c.lastMessageAt, 'en')}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] font-mono text-[#64748B] truncate">
                      PSID: {c.psid} · {c.handlingMode === 'human' ? 'Human' : 'AI'} ·{' '}
                      {c.status.replace('_', ' ')}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-xs text-[#475569] truncate">{c.lastMessage}</span>
                      {c.unreadCount > 0 && (
                        <span className="rounded bg-[#2391FF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shrink-0">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Conversation Thread */}
        <div className="lg:col-span-8 flex flex-col bg-[#F8FAFC]">
          {!threadConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#64748B]">
              {loadingThread ? (
                <Loader2 className="w-6 h-6 animate-spin text-[#2391FF]" />
              ) : (
                <>
                  <MessageSquare className="w-9 h-9 text-[#CBD5E1] mb-2" />
                  <div className="text-sm font-semibold text-[#102D50]">
                    Select a Messenger conversation
                  </div>
                  <p className="mt-1 text-xs max-w-sm">
                    Customer chats from Facebook Messenger and Testing Sandbox appear here in real time.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Thread Header & Controls */}
              <div className="p-4 bg-white border-b border-[#E2E8F0] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[#102D50] truncate">
                        {threadConv.customerName || `Customer (${threadConv.psid})`}
                      </h3>
                      <span className="text-[11px] font-mono text-[#64748B]">
                        PSID: {threadConv.psid} · {threadConv.detectedLang.toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          threadConv.handlingMode === 'human' ? 'text-amber-700' : 'text-[#2391FF]'
                        }`}
                      >
                        {threadConv.handlingMode === 'human' ? (
                          <UserCheck className="w-3.5 h-3.5" />
                        ) : (
                          <Bot className="w-3.5 h-3.5" />
                        )}
                        {threadConv.handlingMode === 'human' ? 'Human Support Active' : 'AI Auto-Handling'}
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      {isSandbox ? (
                        <span className="inline-flex items-center gap-1 text-[#2391FF] font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" /> Sandbox Conversation
                        </span>
                      ) : threadConv.within24hWindow ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Within 24h Meta Reply Window
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                          <Clock className="w-3.5 h-3.5" /> Outside 24h Window (Meta Policy Locked)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {threadConv.handlingMode === 'ai' ? (
                      <button
                        type="button"
                        disabled={savingMode}
                        onClick={() =>
                          void handleModeUpdate(
                            { handlingMode: 'human', status: 'human_handover', createHandover: true },
                            'Staff took over this conversation. AI auto-replies are paused.'
                          )
                        }
                        className="rounded-md bg-[#102D50] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B203A] disabled:opacity-60"
                      >
                        Take Over (Pause AI)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={savingMode}
                        onClick={() =>
                          void handleModeUpdate(
                            { handlingMode: 'ai', status: 'ai_active' },
                            'AI Assistant resumed for this conversation.'
                          )
                        }
                        className="rounded-md bg-[#2391FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
                      >
                        Resume AI
                      </button>
                    )}

                    {threadConv.status !== 'resolved' && (
                      <button
                        type="button"
                        disabled={savingMode}
                        onClick={() =>
                          void handleModeUpdate(
                            { status: 'resolved' },
                            'Conversation marked as resolved.'
                          )
                        }
                        className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] disabled:opacity-60"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>

                {/* Staff Assignment & Internal Notes */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-[#F1F5F9]">
                  <div className="md:col-span-4 flex items-center gap-2">
                    <label className="text-[11px] font-semibold text-[#64748B] shrink-0">
                      Assign:
                    </label>
                    <select
                      value={threadConv.assignedStaffId}
                      disabled={savingMode}
                      onChange={(e) => {
                        const sid = e.target.value;
                        const member = staffList.find((s) => s.id === sid);
                        void handleModeUpdate(
                          {
                            assignedStaffId: sid,
                            assignedStaffName: member?.name || '',
                          },
                          member ? `Assigned to ${member.name}.` : 'Staff assignment cleared.'
                        );
                      }}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#102D50]"
                    >
                      <option value="">Unassigned</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-8 flex items-center gap-2">
                    <input
                      type="text"
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Internal staff notes (never shown to customer)..."
                      className="flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingMode}
                      onClick={() =>
                        void handleModeUpdate({ staffNotes: notesDraft }, 'Staff notes saved.')
                      }
                      className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] shrink-0"
                    >
                      Save Note
                    </button>
                  </div>
                </div>

                {handovers.some((h) => h.status !== 'resolved') && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      Active Handover: {handovers.find((h) => h.status !== 'resolved')?.reason}
                    </span>
                  </div>
                )}
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px]">
                {messages.map((m) => {
                  const isCust = m.senderType === 'customer';
                  const isStaff = m.senderType === 'staff';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isCust ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed border ${
                          isCust
                            ? 'bg-white border-[#E2E8F0] text-[#102D50]'
                            : isStaff
                              ? 'bg-[#102D50] border-[#102D50] text-white'
                              : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#102D50]'
                        }`}
                      >
                        <div className="text-[11px] font-semibold mb-1 opacity-75 flex items-center gap-1.5">
                          {isCust ? (
                            <span>Customer</span>
                          ) : isStaff ? (
                            <span>Staff ({m.staffName || 'XING TAI'})</span>
                          ) : (
                            <span>AI Assistant</span>
                          )}
                          <span>·</span>
                          <span className="tabular-nums">{formatClockTime(m.createdAt)}</span>
                          {!isCust && (
                            <>
                              <span>·</span>
                              <span
                                className={
                                  m.deliveryStatus === 'failed'
                                    ? 'text-red-500 font-bold'
                                    : ''
                                }
                              >
                                {m.deliveryStatus}
                              </span>
                            </>
                          )}
                        </div>
                        <div>{m.messageText}</div>
                        {m.senderType === 'ai' && (m.intent || m.confidence) && (
                          <div className="mt-1.5 pt-1.5 border-t border-[#BFDBFE]/60 text-[11px] text-[#475569] flex flex-wrap gap-2 font-mono">
                            {m.intent && <span>intent:{m.intent}</span>}
                            {m.confidence && <span>conf:{m.confidence}</span>}
                            {m.referencedProducts.length > 0 && (
                              <span>products:{m.referencedProducts.join(',')}</span>
                            )}
                          </div>
                        )}
                        {m.apiError && (
                          <div className="mt-1.5 text-[11px] text-red-600 font-mono">
                            API Error: {m.apiError}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Manual Reply Form */}
              <form
                onSubmit={handleSendReply}
                className="p-3.5 bg-white border-t border-[#E2E8F0] space-y-2"
              >
                {!canSendReply && (
                  <div className="rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
                    The 24-hour Meta Messenger standard reply window has closed because this customer last messaged over 24 hours ago.
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyStaffName}
                    onChange={(e) => setReplyStaffName(e.target.value)}
                    placeholder="Staff Name"
                    className="sm:w-44 rounded-md border border-[#CBD5E1] px-2.5 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={replyText}
                    disabled={!canSendReply || sending}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      canSendReply
                        ? 'Type manual staff reply (automatically pauses AI for this chat)...'
                        : 'Outside 24h Meta reply window'
                    }
                    className="flex-1 rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none disabled:bg-[#F1F5F9]"
                  />
                  <button
                    type="submit"
                    disabled={!canSendReply || sending || !replyText.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-50 shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Send Reply
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
