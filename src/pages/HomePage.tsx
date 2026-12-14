import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  ASSETS,
  DEFAULT_HERO_BANNERS,
  SEED_CATEGORIES,
  SEED_FAQS,
  SEED_PROJECTS,
  SEED_REVIEWS,
  SEED_SERVICES,
  SEED_SOLUTIONS,
  SEED_ARTICLES,
  XING_TAI_MAPS_URL,
} from '../data/seedData';
import { getLocalized } from '../lib/format';
import {
  listArticles,
  listBanners,
  listCategories,
  listFaqs,
  listProducts,
  listProjects,
  listReviews,
  listServices,
  listSolutions,
} from '../services/api';
import type {
  Article,
  BannerSlide,
  Category,
  FaqItem,
  Product,
  Project,
  ReviewItem,
  ServiceItem,
  SolutionItem,
} from '../types/models';
import { ProductCard } from '../components/ProductCard';
import { QuoteForm } from '../components/QuoteForm';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

function splitGraphemes(text: string, locale: string): string[] {
  if (!text) return [];
  const intlAny = Intl as typeof Intl & {
    Segmenter?: new (
      loc?: string,
      opts?: { granularity: 'grapheme' }
    ) => { segment(input: string): Iterable<{ segment: string }> };
  };
  if (typeof intlAny.Segmenter === 'function') {
    const segmenter = new intlAny.Segmenter(locale, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (item) => item.segment);
  }
  return Array.from(text);
}

export function HomePage() {
  const { lang, t, siteSettings } = useApp();
  const vis = siteSettings.homepage.sectionVisibility;

  const [banners, setBanners] = useState<BannerSlide[]>(
    DEFAULT_HERO_BANNERS.map((b) => ({ ...b, createdAt: null, updatedAt: null }))
  );
  const [slideIdx, setSlideIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [typePhase, setTypePhase] = useState<'typing' | 'pausing' | 'deleting'>('typing');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const [categories, setCategories] = useState<Category[]>(
    SEED_CATEGORIES.map((c) => ({ ...c, createdAt: null, updatedAt: null }))
  );
  // Products MUST load strictly from Firestore (never hardcoded catalog records)
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [solutions, setSolutions] = useState<SolutionItem[]>(
    SEED_SOLUTIONS.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );
  const [services, setServices] = useState<ServiceItem[]>(
    SEED_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );
  const [projects, setProjects] = useState<Project[]>(
    SEED_PROJECTS.map((p) => ({ ...p, createdAt: null, updatedAt: null }))
  );
  const [reviews, setReviews] = useState<ReviewItem[]>(
    SEED_REVIEWS.map((r) => ({ ...r, createdAt: null, updatedAt: null }))
  );
  const [articles, setArticles] = useState<Article[]>(
    SEED_ARTICLES.map((a) => ({ ...a, createdAt: null, updatedAt: null }))
  );
  const [faqs, setFaqs] = useState<FaqItem[]>(
    SEED_FAQS.map((f) => ({ ...f, createdAt: null, updatedAt: null }))
  );
  const [openFaqId, setOpenFaqId] = useState<string>('faq-pricing');

  useEffect(() => {
    let active = true;
    async function loadAll() {
      const results = await Promise.allSettled([
        listBanners(true),
        listCategories(true),
        listProducts(true),
        listSolutions(true),
        listServices(true),
        listProjects(true),
        listReviews(true),
        listArticles(true),
        listFaqs(true),
      ]);
      if (!active) return;

      if (results[0].status === 'fulfilled' && results[0].value.length > 0) {
        setBanners(results[0].value);
      }
      if (results[1].status === 'fulfilled' && results[1].value.length > 0) {
        setCategories(results[1].value);
      }
      if (results[2].status === 'fulfilled') {
        setProducts(results[2].value);
      }
      setProductsLoading(false);

      if (results[3].status === 'fulfilled' && results[3].value.length > 0) {
        setSolutions(results[3].value);
      }
      if (results[4].status === 'fulfilled' && results[4].value.length > 0) {
        setServices(results[4].value);
      }
      if (results[5].status === 'fulfilled' && results[5].value.length > 0) {
        setProjects(results[5].value);
      }
      if (results[6].status === 'fulfilled' && results[6].value.length > 0) {
        setReviews(results[6].value);
      }
      if (results[7].status === 'fulfilled' && results[7].value.length > 0) {
        setArticles(results[7].value);
      }
      if (results[8].status === 'fulfilled' && results[8].value.length > 0) {
        setFaqs(results[8].value);
        setOpenFaqId(results[8].value[0].id);
      }
    }
    void loadAll();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const activeIdx = banners.length > 0 ? slideIdx % banners.length : 0;
  const activeSlide = banners[activeIdx] || banners[0];
  const activeHeadline = activeSlide ? getLocalized(activeSlide.headline, lang) : '';
  const headlineGraphemes = useMemo(
    () => splitGraphemes(activeHeadline, lang === 'my' ? 'my' : 'en'),
    [activeHeadline, lang]
  );

  // Reset typing cleanly when user toggles EN / မြန်မာ
  useEffect(() => {
    setTypedCount(0);
    setTypePhase('typing');
  }, [lang]);

  // Synchronized typewriter typing -> pause -> deleting -> next slide loop
  useEffect(() => {
    if (!activeSlide) return;
    if (prefersReducedMotion) {
      if (banners.length <= 1) return;
      const timer = window.setInterval(() => {
        setSlideIdx((prev) => (prev + 1) % banners.length);
      }, 6000);
      return () => window.clearInterval(timer);
    }

    const total = headlineGraphemes.length;
    if (total === 0) return;

    let delay = 42;
    let action: () => void;

    if (typePhase === 'typing') {
      if (typedCount < total) {
        delay = lang === 'my' ? 48 : 38;
        action = () => setTypedCount((c) => c + 1);
      } else {
        if (banners.length <= 1) return;
        delay = 2600;
        action = () => setTypePhase('deleting');
      }
    } else if (typePhase === 'pausing') {
      delay = 2600;
      action = () => setTypePhase('deleting');
    } else {
      if (typedCount > 0) {
        delay = lang === 'my' ? 28 : 20;
        action = () => setTypedCount((c) => Math.max(0, c - 1));
      } else {
        delay = 240;
        action = () => {
          setSlideIdx((prev) => (prev + 1) % Math.max(1, banners.length));
          setTypePhase('typing');
        };
      }
    }

    const timer = window.setTimeout(action, delay);
    return () => window.clearTimeout(timer);
  }, [activeSlide, banners.length, headlineGraphemes.length, lang, prefersReducedMotion, typePhase, typedCount]);

  const goToSlide = (nextIndex: number) => {
    if (banners.length === 0) return;
    const normalized = ((nextIndex % banners.length) + banners.length) % banners.length;
    setSlideIdx(normalized);
    setTypedCount(0);
    setTypePhase('typing');
  };

  const displayedHeadline = prefersReducedMotion
    ? activeHeadline
    : headlineGraphemes.slice(0, typedCount).join('');
  const isCursorBlinking =
    !prefersReducedMotion && (typePhase === 'pausing' || (typePhase === 'typing' && typedCount >= headlineGraphemes.length));

  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const bestSellerProducts = products.filter((p) => p.bestSeller).slice(0, 3);

  return (
    <>
      <SeoHead
        title={getLocalized(siteSettings.seo.siteTitle, lang)}
        description={getLocalized(siteSettings.seo.metaDescription, lang)}
        ogImage={ASSETS.heroResidential}
      />

      {/* 1. Multi-Slide Hero Banner */}
      {vis.hero && activeSlide && (
        <section className="relative bg-[#0B203A] text-white overflow-hidden">
          <div className="relative min-h-[480px] sm:min-h-[540px] lg:min-h-[620px] flex items-center">
            {banners.map((slide, idx) => (
              <img
                key={slide.id}
                src={slide.image}
                alt={idx === activeIdx ? activeHeadline : ''}
                aria-hidden={idx !== activeIdx}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                  idx === activeIdx ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#0B203A]/92 via-[#0B203A]/72 to-[#0B203A]/25"
              aria-hidden="true"
            />

            <div className="relative z-10 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-24 sm:py-20 lg:py-24">
              <div className="max-w-2xl">
                <p
                  key={`kicker-${activeSlide.id}`}
                  className="text-xs sm:text-sm font-medium text-[#7CC2FF] tracking-wide transition-opacity duration-300"
                >
                  {getLocalized(activeSlide.kicker, lang)}
                </p>
                <h1
                  aria-label={activeHeadline}
                  className={`mt-3 text-[clamp(1.65rem,4.3vw,3.65rem)] font-bold tracking-tight text-white [text-wrap:initial] ${
                    lang === 'my'
                      ? 'leading-[1.32] min-h-[3.9em] sm:min-h-[2.75em]'
                      : 'leading-[1.12] min-h-[3.2em] sm:min-h-[2.3em]'
                  }`}
                >
                  <span aria-hidden="true">{displayedHeadline}</span>
                  {!prefersReducedMotion && (
                    <span
                      aria-hidden="true"
                      className={`inline-block w-[3px] sm:w-[4px] h-[0.86em] ml-1 align-[-0.08em] rounded-[1px] bg-[#2391FF] ${
                        isCursorBlinking ? 'animate-cursor-blink' : ''
                      }`}
                    />
                  )}
                </h1>
                <p
                  key={`sub-${activeSlide.id}`}
                  className="mt-4 sm:mt-5 text-sm sm:text-lg text-white/85 leading-relaxed max-w-xl min-h-[3.5rem] transition-opacity duration-300"
                >
                  {getLocalized(activeSlide.subtitle, lang)}
                </p>

                <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5">
                  <Link
                    to={activeSlide.ctaLink || '/products'}
                    className="w-full sm:w-auto h-11 sm:h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>{getLocalized(activeSlide.ctaLabel, lang)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={activeSlide.secondaryLink || '/quote'}
                    className="w-full sm:w-auto h-11 sm:h-12 px-6 inline-flex items-center justify-center text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg backdrop-blur-xs transition-colors whitespace-nowrap"
                  >
                    {getLocalized(activeSlide.secondaryLabel, lang)}
                  </Link>
                </div>

                <p className="mt-6 text-xs text-white/65">{t.home.noCheckoutNote}</p>
              </div>
            </div>

            {/* Slide Controls */}
            {banners.length > 1 && (
              <div className="absolute bottom-6 inset-x-0 z-10">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {banners.map((b, i) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => goToSlide(i)}
                        aria-label={`Slide ${i + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          i === activeIdx ? 'w-10 bg-[#2391FF]' : 'w-4 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToSlide(activeIdx - 1)}
                      aria-label="Previous slide"
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => goToSlide(activeIdx + 1)}
                      aria-label="Next slide"
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Full-width 4-column quantitative proof strip below hero split */}
          <div className="border-t border-white/12 bg-[#102D50]">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {siteSettings.about.stats.map((stat, i) => (
                <div key={i} className="flex flex-col">
                  <span className="font-mono tabular-nums text-xl sm:text-3xl font-bold text-white">
                    {stat.value}
                  </span>
                  <span className="mt-1 text-xs sm:text-sm text-white/70">
                    {getLocalized(stat.label, lang)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Company Introduction (Featuring real XING TAI product hardware showcase) */}
      {vis.intro && (
        <section className="py-12 sm:py-16 lg:py-24 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#2391FF]">
                {getLocalized(siteSettings.companyName, lang)}
              </p>
              <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102D50] tracking-tight leading-tight">
                {getLocalized(siteSettings.homepage.introTitle, lang)}
              </h2>
              <p className="mt-4 sm:mt-5 text-[15px] sm:text-[15.5px] text-[#102D50]/75 leading-relaxed">
                {getLocalized(siteSettings.homepage.introBody, lang)}
              </p>
              <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                <Link
                  to="/about"
                  className="w-full sm:w-auto h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg transition-colors"
                >
                  {t.nav.about}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/calculators"
                  className="w-full sm:w-auto h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#102D50] border border-[#102D50]/18 hover:bg-[#F5F7FA] rounded-lg transition-colors"
                >
                  <Calculator className="w-4 h-4 text-[#2391FF]" />
                  {t.home.tryCalculators}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
              <div className="col-span-1 aspect-[4/5] rounded-xl overflow-hidden border border-[#102D50]/10">
                <ResilientImage
                  src={ASSETS.allInOne10kw}
                  alt="10KW All In One Solar Cabinet"
                  fit="contain"
                  containerClassName="w-full h-full"
                />
              </div>
              <div className="col-span-1 flex flex-col gap-3 sm:gap-4">
                <div className="flex-1 rounded-xl overflow-hidden border border-[#102D50]/10">
                  <ResilientImage
                    src={ASSETS.battery400}
                    alt="XING TAI 51.2V 400Ah Stacked Lithium Battery"
                    fit="contain"
                    containerClassName="w-full h-full"
                  />
                </div>
                <div className="flex-1 rounded-xl overflow-hidden border border-[#102D50]/10">
                  <ResilientImage
                    src={ASSETS.inverter15kw}
                    alt="15KW Hybrid Solar Inverter"
                    fit="contain"
                    containerClassName="w-full h-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Product Category Overview */}
      {vis.categories && (
        <section className="py-12 sm:py-16 lg:py-20 bg-[#F5F7FA] border-y border-[#102D50]/8">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
              <div>
                <p className="text-xs font-semibold text-[#2391FF]">{t.home.categoriesKicker}</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                  {t.home.categoriesTitle}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl">
                  {t.home.categoriesSubtitle}
                </p>
              </div>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2391FF] hover:text-[#127CE6] whitespace-nowrap shrink-0"
              >
                {t.nav.viewAllProducts}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${cat.slug}`}
                  className="group bg-white border border-[#102D50]/10 rounded-xl overflow-hidden flex flex-col hover:border-[#2391FF]/50 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <ResilientImage
                      src={cat.image}
                      alt={getLocalized(cat.name, lang)}
                      fit={cat.image.includes('/assets/aistudio/') || cat.image.includes('solar_panel') ? 'contain' : 'cover'}
                      containerClassName="w-full h-full"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="text-[15px] font-semibold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                      {getLocalized(cat.name, lang)}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#102D50]/65 line-clamp-2 leading-relaxed">
                      {getLocalized(cat.description, lang)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Featured Products (Strictly live from Firestore) */}
      {vis.featuredProducts && (
        <section className="py-12 sm:py-16 lg:py-22 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
              <div>
                <p className="text-xs font-semibold text-[#2391FF]">{t.home.featuredKicker}</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                  {t.home.featuredTitle}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl">
                  {t.home.featuredSubtitle}
                </p>
              </div>
              <Link
                to="/products?featured=1"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2391FF] hover:text-[#127CE6] whitespace-nowrap"
              >
                {t.nav.viewAllProducts}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {productsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[0, 1, 2].map((n) => (
                  <div key={n} className="border border-[#102D50]/10 rounded-xl overflow-hidden">
                    <div className="aspect-[4/3] bg-[#F5F7FA]" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-1/2 bg-[#EDF2F7] rounded" />
                      <div className="h-5 w-4/5 bg-[#EDF2F7] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredProducts.map((p) => (
                  <ProductCard key={p.id} product={p} categories={categories} />
                ))}
              </div>
            ) : (
              <div className="bg-[#F5F7FA] border border-[#102D50]/12 rounded-xl p-5 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-xl">
                  <h3 className="text-lg font-semibold text-[#102D50]">
                    {t.home.catalogPendingTitle}
                  </h3>
                  <p className="mt-2 text-sm text-[#102D50]/70 leading-relaxed">
                    {t.home.catalogPendingBody}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 shrink-0">
                  <Link
                    to="/admin"
                    className="w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
                  >
                    {t.home.adminOpenBtn}
                  </Link>
                  <Link
                    to="/quote"
                    className="w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center text-sm font-semibold text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg hover:bg-[#EDF2F7]"
                  >
                    {t.common.requestQuote}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Best-Selling Products (Firestore) */}
      {vis.bestSellers && bestSellerProducts.length > 0 && (
        <section className="py-16 bg-[#F5F7FA] border-y border-[#102D50]/8">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#2391FF]">{t.home.bestSellersKicker}</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                  {t.home.bestSellersTitle}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl">
                  {t.home.bestSellersSubtitle}
                </p>
              </div>
              <Link
                to="/compare"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102D50] hover:text-[#2391FF] whitespace-nowrap"
              >
                {t.common.compareNow}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestSellerProducts.map((p) => (
                <ProductCard key={p.id} product={p} categories={categories} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Solar Solutions (Asymmetric Bento Grid) */}
      {vis.solutions && (
        <section className="py-12 sm:py-16 lg:py-22 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
              <div>
                <p className="text-xs font-semibold text-[#2391FF]">{t.home.solutionsKicker}</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                  {t.home.solutionsTitle}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl">
                  {t.home.solutionsSubtitle}
                </p>
              </div>
              <Link
                to="/solutions"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2391FF] hover:text-[#127CE6] whitespace-nowrap"
              >
                {t.nav.viewAllSolutions}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {solutions.map((sol, idx) => (
                <Link
                  key={sol.id}
                  to={`/solutions/${sol.slug}`}
                  className={`group relative rounded-xl overflow-hidden border border-[#102D50]/10 min-h-[220px] sm:min-h-[260px] flex flex-col justify-end p-5 sm:p-6 ${
                    idx === 0 ? 'lg:col-span-2' : 'lg:col-span-1'
                  }`}
                >
                  <img
                    src={sol.image}
                    alt={getLocalized(sol.title, lang)}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B203A]/90 via-[#0B203A]/45 to-transparent" />
                  <div className="relative z-10 text-white max-w-lg">
                    <span className="text-xs font-mono text-[#7CC2FF]">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <h3 className="mt-1 text-xl font-bold tracking-tight group-hover:text-[#7CC2FF] transition-colors">
                      {getLocalized(sol.title, lang)}
                    </h3>
                    <p className="mt-1.5 text-sm text-white/80 line-clamp-2">
                      {getLocalized(sol.summary, lang)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Installation Services (Clean Editorial Numbered List) */}
      {vis.services && (
        <section className="py-12 sm:py-16 lg:py-22 bg-[#F5F7FA] border-y border-[#102D50]/8">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <p className="text-xs font-semibold text-[#2391FF]">{t.home.servicesKicker}</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                {t.home.servicesTitle}
              </h2>
              <p className="mt-3 text-sm text-[#102D50]/70 leading-relaxed">
                {t.home.servicesSubtitle}
              </p>
              <div className="mt-6 aspect-[16/9] sm:aspect-[3/1] rounded-xl overflow-hidden border border-[#102D50]/10">
                <ResilientImage
                  src={ASSETS.serviceTeam}
                  alt="XING TAI Solar Installation Team"
                  containerClassName="w-full h-full"
                />
              </div>
              <Link
                to="/services"
                className="mt-6 w-full sm:w-auto h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg"
              >
                {t.home.viewAllServices}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#102D50]/12 border-t border-b border-[#102D50]/12">
              {services.map((svc, idx) => (
                <Link
                  key={svc.id}
                  to={`/services/${svc.slug}`}
                  className="group py-4 sm:py-5 flex items-start justify-between gap-3 sm:gap-4 hover:bg-white/70 px-2 sm:px-3 mx-0 sm:-mx-3 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                      <span className="font-mono text-xs text-[#2391FF] mr-2.5">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {getLocalized(svc.title, lang)}
                    </h3>
                    <p className="mt-1 text-sm text-[#102D50]/70 leading-relaxed pl-6 sm:pl-7">
                      {getLocalized(svc.summary, lang)}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#102D50]/40 group-hover:text-[#2391FF] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Why Choose XING TAI */}
      {vis.whyChoose && (
        <section className="py-16 lg:py-22 bg-[#102D50] text-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {getLocalized(siteSettings.homepage.whyChooseTitle, lang)}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-white/75">
                {getLocalized(siteSettings.homepage.whyChooseSubtitle, lang)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {siteSettings.homepage.whyChooseItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-xl bg-white/[0.04] border border-white/12 flex flex-col"
                >
                  <span className="font-mono tabular-nums text-3xl font-bold text-[#2391FF]">
                    {item.metric}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    {getLocalized(item.title, lang)}
                  </h3>
                  <p className="mt-2 text-sm text-white/72 leading-relaxed">
                    {getLocalized(item.description, lang)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Completed Projects */}
      {vis.projects && (
        <section className="py-16 lg:py-22 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#2391FF]">{t.home.projectsKicker}</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                  {t.home.projectsTitle}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl">
                  {t.home.projectsSubtitle}
                </p>
              </div>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2391FF] hover:text-[#127CE6] whitespace-nowrap"
              >
                {t.home.viewAllProjects}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.slice(0, 3).map((proj) => (
                <Link
                  key={proj.id}
                  to="/projects"
                  className="group flex flex-col border border-[#102D50]/10 rounded-xl overflow-hidden bg-white hover:border-[#2391FF]/40 transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <ResilientImage
                      src={proj.coverImage}
                      alt={getLocalized(proj.title, lang)}
                      fit={
                        proj.coverImage === ASSETS.projectHteewunWall ||
                        proj.coverImage === ASSETS.projectTanaiRoom ||
                        proj.coverImage === ASSETS.projectShadawngBocRoom
                          ? 'contain'
                          : 'cover'
                      }
                      containerClassName="w-full h-full"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs text-[#102D50]/60">
                      {t.projectCategory[proj.category]} ·{' '}
                      <span className="font-mono tabular-nums text-[#2391FF] font-medium">
                        {proj.capacity}
                      </span>{' '}
                      · {proj.installationDate}
                    </p>
                    <h3 className="mt-2 text-base font-semibold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                      {getLocalized(proj.title, lang)}
                    </h3>
                    <p className="mt-1 text-xs text-[#102D50]/60">
                      {getLocalized(proj.location, lang)}
                    </p>
                    <p className="mt-3 pt-3 border-t border-[#102D50]/8 text-xs font-medium text-[#102D50]/85">
                      {getLocalized(proj.metrics, lang)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. Customer Testimonials (Adjacent to completed project proof) */}
      {vis.testimonials && reviews.length > 0 && (
        <section className="py-16 bg-[#F5F7FA] border-y border-[#102D50]/8">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <p className="text-xs font-semibold text-[#2391FF]">{t.home.testimonialsKicker}</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                {t.home.testimonialsTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <figure
                  key={rev.id}
                  className="bg-white border border-[#102D50]/10 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-0.5 text-amber-500 mb-3" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <blockquote className="text-sm text-[#102D50]/82 leading-relaxed">
                      “{getLocalized(rev.quote, lang)}”
                    </blockquote>
                  </div>
                  <figcaption className="mt-6 pt-4 border-t border-[#102D50]/8">
                    <p className="text-sm font-semibold text-[#102D50]">{rev.customerName}</p>
                    <p className="text-xs text-[#102D50]/60">
                      {getLocalized(rev.roleOrg, lang)} · {getLocalized(rev.location, lang)}
                    </p>
                    {rev.systemInstalled && (
                      <p className="mt-1 text-xs font-mono text-[#2391FF]">{rev.systemInstalled}</p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. Latest News & Articles */}
      {vis.news && articles.length > 0 && (
        <section className="py-16 lg:py-22 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#2391FF]">{t.home.newsKicker}</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                  {t.home.newsTitle}
                </h2>
              </div>
              <Link
                to="/news"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2391FF] hover:text-[#127CE6] whitespace-nowrap"
              >
                {t.home.viewAllNews}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.slice(0, 3).map((art) => (
                <Link
                  key={art.id}
                  to={`/news/${art.slug}`}
                  className="group flex flex-col border border-[#102D50]/10 rounded-xl overflow-hidden bg-white hover:border-[#2391FF]/40 transition-colors"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={getLocalized(art.title, lang)}
                      containerClassName="w-full h-full"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs text-[#102D50]/55">
                      {art.category} · <span className="font-mono">{art.publishedDate}</span>
                    </p>
                    <h3 className="mt-2 text-base font-semibold text-[#102D50] leading-snug line-clamp-2 group-hover:text-[#2391FF] transition-colors">
                      {getLocalized(art.title, lang)}
                    </h3>
                    <p className="mt-2 text-sm text-[#102D50]/68 line-clamp-2">
                      {getLocalized(art.excerpt, lang)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 12. Frequently Asked Questions */}
      {vis.faqs && faqs.length > 0 && (
        <section className="py-12 sm:py-16 bg-[#F5F7FA] border-t border-[#102D50]/8">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8 sm:mb-10">
              <p className="text-xs font-semibold text-[#2391FF]">{t.home.faqKicker}</p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                {t.home.faqTitle}
              </h2>
            </div>

            <div className="divide-y divide-[#102D50]/12 bg-white border border-[#102D50]/12 rounded-xl overflow-hidden">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-4 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F5F7FA]/60 transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-[15px] font-semibold text-[#102D50]">
                        {getLocalized(faq.question, lang)}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#102D50]/55 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#2391FF]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-6 pb-5 text-sm text-[#102D50]/75 leading-relaxed">
                        {getLocalized(faq.answer, lang)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 13. Request a Quote CTA */}
      {vis.cta && (
        <section className="bg-[#102D50] text-white py-12 sm:py-14 lg:py-16">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {getLocalized(siteSettings.homepage.ctaTitle, lang)}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-white/75 leading-relaxed">
                {getLocalized(siteSettings.homepage.ctaBody, lang)}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 shrink-0">
              <Link
                to="/quote?type=system_quote"
                className="w-full sm:w-auto h-11 sm:h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors whitespace-nowrap"
              >
                {t.common.requestQuote}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/calculators"
                className="w-full sm:w-auto h-11 sm:h-12 px-6 inline-flex items-center justify-center text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                {t.home.tryCalculators}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 14. Contact Section */}
      {vis.contact && (
        <section className="py-12 sm:py-16 lg:py-22 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold text-[#2391FF]">{t.home.contactKicker}</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                {t.home.contactTitle}
              </h2>
              <p className="text-sm text-[#102D50]/72 leading-relaxed">
                {t.home.contactSubtitle}
              </p>

              <div className="pt-3 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102D50]">{t.contact.addressLabel}</p>
                    <p className="text-[#102D50]/72 mt-0.5">
                      {getLocalized(siteSettings.address, lang)}
                    </p>
                    <a
                      href={XING_TAI_MAPS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2391FF] hover:text-[#127CE6]"
                    >
                      <span>{t.footer.openMaps}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102D50]">{t.contact.phoneLabel}</p>
                    <div className="mt-0.5 flex flex-col gap-0.5 font-mono tabular-nums text-[#102D50]/80">
                      {siteSettings.phones.map((ph) => (
                        <a key={ph} href={`tel:${ph.replace(/[^0-9+]/g, '')}`} className="hover:text-[#2391FF]">
                          {ph}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102D50]">{t.contact.emailLabel}</p>
                    <a
                      href={`mailto:${siteSettings.email}`}
                      className="text-[#102D50]/80 hover:text-[#2391FF] mt-0.5 block break-all"
                    >
                      {siteSettings.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl p-5 sm:p-8">
              <QuoteForm mode="system_quote" compact />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
