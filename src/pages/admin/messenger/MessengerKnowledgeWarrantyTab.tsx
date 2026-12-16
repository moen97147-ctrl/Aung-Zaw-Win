import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Edit3,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteMessengerKnowledge,
  deleteMessengerWarranty,
  fetchMessengerKnowledge,
  fetchMessengerWarranties,
  saveMessengerKnowledge,
  saveMessengerWarranty,
} from '../../../services/messengerApi';
import type { MessengerKnowledgeItem, MessengerWarrantyItem } from '../../../types/models';
import { formatTimestamp } from '../../../lib/format';

interface MessengerKnowledgeWarrantyTabProps {
  mode: 'knowledge' | 'warranty';
}

const KB_CATEGORIES = [
  'general',
  'battery',
  'inverter',
  'all_in_one',
  'solar_panel',
  'sizing_guide',
  'installation_policy',
  'store_contact',
];

function emptyKb(): Omit<MessengerKnowledgeItem, 'updatedAt'> {
  return {
    id: '',
    category: 'general',
    title: '',
    contentEn: '',
    contentMy: '',
    tags: '',
    published: true,
    sortOrder: 10,
  };
}

function emptyWarranty(): Omit<MessengerWarrantyItem, 'updatedAt'> {
  return {
    id: '',
    productModel: '',
    productName: '',
    warrantyPeriod: '2 Years Standard Warranty',
    coverageEn: '',
    coverageMy: '',
    exclusionsEn: '',
    exclusionsMy: '',
    claimProcessEn: '',
    claimProcessMy: '',
    published: true,
  };
}

export function MessengerKnowledgeWarrantyTab({ mode }: MessengerKnowledgeWarrantyTabProps) {
  const [kbItems, setKbItems] = useState<MessengerKnowledgeItem[]>([]);
  const [warranties, setWarranties] = useState<MessengerWarrantyItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [kbEditor, setKbEditor] = useState<Omit<MessengerKnowledgeItem, 'updatedAt'> | null>(null);
  const [warEditor, setWarEditor] = useState<Omit<MessengerWarrantyItem, 'updatedAt'> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      if (mode === 'knowledge') {
        const items = await fetchMessengerKnowledge();
        setKbItems(items);
      } else {
        const items = await fetchMessengerWarranties();
        setWarranties(items);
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
    setConfirmDeleteId(null);
    setKbEditor(null);
    setWarEditor(null);
    void load();
  }, [load]);

  const handleSaveKb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kbEditor || !kbEditor.title.trim()) {
      setFeedback({ type: 'err', text: 'Knowledge entry title is required.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveMessengerKnowledge(kbEditor);
      setKbEditor(null);
      await load();
      setFeedback({ type: 'ok', text: 'Knowledge Base entry saved and synced with Messenger AI.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save knowledge entry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWarranty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warEditor || !warEditor.productName.trim()) {
      setFeedback({ type: 'err', text: 'Product name is required.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveMessengerWarranty(warEditor);
      setWarEditor(null);
      await load();
      setFeedback({ type: 'ok', text: 'Warranty policy saved and synced with Messenger AI.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save warranty policy.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      if (mode === 'knowledge') {
        await deleteMessengerKnowledge(id);
      } else {
        await deleteMessengerWarranty(id);
      }
      setConfirmDeleteId(null);
      await load();
      setFeedback({ type: 'ok', text: 'Entry deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete entry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#102D50] inline-flex items-center gap-2">
            {mode === 'knowledge' ? (
              <BookOpen className="w-5 h-5 text-[#2391FF]" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#2391FF]" />
            )}
            {mode === 'knowledge'
              ? 'Product Knowledge Base'
              : 'Warranty Information & Policies'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {mode === 'knowledge'
              ? 'Supplemental solar sizing guides, technical policies, battery/inverter rules, and store details referenced directly by Gemini AI.'
              : 'Model-specific warranty durations, coverage terms, exclusions, and claim procedures referenced by Messenger AI.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => (mode === 'knowledge' ? setKbEditor(emptyKb()) : setWarEditor(emptyWarranty()))}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] shrink-0"
        >
          <Plus className="w-4 h-4" />
          {mode === 'knowledge' ? 'Add Knowledge Entry' : 'Add Warranty Policy'}
        </button>
      </div>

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

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            mode === 'knowledge'
              ? 'Search knowledge titles, tags, or content...'
              : 'Search product model, name, or warranty period...'
          }
          className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#2391FF]" />
          Loading records...
        </div>
      ) : mode === 'knowledge' ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
          {kbItems
            .filter(
              (item) =>
                !q ||
                item.title.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q) ||
                item.tags.toLowerCase().includes(q) ||
                item.contentEn.toLowerCase().includes(q) ||
                item.contentMy.toLowerCase().includes(q)
            )
            .map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#F8FAFC]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#102D50]">{item.title}</span>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {item.category} · #{item.sortOrder} · {item.published ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] line-clamp-2">
                    {item.contentMy || item.contentEn}
                  </p>
                  {item.tags && (
                    <div className="text-[11px] font-mono text-[#64748B]">Tags: {item.tags}</div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {confirmDeleteId === item.id ? (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDelete(item.id)}
                        className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-[#CBD5E1] px-2.5 py-1 text-xs text-[#475569]"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const { updatedAt: _u, ...rest } = item;
                          setKbEditor(rest);
                        }}
                        className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-1.5 rounded text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          {kbItems.length === 0 && (
            <div className="p-10 text-center text-xs text-[#64748B]">
              No knowledge base articles yet. Add solar system sizing notes, store directions, or battery/inverter guidance for the AI assistant.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
          {warranties
            .filter(
              (w) =>
                !q ||
                w.productName.toLowerCase().includes(q) ||
                w.productModel.toLowerCase().includes(q) ||
                w.warrantyPeriod.toLowerCase().includes(q)
            )
            .map((w) => (
              <div
                key={w.id}
                className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#F8FAFC]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#102D50]">{w.productName}</span>
                    {w.productModel && (
                      <span className="font-mono text-xs text-[#2391FF]">{w.productModel}</span>
                    )}
                    <span className="text-xs font-semibold text-emerald-700">
                      · {w.warrantyPeriod}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      · {w.published ? 'Active' : 'Hidden'} · Updated {formatTimestamp(w.updatedAt, 'en')}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] line-clamp-2">
                    {w.coverageMy || w.coverageEn || 'No coverage notes entered yet.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {confirmDeleteId === w.id ? (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDelete(w.id)}
                        className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-[#CBD5E1] px-2.5 py-1 text-xs text-[#475569]"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const { updatedAt: _u, ...rest } = w;
                          setWarEditor(rest);
                        }}
                        className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                        aria-label={`Edit ${w.productName}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(w.id)}
                        className="p-1.5 rounded text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${w.productName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          {warranties.length === 0 && (
            <div className="p-10 text-center text-xs text-[#64748B]">
              No detailed warranty records yet. Product-level warranties from Products &amp; Prices are already read by the AI, and you can add full warranty coverage &amp; claim terms here.
            </div>
          )}
        </div>
      )}

      {/* Knowledge Base Editor Modal */}
      {kbEditor && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveKb}
            className="w-full max-w-2xl rounded-lg bg-white border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#102D50]">
                {kbEditor.id ? 'Edit Knowledge Base Entry' : 'Add Knowledge Base Entry'}
              </h3>
              <button type="button" onClick={() => setKbEditor(null)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={kbEditor.title}
                    onChange={(e) => setKbEditor({ ...kbEditor, title: e.target.value })}
                    placeholder="e.g., 5kW Home Solar Sizing Recommendation"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Category
                  </label>
                  <select
                    value={kbEditor.category}
                    onChange={(e) => setKbEditor({ ...kbEditor, category: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50]"
                  >
                    {KB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Content (English)
                  </label>
                  <textarea
                    rows={5}
                    value={kbEditor.contentEn}
                    onChange={(e) => setKbEditor({ ...kbEditor, contentEn: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Content (Myanmar)
                  </label>
                  <textarea
                    rows={5}
                    value={kbEditor.contentMy}
                    onChange={(e) => setKbEditor({ ...kbEditor, contentMy: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Search Tags
                  </label>
                  <input
                    type="text"
                    value={kbEditor.tags}
                    onChange={(e) => setKbEditor({ ...kbEditor, tags: e.target.value })}
                    placeholder="e.g., 5kw, aircon, lithium, myitkyina"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={kbEditor.sortOrder}
                    onChange={(e) =>
                      setKbEditor({ ...kbEditor, sortOrder: Number(e.target.value) || 10 })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
                <input
                  type="checkbox"
                  checked={kbEditor.published}
                  onChange={(e) => setKbEditor({ ...kbEditor, published: e.target.checked })}
                />
                Active for AI Retrieval
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] flex justify-end gap-2 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setKbEditor(null)}
                className="rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Warranty Policy Editor Modal */}
      {warEditor && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveWarranty}
            className="w-full max-w-3xl rounded-lg bg-white border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#102D50]">
                {warEditor.id ? 'Edit Warranty Policy' : 'Add Warranty Policy'}
              </h3>
              <button type="button" onClick={() => setWarEditor(null)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Product / Series Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={warEditor.productName}
                    onChange={(e) => setWarEditor({ ...warEditor, productName: e.target.value })}
                    placeholder="e.g., XING TAI Lithium Battery Series"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Model Code
                  </label>
                  <input
                    type="text"
                    value={warEditor.productModel}
                    onChange={(e) => setWarEditor({ ...warEditor, productModel: e.target.value })}
                    placeholder="e.g., XT-51V-400AH"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Warranty Period *
                  </label>
                  <input
                    type="text"
                    required
                    value={warEditor.warrantyPeriod}
                    onChange={(e) => setWarEditor({ ...warEditor, warrantyPeriod: e.target.value })}
                    placeholder="e.g., 5 Years / 2 Years"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Coverage Terms (English)
                  </label>
                  <textarea
                    rows={3}
                    value={warEditor.coverageEn}
                    onChange={(e) => setWarEditor({ ...warEditor, coverageEn: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Coverage Terms (Myanmar)
                  </label>
                  <textarea
                    rows={3}
                    value={warEditor.coverageMy}
                    onChange={(e) => setWarEditor({ ...warEditor, coverageMy: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Exclusions (English)
                  </label>
                  <textarea
                    rows={2}
                    value={warEditor.exclusionsEn}
                    onChange={(e) => setWarEditor({ ...warEditor, exclusionsEn: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Exclusions (Myanmar)
                  </label>
                  <textarea
                    rows={2}
                    value={warEditor.exclusionsMy}
                    onChange={(e) => setWarEditor({ ...warEditor, exclusionsMy: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Claim Process (English)
                  </label>
                  <textarea
                    rows={2}
                    value={warEditor.claimProcessEn}
                    onChange={(e) => setWarEditor({ ...warEditor, claimProcessEn: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Claim Process (Myanmar)
                  </label>
                  <textarea
                    rows={2}
                    value={warEditor.claimProcessMy}
                    onChange={(e) => setWarEditor({ ...warEditor, claimProcessMy: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
                <input
                  type="checkbox"
                  checked={warEditor.published}
                  onChange={(e) => setWarEditor({ ...warEditor, published: e.target.checked })}
                />
                Active for AI Retrieval
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] flex justify-end gap-2 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setWarEditor(null)}
                className="rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Save Warranty
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
