import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Megaphone,
  Monitor,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Smartphone,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Language,
  PopupCampaign,
  PopupCampaignType,
  PopupDisplayFrequency,
} from '../../types/models';
import {
  deletePopupCampaignAdmin,
  getPopupCampaignScheduleState,
  patchPopupCampaignAdmin,
  savePopupCampaign,
} from '../../services/api';
import { SingleMediaField } from './AdminMediaPicker';
import { ResilientImage } from '../../components/ResilientImage';
import { PopupModalDialog, resolvePopupPosterUrl } from '../../components/PromotionalPopup';
import { isSafeUrlOrPath, slugify } from '../../lib/format';

interface AdminPopupsModuleProps {
  campaigns: PopupCampaign[];
  onReload: () => Promise<void>;
}

type FilterStatus = 'all' | 'active' | 'scheduled' | 'disabled' | 'draft' | 'expired';

const FREQUENCY_OPTIONS: { value: PopupDisplayFrequency; label: string; hint: string }[] = [
  {
    value: 'once_per_campaign',
    label: 'Once per visitor per campaign',
    hint: 'Shown once per unique Campaign ID. Re-appears if Campaign ID changes.',
  },
  {
    value: 'once_per_session',
    label: 'Once per browser session',
    hint: 'Hidden after dismissal until the visitor opens a new browser tab/session.',
  },
  {
    value: 'once_every_24h',
    label: 'Once every 24 hours',
    hint: 'Re-appears 24 hours after the visitor dismisses it.',
  },
  {
    value: 'every_visit',
    label: 'Show every visit',
    hint: 'Shown once on every fresh page visit while active.',
  },
];

const QUICK_ROUTES = [
  { label: 'Select quick page...', value: '' },
  { label: 'Products Catalog (/products)', value: '/products' },
  { label: 'Get a Quote (/quote)', value: '/quote' },
  { label: 'Contact Us (/contact)', value: '/contact' },
  { label: 'Solar Solutions (/solutions)', value: '/solutions' },
  { label: 'Projects (/projects)', value: '/projects' },
  { label: 'Services (/services)', value: '/services' },
  { label: 'Careers (/careers)', value: '/careers' },
];

function createUniqueCampaignId(base = 'promo'): string {
  const clean = slugify(base, 36) || 'promo';
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 4) || 'x1';
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `${clean}-${stamp}-${rand}`;
}

function emptyPopupDraft(): Omit<PopupCampaign, 'createdAt' | 'updatedAt'> {
  return {
    id: createUniqueCampaignId('solar-promo'),
    title: { en: '', my: '' },
    description: { en: '', my: '' },
    campaignType: 'promotion',
    posterImage: { en: '', my: '' },
    destinationUrl: '/products',
    showViewDetails: true,
    showContactUs: true,
    startDate: '',
    endDate: '',
    frequency: 'once_per_campaign',
    delaySeconds: 2,
    enabled: true,
    published: false,
    sortOrder: 1,
  };
}

function getFrequencyLabel(freq: PopupDisplayFrequency): string {
  return FREQUENCY_OPTIONS.find((f) => f.value === freq)?.label || freq;
}

function getScheduleMeta(state: ReturnType<typeof getPopupCampaignScheduleState>) {
  switch (state) {
    case 'active':
      return { label: 'Live Now', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'scheduled':
      return { label: 'Scheduled', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
    case 'expired':
      return { label: 'Expired', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 'disabled':
      return { label: 'Disabled', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
    case 'draft':
    default:
      return { label: 'Draft (Unpublished)', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

export function AdminPopupsModule({ campaigns, onReload }: AdminPopupsModuleProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editing, setEditing] = useState<Omit<PopupCampaign, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Live Preview Modal
  const [previewItem, setPreviewItem] = useState<PopupCampaign | null>(null);
  const [previewLang, setPreviewLang] = useState<Language>('en');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  const stats = useMemo(() => {
    let active = 0;
    let scheduled = 0;
    let expired = 0;
    let enabled = 0;
    campaigns.forEach((c) => {
      if (c.enabled) enabled++;
      const s = getPopupCampaignScheduleState(c);
      if (s === 'active') active++;
      else if (s === 'scheduled') scheduled++;
      else if (s === 'expired') expired++;
    });
    return { total: campaigns.length, active, scheduled, expired, enabled };
  }, [campaigns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      const s = getPopupCampaignScheduleState(c);
      if (statusFilter !== 'all' && s !== statusFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.en.toLowerCase().includes(q) ||
        c.title.my.toLowerCase().includes(q) ||
        c.campaignType.toLowerCase().includes(q)
      );
    });
  }, [campaigns, search, statusFilter]);

  const handleOpenCreate = () => {
    setFeedback(null);
    setEditing(emptyPopupDraft());
    setIsNew(true);
  };

  const handleOpenEdit = (item: PopupCampaign) => {
    setFeedback(null);
    const { createdAt: _c, updatedAt: _u, ...rest } = item;
    setEditing({
      ...rest,
      title: { en: rest.title?.en || '', my: rest.title?.my || '' },
      description: { en: rest.description?.en || '', my: rest.description?.my || '' },
      posterImage: { en: rest.posterImage?.en || '', my: rest.posterImage?.my || '' },
      destinationUrl: rest.destinationUrl || '',
      startDate: rest.startDate || '',
      endDate: rest.endDate || '',
    });
    setIsNew(false);
  };

  const handleDuplicate = (item: PopupCampaign) => {
    setFeedback(null);
    const { createdAt: _c, updatedAt: _u, ...rest } = item;
    setEditing({
      ...rest,
      id: createUniqueCampaignId(item.title?.en || item.id),
      published: false,
      enabled: true,
    });
    setIsNew(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFeedback(null);

    const hasEnPoster = editing.posterImage.en.trim().length > 0;
    const hasMyPoster = editing.posterImage.my.trim().length > 0;
    if (!hasEnPoster && !hasMyPoster) {
      setFeedback({ type: 'err', text: 'Please upload or select at least one poster image.' });
      return;
    }

    if (editing.posterImage.en.trim() && !isSafeUrlOrPath(editing.posterImage.en.trim())) {
      setFeedback({ type: 'err', text: 'English poster URL must start with / or https://.' });
      return;
    }
    if (editing.posterImage.my.trim() && !isSafeUrlOrPath(editing.posterImage.my.trim())) {
      setFeedback({ type: 'err', text: 'Myanmar poster URL must start with / or https://.' });
      return;
    }
    if (editing.destinationUrl.trim() && !isSafeUrlOrPath(editing.destinationUrl.trim())) {
      setFeedback({
        type: 'err',
        text: 'Destination URL must start with /, https://, viber://, tel:, or mailto:.',
      });
      return;
    }
    if (editing.startDate && editing.endDate && editing.endDate < editing.startDate) {
      setFeedback({ type: 'err', text: 'End date cannot be earlier than start date.' });
      return;
    }

    setSaving(true);
    try {
      const savedId = await savePopupCampaign(editing, isNew);
      await onReload();
      setEditing(null);
      setFeedback({
        type: 'ok',
        text: isNew
          ? `Created popup campaign "${savedId}".`
          : `Updated popup campaign "${savedId}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save popup campaign.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    item: PopupCampaign,
    updates: Partial<Pick<PopupCampaign, 'enabled' | 'published'>>
  ) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await patchPopupCampaignAdmin(item.id, updates);
      await onReload();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update campaign status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await deletePopupCampaignAdmin(id);
      setConfirmDeleteId(null);
      await onReload();
      setFeedback({ type: 'ok', text: `Deleted popup campaign "${id}".` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete popup campaign.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#102D50]">
            Popup Advertisement Campaigns
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Create, schedule, preview, and publish bilingual promotional or event posters for visitors.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] hover:bg-[#127CE6] px-4 py-2.5 text-xs font-semibold text-white transition shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Popup Campaign
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Campaigns', value: stats.total, highlight: false },
          { label: 'Live Active Now', value: stats.active, highlight: stats.active > 0 },
          { label: 'Scheduled Upcoming', value: stats.scheduled, highlight: false },
          { label: 'Expired', value: stats.expired, highlight: false },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 flex flex-col justify-between"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {kpi.label}
            </span>
            <span
              className={`mt-1.5 font-mono tabular-nums text-2xl font-bold ${
                kpi.highlight ? 'text-[#2391FF]' : 'text-[#102D50]'
              }`}
            >
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-xs sm:text-sm ${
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

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-lg p-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by campaign ID or title..."
            className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F5F7FA] p-1 rounded-md">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Live Now' },
              { id: 'scheduled', label: 'Scheduled' },
              { id: 'disabled', label: 'Disabled' },
              { id: 'draft', label: 'Draft' },
              { id: 'expired', label: 'Expired' },
            ] as { id: FilterStatus; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-[#102D50] shadow-xs'
                  : 'text-[#64748B] hover:text-[#102D50]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Campaign List */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white p-10 text-center space-y-3">
          <Megaphone className="w-9 h-9 text-[#2391FF]/70 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#102D50]">
              {campaigns.length === 0
                ? 'No popup advertisement campaigns yet'
                : 'No campaigns match the current filter'}
            </h3>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Upload an English and Myanmar promotional poster, choose display frequency, preview on desktop &amp; mobile, and publish when ready.
            </p>
          </div>
          {campaigns.length === 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#127CE6] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create First Popup
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const scheduleState = getPopupCampaignScheduleState(item);
            const scheduleMeta = getScheduleMeta(scheduleState);
            const isBusy = busyId === item.id;
            const thumb = resolvePopupPosterUrl(item, 'en') || resolvePopupPosterUrl(item, 'my');

            return (
              <div
                key={item.id}
                className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  {/* Poster Thumbnail */}
                  <div className="w-24 h-20 sm:w-28 sm:h-24 rounded-md border border-[#E2E8F0] bg-[#F5F7FA] overflow-hidden shrink-0">
                    <ResilientImage
                      src={thumb}
                      alt={item.title.en || item.title.my || item.id}
                      fit="contain"
                      containerClassName="w-full h-full"
                      fallbackLabel="No poster"
                    />
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border rounded ${scheduleMeta.cls}`}
                      >
                        {scheduleMeta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#102D50]/80">
                        {item.campaignType === 'event' ? (
                          <CalendarDays className="w-3.5 h-3.5 text-[#2391FF]" />
                        ) : (
                          <Tag className="w-3.5 h-3.5 text-[#2391FF]" />
                        )}
                        {item.campaignType === 'event' ? 'Event' : 'Promotion'}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">ID: {item.id}</span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#102D50] truncate">
                        {item.title.en || item.title.my || '(Image-only Poster)'}
                      </h3>
                      {item.title.my && item.title.en && (
                        <p className="text-xs text-[#475569] truncate">{item.title.my}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#2391FF]" />
                        {getFrequencyLabel(item.frequency)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {item.startDate || item.endDate
                          ? `${item.startDate || 'Now'} → ${item.endDate || 'No expiry'}`
                          : 'Always active while enabled'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Order #{item.sortOrder} · Delay {item.delaySeconds}s
                      </span>
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#E2E8F0]">
                  {/* Enable / Disable Quick Toggle */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleQuickPatch(item, { enabled: !item.enabled })}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
                      item.enabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : item.enabled ? (
                      <PauseCircle className="w-3.5 h-3.5" />
                    ) : (
                      <PlayCircle className="w-3.5 h-3.5" />
                    )}
                    {item.enabled ? 'Enabled' : 'Disabled'}
                  </button>

                  {/* Publish / Unpublish Toggle */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleQuickPatch(item, { published: !item.published })}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
                      item.published
                        ? 'border-[#2391FF]/40 bg-[#EFF6FF] text-[#102D50] hover:bg-[#DBEAFE]'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {item.published ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#2391FF]" />
                        Published
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Publish
                      </>
                    )}
                  </button>

                  {/* Live Preview */}
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewLang('en');
                      setPreviewViewport('desktop');
                      setPreviewItem(item);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#2391FF]" />
                    Preview
                  </button>

                  {/* Edit */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>

                  {/* Duplicate with new ID */}
                  <button
                    type="button"
                    title="Duplicate as new Campaign ID"
                    onClick={() => handleDuplicate(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F5F7FA] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Clone
                  </button>

                  {/* Delete */}
                  {confirmDeleteId === item.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(item.id)}
                        className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-[#CBD5E1] px-2 py-1.5 text-xs text-[#475569] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.id}`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Campaign Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#102D50]/55 backdrop-blur-xs">
          <div className="bg-white w-full max-w-4xl max-h-[92dvh] rounded-xl border border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0 bg-[#F8FAFC]">
              <div>
                <h3 className="font-display text-base font-bold text-[#102D50]">
                  {isNew ? 'Create Popup Campaign' : 'Edit Popup Campaign'}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Configure bilingual posters, destination link, schedule, and visitor frequency rules.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewLang('en');
                    setPreviewViewport('desktop');
                    setPreviewItem({ ...editing } as PopupCampaign);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#2391FF]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#102D50] hover:bg-[#EFF6FF] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#2391FF]" />
                  Live Preview
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="p-1.5 rounded-md text-[#64748B] hover:text-[#102D50] hover:bg-white cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Row 1: Campaign ID & Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Unique Campaign ID
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      disabled={!isNew}
                      value={editing.id}
                      onChange={(e) =>
                        setEditing({ ...editing, id: slugify(e.target.value, 100) })
                      }
                      placeholder="solar-promo-2026"
                      className="flex-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#102D50] disabled:bg-[#F1F5F9] focus:border-[#2391FF] focus:outline-none"
                    />
                    {isNew && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            id: createUniqueCampaignId(editing.title.en || 'promo'),
                          })
                        }
                        className="rounded-md border border-[#CBD5E1] px-2.5 py-2 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA] whitespace-nowrap cursor-pointer"
                      >
                        New ID
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Tracks visitor dismissal per campaign. Clone with a new ID to re-show a refreshed promo.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Campaign Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { value: 'promotion', label: 'Promotion', icon: Tag },
                        { value: 'event', label: 'Event', icon: CalendarDays },
                      ] as { value: PopupCampaignType; label: string; icon: typeof Tag }[]
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = editing.campaignType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setEditing({ ...editing, campaignType: opt.value })}
                          className={`flex items-center justify-center gap-2 rounded-md border py-2 px-3 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'border-[#2391FF] bg-[#EFF6FF] text-[#102D50]'
                              : 'border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#102D50]'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${active ? 'text-[#2391FF]' : ''}`} />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 2: Poster Images */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-[#E2E8F0] pt-5">
                <SingleMediaField
                  label="Poster Image (English)"
                  hint="Primary focal image"
                  value={editing.posterImage.en}
                  onChange={(url) =>
                    setEditing({
                      ...editing,
                      posterImage: { ...editing.posterImage, en: url },
                    })
                  }
                  folder="popups"
                  fit="contain"
                />

                <SingleMediaField
                  label="Poster Image (Myanmar)"
                  hint="Falls back to EN if blank"
                  value={editing.posterImage.my}
                  onChange={(url) =>
                    setEditing({
                      ...editing,
                      posterImage: { ...editing.posterImage, my: url },
                    })
                  }
                  folder="popups"
                  fit="contain"
                />
              </div>

              {/* Row 3: Bilingual Titles & Descriptions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Title (English)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={editing.title.en}
                    onChange={(e) =>
                      setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })
                    }
                    placeholder="e.g. Dry Season 10kW Solar Package Promo"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Title (Myanmar)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={editing.title.my}
                    onChange={(e) =>
                      setEditing({ ...editing, title: { ...editing.title, my: e.target.value } })
                    }
                    placeholder="ဥပမာ - 10kW ဆိုလာပက်ကေ့ချ် အထူးလျှော့ဈေး"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Description (English)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1200}
                    value={editing.description.en}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        description: { ...editing.description, en: e.target.value },
                      })
                    }
                    placeholder="Short promotional details shown below the poster..."
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Description (Myanmar)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1800}
                    value={editing.description.my}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        description: { ...editing.description, my: e.target.value },
                      })
                    }
                    placeholder="ပရိုမိုးရှင်း သို့မဟုတ် ပွဲအစီအစဉ် အသေးစိတ်..."
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 4: Destination Link & Buttons */}
              <div className="border-t border-[#E2E8F0] pt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                      Destination URL (Poster &amp; View Details Link)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={editing.destinationUrl}
                      onChange={(e) => setEditing({ ...editing, destinationUrl: e.target.value })}
                      placeholder="/products or https://..."
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                      Quick Page Picker
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          setEditing({ ...editing, destinationUrl: e.target.value });
                        }
                      }}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                    >
                      {QUICK_ROUTES.map((r) => (
                        <option key={r.label} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-6">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102D50] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.showViewDetails}
                      onChange={(e) =>
                        setEditing({ ...editing, showViewDetails: e.target.checked })
                      }
                      className="rounded border-[#CBD5E1] text-[#2391FF]"
                    />
                    Show &ldquo;View Details&rdquo; CTA button
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102D50] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.showContactUs}
                      onChange={(e) =>
                        setEditing({ ...editing, showContactUs: e.target.checked })
                      }
                      className="rounded border-[#CBD5E1] text-[#2391FF]"
                    />
                    Show &ldquo;Contact Us&rdquo; CTA button
                  </label>
                </div>
              </div>

              {/* Row 5: Schedule, Frequency, Delay & Order */}
              <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={editing.startDate}
                    onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={editing.endDate}
                    onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Open Delay (Seconds)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={editing.delaySeconds}
                    onChange={(e) =>
                      setEditing({ ...editing, delaySeconds: Number(e.target.value) || 2 })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                    Priority Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={editing.sortOrder}
                    onChange={(e) =>
                      setEditing({ ...editing, sortOrder: Number(e.target.value) || 1 })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1.5">
                  Display Frequency
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FREQUENCY_OPTIONS.map((opt) => {
                    const selected = editing.frequency === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setEditing({ ...editing, frequency: opt.value })}
                        className={`text-left rounded-lg border p-3 transition cursor-pointer ${
                          selected
                            ? 'border-[#2391FF] bg-[#EFF6FF]'
                            : 'border-[#E2E8F0] bg-white hover:border-[#2391FF]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#102D50]">{opt.label}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />}
                        </div>
                        <p className="mt-1 text-[11px] text-[#64748B] leading-snug">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 6: Enable & Publish Flags */}
              <div className="border-t border-[#E2E8F0] pt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-6">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102D50] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.enabled}
                      onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                      className="rounded border-[#CBD5E1] text-[#2391FF]"
                    />
                    Popup Enabled
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102D50] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.published}
                      onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                      className="rounded border-[#CBD5E1] text-[#2391FF]"
                    />
                    Published to Live Site
                  </label>
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-md border border-[#CBD5E1] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F5F7FA] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-md bg-[#2391FF] hover:bg-[#127CE6] px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isNew ? 'Create Campaign' : 'Save Campaign'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Live Preview Modal (EN/MY + Desktop/Mobile) */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 bg-[#0B203A]/75 backdrop-blur-xs gap-4"
        >
          {/* Preview Controls Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-white border border-[#E2E8F0] px-3 py-2 shadow-lg"
          >
            <span className="text-xs font-bold text-[#102D50] px-1">Popup Preview</span>
            <div className="h-4 w-px bg-[#E2E8F0]" />
            <div className="inline-flex items-center gap-1 bg-[#F5F7FA] p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setPreviewLang('en')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  previewLang === 'en' ? 'bg-white text-[#102D50] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                <Globe className="w-3 h-3 text-[#2391FF]" />
                EN
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang('my')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  previewLang === 'my' ? 'bg-white text-[#102D50] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                မြန်မာ
              </button>
            </div>
            <div className="inline-flex items-center gap-1 bg-[#F5F7FA] p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  previewViewport === 'desktop'
                    ? 'bg-white text-[#102D50] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  previewViewport === 'mobile'
                    ? 'bg-white text-[#102D50] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Mobile
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="ml-1 rounded-md bg-[#102D50] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2391FF] cursor-pointer"
            >
              Close Preview
            </button>
          </div>

          <PopupModalDialog
            campaign={previewItem}
            lang={previewLang}
            onClose={() => setPreviewItem(null)}
            isPreview
            viewportMode={previewViewport}
          />
        </div>
      )}
    </div>
  );
}
