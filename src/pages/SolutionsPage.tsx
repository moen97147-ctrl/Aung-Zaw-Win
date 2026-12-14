import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SEED_SOLUTIONS } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listSolutions } from '../services/api';
import type { SolutionItem } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function SolutionsPage() {
  const { lang, t } = useApp();
  const [solutions, setSolutions] = useState<SolutionItem[]>(
    SEED_SOLUTIONS.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );

  useEffect(() => {
    listSolutions(true)
      .then((rows) => {
        if (rows.length > 0) setSolutions(rows);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <SeoHead
        title={`${t.home.solutionsKicker} | XING TAI Solar Service Center`}
        description={t.home.solutionsSubtitle}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-18">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.home.solutionsKicker}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {t.home.solutionsTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/78 max-w-2xl leading-relaxed">
            {t.home.solutionsSubtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {solutions.map((sol, idx) => (
            <Link
              key={sol.id}
              to={`/solutions/${sol.slug}`}
              className="group flex flex-col bg-white border border-[#102D50]/12 rounded-xl overflow-hidden hover:border-[#2391FF]/50 transition-all hover:-translate-y-0.5"
            >
              <div className="aspect-[16/10] overflow-hidden">
                <ResilientImage
                  src={sol.image}
                  alt={getLocalized(sol.title, lang)}
                  containerClassName="w-full h-full"
                  className="transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <span className="font-mono text-xs text-[#2391FF]">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <h2 className="mt-1 text-lg font-bold text-[#102D50] group-hover:text-[#2391FF] transition-colors">
                  {getLocalized(sol.title, lang)}
                </h2>
                <p className="mt-2 text-sm text-[#102D50]/72 leading-relaxed flex-1">
                  {getLocalized(sol.summary, lang)}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2391FF]">
                  {t.common.learnMore}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
