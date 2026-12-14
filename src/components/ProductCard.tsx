import { Link } from 'react-router-dom';
import { Check, GitCompareArrows } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatCompactMMK, getLocalized } from '../lib/format';
import type { Category, Product } from '../types/models';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  categories?: Category[];
  onCompareLimit?: () => void;
}

export function ProductCard({ product, categories, onCompareLimit }: ProductCardProps) {
  const { lang, t, compareIds, toggleCompare, navCategories } = useApp();
  const isCompared = compareIds.includes(product.id);
  const catList = categories && categories.length > 0 ? categories : navCategories;
  const category = catList.find((c) => c.id === product.categoryId || c.slug === product.categoryId);

  const availTone: Record<Product['availability'], string> = {
    in_stock: 'text-emerald-700',
    low_stock: 'text-amber-700',
    pre_order: 'text-[#2391FF]',
    out_of_stock: 'text-rose-700',
  };

  const specParts: string[] = [];
  if (product.specifications.powerKW > 0) {
    specParts.push(
      product.specifications.powerKW < 1
        ? `${Math.round(product.specifications.powerKW * 1000)}W`
        : `${product.specifications.powerKW} kW`
    );
  }
  if (product.specifications.voltage) specParts.push(product.specifications.voltage);
  if (product.specifications.energyKWh > 0) specParts.push(`${product.specifications.energyKWh} kWh`);
  else if (product.specifications.capacityAh > 0) specParts.push(`${product.specifications.capacityAh} Ah`);

  const title = getLocalized(product.name, lang);
  const quoteHref = `/quote?product=${encodeURIComponent(title)}&model=${encodeURIComponent(
    product.model
  )}&productId=${encodeURIComponent(product.id)}`;

  const handleCompare = () => {
    const res = toggleCompare(product.id);
    if (res.limitReached && onCompareLimit) {
      onCompareLimit();
    }
  };

  return (
    <article className="group flex flex-col bg-white border border-[#102D50]/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#2391FF]/40">
      <Link to={`/products/${product.slug}`} className="block relative aspect-[4/3] w-full overflow-hidden">
        <ResilientImage
          src={product.images?.[0]}
          alt={title}
          fit="contain"
          containerClassName="w-full h-full"
          className="transition-transform duration-300 group-hover:scale-[1.03]"
          fallbackLabel={product.model}
        />
      </Link>

      <div className="flex-1 flex flex-col p-4 sm:p-5">
        {/* Clean unboxed metadata (zero-pill rule) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#102D50]/60">
          <span>{category ? getLocalized(category.name, lang) : product.categoryId}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{product.model}</span>
          <span aria-hidden="true">·</span>
          <span className={`font-medium ${availTone[product.availability]}`}>
            {t.availability[product.availability]}
          </span>
        </div>

        <Link to={`/products/${product.slug}`} className="mt-2 block">
          <h3 className="text-[16px] font-semibold text-[#102D50] leading-snug line-clamp-2 group-hover:text-[#2391FF] transition-colors">
            {title}
          </h3>
        </Link>

        {specParts.length > 0 && (
          <p className="mt-2 text-xs text-[#102D50]/65 font-mono tabular-nums">
            {specParts.join(' · ')}
          </p>
        )}

        <div className="mt-auto pt-4 border-t border-[#102D50]/8 flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] text-[#102D50]/55">{t.common.publicPrice}</p>
            <p className="font-mono tabular-nums text-[17px] font-semibold text-[#102D50]">
              {formatCompactMMK(product.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCompare}
            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isCompared
                ? 'bg-[#2391FF]/12 text-[#127CE6]'
                : 'text-[#102D50]/65 hover:text-[#102D50] hover:bg-[#F5F7FA]'
            }`}
          >
            {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompareArrows className="w-3.5 h-3.5" />}
            <span>{isCompared ? t.common.compareAdded : t.common.compareAdd}</span>
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
          <Link
            to={`/products/${product.slug}`}
            className="h-10 sm:h-9 px-2 inline-flex items-center justify-center text-xs font-semibold text-[#102D50] border border-[#102D50]/18 rounded-lg hover:bg-[#F5F7FA] transition-colors whitespace-nowrap"
          >
            {t.common.viewDetails}
          </Link>
          <Link
            to={quoteHref}
            className="h-10 sm:h-9 px-2 inline-flex items-center justify-center text-xs font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors whitespace-nowrap"
          >
            {t.common.requestQuote}
          </Link>
        </div>
      </div>
    </article>
  );
}
