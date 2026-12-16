import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FlaskConical,
  Loader2,
  MessageSquare,
  Power,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { fetchMessengerOverview, saveMessengerSettings } from '../../../services/messengerApi';
import type { MessengerOverviewData } from '../../../types/models';
import { formatTimestamp } from '../../../lib/format';

interface MessengerOverviewTabProps {
  onNavigateTab: (tab: string) => void;
  onOpenConversation: (psid: string) => void;
}

export function MessengerOverviewTab({
  onNavigateTab,
  onOpenConversation,
}: MessengerOverviewTabProps) {
  const [data, setData] = useState<MessengerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMessengerOverview();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load Messenger AI overview from MySQL.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleAi = async () => {
    if (!data) return;
    setToggling(true);
    try {
      const { updatedAt: _u, ...rest } = data.aiSettings;
      const updated = await saveMessengerSettings({
        ...rest,
        aiEnabled: !rest.aiEnabled,
      });
      setData({ ...data, aiSettings: updated });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update AI status.');
    } finally {
      setToggling(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="w-5 h-5 animate-spin text-[#2391FF]" />
        Loading Messenger AI overview...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700 flex items-start justify-between gap-4">
        <div>
          <div className="font-semibold">Unable to load Messenger Overview</div>
          <p className="mt-1 text-xs">{error}</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 shrink-0"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { stats, aiSettings, connectionStatus, topAskedProducts, recentConversations } = data;
  const metaReady =
    connectionStatus.metaAppSecretConfigured &&
    connectionStatus.metaPageTokenConfigured &&
    connectionStatus.metaVerifyTokenConfigured;
  const allSecretsReady = metaReady && connectionStatus.geminiConfigured;

  const kpis = [
    {
      label: 'Total Conversations',
      value: stats.totalConversations,
      icon: MessageSquare,
      accent: false,
      onClick: () => onNavigateTab('conversations'),
    },
    {
      label: 'Messages Received',
      value: stats.totalMessagesReceived,
      icon: Users,
      accent: false,
      onClick: () => onNavigateTab('history'),
    },
    {
      label: 'AI Answered',
      value: stats.aiAnsweredConversations,
      icon: Bot,
      accent: true,
      onClick: () => onNavigateTab('conversations'),
    },
    {
      label: 'Human-Handled',
      value: stats.humanHandledConversations,
      icon: UserCheck,
      accent: false,
      onClick: () => onNavigateTab('support'),
    },
    {
      label: 'Unanswered / Handover',
      value: stats.unansweredQuestions,
      icon: AlertTriangle,
      accent: stats.unansweredQuestions > 0,
      onClick: () => onNavigateTab('support'),
    },
  ];

  const maxProductCount = Math.max(1, ...topAskedProducts.map((p) => p.count));

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Status & Safety Controls Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              AI Agent Status
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                  aiSettings.aiEnabled ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                <Power className="w-4 h-4" />
                {aiSettings.aiEnabled ? 'Online (Active)' : 'Offline (Paused)'}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-[#64748B] truncate">
              {aiSettings.agentName} · {aiSettings.modelName}
            </div>
          </div>
          <button
            type="button"
            disabled={toggling}
            onClick={() => void handleToggleAi()}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition shrink-0 ${
              aiSettings.aiEnabled
                ? 'border border-[#CBD5E1] bg-white text-[#102D50] hover:bg-[#F8FAFC]'
                : 'bg-[#2391FF] text-white hover:bg-[#197DE2]'
            }`}
          >
            {toggling ? 'Saving...' : aiSettings.aiEnabled ? 'Turn OFF' : 'Turn ON'}
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Messenger Auto-Reply Mode
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#102D50]">
              {aiSettings.messengerRepliesEnabled ? (
                <span className="inline-flex items-center gap-1.5 text-[#2391FF]">
                  <CheckCircle2 className="w-4 h-4" />
                  Live Page Replies ON
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <FlaskConical className="w-4 h-4" />
                  Testing Mode (Safe)
                </span>
              )}
            </div>
            <div className="mt-0.5 text-xs text-[#64748B]">
              {aiSettings.messengerRepliesEnabled
                ? 'Customer messages on Facebook Page receive instant AI replies.'
                : 'AI drafts are saved in Inbox without sending to live customers.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('ai-settings')}
            className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] shrink-0"
          >
            Configure
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              API &amp; Webhook Readiness
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-bold">
              {allSecretsReady ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Gemini &amp; Meta Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <ShieldAlert className="w-4 h-4" />
                  Server Secrets Needed
                </span>
              )}
            </div>
            <div className="mt-0.5 text-xs text-[#64748B]">
              Gemini: {connectionStatus.geminiConfigured ? 'Ready' : 'Missing'} · Meta:{' '}
              {metaReady ? 'Ready' : 'Missing'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('system')}
            className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] shrink-0"
          >
            Setup Guide
          </button>
        </div>
      </div>

      {/* 5 Core KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="rounded-lg border border-[#E2E8F0] bg-white p-4 text-left hover:border-[#2391FF] transition"
            >
              <div className="flex items-center justify-between gap-2 text-[#64748B]">
                <span className="text-[11px] font-semibold uppercase tracking-wider leading-tight">
                  {kpi.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${kpi.accent ? 'text-[#2391FF]' : 'text-[#94A3B8]'}`} />
              </div>
              <div
                className={`mt-2.5 font-mono tabular-nums text-2xl font-bold ${
                  kpi.accent ? 'text-[#2391FF]' : 'text-[#102D50]'
                }`}
              >
                {kpi.value}
              </div>
            </button>
          );
        })}
      </div>

      {/* Two-Column Analytics + Recent Conversations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#102D50]">
              Most Frequently Asked Products
            </h3>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#102D50]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          {topAskedProducts.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              No product inquiries logged yet. Run a simulation in AI Agent Settings or connect your Facebook Page webhook.
            </div>
          ) : (
            <div className="p-5 space-y-3.5">
              {topAskedProducts.map((item) => (
                <div key={item.productId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#102D50] truncate">
                      {item.name}
                      {item.model ? (
                        <span className="ml-1.5 font-mono text-[11px] font-normal text-[#64748B]">
                          {item.model}
                        </span>
                      ) : null}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#2391FF] shrink-0">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2391FF]"
                      style={{ width: `${Math.round((item.count / maxProductCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#102D50]">
              Recent Customer Conversations
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('conversations')}
              className="text-xs font-semibold text-[#2391FF] hover:underline"
            >
              Open Inbox
            </button>
          </div>
          {recentConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              No Messenger conversations recorded yet. Use Testing Mode in AI Agent Settings to verify replies before going live.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {recentConversations.map((c) => (
                <button
                  key={c.psid}
                  type="button"
                  onClick={() => onOpenConversation(c.psid)}
                  className="w-full px-5 py-3.5 text-left hover:bg-[#F8FAFC] flex items-center justify-between gap-3 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-[#102D50] truncate">
                        {c.customerName || `Customer (${c.psid.slice(-8)})`}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {c.detectedLang.toUpperCase()}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="font-mono tabular-nums text-[11px] font-bold text-[#2391FF]">
                          · {c.unreadCount} unread
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569] truncate">{c.lastMessage}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#102D50]">
                      {c.handlingMode === 'human' ? 'Human' : 'AI'} · {c.status.replace('_', ' ')}
                    </div>
                    <div className="text-[11px] text-[#64748B] tabular-nums">
                      {formatTimestamp(c.lastMessageAt, 'en')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
