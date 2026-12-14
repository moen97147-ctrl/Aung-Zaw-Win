import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getLocalized, toTimestampMillis } from '../lib/format';
import { listCategories, listProducts } from '../services/api';
import type { AvailabilityStatus, Category, Product } from '../types/models';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';

const PAGE_SIZE = 9;

type SortOption = 'order' | 'newest' | 'price_asc' | 'price_desc' | 'featured';

export function ProductsPage() {
  const { lang, t, navCategories } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareNotice, setCompareNotice] = useState(false);

  const selectedCategory = searchParams.get('category') || 'all';
  const queryText = searchParams.get('q') || '';
  const sortBy = (searchParams.get('sort') as SortOption) || 'order';
  const onlyFeatured = searchParams.get('featured') === '1';
  const availability = (searchParams.get('availability') as AvailabilityStatus | 'all') || 'all';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prods, cats] = await Promise.all([listProducts(true), listCategories(true)]);
      setProducts(prods);
      setCategories(cats.length > 0 ? cats : navCategories);
    } catch {
      setError(t.common.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [navCategories, t.common.errorLoad]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'order' || value === '0') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const resetAll = () => {
    setSearchParams({}, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (onlyFeatured && !p.featured) return false;
      if (availability !== 'all' && p.availability !== availability) return false;
      if (q) {
        const hay = [
          p.name.en,
          p.name.my,
          p.model,
          p.categoryId,
          p.description.en,
          p.description.my,
          `${p.specifications.powerKW}kw`,
          p.specifications.voltage,
          `${p.specifications.capacityAh}ah`,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'newest') {
        return toTimestampMillis(b.createdAt) - toTimestampMillis(a.createdAt);
      }
      if (sortBy === 'featured') {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.sortOrder - b.sortOrder;
      }
      return a.sortOrder - b.sortOrder;
    });

    return list;
  }, [products, selectedCategory, onlyFeatured, availability, queryText, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCompareLimit = () => {
    setCompareNotice(true);
    setTimeout(() => setCompareNotice(false), 3500);
  };

  const displayCats = categories.length > 0 ? categories : navCategories;

  return (
    <>
      <SeoHead
        title={`${t.catalog.title} | XING TAI Solar Service Center`}
        description={t.catalog.subtitle}
      />

      {/* Page Header */}
      <section className="bg-[#F5F7FA] border-b border-[#102D50]/10 py-10 sm:py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.nav.products}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-[#102D50] tracking-tight">
            {t.catalog.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#102D50]/70 max-w-2xl leading-relaxed">
            {t.catalog.subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {compareNotice && (
          <div className="mb-6 flex items-center gap-2 px-4 py-3 text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{t.catalog.compareLimit}</span>
          </div>
        )}

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-[#102D50]/10">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#102D50] text-white'
                : 'bg-[#F5F7FA] text-[#102D50]/75 hover:text-[#102D50] hover:bg-[#EDF2F7]'
            }`}
          >
            {t.catalog.allCategories}
          </button>
          {displayCats.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#2391FF] text-white'
                  : 'bg-[#F5F7FA] text-[#102D50]/75 hover:text-[#102D50] hover:bg-[#EDF2F7]'
              }`}
            >
              {getLocalized(cat.name, lang)}
            </button>
          ))}
        </div>

        {/* Search, Sort & Filter Toolbar */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
          <div className="relative w-full lg:flex-1 lg:max-w-md">
            <Search className="w-4 h-4 text-[#102D50]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-full h-11 sm:h-10 pl-10 pr-3.5 text-sm bg-white border border-[#102D50]/16 rounded-lg focus:border-[#2391FF] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:inline-flex items-center gap-2 text-xs text-[#102D50]/60">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>

            <select
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => updateParam('availability', e.target.value)}
              className="w-full sm:w-auto h-11 sm:h-10 px-3 text-xs font-medium text-[#102D50] bg-white border border-[#102D50]/16 rounded-lg focus:border-[#2391FF] focus:outline-none"
            >
              <option value="all">{t.catalog.allAvailability}</option>
              <option value="in_stock">{t.availability.in_stock}</option>
              <option value="low_stock">{t.availability.low_stock}</option>
              <option value="pre_order">{t.availability.pre_order}</option>
              <option value="out_of_stock">{t.availability.out_of_stock}</option>
            </select>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="w-full sm:w-auto h-11 sm:h-10 px-3 text-xs font-medium text-[#102D50] bg-white border border-[#102D50]/16 rounded-lg focus:border-[#2391FF] focus:outline-none"
            >
              <option value="order">{t.catalog.sortOrder}</option>
              <option value="featured">{t.catalog.sortFeatured}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="newest">{t.catalog.sortNewest}</option>
            </select>

            <button
              type="button"
              onClick={() => updateParam('featured', onlyFeatured ? '0' : '1')}
              className={`w-full sm:w-auto h-11 sm:h-10 px-3.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                onlyFeatured
                  ? 'bg-[#2391FF]/10 border-[#2391FF] text-[#127CE6]'
                  : 'bg-white border-[#102D50]/16 text-[#102D50]/75 hover:text-[#102D50]'
              }`}
            >
              {t.catalog.onlyFeatured}
            </button>
          </div>
        </div>

        {/* Result Count */}
        {!loading && !error && products.length > 0 && (
          <div className="mt-5 flex items-center justify-between text-xs text-[#102D50]/60">
            <span className="font-mono tabular-nums">
              {t.catalog.showing} {paginated.length} {t.catalog.of} {filtered.length}{' '}
              {t.catalog.productsUnit}
            </span>
            {(selectedCategory !== 'all' || queryText || onlyFeatured || availability !== 'all') && (
              <button
                type="button"
                onClick={resetAll}
                className="font-medium text-[#2391FF] hover:underline cursor-pointer"
              >
                {t.catalog.resetFilters}
              </button>
            )}
          </div>
        )}

        {/* States */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="border border-[#102D50]/10 rounded-xl overflow-hidden bg-white"
              >
                <div className="aspect-[4/3] bg-[#F5F7FA]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-[#EDF2F7] rounded" />
                  <div className="h-5 w-4/5 bg-[#EDF2F7] rounded" />
                  <div className="h-4 w-2/5 bg-[#EDF2F7] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 bg-rose-50 border border-rose-200 rounded-xl p-8 text-center">
            <p className="text-sm text-rose-800">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-4 h-10 px-5 text-sm font-semibold text-white bg-[#102D50] rounded-lg cursor-pointer"
            >
              {t.common.retry}
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="mt-10 bg-[#F5F7FA] border border-[#102D50]/12 rounded-xl p-10 text-center max-w-2xl mx-auto">
            <h2 className="text-lg font-semibold text-[#102D50]">{t.catalog.noCatalogTitle}</h2>
            <p className="mt-2 text-sm text-[#102D50]/70 leading-relaxed">
              {t.catalog.noCatalogBody}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/admin"
                className="h-10 px-5 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.home.adminOpenBtn}
              </Link>
              <Link
                to="/quote"
                className="h-10 px-5 inline-flex items-center justify-center text-sm font-semibold text-[#102D50] bg-white border border-[#102D50]/20 hover:bg-[#EDF2F7] rounded-lg"
              >
                {t.common.requestQuote}
              </Link>
            </div>
          </div>
        ) : paginated.length === 0 ? (
          <div className="mt-10 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl p-10 text-center">
            <p className="text-sm text-[#102D50]/75">{t.common.noResults}</p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 h-9 px-4 text-xs font-semibold text-[#2391FF] border border-[#2391FF]/40 rounded-lg hover:bg-white cursor-pointer"
            >
              {t.catalog.resetFilters}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginated.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categories={displayCats}
                  onCompareLimit={handleCompareLimit}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => updateParam('page', String(safePage - 1))}
                  className="h-10 px-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#102D50] border border-[#102D50]/16 rounded-lg hover:bg-[#F5F7FA] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {t.catalog.previous}
                </button>
                <span className="px-4 text-xs font-mono tabular-nums text-[#102D50]/75">
                  {t.catalog.page} {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => updateParam('page', String(safePage + 1))}
                  className="h-10 px-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#102D50] border border-[#102D50]/16 rounded-lg hover:bg-[#F5F7FA] disabled:opacity-40 cursor-pointer"
                >
                  {t.catalog.next}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
