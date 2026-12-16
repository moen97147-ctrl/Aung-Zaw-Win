import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Briefcase,
  Database,
  ExternalLink,
  FileEdit,
  Globe,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  Package,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { BrandLogo } from '../../components/BrandLogo';
import { SeoHead } from '../../components/SeoHead';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminProductsModule } from './AdminProductsModule';
import { AdminInquiriesModule } from './AdminInquiriesModule';
import { AdminCareersModule } from './AdminCareersModule';
import { AdminPopupsModule } from './AdminPopupsModule';
import { AdminVisitorsModule } from './AdminVisitorsModule';
import { AdminCmsModule } from './AdminCmsModule';
import { AdminSettingsModule } from './AdminSettingsModule';
import { AdminMessengerWorkspace } from './messenger/AdminMessengerWorkspace';
import {
  fetchAdminBootstrap,
  getPopupCampaignScheduleState,
  publishMissingStarterJobPositions,
  publishMissingStarterProducts,
  publishMissingStarterProjects,
  seedStarterDataToServer,
} from '../../services/api';
import { SEED_JOB_POSITIONS, SEED_PRODUCTS, SEED_PROJECTS } from '../../data/seedData';
import { ResilientImage } from '../../components/ResilientImage';
import type {
  Article,
  BannerSlide,
  Category,
  DownloadItem,
  FaqItem,
  Inquiry,
  JobApplication,
  JobPosition,
  PopupCampaign,
  Product,
  Project,
  ReviewItem,
  ServiceItem,
  SolutionItem,
} from '../../types/models';
import { formatTimestamp } from '../../lib/format';

type NavSection =
  | 'overview'
  | 'messenger'
  | 'visitors'
  | 'products'
  | 'inquiries'
  | 'careers'
  | 'popups'
  | 'cms'
  | 'settings';

export function AdminDashboardPage() {
  const {
    user,
    authReady,
    isAdmin,
    logout,
    lang,
    toggleLang,
    siteSettings,
    refreshSiteSettings,
    refreshNavData,
  } = useApp();

  const [section, setSection] = useState<NavSection>(() =>
    typeof window !== 'undefined' && window.location.pathname.includes('/admin/messenger')
      ? 'messenger'
      : 'overview'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [syncingMissing, setSyncingMissing] = useState(false);
  const [confirmSeed, setConfirmSeed] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [solutions, setSolutions] = useState<SolutionItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [jobPositions, setJobPositions] = useState<JobPosition[]>([]);
  const [jobApplications, setJobApplications] = useState<JobApplication[]>([]);
  const [popupCampaigns, setPopupCampaigns] = useState<PopupCampaign[]>([]);
  const [todayVisitorViews, setTodayVisitorViews] = useState(0);
  const [messengerUnreadCount, setMessengerUnreadCount] = useState(0);

  const loadAll = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const data = await fetchAdminBootstrap();
      setProducts(data.products);
      setCategories(data.categories);
      setInquiries(data.inquiries);
      setBanners(data.banners);
      setSolutions(data.solutions);
      setServices(data.services);
      setProjects(data.projects);
      setArticles(data.articles);
      setFaqs(data.faqs);
      setReviews(data.reviews);
      setDownloads(data.downloads);
      setJobPositions(data.jobPositions);
      setJobApplications(data.jobApplications);
      setPopupCampaigns(data.popupCampaigns);
      setTodayVisitorViews(data.todayVisitorViews ?? 0);
      setMessengerUnreadCount(data.messengerUnreadCount ?? 0);
      setNotice((prev) => (prev?.type === 'err' ? null : prev));
      await refreshNavData();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load admin records from MySQL database.',
      });
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, refreshNavData]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAll();
    }
  }, [authReady, user, isAdmin, loadAll]);

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    setNotice(null);
    try {
      const count = await seedStarterDataToServer();
      setConfirmSeed(false);
      await Promise.all([loadAll(), refreshSiteSettings()]);
      setNotice({
        type: 'ok',
        text: `Published ${count} starter records to MySQL Database (categories, products, banners, solutions, services, projects, articles, FAQs, testimonials, downloads, and settings).`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Starter dataset publish failed.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const retiredStarterProductIds = new Set([
    '585w-ntype-bifacial-panel',
    'xt-battery-51v-200ah',
    'xt-battery-51v-600ah',
  ]);
  const retiredStarterProducts = products.filter((p) => retiredStarterProductIds.has(p.id));
  const missingStarterProducts = SEED_PRODUCTS.filter(
    (sp) => !products.some((p) => p.id === sp.id)
  );
  const missingStarterProjects = SEED_PROJECTS.filter(
    (sp) => !projects.some((p) => p.id === sp.id)
  );
  const missingStarterJobs = SEED_JOB_POSITIONS.filter(
    (sj) => !jobPositions.some((j) => j.id === sj.id)
  );
  const missingTotalCount =
    missingStarterProducts.length +
    retiredStarterProducts.length +
    missingStarterProjects.length +
    missingStarterJobs.length;

  const handlePublishMissing = async () => {
    if (!user || missingTotalCount === 0) return;
    setSyncingMissing(true);
    setNotice(null);
    try {
      const existingProductIds = new Set(products.map((p) => p.id));
      const existingProjectIds = new Set(projects.map((p) => p.id));
      const existingJobIds = new Set(jobPositions.map((j) => j.id));
      const [addedProducts, addedProjects, addedJobs] = await Promise.all([
        missingStarterProducts.length > 0 || retiredStarterProducts.length > 0
          ? publishMissingStarterProducts(existingProductIds)
          : Promise.resolve(0),
        missingStarterProjects.length > 0 ? publishMissingStarterProjects(existingProjectIds) : Promise.resolve(0),
        missingStarterJobs.length > 0 ? publishMissingStarterJobPositions(existingJobIds) : Promise.resolve(0),
      ]);
      const added = addedProducts + addedProjects + addedJobs;
      await Promise.all([loadAll(), refreshSiteSettings()]);
      setNotice({
        type: 'ok',
        text:
          added > 0
            ? `Synced ${addedProducts} catalog update(s), ${addedProjects} project(s), and ${addedJobs} job position(s) to MySQL Database without overwriting your existing prices or custom items.`
            : 'All starter items are already published in MySQL Database.',
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to publish new starter items.',
      });
    } finally {
      setSyncingMissing(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2391FF]" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <AdminLoginPage />;
  }

  const publishedProducts = products.filter((p) => p.published).length;
  const newInquiries = inquiries.filter((i) => i.status === 'new').length;
  const pendingInquiries = inquiries.filter((i) =>
    ['new', 'contacted', 'quoted'].includes(i.status)
  ).length;
  const newApplications = jobApplications.filter((a) => a.status === 'new').length;
  const activePopupsCount = popupCampaigns.filter(
    (c) => getPopupCampaignScheduleState(c) === 'active'
  ).length;

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'messenger', label: 'Messenger AI Agent', icon: Bot, badge: messengerUnreadCount || undefined },
    { id: 'visitors', label: 'Visitor Analytics', icon: BarChart3, badge: todayVisitorViews || undefined },
    { id: 'products', label: 'Products & Categories', icon: Package, badge: products.length },
    { id: 'inquiries', label: 'Inquiries & Quotes', icon: MessageSquareText, badge: newInquiries || undefined },
    { id: 'careers', label: 'Careers & Hiring', icon: Briefcase, badge: newApplications || undefined },
    { id: 'popups', label: 'Popup Ads', icon: Megaphone, badge: activePopupsCount || undefined },
    { id: 'cms', label: 'Website Content (CMS)', icon: FileEdit },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex">
      <SeoHead title="Admin Dashboard – XING TAI Solar Service Center" description="Single-administrator CMS." />

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#102D50] text-white">
        <div className="px-5 py-5 border-b border-white/10">
          <BrandLogo logoUrl={siteSettings.logoUrl} variant="dark" compact />
          <div className="mt-2 text-[11px] text-white/60 truncate font-mono">{user.email}</div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                  active ? 'bg-[#2391FF] text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-white/10 text-white/90'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/10 space-y-1">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="w-4 h-4" />
            View Public Site
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium text-white/80 hover:bg-red-500/20 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[85vw] bg-[#102D50] text-white flex flex-col shadow-xl">
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
              <BrandLogo logoUrl={siteSettings.logoUrl} variant="dark" compact />
              <button type="button" onClick={() => setMobileNavOpen(false)} className="p-1.5 rounded hover:bg-white/10" aria-label="Close menu">
                <X className="w-5 h-5 text-white/80" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-[#2391FF] text-white' : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono tabular-nums text-xs">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10 space-y-1">
              <Link to="/" className="flex items-center gap-2 px-3 py-2 text-xs text-white/80">
                <ExternalLink className="w-4 h-4" /> View Public Site
              </Link>
              <button type="button" onClick={() => void logout()} className="flex items-center gap-2 px-3 py-2 text-xs text-white/80">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 sm:h-16 bg-white border-b border-[#E2E8F0] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-md border border-[#E2E8F0] text-[#102D50] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">
              {navItems.find((n) => n.id === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              aria-label="Refresh admin data"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA] disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold text-[#102D50] hover:bg-[#F5F7FA] whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
              {lang === 'en' ? 'EN / မြန်မာ' : 'မြန်မာ / EN'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {notice && (
            <div
              className={`flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
                notice.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'Messenger Handovers', value: messengerUnreadCount, accent: messengerUnreadCount > 0, target: 'messenger' as NavSection },
                  { label: 'Today Visitors', value: todayVisitorViews, accent: todayVisitorViews > 0, target: 'visitors' as NavSection },
                  { label: 'Total Products', value: products.length, accent: false, target: 'products' as NavSection },
                  { label: 'Published', value: publishedProducts, accent: false, target: 'products' as NavSection },
                  { label: 'New Inquiries', value: newInquiries, accent: newInquiries > 0, target: 'inquiries' as NavSection },
                  { label: 'Active Quotes', value: pendingInquiries, accent: false, target: 'inquiries' as NavSection },
                  { label: 'Job Applications', value: jobApplications.length, accent: newApplications > 0, target: 'careers' as NavSection },
                  { label: 'Active Popups', value: activePopupsCount, accent: false, target: 'popups' as NavSection },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={() => setSection(kpi.target)}
                    className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col justify-between text-left hover:border-[#2391FF] transition"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      {kpi.label}
                    </span>
                    <span
                      className={`mt-2 font-mono tabular-nums text-2xl font-bold ${
                        kpi.accent ? 'text-[#2391FF]' : 'text-[#102D50]'
                      }`}
                    >
                      {kpi.value}
                    </span>
                  </button>
                ))}
              </div>

              {/* Non-destructive One-Click New Product / Project Sync */}
              {(products.length > 0 || projects.length > 0) && missingTotalCount > 0 && (
                <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-md border border-[#BFDBFE] bg-white overflow-hidden shrink-0">
                      <ResilientImage
                        src={
                          missingStarterProducts[0]?.images[0] ||
                          missingStarterProjects[0]?.coverImage ||
                          retiredStarterProducts[0]?.images[0]
                        }
                        alt={
                          missingStarterProducts[0]?.name.en ||
                          missingStarterProjects[0]?.title.en ||
                          retiredStarterProducts[0]?.name.en ||
                          'Starter Update'
                        }
                        fit="contain"
                        containerClassName="w-full h-full"
                      />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-bold text-[#102D50]">
                        {missingTotalCount} Catalog Update{missingTotalCount === 1 ? '' : 's'} Ready to Sync
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed break-words">
                        {[
                          ...missingStarterProducts.map((p) => p.name.en),
                          ...retiredStarterProducts.map((p) => `Retire ${p.name.en}`),
                          ...missingStarterProjects.map((p) => p.title.en),
                          ...missingStarterJobs.map((j) => `${j.title.en} (Job)`),
                        ].join(', ')}{' '}
                        — syncs starter updates into MySQL Database without overwriting your existing prices or custom items.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={syncingMissing}
                    onClick={() => void handlePublishMissing()}
                    className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
                  >
                    {syncingMissing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Package className="w-4 h-4" />}
                    Add Missing Item{missingTotalCount === 1 ? '' : 's'}
                  </button>
                </div>
              )}

              {/* Explicit One-Click Starter Dataset Seeder */}
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-[#102D50]">
                    <Database className="w-4 h-4 text-[#2391FF] shrink-0" />
                    Starter Catalog &amp; Bilingual Content Pack
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Populate MySQL Database with the 8 solar categories, {SEED_PRODUCTS.length} authentic XING TAI products (public MMK
                    prices and uploaded product photos), 3 hero slides, 6 solar solutions, 7 services, {SEED_PROJECTS.length} projects, 3
                    articles, 6 FAQs, 3 testimonials, 5 datasheet guides, and official Myitkyina contact settings. Safe
                    to run once or restore default IDs.
                  </p>
                </div>
                <div className="shrink-0 w-full md:w-auto">
                  {confirmSeed ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={() => void handleSeed()}
                        className="inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
                      >
                        {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                        Confirm Publish
                      </button>
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={() => setConfirmSeed(false)}
                        className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-medium text-[#475569]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={() => (products.length > 0 ? setConfirmSeed(true) : void handleSeed())}
                      className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#102D50] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B203A] disabled:opacity-60"
                    >
                      {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                      Publish Starter Catalog &amp; Content
                    </button>
                  )}
                </div>
              </div>

              {/* Recent Inquiries */}
              <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#102D50]">Recent Customer Inquiries</h2>
                  <button
                    type="button"
                    onClick={() => setSection('inquiries')}
                    className="text-xs font-semibold text-[#2391FF] hover:underline"
                  >
                    View all ({inquiries.length})
                  </button>
                </div>
                {inquiries.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#64748B]">
                    No customer quotation requests yet. Submissions from the public Quote and Contact pages appear here
                    automatically.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div
                        key={inq.id}
                        onClick={() => setSection('inquiries')}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F8FAFC] cursor-pointer text-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#2391FF]">
                              {inq.referenceNumber}
                            </span>
                            <span className="font-semibold text-[#102D50] truncate">{inq.customerName}</span>
                          </div>
                          <div className="text-xs text-[#64748B] truncate">
                            {inq.phone} · {inq.cityTownship} ·{' '}
                            {inq.productName || inq.requiredService || inq.inquiryType.replace('_', ' ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-medium capitalize text-[#102D50] bg-[#F1F5F9] px-2 py-0.5 rounded">
                            {inq.status}
                          </span>
                          <span className="text-xs text-[#64748B] tabular-nums">
                            {formatTimestamp(inq.createdAt, 'en')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'messenger' && (
            <AdminMessengerWorkspace
              products={products}
              categories={categories}
              services={services}
              faqs={faqs}
              popupCampaigns={popupCampaigns}
              onReloadWebsiteData={loadAll}
              onBackToWebsiteCms={() => setSection('overview')}
            />
          )}

          {section === 'visitors' && (
            <AdminVisitorsModule onTodayCountChange={setTodayVisitorViews} />
          )}

          {section === 'products' && (
            <AdminProductsModule products={products} categories={categories} onReload={loadAll} />
          )}

          {section === 'inquiries' && (
            <AdminInquiriesModule inquiries={inquiries} onReload={loadAll} />
          )}

          {section === 'careers' && (
            <AdminCareersModule
              positions={jobPositions}
              applications={jobApplications}
              onReload={loadAll}
            />
          )}

          {section === 'popups' && (
            <AdminPopupsModule campaigns={popupCampaigns} onReload={loadAll} />
          )}

          {section === 'cms' && (
            <AdminCmsModule
              siteSettings={siteSettings}
              products={products}
              banners={banners}
              solutions={solutions}
              services={services}
              projects={projects}
              articles={articles}
              faqs={faqs}
              reviews={reviews}
              downloads={downloads}
              onReload={loadAll}
              onRefreshSettings={refreshSiteSettings}
            />
          )}

          {section === 'settings' && (
            <AdminSettingsModule siteSettings={siteSettings} onRefreshSettings={refreshSiteSettings} />
          )}
        </main>
      </div>
    </div>
  );
}
