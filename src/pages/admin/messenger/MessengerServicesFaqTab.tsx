import { useState } from 'react';
import {
  Check,
  Edit3,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type { FaqItem, ServiceItem } from '../../../types/models';
import { deleteCollectionDoc, saveFaq, saveService } from '../../../services/api';
import { slugify } from '../../../lib/format';
import { ASSETS } from '../../../data/seedData';
import { SingleMediaField } from '../AdminMediaPicker';

interface MessengerServicesFaqTabProps {
  mode: 'services' | 'faqs';
  services: ServiceItem[];
  faqs: FaqItem[];
  onReload: () => Promise<void>;
}

function emptyService(): Omit<ServiceItem, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    slug: '',
    title: { en: '', my: '' },
    summary: { en: '', my: '' },
    description: { en: '', my: '' },
    highlightsEn: [],
    highlightsMy: [],
    image: ASSETS.solarSystemInstall,
    sortOrder: 10,
    published: true,
  };
}

function emptyFaq(): Omit<FaqItem, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    category: 'Pricing & Installation',
    question: { en: '', my: '' },
    answer: { en: '', my: '' },
    sortOrder: 10,
    published: true,
  };
}

export function MessengerServicesFaqTab({
  mode,
  services,
  faqs,
  onReload,
}: MessengerServicesFaqTabProps) {
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [srvEd, setSrvEd] = useState<{
    data: Omit<ServiceItem, 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);
  const [faqEd, setFaqEd] = useState<{
    data: Omit<FaqItem, 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvEd || !srvEd.data.title.en.trim()) {
      setFeedback({ type: 'err', text: 'English service title is required.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const d = srvEd.data;
      const slug = slugify(d.slug || d.title.en, 80);
      await saveService(
        {
          ...d,
          id: srvEd.isNew ? slug : d.id,
          slug,
          highlightsEn: d.highlightsEn.map((s) => s.trim()).filter(Boolean),
          highlightsMy: d.highlightsMy.map((s) => s.trim()).filter(Boolean),
        },
        srvEd.isNew
      );
      await onReload();
      setSrvEd(null);
      setFeedback({
        type: 'ok',
        text: 'Installation / Service item saved to MySQL (shared with both Website & Messenger AI).',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save service.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqEd || !faqEd.data.question.en.trim()) {
      setFeedback({ type: 'err', text: 'English question is required.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveFaq(faqEd.data, faqEd.isNew);
      await onReload();
      setFaqEd(null);
      setFeedback({
        type: 'ok',
        text: 'FAQ saved to MySQL (shared with both Website & Messenger AI).',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save FAQ.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (collection: 'services' | 'faqs', id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await deleteCollectionDoc(collection, id);
      setConfirmDeleteId(null);
      await onReload();
      setFeedback({ type: 'ok', text: 'Record deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete record.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#102D50] inline-flex items-center gap-2">
            {mode === 'services' ? (
              <Wrench className="w-5 h-5 text-[#2391FF]" />
            ) : (
              <HelpCircle className="w-5 h-5 text-[#2391FF]" />
            )}
            {mode === 'services' ? 'Installation & Services' : 'Frequently Asked Questions'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {mode === 'services'
              ? 'Unified with your live website Services page. Installation fees, site survey terms, and labor coverage entered here are quoted accurately by Messenger AI.'
              : 'Unified with your live website FAQs. Messenger AI retrieves published bilingual answers directly from this table.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            mode === 'services'
              ? setSrvEd({ data: emptyService(), isNew: true })
              : setFaqEd({ data: emptyFaq(), isNew: true })
          }
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] shrink-0"
        >
          <Plus className="w-4 h-4" />
          {mode === 'services' ? 'Add Service' : 'Add FAQ'}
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

      {mode === 'services' ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
          {services.map((s) => (
            <div
              key={s.id}
              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#F8FAFC]"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#102D50]">{s.title.en}</span>
                  {s.title.my && (
                    <span className="text-xs text-[#475569]">({s.title.my})</span>
                  )}
                  <span className="font-mono text-[11px] text-[#64748B]">
                    · #{s.sortOrder} · {s.published ? 'Live' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs text-[#475569] line-clamp-2">
                  {s.summary.my || s.summary.en}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {confirmDeleteId === s.id ? (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDelete('services', s.id)}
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
                        const { createdAt: _c, updatedAt: _u, ...rest } = s;
                        setSrvEd({ data: structuredClone(rest), isNew: false });
                      }}
                      className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                      aria-label={`Edit ${s.title.en}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(s.id)}
                      className="p-1.5 rounded text-red-600 hover:bg-red-50"
                      aria-label={`Delete ${s.title.en}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {services.length === 0 && (
            <div className="p-10 text-center text-xs text-[#64748B]">
              No installation services published yet.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
          {faqs.map((f) => (
            <div
              key={f.id}
              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#F8FAFC]"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#102D50]">{f.question.en}</span>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    · {f.category} · #{f.sortOrder} · {f.published ? 'Live' : 'Hidden'}
                  </span>
                </div>
                {f.question.my && (
                  <div className="text-xs font-medium text-[#2391FF]">{f.question.my}</div>
                )}
                <p className="text-xs text-[#475569] line-clamp-2">
                  {f.answer.my || f.answer.en}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {confirmDeleteId === f.id ? (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDelete('faqs', f.id)}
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
                        const { createdAt: _c, updatedAt: _u, ...rest } = f;
                        setFaqEd({ data: structuredClone(rest), isNew: false });
                      }}
                      className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                      aria-label={`Edit ${f.question.en}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(f.id)}
                      className="p-1.5 rounded text-red-600 hover:bg-red-50"
                      aria-label={`Delete ${f.question.en}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {faqs.length === 0 && (
            <div className="p-10 text-center text-xs text-[#64748B]">
              No FAQs published yet.
            </div>
          )}
        </div>
      )}

      {/* Service Editor Modal */}
      {srvEd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveService}
            className="w-full max-w-3xl rounded-lg bg-white border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#102D50]">
                {srvEd.isNew ? 'Add Installation / Service' : `Edit Service: ${srvEd.data.title.en}`}
              </h3>
              <button type="button" onClick={() => setSrvEd(null)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={srvEd.data.title.en}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: {
                          ...srvEd.data,
                          title: { ...srvEd.data.title, en: e.target.value },
                          slug: srvEd.isNew ? slugify(e.target.value, 80) : srvEd.data.slug,
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Title (Myanmar)
                  </label>
                  <input
                    type="text"
                    value={srvEd.data.title.my}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: {
                          ...srvEd.data,
                          title: { ...srvEd.data.title, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Summary / Pricing Policy (English)
                  </label>
                  <textarea
                    rows={3}
                    value={srvEd.data.summary.en}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: {
                          ...srvEd.data,
                          summary: { ...srvEd.data.summary, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Summary / Pricing Policy (Myanmar)
                  </label>
                  <textarea
                    rows={3}
                    value={srvEd.data.summary.my}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: {
                          ...srvEd.data,
                          summary: { ...srvEd.data.summary, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Highlights (English — 1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={srvEd.data.highlightsEn.join('\n')}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: { ...srvEd.data, highlightsEn: e.target.value.split('\n') },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Highlights (Myanmar — 1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={srvEd.data.highlightsMy.join('\n')}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: { ...srvEd.data, highlightsMy: e.target.value.split('\n') },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
              </div>

              <SingleMediaField
                label="Service Image"
                value={srvEd.data.image}
                onChange={(image) => setSrvEd({ ...srvEd, data: { ...srvEd.data, image } })}
                folder="services"
                fit="cover"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
                  <input
                    type="checkbox"
                    checked={srvEd.data.published}
                    onChange={(e) =>
                      setSrvEd({
                        ...srvEd,
                        data: { ...srvEd.data, published: e.target.checked },
                      })
                    }
                  />
                  Published (Public Website &amp; Messenger AI)
                </label>
                <input
                  type="number"
                  value={srvEd.data.sortOrder}
                  onChange={(e) =>
                    setSrvEd({
                      ...srvEd,
                      data: { ...srvEd.data, sortOrder: Number(e.target.value) || 10 },
                    })
                  }
                  className="w-28 rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] flex justify-end gap-2 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setSrvEd(null)}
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
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FAQ Editor Modal */}
      {faqEd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveFaq}
            className="w-full max-w-2xl rounded-lg bg-white border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#102D50]">
                {faqEd.isNew ? 'Add FAQ' : 'Edit FAQ'}
              </h3>
              <button type="button" onClick={() => setFaqEd(null)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={faqEd.data.category}
                    onChange={(e) =>
                      setFaqEd({ ...faqEd, data: { ...faqEd.data, category: e.target.value } })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={faqEd.data.sortOrder}
                    onChange={(e) =>
                      setFaqEd({
                        ...faqEd,
                        data: { ...faqEd.data, sortOrder: Number(e.target.value) || 10 },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Question (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={faqEd.data.question.en}
                    onChange={(e) =>
                      setFaqEd({
                        ...faqEd,
                        data: {
                          ...faqEd.data,
                          question: { ...faqEd.data.question, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Question (Myanmar)
                  </label>
                  <input
                    type="text"
                    value={faqEd.data.question.my}
                    onChange={(e) =>
                      setFaqEd({
                        ...faqEd,
                        data: {
                          ...faqEd.data,
                          question: { ...faqEd.data.question, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Answer (English)
                  </label>
                  <textarea
                    rows={4}
                    value={faqEd.data.answer.en}
                    onChange={(e) =>
                      setFaqEd({
                        ...faqEd,
                        data: {
                          ...faqEd.data,
                          answer: { ...faqEd.data.answer, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#102D50]/80 mb-1">
                    Answer (Myanmar)
                  </label>
                  <textarea
                    rows={4}
                    value={faqEd.data.answer.my}
                    onChange={(e) =>
                      setFaqEd({
                        ...faqEd,
                        data: {
                          ...faqEd.data,
                          answer: { ...faqEd.data.answer, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
                <input
                  type="checkbox"
                  checked={faqEd.data.published}
                  onChange={(e) =>
                    setFaqEd({ ...faqEd, data: { ...faqEd.data, published: e.target.checked } })
                  }
                />
                Published (Public Website &amp; Messenger AI)
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] flex justify-end gap-2 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setFaqEd(null)}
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
                Save FAQ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
