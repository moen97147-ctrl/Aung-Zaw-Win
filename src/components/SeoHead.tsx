import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  structuredData?: Record<string, unknown> | null;
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

export function SeoHead({ title, description, ogType = 'website', ogImage, structuredData }: SeoHeadProps) {
  useEffect(() => {
    document.title = title;
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });

    if (ogImage) {
      const absImg = ogImage.startsWith('http') ? ogImage : `${window.location.origin}${ogImage}`;
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: absImg });
      upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: absImg });
    }

    let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonicalUrl;

    const existingJson = document.head.querySelector('script[data-dynamic-ld="true"]');
    if (existingJson) existingJson.remove();
    if (structuredData) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-dynamic-ld', 'true');
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }

    return () => {
      const cleanup = document.head.querySelector('script[data-dynamic-ld="true"]');
      if (cleanup) cleanup.remove();
    };
  }, [title, description, ogType, ogImage, structuredData]);

  return null;
}
