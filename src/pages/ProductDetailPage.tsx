import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Download,
  GitCompareArrows,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatMMK, getLocalized } from '../lib/format';
import { getProductBySlug, listDownloads, listProducts } from '../services/api';
import type { DownloadItem, Product } from '../types/models';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t, navCategories, siteSettings, compareIds, toggleCompare, isAdmin } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [linkedDownloads, setLinkedDownloads] = useState<DownloadItem[]>([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) return;
      setLoading(true);
      setError('');
      setActiveImageIdx(0);
      try {
        const item = await getProductBySlug(slug, isAdmin);
        if (!active) return;
        setProduct(item);
        if (item) {
          const [allProds, allDls] = await Promise.all([listProducts(true), listDownloads(true)]);
          if (!active) return;
          const rel = allProds
            .filter((p) => p.id !== item.id && p.categoryId === item.categoryId)
            .slice(0, 3);
          setRelated(
            rel.length > 0 ? rel : allProds.filter((p) => p.id !== item.id).slice(0, 3)
          );
          setLinkedDownloads(allDls.filter((d) => d.productId === item.id));
        }
      } catch {
        if (active) setError(t.common.errorLoad);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug, isAdmin, t.common.errorLoad]);

  const title = product ? getLocalized(product.name, lang) : '';
  const description = product ? getLocalized(product.description, lang) : '';
  const warranty = product ? getLocalized(product.warranty, lang) : '';
  const category = product
    ? navCategories.find((c) => c.id === product.categoryId || c.slug === product.categoryId)
    : undefined;

  const productSchema = useMemo(() => {
    if (!product) return null;
    const availMap: Record<Product['availability'], string> = {
      in_stock: 'https://schema.org/InStock',
      low_stock: 'https://schema.org/LimitedAvailability',
      pre_order: 'https://schema.org/PreOrder',
      out_of_stock: 'https://schema.org/OutOfStock',
    };
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name.en,
      sku: product.model,
      mpn: product.model,
      description: product.description.en,
      image: product.images,
      brand: {
        '@type': 'Brand',
        name: 'XING TAI Solar Service Center',
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'MMK',
        price: product.price,
        availability: availMap[product.availability],
        seller: {
          '@type': 'Organization',
          name: 'XING TAI Solar Service Center',
        },
      },
    };
  }, [product]);

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#F5F7FA] rounded-xl" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-4 w-40 bg-[#EDF2F7] rounded" />
            <div className="h-9 w-3/4 bg-[#EDF2F7] rounded" />
            <div className="h-8 w-48 bg-[#EDF2F7] rounded" />
            <div className="h-24 w-full bg-[#EDF2F7] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#102D50]">{t.catalog.notFoundTitle}</h1>
        <p className="mt-2 text-sm text-[#102D50]/70">{error || t.catalog.notFoundBody}</p>
        <Link
          to="/products"
          className="mt-6 h-10 px-5 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#2391FF] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.nav.viewAllProducts}
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [''];
  const isCompared = compareIds.includes(product.id);
  const quoteHref = `/quote?product=${encodeURIComponent(title)}&model=${encodeURIComponent(
    product.model
  )}&productId=${encodeURIComponent(product.id)}`;
  const contactHref = `/contact?product=${encodeURIComponent(title)}&model=${encodeURIComponent(
    product.model
  )}`;
  const primaryPhone = siteSettings.phones[0] || '09-795015853';

  const specRows: { label: string; value: string }[] = [
    { label: t.catalog.specs.model, value: product.model },
    {
      label: t.catalog.specs.category,
      value: category ? getLocalized(category.name, lang) : product.categoryId,
    },
    ...(product.specifications.powerKW > 0
      ? [
          {
            label: t.catalog.specs.powerKW,
            value:
              product.specifications.powerKW < 1
                ? `${Math.round(product.specifications.powerKW * 1000)} W (${product.specifications.powerKW} kW)`
                : `${product.specifications.powerKW} kW`,
          },
        ]
      : []),
    ...(product.specifications.batteryType
      ? [{ label: t.catalog.specs.batteryType, value: product.specifications.batteryType }]
      : []),
    ...(product.specifications.voltage
      ? [{ label: t.catalog.specs.voltage, value: product.specifications.voltage }]
      : []),
    ...(product.specifications.capacityAh > 0
      ? [{ label: t.catalog.specs.capacityAh, value: `${product.specifications.capacityAh} Ah` }]
      : []),
    ...(product.specifications.energyKWh > 0
      ? [{ label: t.catalog.specs.energyKWh, value: `${product.specifications.energyKWh} kWh` }]
      : []),
    ...(product.specifications.mpptRange
      ? [{ label: t.catalog.specs.mpptRange, value: product.specifications.mpptRange }]
      : []),
    ...(product.specifications.efficiency
      ? [{ label: t.catalog.specs.efficiency, value: product.specifications.efficiency }]
      : []),
    ...(product.specifications.phase
      ? [{ label: t.catalog.specs.phase, value: product.specifications.phase }]
      : []),
    ...(product.specifications.dimensions
      ? [{ label: t.catalog.specs.dimensions, value: product.specifications.dimensions }]
      : []),
    ...(product.specifications.weightKg
      ? [{ label: t.catalog.specs.weightKg, value: `${product.specifications.weightKg} kg` }]
      : []),
    { label: t.catalog.specs.warranty, value: warranty },
    { label: t.catalog.specs.availability, value: t.availability[product.availability] },
  ];

  const availTone: Record<Product['availability'], string> = {
    in_stock: 'text-emerald-700',
    low_stock: 'text-amber-700',
    pre_order: 'text-[#2391FF]',
    out_of_stock: 'text-rose-700',
  };

  return (
    <>
      <SeoHead
        title={`${title} (${product.model}) | XING TAI Solar`}
        description={description.slice(0, 158)}
        ogType="product"
        ogImage={images[0]}
        structuredData={productSchema}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#102D50]/60 flex flex-wrap items-center gap-2 mb-6 sm:mb-8">
          <Link to="/" className="hover:text-[#2391FF]">
            {t.nav.home}
          </Link>
          <span>/</span>
          <Link to="/products" className="hover:text-[#2391FF]">
            {t.nav.products}
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link to={`/products?category=${category.slug}`} className="hover:text-[#2391FF]">
                {getLocalized(category.name, lang)}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#102D50] font-medium truncate max-w-[260px]">{product.model}</span>
        </nav>

        {/* Contiguous PDP Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#102D50]/10">
              <ResilientImage
                src={images[activeImageIdx]}
                alt={title}
                fit="contain"
                priority
                containerClassName="w-full h-full"
                fallbackLabel={product.model}
              />
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                      activeImageIdx === idx
                        ? 'border-[#2391FF] ring-2 ring-[#2391FF]/25'
                        : 'border-[#102D50]/12 hover:border-[#102D50]/35'
                    }`}
                  >
                    <ResilientImage
                      src={imgUrl}
                      alt={`${title} view ${idx + 1}`}
                      fit="contain"
                      containerClassName="w-full h-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Summary & Quotation Module */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#102D50]/65">
                <span>{category ? getLocalized(category.name, lang) : product.categoryId}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium">{product.model}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${availTone[product.availability]}`}>
                  {t.availability[product.availability]}
                </span>
              </div>

              <h1 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102D50] tracking-tight">
                {title}
              </h1>

              <div className="mt-5 pb-5 border-b border-[#102D50]/10">
                <p className="text-xs text-[#102D50]/60">{t.common.publicPrice}</p>
                <p className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#102D50]">
                  {formatMMK(product.price, lang)}
                </p>
                <p className="mt-1.5 text-xs text-[#102D50]/55">{t.home.noCheckoutNote}</p>
              </div>
            </div>

            {/* Key Quick Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-1">
              {product.specifications.powerKW > 0 && (
                <div>
                  <p className="text-xs text-[#102D50]/55">{t.catalog.specs.powerKW}</p>
                  <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#102D50]">
                    {product.specifications.powerKW < 1
                      ? `${Math.round(product.specifications.powerKW * 1000)} W`
                      : `${product.specifications.powerKW} kW`}
                  </p>
                </div>
              )}
              {product.specifications.voltage && (
                <div>
                  <p className="text-xs text-[#102D50]/55">{t.catalog.specs.voltage}</p>
                  <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#102D50]">
                    {product.specifications.voltage}
                  </p>
                </div>
              )}
              {product.specifications.energyKWh > 0 && (
                <div>
                  <p className="text-xs text-[#102D50]/55">{t.catalog.specs.energyKWh}</p>
                  <p className="mt-0.5 font-mono tabular-nums text-base font-semibold text-[#102D50]">
                    {product.specifications.energyKWh} kWh
                  </p>
                </div>
              )}
            </div>

            {/* Primary Actions (No cart / No checkout) */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                to={quoteHref}
                className="flex-1 h-12 px-6 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors whitespace-nowrap"
              >
                {t.common.requestQuote}
              </Link>
              <Link
                to={contactHref}
                className="flex-1 h-12 px-6 inline-flex items-center justify-center text-sm font-semibold text-[#102D50] border border-[#102D50]/20 hover:bg-[#F5F7FA] rounded-lg transition-colors whitespace-nowrap"
              >
                {t.common.contactInquiry}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 pt-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                className={`inline-flex items-center gap-1.5 py-1.5 cursor-pointer ${
                  isCompared ? 'text-[#2391FF]' : 'text-[#102D50]/75 hover:text-[#102D50]'
                }`}
              >
                {isCompared ? <Check className="w-4 h-4" /> : <GitCompareArrows className="w-4 h-4" />}
                <span>{isCompared ? t.common.compareAdded : t.common.compareAdd}</span>
              </button>

              <span className="hidden sm:inline text-[#102D50]/20">|</span>

              <a
                href={`tel:${primaryPhone.replace(/[^0-9+]/g, '')}`}
                className="inline-flex items-center gap-1.5 py-1.5 text-[#102D50]/75 hover:text-[#2391FF]"
              >
                <Phone className="w-3.5 h-3.5 text-[#2391FF]" />
                <span className="font-mono tabular-nums">{primaryPhone}</span>
              </a>

              {product.datasheetUrl && (
                <>
                  <span className="hidden sm:inline text-[#102D50]/20">|</span>
                  <a
                    href={product.datasheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 py-1.5 text-[#2391FF] hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.catalog.downloadDatasheet}</span>
                  </a>
                </>
              )}
            </div>

            {/* Warranty Summary */}
            <div className="p-4 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#2391FF] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#102D50]">
                  {t.catalog.warrantyDetails}: {warranty}
                </p>
                <p className="mt-1 text-xs text-[#102D50]/70 leading-relaxed">
                  {t.catalog.warrantyNote}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="pt-2">
              <h2 className="text-base font-semibold text-[#102D50]">{t.catalog.overview}</h2>
              <p className="mt-2.5 text-sm text-[#102D50]/78 leading-relaxed whitespace-pre-line">
                {description}
              </p>
            </div>
          </div>
        </div>

        {/* Full Specifications Table */}
        <section className="mt-16 pt-12 border-t border-[#102D50]/10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <h2 className="text-2xl font-bold text-[#102D50] tracking-tight">
              {t.catalog.fullSpecs}
            </h2>
            {linkedDownloads.length > 0 && (
              <Link to="/downloads" className="text-xs font-semibold text-[#2391FF] hover:underline">
                {t.nav.downloads} ({linkedDownloads.length}) →
              </Link>
            )}
          </div>

          <div className="border border-[#102D50]/12 rounded-xl overflow-hidden">
            <table className="w-full text-xs sm:text-sm text-left">
              <tbody className="divide-y divide-[#102D50]/10">
                {specRows.map((row, idx) => (
                  <tr key={row.label} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F7FA]/70'}>
                    <th
                      scope="row"
                      className="w-[42%] sm:w-1/3 px-3.5 sm:px-5 py-3 sm:py-3.5 font-medium text-[#102D50]/70 align-top break-words"
                    >
                      {row.label}
                    </th>
                    <td className="px-3.5 sm:px-5 py-3 sm:py-3.5 font-mono tabular-nums text-[#102D50] font-medium break-words min-w-0">
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {linkedDownloads.length > 0 && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {linkedDownloads.map((dl) => (
                <div
                  key={dl.id}
                  className="p-4 border border-[#102D50]/12 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#102D50]/55">{t.resourceType[dl.resourceType]}</p>
                    <p className="text-sm font-semibold text-[#102D50] mt-0.5 break-words">
                      {getLocalized(dl.title, lang)}
                    </p>
                  </div>
                  {dl.fileUrl ? (
                    <a
                      href={dl.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto h-10 sm:h-9 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PDF
                    </a>
                  ) : (
                    <Link
                      to="/downloads"
                      className="w-full sm:w-auto h-10 sm:h-9 px-3.5 inline-flex items-center justify-center text-xs font-semibold text-[#2391FF] border border-[#2391FF]/40 rounded-lg shrink-0"
                    >
                      {t.common.viewSpecSheet}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#102D50]/10">
            <h2 className="text-2xl font-bold text-[#102D50] tracking-tight mb-6">
              {t.catalog.relatedProducts}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
