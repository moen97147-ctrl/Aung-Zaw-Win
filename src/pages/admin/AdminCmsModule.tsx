import { useRef, useState } from 'react';
import {
  Check,
  Edit3,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Article,
  BannerSlide,
  DownloadItem,
  DownloadResourceType,
  FaqItem,
  HomepageSectionVisibility,
  Product,
  Project,
  ProjectCategory,
  ReviewItem,
  ServiceItem,
  SiteSettings,
  SolutionItem,
} from '../../types/models';
import {
  deleteCollectionDoc,
  publishMissingStarterProjects,
  saveArticle,
  saveBanner,
  saveDownload,
  saveFaq,
  saveProject,
  saveReview,
  saveService,
  saveSiteSettings,
  saveSolution,
  uploadStorageFile,
} from '../../services/api';
import { formatFileSize, slugify } from '../../lib/format';
import { ResilientImage } from '../../components/ResilientImage';
import { MultiMediaField, SingleMediaField } from './AdminMediaPicker';
import { ASSETS, SEED_PROJECTS } from '../../data/seedData';

type CmsTab =
  | 'homepage'
  | 'banners'
  | 'solutions'
  | 'services'
  | 'projects'
  | 'news'
  | 'faqs'
  | 'reviews'
  | 'downloads';

interface AdminCmsModuleProps {
  siteSettings: SiteSettings;
  products: Product[];
  banners: BannerSlide[];
  solutions: SolutionItem[];
  services: ServiceItem[];
  projects: Project[];
  articles: Article[];
  faqs: FaqItem[];
  reviews: ReviewItem[];
  downloads: DownloadItem[];
  onReload: () => Promise<void>;
  onRefreshSettings: () => Promise<void>;
}

const SECTION_LABELS: { key: keyof HomepageSectionVisibility; label: string }[] = [
  { key: 'hero', label: 'Hero Slider' },
  { key: 'intro', label: 'Company Introduction' },
  { key: 'categories', label: 'Product Categories' },
  { key: 'featuredProducts', label: 'Featured Products' },
  { key: 'bestSellers', label: 'Best-Selling Products' },
  { key: 'solutions', label: 'Solar Solutions' },
  { key: 'services', label: 'Installation Services' },
  { key: 'whyChoose', label: 'Why Choose XING TAI' },
  { key: 'projects', label: 'Completed Projects' },
  { key: 'testimonials', label: 'Customer Testimonials' },
  { key: 'news', label: 'Latest News & Articles' },
  { key: 'faqs', label: 'Frequently Asked Questions' },
  { key: 'cta', label: 'Request Quote CTA Banner' },
  { key: 'contact', label: 'Contact Section' },
];

const PROJECT_CATEGORIES: ProjectCategory[] = [
  'residential',
  'commercial',
  'industrial',
  'off_grid',
  'hybrid',
  'backup',
];

const DOWNLOAD_TYPES: DownloadResourceType[] = [
  'datasheet',
  'manual',
  'warranty',
  'guide',
  'catalog',
];

export function AdminCmsModule({
  siteSettings,
  products,
  banners,
  solutions,
  services,
  projects,
  articles,
  faqs,
  reviews,
  downloads,
  onReload,
  onRefreshSettings,
}: AdminCmsModuleProps) {
  const [tab, setTab] = useState<CmsTab>('homepage');
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  // Homepage draft state synced on user edits
  const [homepageDraft, setHomepageDraft] = useState<SiteSettings['homepage']>(() =>
    structuredClone(siteSettings.homepage)
  );

  // Modal editor states
  const [bannerEd, setBannerEd] = useState<{ data: Omit<BannerSlide, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [solEd, setSolEd] = useState<{ data: Omit<SolutionItem, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [srvEd, setSrvEd] = useState<{ data: Omit<ServiceItem, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [prjEd, setPrjEd] = useState<{ data: Omit<Project, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [artEd, setArtEd] = useState<{ data: Omit<Article, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [faqEd, setFaqEd] = useState<{ data: Omit<FaqItem, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [revEd, setRevEd] = useState<{ data: Omit<ReviewItem, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);
  const [dlEd, setDlEd] = useState<{ data: Omit<DownloadItem, 'createdAt' | 'updatedAt'>; isNew: boolean } | null>(null);

  const tabs: { id: CmsTab; label: string; count?: number }[] = [
    { id: 'homepage', label: 'Homepage' },
    { id: 'banners', label: 'Banners', count: banners.length },
    { id: 'solutions', label: 'Solutions', count: solutions.length },
    { id: 'services', label: 'Services', count: services.length },
    { id: 'projects', label: 'Projects', count: projects.length },
    { id: 'news', label: 'News', count: articles.length },
    { id: 'faqs', label: 'FAQs', count: faqs.length },
    { id: 'reviews', label: 'Testimonials', count: reviews.length },
    { id: 'downloads', label: 'Downloads', count: downloads.length },
  ];

  const runSave = async (action: () => Promise<void>, okMessage: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'ok', text: okMessage });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (col: string, id: string) => {
    await runSave(async () => {
      await deleteCollectionDoc(col, id);
      setConfirmDelete(null);
      await onReload();
    }, 'Item deleted.');
  };

  const handleUploadDownloadPdf = async (file: File) => {
    if (!dlEd) return;
    setUploadingPdf(true);
    setFeedback(null);
    try {
      const res = await uploadStorageFile(file, 'downloads');
      setDlEd({
        ...dlEd,
        data: {
          ...dlEd.data,
          fileUrl: res.url,
          fileName: res.fileName,
          fileSizeLabel: formatFileSize(file.size),
        },
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'PDF upload failed.' });
    } finally {
      setUploadingPdf(false);
      if (pdfRef.current) pdfRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex overflow-x-auto sm:flex-wrap gap-1.5 border-b border-[#E2E8F0] pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setConfirmDelete(null);
              if (t.id === 'homepage') setHomepageDraft(structuredClone(siteSettings.homepage));
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition whitespace-nowrap shrink-0 ${
              tab === t.id ? 'bg-[#102D50] text-white' : 'text-[#475569] hover:bg-[#E2E8F0]/60'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ml-1 font-mono tabular-nums opacity-80">({t.count})</span>
            )}
          </button>
        ))}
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

      {/* 1. HOMEPAGE SECTIONS */}
      {tab === 'homepage' && (
        <div className="space-y-6 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102D50]">Homepage Sections &amp; Visibility</h2>
              <p className="text-xs text-[#64748B]">Toggle sections on/off and edit bilingual homepage copy.</p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void runSave(async () => {
                  await saveSiteSettings({ ...siteSettings, homepage: homepageDraft });
                  await onRefreshSettings();
                }, 'Homepage settings saved.')
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Save Homepage
            </button>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50] mb-3">
              Section Visibility (14 Sections)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SECTION_LABELS.map((s) => (
                <label
                  key={s.key}
                  className="flex items-center justify-between rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#102D50] cursor-pointer"
                >
                  <span>{s.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(homepageDraft.sectionVisibility[s.key])}
                    onChange={(e) =>
                      setHomepageDraft({
                        ...homepageDraft,
                        sectionVisibility: {
                          ...homepageDraft.sectionVisibility,
                          [s.key]: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Introduction Heading (EN)
              </label>
              <input
                type="text"
                value={homepageDraft.introTitle.en}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    introTitle: { ...homepageDraft.introTitle, en: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Introduction Heading (MY)
              </label>
              <input
                type="text"
                value={homepageDraft.introTitle.my}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    introTitle: { ...homepageDraft.introTitle, my: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Introduction Body (EN)
              </label>
              <textarea
                rows={4}
                value={homepageDraft.introBody.en}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    introBody: { ...homepageDraft.introBody, en: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Introduction Body (MY)
              </label>
              <textarea
                rows={4}
                value={homepageDraft.introBody.my}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    introBody: { ...homepageDraft.introBody, my: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-[#E2E8F0] pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">
                Why Choose XING TAI Pillars
              </h3>
              <button
                type="button"
                onClick={() =>
                  setHomepageDraft({
                    ...homepageDraft,
                    whyChooseItems: [
                      ...homepageDraft.whyChooseItems,
                      { metric: '100%', title: { en: '', my: '' }, description: { en: '', my: '' } },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Pillar
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Section title (EN)"
                value={homepageDraft.whyChooseTitle.en}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    whyChooseTitle: { ...homepageDraft.whyChooseTitle, en: e.target.value },
                  })
                }
                className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Section title (MY)"
                value={homepageDraft.whyChooseTitle.my}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    whyChooseTitle: { ...homepageDraft.whyChooseTitle, my: e.target.value },
                  })
                }
                className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Subtitle (EN)"
                value={homepageDraft.whyChooseSubtitle.en}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    whyChooseSubtitle: { ...homepageDraft.whyChooseSubtitle, en: e.target.value },
                  })
                }
                className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Subtitle (MY)"
                value={homepageDraft.whyChooseSubtitle.my}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    whyChooseSubtitle: { ...homepageDraft.whyChooseSubtitle, my: e.target.value },
                  })
                }
                className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-3">
              {homepageDraft.whyChooseItems.map((item, idx) => (
                <div key={idx} className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={item.metric}
                      onChange={(e) => {
                        const next = [...homepageDraft.whyChooseItems];
                        next[idx] = { ...next[idx], metric: e.target.value };
                        setHomepageDraft({ ...homepageDraft, whyChooseItems: next });
                      }}
                      placeholder="Metric (e.g., 100%)"
                      className="w-full sm:w-36 rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-mono font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setHomepageDraft({
                          ...homepageDraft,
                          whyChooseItems: homepageDraft.whyChooseItems.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-red-600 hover:bg-red-50 p-1 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={item.title.en}
                      onChange={(e) => {
                        const next = [...homepageDraft.whyChooseItems];
                        next[idx] = { ...next[idx], title: { ...next[idx].title, en: e.target.value } };
                        setHomepageDraft({ ...homepageDraft, whyChooseItems: next });
                      }}
                      placeholder="Title (EN)"
                      className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={item.title.my}
                      onChange={(e) => {
                        const next = [...homepageDraft.whyChooseItems];
                        next[idx] = { ...next[idx], title: { ...next[idx].title, my: e.target.value } };
                        setHomepageDraft({ ...homepageDraft, whyChooseItems: next });
                      }}
                      placeholder="Title (MY)"
                      className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={item.description.en}
                      onChange={(e) => {
                        const next = [...homepageDraft.whyChooseItems];
                        next[idx] = {
                          ...next[idx],
                          description: { ...next[idx].description, en: e.target.value },
                        };
                        setHomepageDraft({ ...homepageDraft, whyChooseItems: next });
                      }}
                      placeholder="Description (EN)"
                      className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={item.description.my}
                      onChange={(e) => {
                        const next = [...homepageDraft.whyChooseItems];
                        next[idx] = {
                          ...next[idx],
                          description: { ...next[idx].description, my: e.target.value },
                        };
                        setHomepageDraft({ ...homepageDraft, whyChooseItems: next });
                      }}
                      placeholder="Description (MY)"
                      className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Quote CTA Title (EN)
              </label>
              <input
                type="text"
                value={homepageDraft.ctaTitle.en}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    ctaTitle: { ...homepageDraft.ctaTitle, en: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Quote CTA Title (MY)
              </label>
              <input
                type="text"
                value={homepageDraft.ctaTitle.my}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    ctaTitle: { ...homepageDraft.ctaTitle, my: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Quote CTA Body (EN)
              </label>
              <textarea
                rows={2}
                value={homepageDraft.ctaBody.en}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    ctaBody: { ...homepageDraft.ctaBody, en: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                Quote CTA Body (MY)
              </label>
              <textarea
                rows={2}
                value={homepageDraft.ctaBody.my}
                onChange={(e) =>
                  setHomepageDraft({
                    ...homepageDraft,
                    ctaBody: { ...homepageDraft.ctaBody, my: e.target.value },
                  })
                }
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. BANNERS */}
      {tab === 'banners' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#102D50]">Hero Banner Slides</h2>
            <button
              type="button"
              onClick={() =>
                setBannerEd({
                  isNew: true,
                  data: {
                    id: `banner-${Date.now()}`,
                    kicker: { en: 'MYITKYINA SOLAR CENTER', my: 'မြစ်ကြီးနား ဆိုလာစင်တာ' },
                    headline: { en: '', my: '' },
                    subtitle: { en: '', my: '' },
                    ctaLabel: { en: 'Browse Products', my: 'ထုတ်ကုန်များကြည့်ရန်' },
                    ctaLink: '/products',
                    secondaryLabel: { en: 'Get a Quote', my: 'ဈေးနှုန်းတောင်းခံရန်' },
                    secondaryLink: '/quote',
                    image: ASSETS.heroResidential,
                    sortOrder: banners.length + 1,
                    published: true,
                  },
                })
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-[#2391FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#197DE2]"
            >
              <Plus className="w-4 h-4" /> Add Slide
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div key={b.id} className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden flex flex-col">
                <div className="aspect-[16/7] w-full">
                  <ResilientImage src={b.image} alt={b.headline.en} fit="cover" containerClassName="w-full h-full" />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      Slide #{b.sortOrder} · {b.published ? 'Published' : 'Hidden'}
                    </div>
                    <div className="font-semibold text-[#102D50] mt-0.5">{b.headline.en}</div>
                    <p className="text-xs text-[#475569] line-clamp-2 mt-1">{b.subtitle.en}</p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const { createdAt: _c, updatedAt: _u, ...rest } = b;
                        setBannerEd({ isNew: false, data: structuredClone(rest) });
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] px-2.5 py-1 text-xs font-medium text-[#102D50]"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    {confirmDelete === `banners:${b.id}` ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete('banners', b.id)}
                        className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(`banners:${b.id}`)}
                        className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SOLUTIONS */}
      {tab === 'solutions' && (
        <SimpleCmsList
          title="Solar Solutions"
          addLabel="Add Solution"
          onAdd={() =>
            setSolEd({
              isNew: true,
              data: {
                id: '',
                slug: '',
                title: { en: '', my: '' },
                summary: { en: '', my: '' },
                introduction: { en: '', my: '' },
                benefitsEn: [],
                benefitsMy: [],
                typicalConfig: { en: '', my: '' },
                recommendedProductIds: [],
                relatedServiceSlugs: [],
                image: ASSETS.heroResidential,
                sortOrder: solutions.length + 1,
                published: true,
              },
            })
          }
          rows={solutions.map((s) => ({
            id: s.id,
            title: s.title.en,
            sub: `${s.slug} · #${s.sortOrder}`,
            image: s.image,
            status: s.published ? 'Published' : 'Hidden',
            onEdit: () => {
              const { createdAt: _c, updatedAt: _u, ...rest } = s;
              setSolEd({ isNew: false, data: structuredClone(rest) });
            },
            onDelete: () => void handleDelete('solutions', s.id),
          }))}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          prefix="solutions"
        />
      )}

      {/* 4. SERVICES */}
      {tab === 'services' && (
        <SimpleCmsList
          title="Installation & Technical Services"
          addLabel="Add Service"
          onAdd={() =>
            setSrvEd({
              isNew: true,
              data: {
                id: '',
                slug: '',
                title: { en: '', my: '' },
                summary: { en: '', my: '' },
                description: { en: '', my: '' },
                highlightsEn: [],
                highlightsMy: [],
                image: ASSETS.serviceTeam,
                sortOrder: services.length + 1,
                published: true,
              },
            })
          }
          rows={services.map((s) => ({
            id: s.id,
            title: s.title.en,
            sub: `${s.slug} · #${s.sortOrder}`,
            image: s.image,
            status: s.published ? 'Published' : 'Hidden',
            onEdit: () => {
              const { createdAt: _c, updatedAt: _u, ...rest } = s;
              setSrvEd({ isNew: false, data: structuredClone(rest) });
            },
            onDelete: () => void handleDelete('services', s.id),
          }))}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          prefix="services"
        />
      )}

      {/* 5. PROJECTS */}
      {tab === 'projects' && (() => {
        const missingProjects = SEED_PROJECTS.filter((sp) => !projects.some((p) => p.id === sp.id));
        return (
          <div className="space-y-4">
            {missingProjects.length > 0 && (
              <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#1E3A8A]">
                  <span className="font-bold">
                    {missingProjects.length} new starter project{missingProjects.length === 1 ? '' : 's'} ready:
                  </span>{' '}
                  {missingProjects.map((p) => p.title.en).join(', ')}
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void runSave(async () => {
                      const added = await publishMissingStarterProjects(new Set(projects.map((p) => p.id)));
                      await onReload();
                      if (added === 0) return;
                    }, `Published ${missingProjects.length} starter project${missingProjects.length === 1 ? '' : 's'} to MySQL Database.`)
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-[#2391FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  Add Missing Project{missingProjects.length === 1 ? '' : 's'}
                </button>
              </div>
            )}
            <SimpleCmsList
              title="Completed Projects Portfolio"
              addLabel="Add Project"
              onAdd={() =>
                setPrjEd({
                  isNew: true,
                  data: {
                    id: '',
                    slug: '',
                    title: { en: '', my: '' },
                    location: { en: 'Myitkyina, Kachin State', my: 'မြစ်ကြီးနားမြို့၊ ကချင်ပြည်နယ်' },
                    capacity: '10 kW',
                    category: 'residential',
                    description: { en: '', my: '' },
                    metrics: { en: '', my: '' },
                    installationDate: new Date().toISOString().slice(0, 10),
                    coverImage: ASSETS.heroResidential,
                    gallery: [],
                    featured: false,
                    published: true,
                  },
                })
              }
              rows={projects.map((p) => ({
                id: p.id,
                title: p.title.en,
                sub: `${p.capacity} · ${p.category} · ${p.installationDate}`,
                image: p.coverImage,
                status: p.published ? (p.featured ? 'Featured' : 'Published') : 'Hidden',
                onEdit: () => {
                  const { createdAt: _c, updatedAt: _u, ...rest } = p;
                  setPrjEd({ isNew: false, data: structuredClone(rest) });
                },
                onDelete: () => void handleDelete('projects', p.id),
              }))}
              confirmDelete={confirmDelete}
              setConfirmDelete={setConfirmDelete}
              prefix="projects"
            />
          </div>
        );
      })()}

      {/* 6. NEWS & ARTICLES */}
      {tab === 'news' && (
        <SimpleCmsList
          title="News & Solar Articles"
          addLabel="Add Article"
          onAdd={() =>
            setArtEd({
              isNew: true,
              data: {
                id: '',
                slug: '',
                category: 'Solar Guide',
                title: { en: '', my: '' },
                excerpt: { en: '', my: '' },
                content: { en: '', my: '' },
                featuredImage: ASSETS.heroCommercial,
                publishedDate: new Date().toISOString().slice(0, 10),
                seoTitle: '',
                seoDescription: '',
                status: 'published',
                published: true,
              },
            })
          }
          rows={articles.map((a) => ({
            id: a.id,
            title: a.title.en,
            sub: `${a.category} · ${a.publishedDate}`,
            image: a.featuredImage,
            status: a.status === 'published' ? 'Published' : 'Draft',
            onEdit: () => {
              const { createdAt: _c, updatedAt: _u, ...rest } = a;
              setArtEd({ isNew: false, data: structuredClone(rest) });
            },
            onDelete: () => void handleDelete('articles', a.id),
          }))}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          prefix="articles"
        />
      )}

      {/* 7. FAQS */}
      {tab === 'faqs' && (
        <SimpleCmsList
          title="Frequently Asked Questions"
          addLabel="Add FAQ"
          onAdd={() =>
            setFaqEd({
              isNew: true,
              data: {
                id: `faq-${Date.now()}`,
                category: 'General',
                question: { en: '', my: '' },
                answer: { en: '', my: '' },
                sortOrder: faqs.length + 1,
                published: true,
              },
            })
          }
          rows={faqs.map((f) => ({
            id: f.id,
            title: f.question.en,
            sub: `${f.category} · #${f.sortOrder}`,
            status: f.published ? 'Published' : 'Hidden',
            onEdit: () => {
              const { createdAt: _c, updatedAt: _u, ...rest } = f;
              setFaqEd({ isNew: false, data: structuredClone(rest) });
            },
            onDelete: () => void handleDelete('faqs', f.id),
          }))}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          prefix="faqs"
        />
      )}

      {/* 8. TESTIMONIALS */}
      {tab === 'reviews' && (
        <SimpleCmsList
          title="Customer Testimonials"
          addLabel="Add Testimonial"
          onAdd={() =>
            setRevEd({
              isNew: true,
              data: {
                id: `review-${Date.now()}`,
                customerName: '',
                roleOrg: { en: 'Homeowner', my: 'အိမ်ပိုင်ရှင်' },
                location: { en: 'Myitkyina', my: 'မြစ်ကြီးနား' },
                systemInstalled: '10kW All In One',
                quote: { en: '', my: '' },
                rating: 5,
                sortOrder: reviews.length + 1,
                published: true,
              },
            })
          }
          rows={reviews.map((r) => ({
            id: r.id,
            title: `${r.customerName} (${r.rating}/5)`,
            sub: `${r.systemInstalled} · ${r.location.en}`,
            status: r.published ? 'Published' : 'Hidden',
            onEdit: () => {
              const { createdAt: _c, updatedAt: _u, ...rest } = r;
              setRevEd({ isNew: false, data: structuredClone(rest) });
            },
            onDelete: () => void handleDelete('reviews', r.id),
          }))}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          prefix="reviews"
        />
      )}

      {/* 9. DOWNLOADS */}
      {tab === 'downloads' && (
        <SimpleCmsList
          title="Download Center (PDF Datasheets & Manuals)"
          addLabel="Add Document"
          onAdd={() =>
            setDlEd({
              isNew: true,
              data: {
                id: `dl-${Date.now()}`,
                title: { en: '', my: '' },
                description: { en: '', my: '' },
                resourceType: 'datasheet',
                fileUrl: '',
                fileName: 'datasheet.pdf',
                fileSizeLabel: '',
                productId: '',
                productName: '',
                published: true,
              },
            })
          }
          rows={downloads.map((d) => ({
            id: d.id,
            title: d.title.en,
            sub: `${d.resourceType.toUpperCase()} · ${d.fileName}${d.fileSizeLabel ? ` · ${d.fileSizeLabel}` : ''}`,
            status: d.published ? 'Published' : 'Hidden',
            onEdit: () => {
              const { createdAt: _c, updatedAt: _u, ...rest } = d;
              setDlEd({ isNew: false, data: structuredClone(rest) });
            },
            onDelete: () => void handleDelete('downloads', d.id),
          }))}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          prefix="downloads"
        />
      )}

      {/* MODALS */}
      {bannerEd && (
        <EditorModal
          title={bannerEd.isNew ? 'Add Hero Slide' : 'Edit Hero Slide'}
          saving={saving}
          onClose={() => setBannerEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!bannerEd.data.headline.en.trim()) throw new Error('English headline is required.');
              await saveBanner(bannerEd.data, bannerEd.isNew);
              await onReload();
              setBannerEd(null);
            }, 'Banner saved.')
          }
        >
          <BiInput label="Kicker" val={bannerEd.data.kicker} onChange={(kicker) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, kicker } })} />
          <BiInput label="Headline *" val={bannerEd.data.headline} onChange={(headline) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, headline } })} />
          <BiTextarea label="Subtitle" val={bannerEd.data.subtitle} onChange={(subtitle) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, subtitle } })} />
          <BiInput label="Primary CTA Label" val={bannerEd.data.ctaLabel} onChange={(ctaLabel) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, ctaLabel } })} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" value={bannerEd.data.ctaLink} onChange={(e) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, ctaLink: e.target.value } })} placeholder="Primary Link (/products)" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
            <input type="text" value={bannerEd.data.secondaryLink} onChange={(e) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, secondaryLink: e.target.value } })} placeholder="Secondary Link (/quote)" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
            <input type="number" value={bannerEd.data.sortOrder} onChange={(e) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, sortOrder: Number(e.target.value) || 1 } })} placeholder="Order" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono tabular-nums" />
          </div>
          <BiInput label="Secondary CTA Label" val={bannerEd.data.secondaryLabel} onChange={(secondaryLabel) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, secondaryLabel } })} />
          <SingleMediaField label="Slide Background Image" value={bannerEd.data.image} onChange={(image) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, image } })} folder="banners" fit="cover" />
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
            <input type="checkbox" checked={bannerEd.data.published} onChange={(e) => setBannerEd({ ...bannerEd, data: { ...bannerEd.data, published: e.target.checked } })} />
            Published
          </label>
        </EditorModal>
      )}

      {solEd && (
        <EditorModal
          title={solEd.isNew ? 'Add Solar Solution' : `Edit Solution: ${solEd.data.title.en}`}
          saving={saving}
          onClose={() => setSolEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!solEd.data.title.en.trim()) throw new Error('English title is required.');
              const slug = slugify(solEd.data.slug || solEd.data.title.en, 80);
              await saveSolution({ ...solEd.data, id: solEd.isNew ? slug : solEd.data.id, slug }, solEd.isNew);
              await onReload();
              setSolEd(null);
            }, 'Solar solution saved.')
          }
        >
          <BiInput
            label="Title *"
            val={solEd.data.title}
            onChange={(title) =>
              setSolEd({
                ...solEd,
                data: { ...solEd.data, title, slug: solEd.isNew ? slugify(title.en, 80) : solEd.data.slug },
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" value={solEd.data.slug} onChange={(e) => setSolEd({ ...solEd, data: { ...solEd.data, slug: e.target.value } })} placeholder="slug" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
            <input type="number" value={solEd.data.sortOrder} onChange={(e) => setSolEd({ ...solEd, data: { ...solEd.data, sortOrder: Number(e.target.value) || 1 } })} placeholder="Sort order" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono tabular-nums" />
          </div>
          <BiTextarea label="Summary" rows={2} val={solEd.data.summary} onChange={(summary) => setSolEd({ ...solEd, data: { ...solEd.data, summary } })} />
          <BiTextarea label="Introduction" rows={4} val={solEd.data.introduction} onChange={(introduction) => setSolEd({ ...solEd, data: { ...solEd.data, introduction } })} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">Benefits (EN — one per line)</label>
              <textarea rows={4} value={solEd.data.benefitsEn.join('\n')} onChange={(e) => setSolEd({ ...solEd, data: { ...solEd.data, benefitsEn: e.target.value.split('\n') } })} className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">Benefits (MY — one per line)</label>
              <textarea rows={4} value={solEd.data.benefitsMy.join('\n')} onChange={(e) => setSolEd({ ...solEd, data: { ...solEd.data, benefitsMy: e.target.value.split('\n') } })} className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            </div>
          </div>
          <BiTextarea label="Typical Configuration" rows={3} val={solEd.data.typicalConfig} onChange={(typicalConfig) => setSolEd({ ...solEd, data: { ...solEd.data, typicalConfig } })} />
          {products.length > 0 && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-2">
                Recommended Products (up to 8)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto rounded border border-[#E2E8F0] p-2.5">
                {products.map((p) => {
                  const checked = solEd.data.recommendedProductIds.includes(p.id);
                  return (
                    <label key={p.id} className="inline-flex items-center gap-2 text-xs text-[#102D50] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...solEd.data.recommendedProductIds, p.id].slice(0, 8)
                            : solEd.data.recommendedProductIds.filter((id) => id !== p.id);
                          setSolEd({ ...solEd, data: { ...solEd.data, recommendedProductIds: next } });
                        }}
                      />
                      <span className="truncate">{p.name.en}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <SingleMediaField label="Solution Image" value={solEd.data.image} onChange={(image) => setSolEd({ ...solEd, data: { ...solEd.data, image } })} folder="services" fit="cover" />
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
            <input type="checkbox" checked={solEd.data.published} onChange={(e) => setSolEd({ ...solEd, data: { ...solEd.data, published: e.target.checked } })} />
            Published
          </label>
        </EditorModal>
      )}

      {srvEd && (
        <EditorModal
          title={srvEd.isNew ? 'Add Service' : `Edit Service: ${srvEd.data.title.en}`}
          saving={saving}
          onClose={() => setSrvEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!srvEd.data.title.en.trim()) throw new Error('English title is required.');
              const slug = slugify(srvEd.data.slug || srvEd.data.title.en, 80);
              await saveService({ ...srvEd.data, id: srvEd.isNew ? slug : srvEd.data.id, slug }, srvEd.isNew);
              await onReload();
              setSrvEd(null);
            }, 'Service saved.')
          }
        >
          <BiInput
            label="Service Title *"
            val={srvEd.data.title}
            onChange={(title) =>
              setSrvEd({
                ...srvEd,
                data: { ...srvEd.data, title, slug: srvEd.isNew ? slugify(title.en, 80) : srvEd.data.slug },
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" value={srvEd.data.slug} onChange={(e) => setSrvEd({ ...srvEd, data: { ...srvEd.data, slug: e.target.value } })} placeholder="slug" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
            <input type="number" value={srvEd.data.sortOrder} onChange={(e) => setSrvEd({ ...srvEd, data: { ...srvEd.data, sortOrder: Number(e.target.value) || 1 } })} placeholder="Sort order" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono tabular-nums" />
          </div>
          <BiTextarea label="Summary" rows={2} val={srvEd.data.summary} onChange={(summary) => setSrvEd({ ...srvEd, data: { ...srvEd.data, summary } })} />
          <BiTextarea label="Full Description" rows={4} val={srvEd.data.description} onChange={(description) => setSrvEd({ ...srvEd, data: { ...srvEd.data, description } })} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">Highlights (EN — one per line)</label>
              <textarea rows={4} value={srvEd.data.highlightsEn.join('\n')} onChange={(e) => setSrvEd({ ...srvEd, data: { ...srvEd.data, highlightsEn: e.target.value.split('\n') } })} className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">Highlights (MY — one per line)</label>
              <textarea rows={4} value={srvEd.data.highlightsMy.join('\n')} onChange={(e) => setSrvEd({ ...srvEd, data: { ...srvEd.data, highlightsMy: e.target.value.split('\n') } })} className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            </div>
          </div>
          <SingleMediaField label="Service Image" value={srvEd.data.image} onChange={(image) => setSrvEd({ ...srvEd, data: { ...srvEd.data, image } })} folder="services" fit="cover" />
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
            <input type="checkbox" checked={srvEd.data.published} onChange={(e) => setSrvEd({ ...srvEd, data: { ...srvEd.data, published: e.target.checked } })} />
            Published
          </label>
        </EditorModal>
      )}

      {prjEd && (
        <EditorModal
          title={prjEd.isNew ? 'Add Completed Project' : `Edit Project: ${prjEd.data.title.en}`}
          saving={saving}
          onClose={() => setPrjEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!prjEd.data.title.en.trim()) throw new Error('English project title is required.');
              const slug = slugify(prjEd.data.slug || prjEd.data.title.en, 120);
              await saveProject({ ...prjEd.data, id: prjEd.isNew ? slug : prjEd.data.id, slug }, prjEd.isNew);
              await onReload();
              setPrjEd(null);
            }, 'Project saved.')
          }
        >
          <BiInput
            label="Project Title *"
            val={prjEd.data.title}
            onChange={(title) =>
              setPrjEd({
                ...prjEd,
                data: { ...prjEd.data, title, slug: prjEd.isNew ? slugify(title.en, 120) : prjEd.data.slug },
              })
            }
          />
          <BiInput label="Location" val={prjEd.data.location} onChange={(location) => setPrjEd({ ...prjEd, data: { ...prjEd.data, location } })} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" value={prjEd.data.capacity} onChange={(e) => setPrjEd({ ...prjEd, data: { ...prjEd.data, capacity: e.target.value } })} placeholder="Capacity (e.g., 15 kW / 30 kWh)" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            <select value={prjEd.data.category} onChange={(e) => setPrjEd({ ...prjEd, data: { ...prjEd.data, category: e.target.value as ProjectCategory } })} className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs capitalize">
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c.replace('_', ' ')}</option>
              ))}
            </select>
            <input type="date" value={prjEd.data.installationDate} onChange={(e) => setPrjEd({ ...prjEd, data: { ...prjEd.data, installationDate: e.target.value } })} className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
          </div>
          <BiInput label="Key Metrics" val={prjEd.data.metrics} onChange={(metrics) => setPrjEd({ ...prjEd, data: { ...prjEd.data, metrics } })} />
          <BiTextarea label="Description" rows={4} val={prjEd.data.description} onChange={(description) => setPrjEd({ ...prjEd, data: { ...prjEd.data, description } })} />
          <SingleMediaField label="Cover Photo" value={prjEd.data.coverImage} onChange={(coverImage) => setPrjEd({ ...prjEd, data: { ...prjEd.data, coverImage } })} folder="projects" fit="cover" />
          <MultiMediaField label="Project Gallery" values={prjEd.data.gallery} onChange={(gallery) => setPrjEd({ ...prjEd, data: { ...prjEd.data, gallery } })} folder="projects" fit="cover" maxImages={10} />
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 text-sm font-medium text-[#102D50]">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={prjEd.data.published} onChange={(e) => setPrjEd({ ...prjEd, data: { ...prjEd.data, published: e.target.checked } })} />
              Published
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={prjEd.data.featured} onChange={(e) => setPrjEd({ ...prjEd, data: { ...prjEd.data, featured: e.target.checked } })} />
              Featured on Homepage
            </label>
          </div>
        </EditorModal>
      )}

      {artEd && (
        <EditorModal
          title={artEd.isNew ? 'New Article' : `Edit Article: ${artEd.data.title.en}`}
          saving={saving}
          onClose={() => setArtEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!artEd.data.title.en.trim()) throw new Error('English article title is required.');
              const slug = slugify(artEd.data.slug || artEd.data.title.en, 140);
              await saveArticle({ ...artEd.data, id: artEd.isNew ? slug : artEd.data.id, slug }, artEd.isNew);
              await onReload();
              setArtEd(null);
            }, 'Article saved.')
          }
        >
          <BiInput
            label="Article Title *"
            val={artEd.data.title}
            onChange={(title) =>
              setArtEd({
                ...artEd,
                data: { ...artEd.data, title, slug: artEd.isNew ? slugify(title.en, 140) : artEd.data.slug },
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <input type="text" value={artEd.data.slug} onChange={(e) => setArtEd({ ...artEd, data: { ...artEd.data, slug: e.target.value } })} placeholder="slug" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
            <input type="text" value={artEd.data.category} onChange={(e) => setArtEd({ ...artEd, data: { ...artEd.data, category: e.target.value } })} placeholder="Category" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            <input type="date" value={artEd.data.publishedDate} onChange={(e) => setArtEd({ ...artEd, data: { ...artEd.data, publishedDate: e.target.value } })} className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono" />
            <select
              value={artEd.data.status}
              onChange={(e) => {
                const status = e.target.value === 'published' ? 'published' : 'draft';
                setArtEd({ ...artEd, data: { ...artEd.data, status, published: status === 'published' } });
              }}
              className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <BiTextarea label="Excerpt" rows={2} val={artEd.data.excerpt} onChange={(excerpt) => setArtEd({ ...artEd, data: { ...artEd.data, excerpt } })} />
          <BiTextarea label="Article Content (blank lines separate paragraphs)" rows={6} val={artEd.data.content} onChange={(content) => setArtEd({ ...artEd, data: { ...artEd.data, content } })} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input type="text" value={artEd.data.seoTitle} onChange={(e) => setArtEd({ ...artEd, data: { ...artEd.data, seoTitle: e.target.value } })} placeholder="SEO Title (optional)" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
            <input type="text" value={artEd.data.seoDescription} onChange={(e) => setArtEd({ ...artEd, data: { ...artEd.data, seoDescription: e.target.value } })} placeholder="SEO Meta Description (optional)" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs" />
          </div>
          <SingleMediaField label="Featured Image" value={artEd.data.featuredImage} onChange={(featuredImage) => setArtEd({ ...artEd, data: { ...artEd.data, featuredImage } })} folder="articles" fit="cover" />
        </EditorModal>
      )}

      {faqEd && (
        <EditorModal
          title={faqEd.isNew ? 'Add FAQ' : 'Edit FAQ'}
          saving={saving}
          onClose={() => setFaqEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!faqEd.data.question.en.trim()) throw new Error('English question is required.');
              await saveFaq(faqEd.data, faqEd.isNew);
              await onReload();
              setFaqEd(null);
            }, 'FAQ saved.')
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" value={faqEd.data.category} onChange={(e) => setFaqEd({ ...faqEd, data: { ...faqEd.data, category: e.target.value } })} placeholder="Category (e.g., Pricing, Warranty)" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm" />
            <input type="number" value={faqEd.data.sortOrder} onChange={(e) => setFaqEd({ ...faqEd, data: { ...faqEd.data, sortOrder: Number(e.target.value) || 1 } })} placeholder="Sort order" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums" />
          </div>
          <BiInput label="Question *" val={faqEd.data.question} onChange={(question) => setFaqEd({ ...faqEd, data: { ...faqEd.data, question } })} />
          <BiTextarea label="Answer" rows={4} val={faqEd.data.answer} onChange={(answer) => setFaqEd({ ...faqEd, data: { ...faqEd.data, answer } })} />
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
            <input type="checkbox" checked={faqEd.data.published} onChange={(e) => setFaqEd({ ...faqEd, data: { ...faqEd.data, published: e.target.checked } })} />
            Published
          </label>
        </EditorModal>
      )}

      {revEd && (
        <EditorModal
          title={revEd.isNew ? 'Add Testimonial' : 'Edit Testimonial'}
          saving={saving}
          onClose={() => setRevEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!revEd.data.customerName.trim()) throw new Error('Customer name is required.');
              await saveReview(revEd.data, revEd.isNew);
              await onReload();
              setRevEd(null);
            }, 'Testimonial saved.')
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" value={revEd.data.customerName} onChange={(e) => setRevEd({ ...revEd, data: { ...revEd.data, customerName: e.target.value } })} placeholder="Customer Name *" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm" />
            <input type="text" value={revEd.data.systemInstalled} onChange={(e) => setRevEd({ ...revEd, data: { ...revEd.data, systemInstalled: e.target.value } })} placeholder="System Installed" className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm" />
            <select value={revEd.data.rating} onChange={(e) => setRevEd({ ...revEd, data: { ...revEd.data, rating: Number(e.target.value) || 5 } })} className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
          </div>
          <BiInput label="Role / Business" val={revEd.data.roleOrg} onChange={(roleOrg) => setRevEd({ ...revEd, data: { ...revEd.data, roleOrg } })} />
          <BiInput label="Location" val={revEd.data.location} onChange={(location) => setRevEd({ ...revEd, data: { ...revEd.data, location } })} />
          <BiTextarea label="Customer Quote" rows={3} val={revEd.data.quote} onChange={(quote) => setRevEd({ ...revEd, data: { ...revEd.data, quote } })} />
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
            <input type="checkbox" checked={revEd.data.published} onChange={(e) => setRevEd({ ...revEd, data: { ...revEd.data, published: e.target.checked } })} />
            Published
          </label>
        </EditorModal>
      )}

      {dlEd && (
        <EditorModal
          title={dlEd.isNew ? 'Add Download Document' : 'Edit Document'}
          saving={saving}
          onClose={() => setDlEd(null)}
          onSave={() =>
            void runSave(async () => {
              if (!dlEd.data.title.en.trim()) throw new Error('English document title is required.');
              await saveDownload(dlEd.data, dlEd.isNew);
              await onReload();
              setDlEd(null);
            }, 'Download document saved.')
          }
        >
          <BiInput label="Document Title *" val={dlEd.data.title} onChange={(title) => setDlEd({ ...dlEd, data: { ...dlEd.data, title } })} />
          <BiTextarea label="Description" rows={2} val={dlEd.data.description} onChange={(description) => setDlEd({ ...dlEd, data: { ...dlEd.data, description } })} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={dlEd.data.resourceType} onChange={(e) => setDlEd({ ...dlEd, data: { ...dlEd.data, resourceType: e.target.value as DownloadResourceType } })} className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm capitalize">
              {DOWNLOAD_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              value={dlEd.data.productId}
              onChange={(e) => {
                const picked = products.find((p) => p.id === e.target.value);
                setDlEd({
                  ...dlEd,
                  data: {
                    ...dlEd.data,
                    productId: picked ? picked.id : '',
                    productName: picked ? picked.name.en : '',
                  },
                });
              }}
              className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
            >
              <option value="">General (No specific product)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name.en}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
              PDF File (application/pdf · max 15 MB)
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <FileText className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dlEd.data.fileUrl}
                  onChange={(e) => setDlEd({ ...dlEd, data: { ...dlEd.data, fileUrl: e.target.value } })}
                  placeholder="https://... (leave empty for printable summary sheet)"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <input
                ref={pdfRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadDownloadPdf(f);
                }}
              />
              <button
                type="button"
                disabled={uploadingPdf}
                onClick={() => pdfRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#102D50]"
              >
                {uploadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                Upload PDF
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" value={dlEd.data.fileName} onChange={(e) => setDlEd({ ...dlEd, data: { ...dlEd.data, fileName: e.target.value } })} placeholder="File name" className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-mono" />
              <input type="text" value={dlEd.data.fileSizeLabel} onChange={(e) => setDlEd({ ...dlEd, data: { ...dlEd.data, fileSizeLabel: e.target.value } })} placeholder="Size label (e.g., 2.4 MB)" className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-mono" />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
            <input type="checkbox" checked={dlEd.data.published} onChange={(e) => setDlEd({ ...dlEd, data: { ...dlEd.data, published: e.target.checked } })} />
            Published
          </label>
        </EditorModal>
      )}
    </div>
  );
}

function SimpleCmsList({
  title,
  addLabel,
  onAdd,
  rows,
  confirmDelete,
  setConfirmDelete,
  prefix,
}: {
  title: string;
  addLabel: string;
  onAdd: () => void;
  rows: { id: string; title: string; sub: string; image?: string; status: string; onEdit: () => void; onDelete: () => void }[];
  confirmDelete: string | null;
  setConfirmDelete: (v: string | null) => void;
  prefix: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#102D50]">{title}</h2>
        <button
          type="button"
          onClick={onAdd}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-[#2391FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#197DE2]"
        >
          <Plus className="w-4 h-4" />
          {addLabel}
        </button>
      </div>
      <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">No entries yet.</div>
        ) : (
          rows.map((r) => {
            const key = `${prefix}:${r.id}`;
            return (
              <div key={r.id} className="flex items-center justify-between gap-2.5 sm:gap-4 px-3 sm:px-4 py-3 hover:bg-[#F8FAFC]">
                <div className="flex items-center gap-3 min-w-0">
                  {r.image !== undefined && (
                    <div className="w-14 h-10 rounded border border-[#E2E8F0] overflow-hidden shrink-0">
                      <ResilientImage src={r.image} alt={r.title} fit="cover" containerClassName="w-full h-full" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-[#102D50] truncate">{r.title}</div>
                    <div className="text-xs text-[#64748B] truncate">{r.sub}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`hidden sm:inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                      r.status === 'Draft' || r.status === 'Hidden'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {r.status}
                  </span>
                  <button
                    type="button"
                    onClick={r.onEdit}
                    className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                    aria-label={`Edit ${r.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {confirmDelete === key ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={r.onDelete}
                        className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(null)}
                        className="rounded border border-[#CBD5E1] px-2 py-1 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(key)}
                      className="p-1.5 rounded text-red-600 hover:bg-red-50"
                      aria-label={`Delete ${r.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function EditorModal({
  title,
  saving,
  onClose,
  onSave,
  children,
}: {
  title: string;
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#0B203A]/50 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-3xl max-h-[92vh] rounded-lg bg-white border border-[#E2E8F0] shadow-xl flex flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 shrink-0">
            <X className="w-5 h-5 text-[#64748B]" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">{children}</div>
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFC]">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#102D50]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function BiInput({
  label,
  val,
  onChange,
}: {
  label: string;
  val: { en: string; my: string };
  onChange: (next: { en: string; my: string }) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
          {label} (EN)
        </label>
        <input
          type="text"
          value={val.en}
          onChange={(e) => onChange({ ...val, en: e.target.value })}
          className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
          {label} (MY)
        </label>
        <input
          type="text"
          value={val.my}
          onChange={(e) => onChange({ ...val, my: e.target.value })}
          className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
        />
      </div>
    </div>
  );
}

function BiTextarea({
  label,
  val,
  onChange,
  rows = 3,
}: {
  label: string;
  val: { en: string; my: string };
  onChange: (next: { en: string; my: string }) => void;
  rows?: number;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
          {label} (EN)
        </label>
        <textarea
          rows={rows}
          value={val.en}
          onChange={(e) => onChange({ ...val, en: e.target.value })}
          className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
          {label} (MY)
        </label>
        <textarea
          rows={rows}
          value={val.my}
          onChange={(e) => onChange({ ...val, my: e.target.value })}
          className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
        />
      </div>
    </div>
  );
}
