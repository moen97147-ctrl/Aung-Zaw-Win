import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SEED_ARTICLES } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { getArticleBySlug } from '../services/api';
import type { Article } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t, isAdmin } = useApp();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) return;
      setLoading(true);
      try {
        const remote = await getArticleBySlug(slug, isAdmin);
        if (active && remote) {
          setArticle(remote);
        } else if (active) {
          const fallback = SEED_ARTICLES.find((a) => a.slug === slug);
          setArticle(fallback ? { ...fallback, createdAt: null, updatedAt: null } : null);
        }
      } catch {
        if (active) {
          const fallback = SEED_ARTICLES.find((a) => a.slug === slug);
          setArticle(fallback ? { ...fallback, createdAt: null, updatedAt: null } : null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug, isAdmin]);

  const jsonLd = useMemo(() => {
    if (!article) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title.en,
      description: article.seoDescription || article.excerpt.en,
      datePublished: article.publishedDate,
      image: article.featuredImage,
      publisher: {
        '@type': 'Organization',
        name: 'XING TAI Solar Service Center',
      },
    };
  }, [article]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-sm text-[#102D50]/60">
        {t.common.loading}
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#102D50]">{t.common.noResults}</h1>
        <Link to="/news" className="mt-5 inline-flex items-center gap-2 text-sm text-[#2391FF] font-semibold">
          <ArrowLeft className="w-4 h-4" />
          {t.news.backToNews}
        </Link>
      </div>
    );
  }

  const title = getLocalized(article.title, lang);

  return (
    <>
      <SeoHead
        title={article.seoTitle || `${title} | XING TAI Solar`}
        description={article.seoDescription || getLocalized(article.excerpt, lang)}
        ogType="article"
        ogImage={article.featuredImage}
        structuredData={jsonLd}
      />

      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <Link
          to="/news"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2391FF] hover:underline mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t.news.backToNews}
        </Link>

        <p className="text-xs text-[#102D50]/60">
          {article.category} · <span className="font-mono">{article.publishedDate}</span>
        </p>
        <h1 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102D50] tracking-tight leading-tight">
          {title}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#102D50]/72 leading-relaxed">
          {getLocalized(article.excerpt, lang)}
        </p>

        {article.featuredImage && (
          <div className="mt-6 sm:mt-8 aspect-[16/9] rounded-xl overflow-hidden border border-[#102D50]/10">
            <ResilientImage
              src={article.featuredImage}
              alt={title}
              priority
              containerClassName="w-full h-full"
            />
          </div>
        )}

        <div className="mt-8 sm:mt-10 text-[15px] sm:text-[15.5px] text-[#102D50]/85 leading-[1.8] whitespace-pre-line">
          {getLocalized(article.content, lang)}
        </div>

        <div className="mt-10 sm:mt-14 pt-8 border-t border-[#102D50]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#102D50]/72">
            {lang === 'my'
              ? 'ဤအကြောင်းအရာနှင့်ပတ်သက်၍ အင်ဂျင်နီယာများနှင့် ဆွေးနွေးလိုပါသလား?'
              : 'Have a question about sizing a system for your property?'}
          </p>
          <Link
            to="/quote"
            className="w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg whitespace-nowrap"
          >
            {t.common.requestQuote}
          </Link>
        </div>
      </article>
    </>
  );
}
