import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SEED_ARTICLES } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listArticles } from '../services/api';
import type { Article } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function NewsPage() {
  const { lang, t } = useApp();
  const [articles, setArticles] = useState<Article[]>(
    SEED_ARTICLES.map((a) => ({ ...a, createdAt: null, updatedAt: null }))
  );
  const [category, setCategory] = useState('all');

  useEffect(() => {
    listArticles(true)
      .then((rows) => {
        if (rows.length > 0) setArticles(rows);
      })
      .catch(() => {});
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(articles.map((a) => a.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [articles]);

  const visible = category === 'all' ? articles : articles.filter((a) => a.category === category);

  return (
    <>
      <SeoHead
        title={`${t.news.title} | XING TAI Solar Service Center`}
        description={t.news.subtitle}
      />

      <section className="bg-[#F5F7FA] border-b border-[#102D50]/10 py-10 sm:py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-[#2391FF]">{t.nav.news}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-[#102D50] tracking-tight">
            {t.news.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#102D50]/70 max-w-2xl leading-relaxed">
            {t.news.subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 border-b border-[#102D50]/10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#102D50] text-white'
                  : 'bg-[#F5F7FA] text-[#102D50]/75 hover:bg-[#EDF2F7]'
              }`}
            >
              {cat === 'all' ? t.common.all : cat}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="mt-10 p-10 bg-[#F5F7FA] rounded-xl text-center text-sm text-[#102D50]/70">
            {t.news.empty}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {visible.map((art) => (
              <Link
                key={art.id}
                to={`/news/${art.slug}`}
                className="group flex flex-col bg-white border border-[#102D50]/12 rounded-xl overflow-hidden hover:border-[#2391FF]/50 transition-colors"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <ResilientImage
                    src={art.featuredImage}
                    alt={getLocalized(art.title, lang)}
                    containerClassName="w-full h-full"
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  <p className="text-xs text-[#102D50]/55">
                    {art.category} · <span className="font-mono">{art.publishedDate}</span>
                  </p>
                  <h2 className="mt-2 text-lg font-bold text-[#102D50] leading-snug group-hover:text-[#2391FF] transition-colors">
                    {getLocalized(art.title, lang)}
                  </h2>
                  <p className="mt-2 text-sm text-[#102D50]/72 line-clamp-3 flex-1 leading-relaxed">
                    {getLocalized(art.excerpt, lang)}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2391FF]">
                    {t.news.readArticle}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
