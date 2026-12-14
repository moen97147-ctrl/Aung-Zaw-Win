import { useState, type FormEvent } from 'react';
import { Check, KeyRound, Loader2, Plus, Trash2, X } from 'lucide-react';
import type { SiteSettings } from '../../types/models';
import { saveSiteSettings } from '../../services/api';
import { useApp } from '../../contexts/AppContext';
import { SingleMediaField } from './AdminMediaPicker';

interface AdminSettingsModuleProps {
  siteSettings: SiteSettings;
  onRefreshSettings: () => Promise<void>;
}

export function AdminSettingsModule({ siteSettings, onRefreshSettings }: AdminSettingsModuleProps) {
  const { changeAdminPassword } = useApp();
  const [draft, setDraft] = useState<SiteSettings>(() => structuredClone(siteSettings));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);
    if (!currentPw) {
      setPwFeedback({ type: 'err', text: 'Current password is required.' });
      return;
    }
    if (newPw.length < 8) {
      setPwFeedback({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwFeedback({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    setPwSaving(true);
    try {
      await changeAdminPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwFeedback({ type: 'ok', text: 'Administrator password updated successfully.' });
    } catch (err) {
      setPwFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update administrator password.',
      });
    } finally {
      setPwSaving(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveSiteSettings(draft);
      await onRefreshSettings();
      setFeedback({ type: 'ok', text: 'Site settings saved and published.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#102D50]">Company, Branding, SEO &amp; About Us</h2>
          <p className="text-xs text-[#64748B]">Updates appear immediately across header, footer, contact, and About pages.</p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Save Settings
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

      {/* Company Identity */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">Business Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Company Name (EN)</label>
            <input
              type="text"
              value={draft.companyName.en}
              onChange={(e) => setDraft({ ...draft, companyName: { ...draft.companyName, en: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Company Name (MY)</label>
            <input
              type="text"
              value={draft.companyName.my}
              onChange={(e) => setDraft({ ...draft, companyName: { ...draft.companyName, my: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Tagline (EN)</label>
            <input
              type="text"
              value={draft.tagline.en}
              onChange={(e) => setDraft({ ...draft, tagline: { ...draft.tagline, en: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Tagline (MY)</label>
            <input
              type="text"
              value={draft.tagline.my}
              onChange={(e) => setDraft({ ...draft, tagline: { ...draft.tagline, my: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Address (EN)</label>
            <input
              type="text"
              value={draft.address.en}
              onChange={(e) => setDraft({ ...draft, address: { ...draft.address, en: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Address (MY)</label>
            <input
              type="text"
              value={draft.address.my}
              onChange={(e) => setDraft({ ...draft, address: { ...draft.address, my: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Official Email</label>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Default Language</label>
            <select
              value={draft.defaultLanguage}
              onChange={(e) => setDraft({ ...draft, defaultLanguage: e.target.value === 'my' ? 'my' : 'en' })}
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
            >
              <option value="my">Myanmar (မြန်မာ) — Primary</option>
              <option value="en">English (EN) — Secondary</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Business Hours (EN)</label>
            <input
              type="text"
              value={draft.businessHours.en}
              onChange={(e) => setDraft({ ...draft, businessHours: { ...draft.businessHours, en: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Business Hours (MY)</label>
            <input
              type="text"
              value={draft.businessHours.my}
              onChange={(e) => setDraft({ ...draft, businessHours: { ...draft.businessHours, my: e.target.value } })}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#475569]">Phone Numbers (up to 5)</label>
            {draft.phones.length < 5 && (
              <button
                type="button"
                onClick={() => setDraft({ ...draft, phones: [...draft.phones, ''] })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Phone
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {draft.phones.map((ph, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={ph}
                  onChange={(e) => {
                    const next = [...draft.phones];
                    next[idx] = e.target.value;
                    setDraft({ ...draft, phones: next });
                  }}
                  placeholder="09-..."
                  className="flex-1 rounded-md border border-[#CBD5E1] px-3 py-1.5 text-sm font-mono"
                />
                {draft.phones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, phones: draft.phones.filter((_, i) => i !== idx) })}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-[#E2E8F0]">
          <SingleMediaField
            label="Brand Logo"
            value={draft.logoUrl}
            onChange={(logoUrl) => setDraft({ ...draft, logoUrl })}
            folder="branding"
            fit="contain"
          />
        </div>
      </div>

      {/* Social Links */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">Messaging &amp; Social Links</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['viber', 'messenger', 'whatsapp', 'facebook'] as const).map((key) => (
            <div key={key}>
              <label className="block text-xs font-medium text-[#475569] mb-1 capitalize">{key} URL</label>
              <input
                type="text"
                value={draft.social[key]}
                onChange={(e) => setDraft({ ...draft, social: { ...draft.social, [key]: e.target.value } })}
                placeholder="https://... or viber://..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono"
              />
            </div>
          ))}
        </div>
      </div>

      {/* SEO */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">SEO Defaults</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Site Title (EN)</label>
            <input
              type="text"
              value={draft.seo.siteTitle.en}
              onChange={(e) =>
                setDraft({ ...draft, seo: { ...draft.seo, siteTitle: { ...draft.seo.siteTitle, en: e.target.value } } })
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Site Title (MY)</label>
            <input
              type="text"
              value={draft.seo.siteTitle.my}
              onChange={(e) =>
                setDraft({ ...draft, seo: { ...draft.seo, siteTitle: { ...draft.seo.siteTitle, my: e.target.value } } })
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Meta Description (EN)</label>
            <textarea
              rows={2}
              value={draft.seo.metaDescription.en}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  seo: { ...draft.seo, metaDescription: { ...draft.seo.metaDescription, en: e.target.value } },
                })
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Meta Description (MY)</label>
            <textarea
              rows={2}
              value={draft.seo.metaDescription.my}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  seo: { ...draft.seo, metaDescription: { ...draft.seo.metaDescription, my: e.target.value } },
                })
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* About Us */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">About Us Page Content</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Headline (EN)"
            value={draft.about.headline.en}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, headline: { ...draft.about.headline, en: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Headline (MY)"
            value={draft.about.headline.my}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, headline: { ...draft.about.headline, my: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            placeholder="Company Story (EN)"
            value={draft.about.story.en}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, story: { ...draft.about.story, en: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            placeholder="Company Story (MY)"
            value={draft.about.story.my}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, story: { ...draft.about.story, my: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Mission (EN)"
            value={draft.about.mission.en}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, mission: { ...draft.about.mission, en: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Mission (MY)"
            value={draft.about.mission.my}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, mission: { ...draft.about.mission, my: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Vision (EN)"
            value={draft.about.vision.en}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, vision: { ...draft.about.vision, en: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Vision (MY)"
            value={draft.about.vision.my}
            onChange={(e) =>
              setDraft({ ...draft, about: { ...draft.about, vision: { ...draft.about.vision, my: e.target.value } } })
            }
            className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#102D50]">Key Company Stats</span>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  about: {
                    ...draft.about,
                    stats: [...draft.about.stats, { value: '100+', label: { en: '', my: '' } }],
                  },
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stat
            </button>
          </div>
          {draft.about.stats.map((st, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[120px_1fr_1fr_auto] gap-2 items-stretch sm:items-center">
              <input
                type="text"
                value={st.value}
                onChange={(e) => {
                  const next = [...draft.about.stats];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setDraft({ ...draft, about: { ...draft.about, stats: next } });
                }}
                placeholder="Value"
                className="rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono font-semibold"
              />
              <input
                type="text"
                value={st.label.en}
                onChange={(e) => {
                  const next = [...draft.about.stats];
                  next[idx] = { ...next[idx], label: { ...next[idx].label, en: e.target.value } };
                  setDraft({ ...draft, about: { ...draft.about, stats: next } });
                }}
                placeholder="Label (EN)"
                className="rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={st.label.my}
                onChange={(e) => {
                  const next = [...draft.about.stats];
                  next[idx] = { ...next[idx], label: { ...next[idx].label, my: e.target.value } };
                  setDraft({ ...draft, about: { ...draft.about, stats: next } });
                }}
                placeholder="Label (MY)"
                className="rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    about: { ...draft.about, stats: draft.about.stats.filter((_, i) => i !== idx) },
                  })
                }
                className="justify-self-end p-1.5 text-red-600 hover:bg-red-50 rounded"
                aria-label="Remove stat"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Administrator Password */}
      <form
        onSubmit={(e) => void handlePasswordChange(e)}
        className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">
              Administrator Security &amp; Password
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Update your MySQL-backed administrator login password anytime.
            </p>
          </div>
          <KeyRound className="w-4 h-4 text-[#2391FF] shrink-0" />
        </div>

        {pwFeedback && (
          <div
            className={`rounded-md border px-3.5 py-2 text-xs ${
              pwFeedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {pwFeedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Current Password</label>
            <input
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              autoComplete="current-password"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">New Password (min 8 chars)</label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pwSaving}
            className="inline-flex items-center gap-2 rounded-md bg-[#102D50] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B203A] disabled:opacity-60"
          >
            {pwSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
}
