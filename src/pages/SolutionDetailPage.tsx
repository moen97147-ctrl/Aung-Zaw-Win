import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SEED_SERVICES, SEED_SOLUTIONS } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listProducts, listServices, listSolutions } from '../services/api';
import type { Product, ServiceItem, SolutionItem } from '../types/models';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';

export function SolutionDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useApp();

  const [solutions, setSolutions] = useState<SolutionItem[]>(
    SEED_SOLUTIONS.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<ServiceItem[]>(
    SEED_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );

  useEffect(() => {
    Promise.allSettled([listSolutions(true), listProducts(true), listServices(true)]).then(
      ([solRes, prodRes, svcRes]) => {
        if (solRes.status === 'fulfilled' && solRes.value.length > 0) setSolutions(solRes.value);
        if (prodRes.status === 'fulfilled') setProducts(prodRes.value);
        if (svcRes.status === 'fulfilled' && svcRes.value.length > 0) setServices(svcRes.value);
      }
    );
  }, []);

  const solution = solutions.find((s) => s.slug === slug) || solutions[0];
  const title = getLocalized(solution.title, lang);
  const benefits = lang === 'my' && solution.benefitsMy.length ? solution.benefitsMy : solution.benefitsEn;

  const recommended = products.filter(
    (p) =>
      solution.recommendedProductIds.includes(p.id) ||
      solution.recommendedProductIds.includes(p.slug)
  );
  const relatedServices = services.filter((s) =>
    solution.relatedServiceSlugs.includes(s.slug)
  );

  return (
    <>
      <SeoHead
        title={`${title} | XING TAI Solar Service Center`}
        description={getLocalized(solution.summary, lang)}
        ogImage={solution.image}
      />

      <section className="relative bg-[#0B203A] text-white overflow-hidden">
        <img
          src={solution.image}
          alt={title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-22">
          <Link
            to="/solutions"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7CC2FF] hover:underline mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.nav.viewAllSolutions}
          </Link>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight max-w-3xl">
            {title}
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-white/85 max-w-2xl leading-relaxed">
            {getLocalized(solution.summary, lang)}
          </p>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-10 sm:space-y-14">
        {/* Intro + Benefits */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#102D50] tracking-tight">
                {lang === 'my' ? 'စနစ်အကျဉ်းချုပ်' : 'System Overview'}
              </h2>
              <p className="mt-3 text-[15px] text-[#102D50]/78 leading-relaxed whitespace-pre-line">
                {getLocalized(solution.introduction, lang)}
              </p>
            </div>

            <div className="p-5 sm:p-6 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl">
              <h3 className="text-base font-semibold text-[#102D50]">
                {lang === 'my' ? 'ပုံမှန်စနစ်ဖွဲ့စည်းပုံ' : 'Typical System Configuration'}
              </h3>
              <p className="mt-2 text-sm text-[#102D50]/78 leading-relaxed whitespace-pre-line">
                {getLocalized(solution.typicalConfig, lang)}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#102D50]">
              {lang === 'my' ? 'အဓိကအကျိုးကျေးဇူးများ' : 'Key Engineering Benefits'}
            </h2>
            <ul className="space-y-3">
              {benefits.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-[#102D50]/82">
                  <Check className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 border-t border-[#102D50]/10">
              <Link
                to={`/quote?type=system_quote&message=${encodeURIComponent(
                  `Interested in ${solution.title.en}`
                )}`}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.common.requestQuote}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Recommended Products from Firestore */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-[#102D50] tracking-tight">
              {lang === 'my' ? 'အကြံပြုထုတ်ကုန်များ' : 'Recommended Products'}
            </h2>
            <Link to="/products" className="text-xs font-semibold text-[#2391FF] hover:underline whitespace-nowrap">
              {t.nav.viewAllProducts} →
            </Link>
          </div>
          {recommended.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommended.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="p-6 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl text-sm text-[#102D50]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span>{t.home.catalogPendingBody}</span>
              <Link to="/products" className="text-xs font-semibold text-[#2391FF] whitespace-nowrap">
                {t.nav.viewAllProducts} →
              </Link>
            </div>
          )}
        </section>

        {/* Related Services */}
        {relatedServices.length > 0 && (
          <section className="pt-10 border-t border-[#102D50]/10">
            <h2 className="text-xl font-bold text-[#102D50] mb-5">
              {lang === 'my' ? 'ဆက်စပ်ဝန်ဆောင်မှုများ' : 'Related Services'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedServices.map((svc) => (
                <Link
                  key={svc.id}
                  to={`/services/${svc.slug}`}
                  className="p-5 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl hover:border-[#2391FF]/40 transition-colors"
                >
                  <h3 className="text-sm font-semibold text-[#102D50]">
                    {getLocalized(svc.title, lang)}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#102D50]/70 leading-relaxed">
                    {getLocalized(svc.summary, lang)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Switch other solutions */}
        <section className="pt-10 border-t border-[#102D50]/10">
          <div className="flex flex-wrap gap-2">
            {solutions.map((s) => (
              <Link
                key={s.id}
                to={`/solutions/${s.slug}`}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  s.slug === solution.slug
                    ? 'bg-[#102D50] text-white'
                    : 'bg-[#F5F7FA] text-[#102D50]/75 hover:bg-[#EDF2F7]'
                }`}
              >
                {getLocalized(s.title, lang)}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
