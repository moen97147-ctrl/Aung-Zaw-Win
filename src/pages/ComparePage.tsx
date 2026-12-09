import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatCompactMMK, getLocalized } from '../lib/format';
import { listProducts } from '../services/firestore';
import type { Product } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function ComparePage() {
  const { lang, t, compareIds, removeCompare, clearCompare, navCategories } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const all = await listProducts(true);
        if (active) {
          const map = new Map(all.map((p) => [p.id, p]));
          setProducts(compareIds.map((id) => map.get(id)).filter((x): x is Product => Boolean(x)));
        }
      } catch {
        // empty
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [compareIds]);

  const catName = (catId: string) => {
    const found = navCategories.find((c) => c.id === catId || c.slug === catId);
    return found ? getLocalized(found.name, lang) : catId;
  };

  return (
    <>
      <SeoHead
        title={`${t.compare.title} | XING TAI Solar Service Center`}
        description={t.compare.subtitle}
      />

      <section className="bg-[#F5F7FA] border-b border-[#102D50]/10 py-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#102D50] tracking-tight">{t.compare.title}</h1>
            <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl">{t.compare.subtitle}</p>
          </div>
          {products.length > 0 && (
            <div className="flex items-center gap-3">
              <Link
                to="/products"
                className="h-9 px-4 inline-flex items-center text-xs font-semibold text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg hover:bg-[#EDF2F7]"
              >
                {t.compare.addMore}
              </Link>
              <button
                type="button"
                onClick={clearCompare}
                className="h-9 px-4 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 cursor-pointer"
              >
                {t.common.clearAll}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <p className="text-sm text-[#102D50]/60">{t.common.loading}</p>
        ) : products.length === 0 ? (
          <div className="bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl p-12 text-center max-w-lg mx-auto">
            <h2 className="text-lg font-semibold text-[#102D50]">{t.compare.emptyTitle}</h2>
            <p className="mt-2 text-sm text-[#102D50]/70">{t.compare.emptyBody}</p>
            <Link
              to="/products"
              className="mt-6 h-10 px-5 inline-flex items-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
            >
              {t.compare.browseCatalog}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#102D50]/12 rounded-xl">
            <table className="w-full min-w-[680px] text-sm text-left">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-[#102D50]/12">
                  <th className="w-44 p-4 text-xs font-semibold text-[#102D50]/70 align-top">
                    {t.catalog.fullSpecs}
                  </th>
                  {products.map((p) => (
                    <th key={p.id} className="p-4 align-top min-w-[200px]">
                      <div className="flex justify-end mb-2">
                        <button
                          type="button"
                          onClick={() => removeCompare(p.id)}
                          className="inline-flex items-center gap-1 text-xs text-[#102D50]/55 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          {t.compare.remove}
                        </button>
                      </div>
                      <Link to={`/products/${p.slug}`} className="block aspect-[4/3] rounded-lg overflow-hidden border border-[#102D50]/10 mb-3">
                        <ResilientImage src={p.images?.[0]} alt={getLocalized(p.name, lang)} fit="contain" containerClassName="w-full h-full" />
                      </Link>
                      <Link to={`/products/${p.slug}`} className="font-semibold text-[#102D50] hover:text-[#2391FF] line-clamp-2">
                        {getLocalized(p.name, lang)}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#102D50]/10">
                {[
                  {
                    label: t.catalog.specs.price,
                    render: (p: Product) => (
                      <span className="font-mono tabular-nums font-bold text-[#102D50]">
                        {formatCompactMMK(p.price)}
                      </span>
                    ),
                  },
                  { label: t.catalog.specs.model, render: (p: Product) => <span className="font-mono">{p.model}</span> },
                  { label: t.catalog.specs.category, render: (p: Product) => catName(p.categoryId) },
                  {
                    label: t.catalog.specs.availability,
                    render: (p: Product) => t.availability[p.availability],
                  },
                  {
                    label: t.catalog.specs.powerKW,
                    render: (p: Product) => (
                      <span className="font-mono tabular-nums">
                        {p.specifications.powerKW > 0 ? `${p.specifications.powerKW} kW` : '—'}
                      </span>
                    ),
                  },
                  {
                    label: t.catalog.specs.batteryType,
                    render: (p: Product) => p.specifications.batteryType || '—',
                  },
                  {
                    label: t.catalog.specs.voltage,
                    render: (p: Product) => (
                      <span className="font-mono tabular-nums">{p.specifications.voltage || '—'}</span>
                    ),
                  },
                  {
                    label: t.catalog.specs.capacityAh,
                    render: (p: Product) => (
                      <span className="font-mono tabular-nums">
                        {p.specifications.capacityAh > 0 ? `${p.specifications.capacityAh} Ah` : '—'}
                      </span>
                    ),
                  },
                  {
                    label: t.catalog.specs.energyKWh,
                    render: (p: Product) => (
                      <span className="font-mono tabular-nums">
                        {p.specifications.energyKWh > 0 ? `${p.specifications.energyKWh} kWh` : '—'}
                      </span>
                    ),
                  },
                  {
                    label: t.catalog.specs.efficiency,
                    render: (p: Product) => (
                      <span className="font-mono tabular-nums">{p.specifications.efficiency || '—'}</span>
                    ),
                  },
                  {
                    label: t.catalog.specs.warranty,
                    render: (p: Product) => getLocalized(p.warranty, lang),
                  },
                ].map((row, idx) => (
                  <tr key={row.label} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F7FA]/60'}>
                    <th className="p-4 font-medium text-[#102D50]/70">{row.label}</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-4 text-[#102D50]">
                        {row.render(p)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="bg-white">
                  <th className="p-4" />
                  {products.map((p) => (
                    <td key={p.id} className="p-4">
                      <Link
                        to={`/quote?product=${encodeURIComponent(getLocalized(p.name, lang))}&model=${encodeURIComponent(
                          p.model
                        )}&productId=${encodeURIComponent(p.id)}`}
                        className="w-full h-10 inline-flex items-center justify-center text-xs font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
                      >
                        {t.common.requestQuote}
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
