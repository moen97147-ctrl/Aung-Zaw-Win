import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  FlaskConical,
  Loader2,
  Play,
  Send,
} from 'lucide-react';
import {
  fetchMessengerSettings,
  runMessengerTestChat,
  saveMessengerSettings,
  sendMessengerTestPsid,
} from '../../../services/messengerApi';
import type { MessengerAiSettings, MessengerTestChatResult } from '../../../types/models';

const MODEL_OPTIONS = [
  { value: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Default + Auto Fallback to 2.5 Flash)' },
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended for External Hosting API Keys)' },
  { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite (Fast External Hosting Key)' },
  { value: 'gemini-4-neon', label: 'Gemini 4 Neon (Complex Solar Recommendations)' },
  { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Low-Latency Classification)' },
];

const QUICK_PROMPTS = [
  'Aircon 1.5HP ၁ လုံး၊ ရေခဲသေတ္တာ ၁ လုံး၊ ထမင်းပေါင်းအိုးနဲ့ မီးချောင်း ၆ ချောင်း သုံးချင်တယ် ဘယ် Inverter နဲ့ Battery သင့်တော်လဲ ဘယ်နှစ်နာရီခံမလဲ',
  'Battery 400Ah ဈေးဘယ်လောက်လဲ',
  '10KW Inverter ရှိလား',
  'Warranty ဘယ်နှစ်နှစ်လဲ',
  'Solar တပ်ဆင်ခ ဘယ်လောက်လဲ',
  '5KW Solar System တပ်ချင်တယ်',
  'Discount ရှိလား',
  'ဝန်ထမ်းနဲ့ တိုက်ရိုက်ပြောချင်တယ်',
  'What is the price of 10kW All-in-One Solar System?',
];

export function MessengerAiSettingsTab() {
  const [settings, setSettings] = useState<Omit<MessengerAiSettings, 'updatedAt'> | null>(null);
  const [keywordsText, setKeywordsText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Testing Mode Sandbox Simulator state
  const [testMessage, setTestMessage] = useState('');
  const [saveToSandboxInbox, setSaveToSandboxInbox] = useState(true);
  const [testingChat, setTestingChat] = useState(false);
  const [testResult, setTestResult] = useState<MessengerTestChatResult | null>(null);

  // Optional authorized Meta test recipient PSID send check
  const [testPsid, setTestPsid] = useState('');
  const [testPsidMsg, setTestPsidMsg] = useState(
    'မင်္ဂလာပါခင်ဗျာ — XING TAI Solar Messenger AI System test confirmation ဖြစ်ပါတယ်ခင်ဗျာ။'
  );
  const [sendingPsidTest, setSendingPsidTest] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await fetchMessengerSettings();
      const { updatedAt: _u, ...rest } = s;
      setSettings(rest);
      setKeywordsText(rest.handoverKeywords.join(', '));
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load AI Agent settings.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const keywords = keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const saved = await saveMessengerSettings({
        ...settings,
        handoverKeywords: keywords,
      });
      const { updatedAt: _u, ...rest } = saved;
      setSettings(rest);
      setKeywordsText(rest.handoverKeywords.join(', '));
      setFeedback({ type: 'ok', text: 'AI Agent settings saved to MySQL Database.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save AI Agent settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRunTestChat = async (promptOverride?: string) => {
    const msg = (promptOverride ?? testMessage).trim();
    if (!msg) return;
    if (promptOverride) setTestMessage(promptOverride);
    setTestingChat(true);
    setFeedback(null);
    try {
      const result = await runMessengerTestChat(msg, saveToSandboxInbox, 'test_sandbox_user');
      setTestResult(result);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Test simulation failed.',
      });
    } finally {
      setTestingChat(false);
    }
  };

  const handleSendTestPsid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPsid.trim() || !testPsidMsg.trim()) return;
    setSendingPsidTest(true);
    setFeedback(null);
    try {
      const res = await sendMessengerTestPsid(testPsid.trim(), testPsidMsg.trim());
      setFeedback({
        type: 'ok',
        text: `Test message sent via Meta Send API (Message ID: ${res.messageId || 'accepted'}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Test send to PSID failed.',
      });
    } finally {
      setSendingPsidTest(false);
    }
  };

  if (loading && !settings) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="w-5 h-5 animate-spin text-[#2391FF]" />
        Loading AI Agent configuration...
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {feedback?.text || 'Unable to load AI settings.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-md border px-4 py-3 text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Testing Sandbox Simulator */}
      <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#102D50]">
              <FlaskConical className="w-4 h-4 text-[#2391FF]" />
              Testing Mode — Safe AI Reply Simulator
            </div>
            <p className="text-xs text-[#475569] mt-0.5">
              Test Burmese and English solar inquiries against your live MySQL products, promotions, warranties, services, and FAQs without messaging real Facebook customers.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102D50] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={saveToSandboxInbox}
              onChange={(e) => setSaveToSandboxInbox(e.target.checked)}
            />
            Save thread to Sandbox Inbox
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={testingChat}
              onClick={() => void handleRunTestChat(q)}
              className="rounded border border-[#BFDBFE] bg-white px-2.5 py-1 text-xs text-[#102D50] hover:border-[#2391FF] hover:text-[#2391FF] transition"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={testMessage}
            onChange={(e) => setTestMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleRunTestChat();
              }
            }}
            placeholder="Type a customer question in Myanmar or English..."
            className="flex-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
          />
          <button
            type="button"
            disabled={testingChat || !testMessage.trim()}
            onClick={() => void handleRunTestChat()}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-50 shrink-0"
          >
            {testingChat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run AI Test
          </button>
        </div>

        {testResult && (
          <div className="rounded-md border border-[#E2E8F0] bg-white p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#102D50]">
                <Bot className="w-4 h-4 text-[#2391FF]" />
                Simulated AI Response
              </span>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#475569]">
                <span>lang:{testResult.detectedLang}</span>
                <span>·</span>
                <span>intent:{testResult.intent}</span>
                <span>·</span>
                <span>conf:{testResult.confidence}</span>
                <span>·</span>
                <span className={testResult.needsHumanHandover ? 'text-amber-700 font-bold' : 'text-emerald-700'}>
                  handover:{testResult.needsHumanHandover ? 'YES' : 'NO'}
                </span>
              </div>
            </div>
            <p className="text-sm text-[#102D50] whitespace-pre-wrap leading-relaxed bg-[#F8FAFC] p-3 rounded border border-[#E2E8F0]">
              {testResult.reply}
            </p>
            {(testResult.referencedProductIds.length > 0 || testResult.handoverReason || testResult.error) && (
              <div className="text-xs text-[#64748B] space-y-1">
                {testResult.referencedProductIds.length > 0 && (
                  <div>
                    Grounded Product IDs:{' '}
                    <span className="font-mono text-[#102D50]">
                      {testResult.referencedProductIds.join(', ')}
                    </span>
                  </div>
                )}
                {testResult.needsHumanHandover && testResult.handoverReason && (
                  <div className="text-amber-700">
                    Handover Trigger Reason: {testResult.handoverReason}
                  </div>
                )}
                {testResult.error && <div className="text-red-600 font-mono">{testResult.error}</div>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main AI Agent Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#102D50]">
              AI Agent Identity, Rules &amp; Safety Switches
            </h3>
            <p className="text-xs text-[#64748B]">
              Controls how Gemini answers customer inquiries and when it hands over to human staff.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#102D50] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B203A] disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save AI Settings
          </button>
        </div>

        {/* Activation Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-start gap-2.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={settings.aiEnabled}
              onChange={(e) => setSettings({ ...settings, aiEnabled: e.target.checked })}
            />
            <div>
              <div className="text-xs font-bold text-[#102D50]">AI Agent Enabled</div>
              <div className="text-[11px] text-[#64748B]">
                Master switch to allow AI processing for incoming questions.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-2.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={settings.testingMode}
              onChange={(e) => setSettings({ ...settings, testingMode: e.target.checked })}
            />
            <div>
              <div className="text-xs font-bold text-[#102D50]">Testing Mode Active</div>
              <div className="text-[11px] text-[#64748B]">
                Recommended while testing prompts and verifying catalog data.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-2.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={settings.messengerRepliesEnabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  messengerRepliesEnabled: e.target.checked,
                  testingMode: e.target.checked ? false : settings.testingMode,
                })
              }
            />
            <div>
              <div className="text-xs font-bold text-[#102D50]">Send Live Messenger Replies</div>
              <div className="text-[11px] text-[#64748B]">
                When OFF, webhook logs messages &amp; saves AI drafts in Inbox without replying to Facebook customers.
              </div>
            </div>
          </label>
        </div>

        {settings.messengerRepliesEnabled && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Live Messenger Auto-Replies are ENABLED. Real Facebook Page messages will receive automated AI replies once Meta webhook &amp; secrets are active.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Assistant Identity Name
            </label>
            <input
              type="text"
              value={settings.agentName}
              onChange={(e) => setSettings({ ...settings, agentName: e.target.value })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Gemini Model
            </label>
            <select
              value={settings.modelName}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  modelName: e.target.value as MessengerAiSettings['modelName'],
                })
              }
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Response Tone
            </label>
            <select
              value={settings.defaultTone}
              onChange={(e) => setSettings({ ...settings, defaultTone: e.target.value })}
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            >
              <option value="polite_professional">Polite &amp; Professional (Recommended)</option>
              <option value="concise_direct">Concise &amp; Direct</option>
              <option value="warm_consultative">Warm &amp; Consultative</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
            System Instructions (Bilingual Identity &amp; Rules)
          </label>
          <textarea
            rows={5}
            value={settings.systemInstructions}
            onChange={(e) => setSettings({ ...settings, systemInstructions: e.target.value })}
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Fallback Apology (English)
            </label>
            <textarea
              rows={3}
              value={settings.fallbackMessageEn}
              onChange={(e) => setSettings({ ...settings, fallbackMessageEn: e.target.value })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Fallback Apology (Myanmar)
            </label>
            <textarea
              rows={3}
              value={settings.fallbackMessageMy}
              onChange={(e) => setSettings({ ...settings, fallbackMessageMy: e.target.value })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Human Handover Trigger Keywords (Comma-Separated)
            </label>
            <input
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              History Context Turns
            </label>
            <input
              type="number"
              min={2}
              max={20}
              value={settings.maxHistoryTurns}
              onChange={(e) =>
                setSettings({ ...settings, maxHistoryTurns: Number(e.target.value) || 8 })
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
              Rate Limit / Min (Per PSID)
            </label>
            <input
              type="number"
              min={3}
              max={60}
              value={settings.rateLimitPerMin}
              onChange={(e) =>
                setSettings({ ...settings, rateLimitPerMin: Number(e.target.value) || 12 })
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50]"
            />
          </div>
        </div>
      </form>

      {/* Authorized Test Recipient PSID Delivery Check */}
      <form
        onSubmit={handleSendTestPsid}
        className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-3"
      >
        <div>
          <h4 className="text-sm font-bold text-[#102D50]">
            Authorized Test Recipient Delivery Check (Meta Send API)
          </h4>
          <p className="text-xs text-[#64748B] mt-0.5">
            Verify live Messenger delivery to a single authorized Page admin/tester PSID that recently messaged your Facebook Page within 24 hours.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={testPsid}
            onChange={(e) => setTestPsid(e.target.value)}
            placeholder="Authorized Recipient PSID"
            className="md:col-span-4 rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono text-[#102D50] focus:border-[#2391FF] focus:outline-none"
          />
          <input
            type="text"
            value={testPsidMsg}
            onChange={(e) => setTestPsidMsg(e.target.value)}
            placeholder="Test message..."
            className="md:col-span-6 rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sendingPsidTest || !testPsid.trim() || !testPsidMsg.trim()}
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#102D50] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B203A] disabled:opacity-50"
          >
            {sendingPsidTest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            Send Test
          </button>
        </div>
      </form>
    </div>
  );
}
