import {
  apiRequest,
  ApiError,
  downloadAuthenticatedBlob,
  isBackendUnavailableError,
  uploadFormDataWithProgress,
} from '../lib/apiClient';
import {
  clampText,
  generateInquiryReference,
  generateJobApplicationReference,
  isSafeUrlOrPath,
  isValidOptionalEmail,
  isValidPhone,
  slugify,
  toTimestampMillis,
} from '../lib/format';
import {
  ASSETS,
  DEFAULT_HERO_BANNERS,
  DEFAULT_SITE_SETTINGS,
  LEGACY_ALL_IN_ONE_10KW_URL,
  LEGACY_ALL_IN_ONE_3KW_URL,
  LEGACY_ALL_IN_ONE_6KW_URL,
  LEGACY_BATTERY400_URL,
  LEGACY_BATTERY600_URL,
  LEGACY_INVERTER_10KW_URL,
  LEGACY_INVERTER_15KW_URL,
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_DOWNLOADS,
  SEED_FAQS,
  SEED_JOB_POSITIONS,
  SEED_PRODUCTS,
  SEED_PROJECTS,
  SEED_REVIEWS,
  SEED_SERVICES,
  SEED_SOLUTIONS,
} from '../data/seedData';
import type {
  ApplicationAttachment,
  Article,
  BannerSlide,
  Category,
  DownloadItem,
  EmploymentType,
  FaqItem,
  Inquiry,
  InquiryStatus,
  InquiryType,
  JobApplication,
  JobApplicationStatus,
  JobPosition,
  JobPositionStatus,
  PopupCampaign,
  PopupCampaignType,
  PopupDisplayFrequency,
  Product,
  Project,
  ReviewItem,
  ServiceItem,
  SiteSettings,
  SolutionItem,
  VisitorAnalyticsData,
} from '../types/models';

const RATE_LIMIT_KEY = 'xt_last_inquiry_ts';
const CAREER_RATE_LIMIT_KEY = 'xt_last_career_app_ts';
const RATE_LIMIT_WINDOW_MS = 25000;

function sortByOrder<T extends { sortOrder?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
}

async function fetchCollection<T>(
  colName: string,
  onlyPublished: boolean,
  previewFallback: T[] | null = null
): Promise<T[]> {
  try {
    const flag = onlyPublished ? '1' : '0';
    const res = await apiRequest<{ items?: T[] }>(
      `/api/collection/${encodeURIComponent(colName)}?published=${flag}`
    );
    return Array.isArray(res.items) ? res.items : [];
  } catch (err) {
    if (onlyPublished && previewFallback !== null && isBackendUnavailableError(err)) {
      return previewFallback;
    }
    throw err;
  }
}

const LEGACY_PRODUCT_IMAGE_MAP: Record<string, string> = {
  [LEGACY_BATTERY400_URL]: ASSETS.battery400,
  [LEGACY_BATTERY600_URL]: ASSETS.battery600,
  [LEGACY_ALL_IN_ONE_6KW_URL]: ASSETS.allInOne6kw,
  [LEGACY_ALL_IN_ONE_10KW_URL]: ASSETS.allInOne10kw,
  [LEGACY_ALL_IN_ONE_3KW_URL]: ASSETS.allInOne3kw,
  [LEGACY_INVERTER_15KW_URL]: ASSETS.inverter15kw,
  [LEGACY_INVERTER_10KW_URL]: ASSETS.inverter10kw,
};

function stripPureSineText(input: string): string {
  let out = input;
  if (out && /pure\s*sine|sine\s*wave/i.test(out)) {
    out = out
      .replace(/Hybrid\s+Pure\s+Sine\s+Wave\s+Solar\s+Inverter/gi, 'Hybrid Solar Inverter')
      .replace(/Hybrid\s+Pure\s+Sine\s+Wave\s+Inverter/gi, 'Hybrid Solar Inverter')
      .replace(/Pure\s+Sine\s+Wave\s+Hybrid\s+Solar\s+Inverter/gi, 'hybrid solar inverter')
      .replace(/Pure\s+Sine\s+Wave\s+Hybrid\s+Inverter/gi, 'hybrid solar inverter')
      .replace(/Pure\s+Sine\s+Wave\s+Solar\s+Inverters/g, 'Hybrid Solar Inverters')
      .replace(/pure\s+sine\s+wave\s+solar\s+inverters/gi, 'hybrid solar inverters')
      .replace(/Pure\s+Sine\s+Wave\s+Solar\s+Inverter/g, 'Hybrid Solar Inverter')
      .replace(/pure\s+sine\s+wave\s+solar\s+inverter/gi, 'hybrid solar inverter')
      .replace(/Pure\s+Sine\s+Wave\s+Inverters/g, 'Hybrid Solar Inverters')
      .replace(/pure\s+sine\s+wave\s+inverters/gi, 'hybrid solar inverters')
      .replace(/Pure\s+Sine\s+Wave\s+Inverter/g, 'Hybrid Solar Inverter')
      .replace(/pure\s+sine\s+wave\s+inverter/gi, 'hybrid solar inverter')
      .replace(/Hybrid\s+Pure\s+Sine\s+Wave\s+ဆိုလာအင်ဗာတာ/g, 'Hybrid ဆိုလာအင်ဗာတာ')
      .replace(/Hybrid\s+Pure\s+Sine\s+Wave\s+အင်ဗာတာ/g, 'Hybrid ဆိုလာအင်ဗာတာ')
      .replace(/Pure\s+Sine\s+Wave\s+ဆိုလာအင်ဗာတာ/g, 'Hybrid ဆိုလာအင်ဗာတာ')
      .replace(/Pure\s+Sine\s+Wave\s+အင်ဗာတာ/g, 'Hybrid ဆိုလာအင်ဗာတာ')
      .replace(/pure\s+sine\s+wave\s+380\/400V\s+AC\s+output/gi, 'stable 380/400V 3-phase AC output')
      .replace(/380\/400V\s+Pure\s+Sine\s+Wave\s+AC\s+အထွက်/g, 'တည်ငြိမ်သော 380/400V 3-Phase AC အထွက်')
      .replace(/Clean\s+pure\s+sine\s+wave\s+output/gi, 'Clean, stable hybrid AC output')
      .replace(/High-surge\s+pure\s+sine\s+wave\s+output/gi, 'High-surge hybrid inverter output')
      .replace(/Pure\s+Sine\s+Wave\s+လျှပ်စစ်/g, 'တည်ငြိမ်သော AC လျှပ်စစ်')
      .replace(/pure\s+sine\s+wave\s+all-in-one/gi, 'hybrid all-in-one')
      .replace(/pure\s+sine\s+wave\s+system/gi, 'hybrid solar system')
      .replace(/\bPure\s+Sine\s+Wave\b/gi, 'Hybrid');
  }
  if (out && /585\s*W|20\.48\s*kWh/i.test(out)) {
    out = out
      .replace(/585W\s+N-Type\s+Monocrystalline\s+Bifacial\s+Solar\s+Panel/gi, '640W Bifacial Solar Panel')
      .replace(/585W\s+N-Type\s+TOPCon\s+bifacial\s+modules/gi, '630W & 640W Bifacial solar modules')
      .replace(/585W\s+N-Type\s+TOPCon\s+bifacial/gi, '630W & 640W Bifacial')
      .replace(/585W\s+N-Type\s+bifacial\s+panels/gi, '630W & 640W Bifacial panels')
      .replace(/585W\s+N-Type\s+bifacial/gi, '630W & 640W Bifacial')
      .replace(/585W\s+N-Type/gi, '630W / 640W Bifacial')
      .replace(/585W\s+Bifacial\s+Solar\s+Panel/gi, '640W Bifacial Solar Panel')
      .replace(/585W\s+Bifacial/gi, '630W Bifacial')
      .replace(/585\s*W/gi, '630W')
      .replace(/20\.48\s*kWh\s*\(400Ah\)/gi, '21 kWh (400Ah)');
  }
  if (
    out &&
    /အစိုးရမီး|နှစ်ဖက်စု[တ်ပ်]|မီးအကာအကွယ်|မီတာဘောက်|ဝန်ဆောင်မှု\s*စင်တာ/i.test(out)
  ) {
    out = out
      .replace(/အစိုးရမီး/g, 'EPC မီး')
      .replace(/နှစ်ဖက်စု[တ်ပ်]/g, 'နှစ်ဖက်လှ')
      .replace(/မီးအကာအကွယ်\s*ဘောက်(စ်)?/g, 'မီတာ Box')
      .replace(/မီတာဘောက်(စ်)?/g, 'မီတာ Box')
      .replace(/ဝန်ဆောင်မှု\s*စင်တာ/g, 'ဆားဗစ်စင်တာ');
  }
  if (out && /200Ah|600Ah|10\.24\s*kWh|30\.72\s*kWh|61\.44\s*kWh|40\.96\s*kWh/i.test(out)) {
    out = out
      .replace(/51\.2V\s*200Ah\s*\/\s*400Ah\s*\/\s*600Ah/gi, '51.2V / 400Ah')
      .replace(/200Ah\s*\/\s*400Ah\s*\/\s*600Ah/gi, '400Ah')
      .replace(/51\.2V\s*(?:\/\s*)?(?:200Ah|600Ah)\s*\((?:10\.24|30\.72)\s*kWh\)/gi, '51.2V / 400Ah (21 kWh)')
      .replace(/51\.2V\s+(?:200Ah|600Ah)\s+Lithium/gi, '51.2V 400Ah Lithium')
      .replace(/51\.2V\s*\/\s*(?:200Ah|600Ah)/gi, '51.2V / 400Ah')
      .replace(/3×\s*51\.2V\s*400Ah\s*\(61\.44\s*kWh\)/gi, '3× 51.2V / 400Ah (63 kWh)')
      .replace(/2×\s*51\.2V\s*400Ah\s*\(40\.96\s*kWh\)/gi, '2× 51.2V / 400Ah (42 kWh)')
      .replace(/(?:200Ah|600Ah)\s*\((?:10\.24|30\.72)\s*kWh\)/gi, '400Ah (21 kWh)')
      .replace(/(?:10\.24|30\.72)\s*kWh/gi, '21 kWh')
      .replace(/61\.44\s*kWh/gi, '63 kWh')
      .replace(/40\.96\s*kWh/gi, '42 kWh');
  }
  return out;
}

const SKIP_TEXT_KEYS = new Set([
  'id',
  'slug',
  'productId',
  'categoryId',
  'fileUrl',
  'image',
  'coverImage',
  'featuredImage',
  'datasheetUrl',
  'logoUrl',
]);

function normalizeTextFields<T>(value: T): T {
  if (typeof value === 'string') return stripPureSineText(value) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => normalizeTextFields(item)) as unknown as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const src = value as Record<string, unknown>;
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) {
      const next = SKIP_TEXT_KEYS.has(k) ? v : normalizeTextFields(v);
      out[k] = next;
      if (next !== v) changed = true;
    }
    return (changed ? out : value) as T;
  }
  return value;
}

const SEED_PRODUCT_BY_ID = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
const SEED_CATEGORY_BY_ID = new Map(SEED_CATEGORIES.map((c) => [c.id, c]));
const SEED_BANNER_BY_ID = new Map(DEFAULT_HERO_BANNERS.map((b) => [b.id, b]));
const SEED_SOLUTION_BY_ID = new Map(SEED_SOLUTIONS.map((s) => [s.id, s]));
const SEED_SERVICE_BY_ID = new Map(SEED_SERVICES.map((s) => [s.id, s]));
const SEED_PROJECT_BY_ID = new Map(SEED_PROJECTS.map((p) => [p.id, p]));
const SEED_ARTICLE_BY_ID = new Map(SEED_ARTICLES.map((a) => [a.id, a]));
const SEED_FAQ_BY_ID = new Map(SEED_FAQS.map((f) => [f.id, f]));
const SEED_REVIEW_BY_ID = new Map(SEED_REVIEWS.map((r) => [r.id, r]));
const SEED_DOWNLOAD_BY_ID = new Map(SEED_DOWNLOADS.map((d) => [d.id, d]));

const LEGACY_SOLAR_PANEL_PRODUCT_ID = '585w-ntype-bifacial-panel';
const REPLACEMENT_640W_PRODUCT_ID = '640w-bifacial-solar-panel';
const LEGACY_NON_400AH_BATTERY_IDS = new Set(['xt-battery-51v-200ah', 'xt-battery-51v-600ah']);
const REPLACEMENT_400AH_PRODUCT_ID = 'xt-battery-51v-400ah';

const HYBRID_INVERTER_IDS = new Set([
  '15kw-pure-sine-inverter',
  '10kw-hybrid-solar-inverter',
  '150kw-solar-inverter',
  '130kw-solar-inverter',
]);

function normalizeLegacyProduct(p: Product): Product {
  const cleaned = normalizeTextFields(p);
  const mappedImages = (cleaned.images || []).map((url) => LEGACY_PRODUCT_IMAGE_MAP[url] ?? url);
  const imagesChanged = mappedImages.some((url, idx) => url !== cleaned.images?.[idx]);
  const seed = SEED_PRODUCT_BY_ID.get(cleaned.id);

  let nextName = cleaned.name;
  if (seed && (cleaned.id === '150kw-solar-inverter' || cleaned.id === '130kw-solar-inverter')) {
    if (
      cleaned.name?.en === '150KW Industrial 3-Phase Solar Inverter' ||
      cleaned.name?.en === '130KW Industrial 3-Phase Solar Inverter'
    ) {
      nextName = {
        en: seed.name.en,
        my: cleaned.name.my?.includes('Hybrid') ? cleaned.name.my : seed.name.my,
      };
    }
  }

  const nextCategoryId =
    HYBRID_INVERTER_IDS.has(cleaned.id) && cleaned.categoryId === 'solar-inverter'
      ? 'hybrid-inverter'
      : cleaned.categoryId;

  const nextSlug =
    cleaned.id === '15kw-pure-sine-inverter' && cleaned.slug === '15kw-pure-sine-inverter'
      ? '15kw-hybrid-solar-inverter'
      : cleaned.slug;

  let nextSpecs = cleaned.specifications;
  let nextDescription = cleaned.description;
  let nextImages = imagesChanged ? mappedImages : cleaned.images;

  if (cleaned.id === '10kw-all-in-one') {
    if (nextSpecs?.capacityAh !== 400 || nextSpecs?.energyKWh === 20.5) {
      nextSpecs = { ...nextSpecs, voltage: '51.2V', capacityAh: 400, energyKWh: 21 };
    }
    if (
      nextDescription?.en?.includes('20.48–21 kWh') ||
      nextDescription?.my?.includes('20.48–21 kWh')
    ) {
      nextDescription = {
        en: nextDescription.en.replace(/20\.48–21\s*kWh/g, '21 kWh'),
        my: nextDescription.my.replace(/20\.48–21\s*kWh/g, '21 kWh'),
      };
    }
  } else if (cleaned.id === '6kw-all-in-one') {
    if (nextSpecs?.voltage === '51.2V' || nextSpecs?.capacityAh !== 400) {
      nextSpecs = { ...nextSpecs, voltage: '24V', capacityAh: 400, energyKWh: 10 };
      if (seed) {
        nextDescription = {
          en: /51\.2V|200Ah/i.test(nextDescription.en) ? seed.description.en : nextDescription.en,
          my: /51\.2V|200Ah/i.test(nextDescription.my) ? seed.description.my : nextDescription.my,
        };
      }
    }
  } else if (cleaned.id === '3kw-all-in-one') {
    if (nextSpecs?.voltage === '51.2V' || nextSpecs?.capacityAh !== 400) {
      nextSpecs = { ...nextSpecs, voltage: '12V', capacityAh: 400, energyKWh: 5 };
      if (seed) {
        nextDescription = {
          en: /25\.6V\/51\.2V|100Ah/i.test(nextDescription.en) ? seed.description.en : nextDescription.en,
          my:
            nextDescription.my ===
            'နေရာယူသက်သာပြီး အသံတိတ်ဆိတ်သော 3 kW All In One အိမ်သုံးဆိုလာစနစ်။ မီးလုံး၊ Wi-Fi၊ ကွန်ပျူတာ၊ TV၊ ပန်ကာ၊ ထမင်းပေါင်းအိုးနှင့် ရေခဲသေတ္တာတို့အတွက် အဆင်ပြေပါသည်။'
              ? seed.description.my
              : nextDescription.my,
        };
      }
    }
  } else if (cleaned.id === 'xt-battery-51v-400ah' && seed) {
    if (
      cleaned.name?.en?.includes('Modular') ||
      nextSpecs?.energyKWh !== 21 ||
      nextSpecs?.capacityAh !== 400 ||
      nextSpecs?.phase !== '3-Phase'
    ) {
      nextName = seed.name;
      nextDescription = seed.description;
      nextSpecs = { ...nextSpecs, ...seed.specifications };
      if (
        !nextImages ||
        (nextImages.length <= 1 && (nextImages.length === 0 || nextImages[0] === ASSETS.battery400))
      ) {
        nextImages = seed.images;
      }
    }
  } else if (cleaned.id === 'xt-battery-51v-400ah-single' && seed) {
    if (nextSpecs?.capacityAh !== 400 || nextSpecs?.energyKWh !== 21) {
      nextSpecs = { ...nextSpecs, voltage: '51.2V', capacityAh: 400, energyKWh: 21 };
    }
  }

  const finalImagesChanged =
    nextImages !== cleaned.images &&
    (nextImages.length !== (cleaned.images || []).length ||
      nextImages.some((url, idx) => url !== cleaned.images?.[idx]));

  if (
    finalImagesChanged ||
    nextName !== cleaned.name ||
    nextDescription !== cleaned.description ||
    nextSpecs !== cleaned.specifications ||
    nextCategoryId !== cleaned.categoryId ||
    nextSlug !== cleaned.slug
  ) {
    return {
      ...cleaned,
      slug: nextSlug,
      name: nextName,
      description: nextDescription,
      specifications: nextSpecs,
      categoryId: nextCategoryId,
      images: nextImages,
    };
  }
  return cleaned;
}

function normalizeLegacyCategory(cat: Category): Category {
  const seed = SEED_CATEGORY_BY_ID.get(cat.id);
  const rawDescEn = cat.description?.en || '';
  if (seed && cat.id === 'solar-panel' && /585W|monocrystalline|TOPCon/i.test(rawDescEn)) {
    return normalizeTextFields({ ...cat, description: seed.description });
  }
  if (
    seed &&
    cat.id === 'lithium-battery' &&
    /200Ah|600Ah|10\.24|30\.72|10kWh/i.test(rawDescEn)
  ) {
    return normalizeTextFields({ ...cat, description: seed.description });
  }
  return normalizeTextFields(cat);
}

function normalizeLegacyBanner(banner: BannerSlide): BannerSlide {
  const seed = SEED_BANNER_BY_ID.get(banner.id);
  const rawSubEn = banner.subtitle?.en || '';
  const rawHeadlineEn = banner.headline?.en || '';
  if (
    seed &&
    banner.id === 'banner-commercial' &&
    (/585\s*W|TOPCon/i.test(rawSubEn) || /30\s*kW–150\s*kW/i.test(rawHeadlineEn))
  ) {
    return normalizeTextFields({
      ...banner,
      headline: seed.headline,
      subtitle: seed.subtitle,
    });
  }
  if (
    seed &&
    banner.id === 'banner-storage' &&
    /200Ah|600Ah|10\.24|30\.72|Modular/i.test(`${rawHeadlineEn} ${rawSubEn}`)
  ) {
    return normalizeTextFields({
      ...banner,
      headline: seed.headline,
      subtitle: seed.subtitle,
    });
  }
  return normalizeTextFields(banner);
}

function normalizeLegacySolution(sol: SolutionItem): SolutionItem {
  const seed = SEED_SOLUTION_BY_ID.get(sol.id);
  const combinedEn = `${sol.summary?.en || ''} ${sol.introduction?.en || ''} ${sol.typicalConfig?.en || ''}`;
  const hasLegacySolutionCopy =
    seed &&
    (/585\s*W|200Ah|600Ah|10\.24|30\.72|5kW–15kW|30kW–200kW|45kW–120kW|12kW–20kW|5kW\s+All-In-One|8kW\s+Hybrid|50kWh|200kWh|80kW–150kW|180×|250×|48V\s*\/\s*51\.2V/i.test(
      combinedEn
    ) ||
      (sol.recommendedProductIds || []).includes(LEGACY_SOLAR_PANEL_PRODUCT_ID) ||
      (sol.recommendedProductIds || []).some((id) => LEGACY_NON_400AH_BATTERY_IDS.has(id)));

  if (hasLegacySolutionCopy && seed) {
    return normalizeTextFields({
      ...sol,
      summary: seed.summary,
      introduction: seed.introduction,
      benefitsEn: seed.benefitsEn,
      benefitsMy: seed.benefitsMy,
      typicalConfig: seed.typicalConfig,
      recommendedProductIds: seed.recommendedProductIds,
    });
  }

  const mappedIds = Array.from(
    new Set(
      (sol.recommendedProductIds || []).map((id) => {
        if (id === LEGACY_SOLAR_PANEL_PRODUCT_ID) return REPLACEMENT_640W_PRODUCT_ID;
        if (LEGACY_NON_400AH_BATTERY_IDS.has(id)) return REPLACEMENT_400AH_PRODUCT_ID;
        return id;
      })
    )
  );
  const idsChanged =
    mappedIds.length !== (sol.recommendedProductIds || []).length ||
    mappedIds.some((id, idx) => id !== sol.recommendedProductIds?.[idx]);

  const cleaned = normalizeTextFields(sol);
  return idsChanged ? { ...cleaned, recommendedProductIds: mappedIds } : cleaned;
}

function normalizeLegacyProject(project: Project): Project {
  const seed = SEED_PROJECT_BY_ID.get(project.id);
  const combinedEn = `${project.title?.en || ''} ${project.capacity || ''} ${project.description?.en || ''} ${project.metrics?.en || ''}`;
  const isLegacyStarterProject =
    seed &&
    /585\s*W|200Ah|600Ah|10\.24|30\.72|40\.96|61\.44|20\.48\s*kWh|60\s*kWh|100\s*kWh|3×\s*51\.2V|5×\s*51\.2V|\b80\s*kW\b|\b50\s*kW\b|\b45\s*kW\b/i.test(
      combinedEn
    ) &&
    (project.id === 'myitkyina-villa-10kw' ||
      project.id === 'waingmaw-warehouse-45kw' ||
      project.id === 'kachin-agro-ground-mount-80kw' ||
      project.id === 'myitkyina-clinic-15kw');

  if (isLegacyStarterProject && seed) {
    return normalizeTextFields({
      ...project,
      title: seed.title,
      capacity: seed.capacity,
      description: seed.description,
      metrics: seed.metrics,
    });
  }
  return normalizeTextFields(project);
}

function normalizeLegacyArticle(article: Article): Article {
  const seed = SEED_ARTICLE_BY_ID.get(article.id);
  const combinedEn = `${article.title?.en || ''} ${article.excerpt?.en || ''} ${article.content?.en || ''}`;
  if (
    seed &&
    /585\s*W|200Ah|600Ah|10\.24|30\.72|5kW–15kW|20kW\+|45\s*kW|50kWh|20\.48\s*kWh/i.test(combinedEn)
  ) {
    return normalizeTextFields({
      ...article,
      title: seed.title,
      excerpt: seed.excerpt,
      content: seed.content,
      seoDescription: seed.seoDescription,
    });
  }
  return normalizeTextFields(article);
}

function normalizeLegacyFaq(faq: FaqItem): FaqItem {
  const seed = SEED_FAQ_BY_ID.get(faq.id);
  const combinedEn = `${faq.question?.en || ''} ${faq.answer?.en || ''}`;
  if (seed && /585\s*W|200Ah|600Ah|10\.24|30\.72|20\.48\s*kWh|10kW\s+All-In-One.*10×/i.test(combinedEn)) {
    return normalizeTextFields({
      ...faq,
      question: seed.question,
      answer: seed.answer,
    });
  }
  return normalizeTextFields(faq);
}

function normalizeLegacyReview(review: ReviewItem): ReviewItem {
  const seed = SEED_REVIEW_BY_ID.get(review.id);
  const combined = `${review.systemInstalled || ''} ${review.quote?.en || ''}`;
  if (seed && /585\s*W|200Ah|600Ah|10\.24|30\.72|60\s*kWh|45\s*kW/i.test(combined)) {
    return normalizeTextFields({
      ...review,
      systemInstalled: seed.systemInstalled,
      quote: seed.quote,
    });
  }
  return normalizeTextFields(review);
}

function normalizeLegacyService(srv: ServiceItem): ServiceItem {
  const seed = SEED_SERVICE_BY_ID.get(srv.id);
  const cleaned = normalizeTextFields(srv);
  if (
    seed &&
    srv.id === 'technical-support' &&
    (srv.image === LEGACY_BATTERY600_URL || srv.image === ASSETS.battery600)
  ) {
    return { ...cleaned, image: seed.image };
  }
  return cleaned;
}

function normalizeLegacyDownload(dl: DownloadItem): DownloadItem {
  const seed = SEED_DOWNLOAD_BY_ID.get(dl.id);
  const combined = `${dl.title?.en || ''} ${dl.productName || ''} ${dl.description?.en || ''}`;
  if (
    seed &&
    (LEGACY_NON_400AH_BATTERY_IDS.has(dl.productId) ||
      /200Ah|600Ah|10\.24|30\.72|Modular\s+51\.2V/i.test(combined))
  ) {
    return normalizeTextFields({
      ...dl,
      title: seed.title,
      description: seed.description,
      productId: seed.productId,
      productName: seed.productName,
    });
  }
  return normalizeTextFields(dl);
}

// ============================================================================
// PUBLIC & ADMIN READS
// ============================================================================

function processPublicProducts(normalized: Product[]): Product[] {
  const has640W = normalized.some((p) => p.id === REPLACEMENT_640W_PRODUCT_ID);
  const replacement640 = SEED_PRODUCT_BY_ID.get(REPLACEMENT_640W_PRODUCT_ID);
  const has400Ah = normalized.some((p) => p.id === REPLACEMENT_400AH_PRODUCT_ID);
  const replacement400 = SEED_PRODUCT_BY_ID.get(REPLACEMENT_400AH_PRODUCT_ID);
  const filtered: Product[] = [];
  const seenIds = new Set<string>();

  for (const item of normalized) {
    if (item.id === LEGACY_SOLAR_PANEL_PRODUCT_ID) {
      if (!has640W && replacement640 && !seenIds.has(REPLACEMENT_640W_PRODUCT_ID)) {
        seenIds.add(REPLACEMENT_640W_PRODUCT_ID);
        filtered.push({ ...replacement640, sortOrder: item.sortOrder ?? replacement640.sortOrder });
      }
      continue;
    }
    if (LEGACY_NON_400AH_BATTERY_IDS.has(item.id)) {
      if (!has400Ah && replacement400 && !seenIds.has(REPLACEMENT_400AH_PRODUCT_ID)) {
        seenIds.add(REPLACEMENT_400AH_PRODUCT_ID);
        filtered.push({ ...replacement400, sortOrder: item.sortOrder ?? replacement400.sortOrder });
      }
      continue;
    }
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      filtered.push(item);
    }
  }

  return sortByOrder(filtered);
}

export async function listProducts(onlyPublished = true): Promise<Product[]> {
  const rows = await fetchCollection<Product>(
    'products',
    onlyPublished,
    onlyPublished ? SEED_PRODUCTS.map((p) => ({ ...p, createdAt: null, updatedAt: null })) : null
  );
  const normalized = rows.map(normalizeLegacyProduct);
  return onlyPublished ? processPublicProducts(normalized) : sortByOrder(normalized);
}

export interface PublicHomeBootstrap {
  banners: BannerSlide[];
  categories: Category[];
  products: Product[];
  solutions: SolutionItem[];
  services: ServiceItem[];
  projects: Project[];
  reviews: ReviewItem[];
  articles: Article[];
  faqs: FaqItem[];
}

export async function fetchPublicHomeBootstrap(): Promise<PublicHomeBootstrap> {
  try {
    const res = await apiRequest<Partial<PublicHomeBootstrap>>('/api/public/bootstrap');
    return {
      banners: sortByOrder((res.banners || []).map(normalizeLegacyBanner)),
      categories: sortByOrder((res.categories || []).map(normalizeLegacyCategory)),
      products: processPublicProducts((res.products || []).map(normalizeLegacyProduct)),
      solutions: sortByOrder((res.solutions || []).map(normalizeLegacySolution)),
      services: sortByOrder((res.services || []).map(normalizeLegacyService)),
      projects: (res.projects || [])
        .map(normalizeLegacyProject)
        .sort((a, b) => (b.installationDate || '').localeCompare(a.installationDate || '')),
      reviews: sortByOrder((res.reviews || []).map(normalizeLegacyReview)),
      articles: (res.articles || [])
        .map(normalizeLegacyArticle)
        .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || '')),
      faqs: sortByOrder((res.faqs || []).map(normalizeLegacyFaq)),
    };
  } catch (err) {
    if (isBackendUnavailableError(err)) {
      return {
        banners: sortByOrder(DEFAULT_HERO_BANNERS.map((b) => ({ ...b, createdAt: null, updatedAt: null }))),
        categories: sortByOrder(SEED_CATEGORIES.map((c) => ({ ...c, createdAt: null, updatedAt: null }))),
        products: processPublicProducts(
          SEED_PRODUCTS.map((p) => ({ ...p, createdAt: null, updatedAt: null }))
        ),
        solutions: sortByOrder(SEED_SOLUTIONS.map((s) => ({ ...s, createdAt: null, updatedAt: null }))),
        services: sortByOrder(SEED_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null }))),
        projects: SEED_PROJECTS.map((p) => ({ ...p, createdAt: null, updatedAt: null })).sort((a, b) =>
          (b.installationDate || '').localeCompare(a.installationDate || '')
        ),
        reviews: sortByOrder(SEED_REVIEWS.map((r) => ({ ...r, createdAt: null, updatedAt: null }))),
        articles: SEED_ARTICLES.map((a) => ({ ...a, createdAt: null, updatedAt: null })).sort((a, b) =>
          (b.publishedDate || '').localeCompare(a.publishedDate || '')
        ),
        faqs: sortByOrder(SEED_FAQS.map((f) => ({ ...f, createdAt: null, updatedAt: null }))),
      };
    }
    throw err;
  }
}

export interface AdminBootstrapData {
  products: Product[];
  categories: Category[];
  inquiries: Inquiry[];
  banners: BannerSlide[];
  solutions: SolutionItem[];
  services: ServiceItem[];
  projects: Project[];
  articles: Article[];
  faqs: FaqItem[];
  reviews: ReviewItem[];
  downloads: DownloadItem[];
  jobPositions: JobPosition[];
  jobApplications: JobApplication[];
  popupCampaigns: PopupCampaign[];
  todayVisitorViews?: number;
  messengerUnreadCount?: number;
}

export async function fetchAdminBootstrap(): Promise<AdminBootstrapData> {
  const res = await apiRequest<Partial<AdminBootstrapData>>('/api/admin/bootstrap');
  return {
    products: sortByOrder((res.products || []).map(normalizeLegacyProduct)),
    categories: sortByOrder((res.categories || []).map(normalizeLegacyCategory)),
    inquiries: (res.inquiries || []).sort(
      (a, b) => toTimestampMillis(b.createdAt) - toTimestampMillis(a.createdAt)
    ),
    banners: sortByOrder((res.banners || []).map(normalizeLegacyBanner)),
    solutions: sortByOrder((res.solutions || []).map(normalizeLegacySolution)),
    services: sortByOrder((res.services || []).map(normalizeLegacyService)),
    projects: (res.projects || [])
      .map(normalizeLegacyProject)
      .sort((a, b) => (b.installationDate || '').localeCompare(a.installationDate || '')),
    articles: (res.articles || [])
      .map(normalizeLegacyArticle)
      .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || '')),
    faqs: sortByOrder((res.faqs || []).map(normalizeLegacyFaq)),
    reviews: sortByOrder((res.reviews || []).map(normalizeLegacyReview)),
    downloads: (res.downloads || []).map(normalizeLegacyDownload),
    jobPositions: (res.jobPositions || []).sort(
      (a, b) => toTimestampMillis(b.createdAt) - toTimestampMillis(a.createdAt)
    ),
    jobApplications: (res.jobApplications || []).sort(
      (a, b) => toTimestampMillis(b.submittedAt) - toTimestampMillis(a.submittedAt)
    ),
    popupCampaigns: (res.popupCampaigns || []).sort((a, b) => {
      const orderDiff = (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
      if (orderDiff !== 0) return orderDiff;
      return toTimestampMillis(b.updatedAt) - toTimestampMillis(a.updatedAt);
    }),
    todayVisitorViews: Number(res.todayVisitorViews) || 0,
    messengerUnreadCount: Number(res.messengerUnreadCount) || 0,
  };
}

export async function getProductBySlug(slug: string, allowDraft = false): Promise<Product | null> {
  const safeSlug = slugify(slug, 120);
  const candidateSlugs =
    safeSlug === '15kw-hybrid-solar-inverter'
      ? ['15kw-hybrid-solar-inverter', '15kw-pure-sine-inverter']
      : safeSlug === '15kw-pure-sine-inverter'
        ? ['15kw-pure-sine-inverter', '15kw-hybrid-solar-inverter']
        : !allowDraft && safeSlug === LEGACY_SOLAR_PANEL_PRODUCT_ID
          ? [REPLACEMENT_640W_PRODUCT_ID]
          : !allowDraft && LEGACY_NON_400AH_BATTERY_IDS.has(safeSlug)
            ? [REPLACEMENT_400AH_PRODUCT_ID]
            : [safeSlug];

  try {
    for (const candidate of candidateSlugs) {
      const res = await apiRequest<{ item?: Product | null }>(
        `/api/collection/products/${encodeURIComponent(candidate)}?allowDraft=${allowDraft ? '1' : '0'}`
      );
      if (res.item) {
        return normalizeLegacyProduct(res.item);
      }
    }
    return null;
  } catch (err) {
    if (isBackendUnavailableError(err)) {
      const seedMatch = SEED_PRODUCTS.find(
        (p) => candidateSlugs.includes(p.slug) || candidateSlugs.includes(p.id)
      );
      return seedMatch ? { ...seedMatch, createdAt: null, updatedAt: null } : null;
    }
    throw err;
  }
}

export async function listCategories(onlyPublished = true): Promise<Category[]> {
  const rows = await fetchCollection<Category>(
    'categories',
    onlyPublished,
    onlyPublished ? SEED_CATEGORIES.map((c) => ({ ...c, createdAt: null, updatedAt: null })) : null
  );
  return sortByOrder(rows.map(normalizeLegacyCategory));
}

export async function listProjects(onlyPublished = true): Promise<Project[]> {
  const rows = await fetchCollection<Project>(
    'projects',
    onlyPublished,
    onlyPublished ? SEED_PROJECTS.map((p) => ({ ...p, createdAt: null, updatedAt: null })) : null
  );
  return rows
    .map(normalizeLegacyProject)
    .sort((a, b) => (b.installationDate || '').localeCompare(a.installationDate || ''));
}

export async function listServices(onlyPublished = true): Promise<ServiceItem[]> {
  const rows = await fetchCollection<ServiceItem>(
    'services',
    onlyPublished,
    onlyPublished ? SEED_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null })) : null
  );
  return sortByOrder(rows.map(normalizeLegacyService));
}

export async function listSolutions(onlyPublished = true): Promise<SolutionItem[]> {
  const rows = await fetchCollection<SolutionItem>(
    'solutions',
    onlyPublished,
    onlyPublished ? SEED_SOLUTIONS.map((s) => ({ ...s, createdAt: null, updatedAt: null })) : null
  );
  return sortByOrder(rows.map(normalizeLegacySolution));
}

export async function listArticles(onlyPublished = true): Promise<Article[]> {
  const rows = await fetchCollection<Article>(
    'articles',
    onlyPublished,
    onlyPublished ? SEED_ARTICLES.map((a) => ({ ...a, createdAt: null, updatedAt: null })) : null
  );
  return rows
    .map(normalizeLegacyArticle)
    .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
}

export async function getArticleBySlug(slug: string, allowDraft = false): Promise<Article | null> {
  const safeSlug = slugify(slug, 140);
  try {
    const res = await apiRequest<{ item?: Article | null }>(
      `/api/collection/articles/${encodeURIComponent(safeSlug)}?allowDraft=${allowDraft ? '1' : '0'}`
    );
    return res.item ? normalizeLegacyArticle(res.item) : null;
  } catch (err) {
    if (isBackendUnavailableError(err)) {
      const seedMatch = SEED_ARTICLES.find((a) => a.slug === safeSlug || a.id === safeSlug);
      return seedMatch ? { ...seedMatch, createdAt: null, updatedAt: null } : null;
    }
    throw err;
  }
}

export async function listFaqs(onlyPublished = true): Promise<FaqItem[]> {
  const rows = await fetchCollection<FaqItem>(
    'faqs',
    onlyPublished,
    onlyPublished ? SEED_FAQS.map((f) => ({ ...f, createdAt: null, updatedAt: null })) : null
  );
  return sortByOrder(rows.map(normalizeLegacyFaq));
}

export async function listReviews(onlyPublished = true): Promise<ReviewItem[]> {
  const rows = await fetchCollection<ReviewItem>(
    'reviews',
    onlyPublished,
    onlyPublished ? SEED_REVIEWS.map((r) => ({ ...r, createdAt: null, updatedAt: null })) : null
  );
  return sortByOrder(rows.map(normalizeLegacyReview));
}

export async function listBanners(onlyPublished = true): Promise<BannerSlide[]> {
  const rows = await fetchCollection<BannerSlide>(
    'banners',
    onlyPublished,
    onlyPublished ? DEFAULT_HERO_BANNERS.map((b) => ({ ...b, createdAt: null, updatedAt: null })) : null
  );
  return sortByOrder(rows.map(normalizeLegacyBanner));
}

export async function listDownloads(onlyPublished = true): Promise<DownloadItem[]> {
  const rows = await fetchCollection<DownloadItem>(
    'downloads',
    onlyPublished,
    onlyPublished ? SEED_DOWNLOADS.map((d) => ({ ...d, createdAt: null, updatedAt: null })) : null
  );
  return rows.map(normalizeLegacyDownload);
}

function normalizeLegacySiteSettings(settings: SiteSettings): SiteSettings {
  const cleaned = normalizeTextFields(settings);
  let next = cleaned;
  const enHours = cleaned.businessHours?.en || '';
  if (/8:30\s*AM\s*[–-]\s*6:00\s*PM/i.test(enHours)) {
    next = {
      ...next,
      businessHours: {
        en: 'Mon – Sun: 9:00 AM – 5:30 PM (MMT)',
        my: cleaned.businessHours?.my || 'တနင်္လာ – တနင်္ဂနွေ: နံနက် ၉:၀၀ – ညနေ ၅:၃၀',
      },
    };
  }
  const introEn = next.homepage?.introBody?.en || '';
  if (/5kW–150kW|N-Type solar panels|585W/i.test(introEn)) {
    next = {
      ...next,
      homepage: {
        ...next.homepage,
        introBody: DEFAULT_SITE_SETTINGS.homepage.introBody,
      },
    };
  }
  return next;
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    const res = await apiRequest<{ settings?: SiteSettings | null }>('/api/site-settings');
    if (!res.settings) return null;
    return normalizeLegacySiteSettings(res.settings);
  } catch (err) {
    if (isBackendUnavailableError(err)) {
      return null;
    }
    throw err;
  }
}

// ============================================================================
// INQUIRIES (PUBLIC SUBMIT & ADMIN MANAGEMENT)
// ============================================================================

export async function listInquiries(): Promise<Inquiry[]> {
  const items = await fetchCollection<Inquiry>('inquiries', false);
  return items.sort((a, b) => toTimestampMillis(b.createdAt) - toTimestampMillis(a.createdAt));
}

export interface SubmitInquiryInput {
  inquiryType: InquiryType;
  customerName: string;
  phone: string;
  email: string;
  cityTownship: string;
  productId?: string;
  productName?: string;
  productModel?: string;
  quantity?: number;
  requiredService?: string;
  estimatedCapacity?: string;
  message?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  honeypot?: string;
  formLoadedAtMs?: number;
}

export function checkInquiryRateLimit(): number {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    if (Number.isFinite(elapsed) && elapsed < RATE_LIMIT_WINDOW_MS) {
      return Math.ceil((RATE_LIMIT_WINDOW_MS - elapsed) / 1000);
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

export async function submitPublicInquiry(
  input: SubmitInquiryInput
): Promise<{ id: string; referenceNumber: string }> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('SPAM_DETECTED');
  }
  if (input.formLoadedAtMs && Date.now() - input.formLoadedAtMs < 1500) {
    throw new Error('SPAM_DETECTED');
  }

  const waitSec = checkInquiryRateLimit();
  if (waitSec > 0) {
    throw new Error(`RATE_LIMIT:${waitSec}`);
  }

  const customerName = clampText(input.customerName, 120);
  const phone = clampText(input.phone, 30);
  const email = clampText(input.email, 160);
  const cityTownship = clampText(input.cityTownship, 120);

  if (customerName.length < 2) throw new Error('INVALID_NAME');
  if (!isValidPhone(phone)) throw new Error('INVALID_PHONE');
  if (!isValidOptionalEmail(email)) throw new Error('INVALID_EMAIL');
  if (cityTownship.length < 2) throw new Error('INVALID_CITY');

  const safeAttachmentUrl =
    input.attachmentUrl && (input.attachmentUrl.startsWith('inquiries/') || isSafeUrlOrPath(input.attachmentUrl))
      ? clampText(input.attachmentUrl, 500)
      : '';

  const quantity = Math.min(10000, Math.max(0, Math.round(Number(input.quantity) || 1)));
  const referenceNumber = generateInquiryReference();

  try {
    const res = await apiRequest<{ id: string; referenceNumber: string }>('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify({
        referenceNumber,
        inquiryType: input.inquiryType,
        customerName,
        phone,
        email,
        cityTownship,
        productId: clampText(input.productId || '', 120),
        productName: clampText(input.productName || '', 180),
        productModel: clampText(input.productModel || '', 80),
        quantity,
        requiredService: clampText(input.requiredService || '', 120),
        estimatedCapacity: clampText(input.estimatedCapacity || '', 80),
        message: clampText(input.message || '', 3000),
        attachmentUrl: safeAttachmentUrl,
        attachmentName: clampText(input.attachmentName || '', 160),
        honeypot: input.honeypot || '',
      }),
    });
    try {
      localStorage.setItem(RATE_LIMIT_KEY, String(Date.now()));
    } catch {
      // ignore storage quota errors
    }
    return { id: res.id, referenceNumber: res.referenceNumber || referenceNumber };
  } catch (err) {
    if (err instanceof ApiError && err.code) {
      throw new Error(err.code);
    }
    throw err;
  }
}

export async function updateInquiryAdmin(
  inquiryId: string,
  updates: { status: InquiryStatus; adminNotes: string; quotedAmountMMK: number }
): Promise<void> {
  const safeId = slugify(inquiryId, 128);
  await apiRequest(`/api/collection/inquiries/${encodeURIComponent(safeId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: updates.status,
      adminNotes: clampText(updates.adminNotes, 4000),
      quotedAmountMMK: Math.min(
        100000000000,
        Math.max(0, Math.round(Number(updates.quotedAmountMMK) || 0))
      ),
    }),
  });
}

export async function deleteInquiryAdmin(inquiryId: string): Promise<void> {
  await deleteCollectionDoc('inquiries', inquiryId);
}

// ============================================================================
// VALIDATED FILE UPLOADS (z.com Server Storage)
// ============================================================================

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
]);
const ALLOWED_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const ALLOWED_INQUIRY_TYPES = new Set([
  'image/jpeg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'application/pdf',
  'application/x-pdf',
]);

function getLowerExtension(name: string): string {
  const parts = name.trim().toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function isGenericMime(mime: string): boolean {
  const m = mime.trim().toLowerCase();
  return m === '' || m === 'application/octet-stream';
}

export async function uploadStorageFile(
  file: File,
  folder:
    | 'products'
    | 'projects'
    | 'banners'
    | 'articles'
    | 'services'
    | 'branding'
    | 'downloads'
    | 'inquiries'
    | 'popups'
): Promise<{ url: string; fileName: string }> {
  const mime = (file.type || '').trim().toLowerCase();
  const ext = getLowerExtension(file.name);

  if (folder === 'downloads') {
    const okPdf =
      mime === 'application/pdf' ||
      mime === 'application/x-pdf' ||
      (isGenericMime(mime) && ext === 'pdf');
    if (!okPdf) {
      throw new Error('Only PDF files are allowed for the Download Center.');
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('PDF file size must not exceed 15 MB.');
    }
  } else if (folder === 'inquiries') {
    const okInq =
      ALLOWED_INQUIRY_TYPES.has(mime) ||
      (isGenericMime(mime) && (ALLOWED_IMAGE_EXTS.has(ext) || ext === 'pdf'));
    if (!okInq) {
      throw new Error('INVALID_FILE_TYPE');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('INVALID_FILE_SIZE');
    }
  } else {
    const okImg =
      ALLOWED_IMAGE_TYPES.has(mime) || (isGenericMime(mime) && ALLOWED_IMAGE_EXTS.has(ext));
    if (!okImg) {
      throw new Error('Only JPG, PNG, and WEBP image files are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image file size must not exceed 5 MB.');
    }
  }

  const fd = new FormData();
  fd.append('folder', folder);
  fd.append('file', file);

  const res = await uploadFormDataWithProgress<{ url: string; fileName: string }>('/api/upload', fd);
  return {
    url: res.url,
    fileName: res.fileName || file.name.slice(0, 160),
  };
}

// ============================================================================
// ADMIN CRUD HELPERS
// ============================================================================

export async function saveProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(product.id || product.slug || product.name.en, 120);
  const slug = slugify(product.slug || product.name.en, 120);
  const specs: Product['specifications'] = {
    powerKW: Math.max(0, Math.min(10000, Number(product.specifications.powerKW) || 0)),
    batteryType: clampText(product.specifications.batteryType, 80),
    voltage: clampText(product.specifications.voltage, 40),
    capacityAh: Math.max(0, Math.min(100000, Number(product.specifications.capacityAh) || 0)),
    energyKWh: Math.max(0, Math.min(100000, Number(product.specifications.energyKWh) || 0)),
  };
  if (product.specifications.mpptRange) specs.mpptRange = clampText(product.specifications.mpptRange, 80);
  if (product.specifications.efficiency) specs.efficiency = clampText(product.specifications.efficiency, 40);
  if (product.specifications.phase) specs.phase = clampText(product.specifications.phase, 40);
  if (product.specifications.dimensions) specs.dimensions = clampText(product.specifications.dimensions, 80);
  if (
    product.specifications.weightKg !== undefined &&
    product.specifications.weightKg !== null &&
    Number.isFinite(Number(product.specifications.weightKg))
  ) {
    specs.weightKg = Math.max(0, Math.min(50000, Number(product.specifications.weightKg)));
  }

  const images = (product.images || [])
    .map((u) => clampText(u, 500))
    .filter((u) => u.length > 0 && isSafeUrlOrPath(u))
    .slice(0, 8);

  const base = {
    slug,
    name: { en: clampText(product.name.en, 160), my: clampText(product.name.my, 240) },
    model: clampText(product.model, 80) || 'MODEL',
    brand: clampText(product.brand || 'XING TAI Solar', 80),
    categoryId: slugify(product.categoryId, 60),
    description: {
      en: clampText(product.description.en, 4000),
      my: clampText(product.description.my, 5000),
    },
    price: Math.max(0, Math.min(10000000000, Math.round(Number(product.price) || 0))),
    originalPrice:
      product.originalPrice && Number(product.originalPrice) > 0
        ? Math.max(0, Math.min(10000000000, Math.round(Number(product.originalPrice))))
        : 0,
    currency: 'MMK' as const,
    specifications: specs,
    warranty: { en: clampText(product.warranty.en, 120), my: clampText(product.warranty.my, 180) },
    images,
    datasheetUrl: isSafeUrlOrPath(product.datasheetUrl) ? clampText(product.datasheetUrl, 500) : '',
    featured: Boolean(product.featured),
    bestSeller: Boolean(product.bestSeller),
    published: Boolean(product.published),
    installationAvailable: product.installationAvailable !== false,
    availability: product.availability,
    sortOrder: Number(product.sortOrder) || 10,
    _isNew: isNew,
  };

  await apiRequest(`/api/collection/products/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveCategory(
  item: Omit<Category, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || item.slug || item.name.en, 60);
  const slug = slugify(item.slug || item.name.en, 60);
  const base = {
    slug,
    name: { en: clampText(item.name.en, 120), my: clampText(item.name.my, 180) },
    description: { en: clampText(item.description.en, 600), my: clampText(item.description.my, 900) },
    image: isSafeUrlOrPath(item.image) ? clampText(item.image, 500) : '',
    sortOrder: Number(item.sortOrder) || 10,
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/categories/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveBanner(
  item: Omit<BannerSlide, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || `banner-${Date.now()}`, 80);
  const base = {
    kicker: { en: clampText(item.kicker.en, 120), my: clampText(item.kicker.my, 180) },
    headline: { en: clampText(item.headline.en, 200), my: clampText(item.headline.my, 300) },
    subtitle: { en: clampText(item.subtitle.en, 500), my: clampText(item.subtitle.my, 750) },
    ctaLabel: { en: clampText(item.ctaLabel.en, 80), my: clampText(item.ctaLabel.my, 120) },
    ctaLink: isSafeUrlOrPath(item.ctaLink) ? clampText(item.ctaLink, 200) : '/products',
    secondaryLabel: {
      en: clampText(item.secondaryLabel.en, 80),
      my: clampText(item.secondaryLabel.my, 120),
    },
    secondaryLink: isSafeUrlOrPath(item.secondaryLink) ? clampText(item.secondaryLink, 200) : '/quote',
    image: isSafeUrlOrPath(item.image) ? clampText(item.image, 500) : '',
    sortOrder: Number(item.sortOrder) || 1,
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/banners/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveProject(
  item: Omit<Project, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || item.slug || item.title.en, 120);
  const slug = slugify(item.slug || item.title.en, 120);
  const base = {
    slug,
    title: { en: clampText(item.title.en, 180), my: clampText(item.title.my, 260) },
    location: { en: clampText(item.location.en, 140), my: clampText(item.location.my, 200) },
    capacity: clampText(item.capacity, 60) || '10 kW',
    category: item.category,
    description: { en: clampText(item.description.en, 4000), my: clampText(item.description.my, 5000) },
    metrics: { en: clampText(item.metrics.en, 300), my: clampText(item.metrics.my, 450) },
    installationDate: clampText(item.installationDate, 40),
    coverImage: isSafeUrlOrPath(item.coverImage) ? clampText(item.coverImage, 500) : '',
    gallery: (item.gallery || [])
      .map((u) => clampText(u, 500))
      .filter((u) => u && isSafeUrlOrPath(u))
      .slice(0, 10),
    featured: Boolean(item.featured),
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/projects/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveService(
  item: Omit<ServiceItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || item.slug || item.title.en, 80);
  const slug = slugify(item.slug || item.title.en, 80);
  const base = {
    slug,
    title: { en: clampText(item.title.en, 160), my: clampText(item.title.my, 240) },
    summary: { en: clampText(item.summary.en, 400), my: clampText(item.summary.my, 600) },
    description: { en: clampText(item.description.en, 4000), my: clampText(item.description.my, 5000) },
    highlightsEn: (item.highlightsEn || []).map((s) => clampText(s, 240)).filter(Boolean).slice(0, 10),
    highlightsMy: (item.highlightsMy || []).map((s) => clampText(s, 320)).filter(Boolean).slice(0, 10),
    image: isSafeUrlOrPath(item.image) ? clampText(item.image, 500) : '',
    sortOrder: Number(item.sortOrder) || 10,
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/services/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveSolution(
  item: Omit<SolutionItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || item.slug || item.title.en, 80);
  const slug = slugify(item.slug || item.title.en, 80);
  const base = {
    slug,
    title: { en: clampText(item.title.en, 160), my: clampText(item.title.my, 240) },
    summary: { en: clampText(item.summary.en, 400), my: clampText(item.summary.my, 600) },
    introduction: { en: clampText(item.introduction.en, 4000), my: clampText(item.introduction.my, 5000) },
    benefitsEn: (item.benefitsEn || []).map((s) => clampText(s, 240)).filter(Boolean).slice(0, 10),
    benefitsMy: (item.benefitsMy || []).map((s) => clampText(s, 320)).filter(Boolean).slice(0, 10),
    typicalConfig: { en: clampText(item.typicalConfig.en, 1500), my: clampText(item.typicalConfig.my, 2000) },
    recommendedProductIds: (item.recommendedProductIds || [])
      .map((s) => clampText(s, 120))
      .filter(Boolean)
      .slice(0, 8),
    relatedServiceSlugs: (item.relatedServiceSlugs || [])
      .map((s) => clampText(s, 80))
      .filter(Boolean)
      .slice(0, 6),
    image: isSafeUrlOrPath(item.image) ? clampText(item.image, 500) : '',
    sortOrder: Number(item.sortOrder) || 10,
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/solutions/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveArticle(
  item: Omit<Article, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || item.slug || item.title.en, 140);
  const slug = slugify(item.slug || item.title.en, 140);
  const status: 'draft' | 'published' = item.status === 'published' ? 'published' : 'draft';
  const base = {
    slug,
    category: clampText(item.category, 60) || 'News',
    title: { en: clampText(item.title.en, 200), my: clampText(item.title.my, 300) },
    excerpt: { en: clampText(item.excerpt.en, 600), my: clampText(item.excerpt.my, 900) },
    content: { en: clampText(item.content.en, 15000), my: clampText(item.content.my, 20000) },
    featuredImage: isSafeUrlOrPath(item.featuredImage) ? clampText(item.featuredImage, 500) : '',
    publishedDate: clampText(item.publishedDate, 40),
    seoTitle: clampText(item.seoTitle, 160),
    seoDescription: clampText(item.seoDescription, 320),
    status,
    published: status === 'published',
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/articles/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveFaq(
  item: Omit<FaqItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || `faq-${Date.now()}`, 80);
  const base = {
    category: clampText(item.category, 60) || 'General',
    question: { en: clampText(item.question.en, 300), my: clampText(item.question.my, 450) },
    answer: { en: clampText(item.answer.en, 2500), my: clampText(item.answer.my, 3500) },
    sortOrder: Number(item.sortOrder) || 10,
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/faqs/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveReview(
  item: Omit<ReviewItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || `review-${Date.now()}`, 80);
  const base = {
    customerName: clampText(item.customerName, 120) || 'Customer',
    roleOrg: { en: clampText(item.roleOrg.en, 160), my: clampText(item.roleOrg.my, 220) },
    location: { en: clampText(item.location.en, 120), my: clampText(item.location.my, 180) },
    systemInstalled: clampText(item.systemInstalled, 120),
    quote: { en: clampText(item.quote.en, 1200), my: clampText(item.quote.my, 1800) },
    rating: Math.max(1, Math.min(5, Math.round(Number(item.rating) || 5))),
    sortOrder: Number(item.sortOrder) || 10,
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/reviews/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveDownload(
  item: Omit<DownloadItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || `dl-${Date.now()}`, 100);
  const base = {
    title: { en: clampText(item.title.en, 180), my: clampText(item.title.my, 260) },
    description: { en: clampText(item.description.en, 600), my: clampText(item.description.my, 900) },
    resourceType: item.resourceType,
    fileUrl: isSafeUrlOrPath(item.fileUrl) ? clampText(item.fileUrl, 500) : '',
    fileName: clampText(item.fileName, 180) || 'document.pdf',
    fileSizeLabel: clampText(item.fileSizeLabel, 40),
    productId: clampText(item.productId, 120),
    productName: clampText(item.productName, 160),
    published: Boolean(item.published),
    _isNew: isNew,
  };
  await apiRequest(`/api/collection/downloads/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const payload = {
    companyName: { en: clampText(settings.companyName.en, 120), my: clampText(settings.companyName.my, 180) },
    tagline: { en: clampText(settings.tagline.en, 200), my: clampText(settings.tagline.my, 300) },
    address: { en: clampText(settings.address.en, 260), my: clampText(settings.address.my, 400) },
    phones: (settings.phones || []).map((p) => clampText(p, 30)).filter(Boolean).slice(0, 5),
    email: clampText(settings.email, 160),
    businessHours: { en: clampText(settings.businessHours.en, 160), my: clampText(settings.businessHours.my, 240) },
    logoUrl: isSafeUrlOrPath(settings.logoUrl) ? clampText(settings.logoUrl, 500) : DEFAULT_SITE_SETTINGS.logoUrl,
    social: {
      viber: isSafeUrlOrPath(settings.social.viber) ? clampText(settings.social.viber, 300) : '',
      messenger: isSafeUrlOrPath(settings.social.messenger) ? clampText(settings.social.messenger, 300) : '',
      whatsapp: isSafeUrlOrPath(settings.social.whatsapp) ? clampText(settings.social.whatsapp, 300) : '',
      facebook: isSafeUrlOrPath(settings.social.facebook) ? clampText(settings.social.facebook, 300) : '',
    },
    defaultLanguage: settings.defaultLanguage === 'my' ? 'my' : 'en',
    seo: settings.seo,
    homepage: settings.homepage,
    about: settings.about,
  };
  await apiRequest('/api/site-settings', {
    method: 'PUT',
    body: JSON.stringify({ settings: payload }),
  });
}

export async function deleteCollectionDoc(colName: string, docId: string): Promise<void> {
  await apiRequest(`/api/collection/${encodeURIComponent(colName)}/${encodeURIComponent(docId)}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// STARTER DATA SEEDING & NON-DESTRUCTIVE SYNC
// ============================================================================

export async function seedStarterDataToServer(): Promise<number> {
  const res = await apiRequest<{ ok: boolean; count: number }>('/api/seed', {
    method: 'POST',
    body: JSON.stringify({
      siteSettings: DEFAULT_SITE_SETTINGS,
      collections: {
        categories: SEED_CATEGORIES,
        products: SEED_PRODUCTS,
        banners: DEFAULT_HERO_BANNERS,
        solutions: SEED_SOLUTIONS,
        services: SEED_SERVICES,
        projects: SEED_PROJECTS,
        articles: SEED_ARTICLES,
        faqs: SEED_FAQS,
        reviews: SEED_REVIEWS,
        downloads: SEED_DOWNLOADS,
        jobPositions: SEED_JOB_POSITIONS,
      },
    }),
  });
  return res.count ?? 0;
}

export async function publishMissingStarterProducts(existingIds?: Set<string>): Promise<number> {
  const [
    rawProds,
    rawCats,
    rawBanners,
    rawSols,
    rawSrvs,
    rawProjs,
    rawArts,
    rawFaqs,
    rawRevs,
    rawDls,
    rawSettings,
  ] = await Promise.all([
    fetchCollection<Product>('products', false),
    fetchCollection<Category>('categories', false),
    fetchCollection<BannerSlide>('banners', false),
    fetchCollection<SolutionItem>('solutions', false),
    fetchCollection<ServiceItem>('services', false),
    fetchCollection<Project>('projects', false),
    fetchCollection<Article>('articles', false),
    fetchCollection<FaqItem>('faqs', false),
    fetchCollection<ReviewItem>('reviews', false),
    fetchCollection<DownloadItem>('downloads', false),
    getSiteSettings(),
  ]);

  const existingMap = new Map<string, Product>();
  rawProds.forEach((p) => existingMap.set(p.id, p));
  const knownIds = new Set<string>(existingIds ? Array.from(existingIds) : []);
  existingMap.forEach((_, id) => knownIds.add(id));

  const deletes: { col: string; id: string }[] = [];
  const upserts: { col: string; id: string; data: unknown; isNew?: boolean }[] = [];

  if (existingMap.has(LEGACY_SOLAR_PANEL_PRODUCT_ID)) {
    deletes.push({ col: 'products', id: LEGACY_SOLAR_PANEL_PRODUCT_ID });
  }
  for (const legacyBatteryId of LEGACY_NON_400AH_BATTERY_IDS) {
    if (existingMap.has(legacyBatteryId)) {
      deletes.push({ col: 'products', id: legacyBatteryId });
    }
  }

  for (const p of SEED_PRODUCTS) {
    const existingData = existingMap.get(p.id);
    if (!existingData && !knownIds.has(p.id)) {
      upserts.push({ col: 'products', id: p.id, data: p, isNew: true });
    } else if (existingData) {
      const normalized = normalizeLegacyProduct(existingData);
      if (JSON.stringify(normalized) !== JSON.stringify(existingData)) {
        upserts.push({ col: 'products', id: p.id, data: normalized, isNew: false });
      }
    }
  }

  rawCats.forEach((raw) => {
    const norm = normalizeLegacyCategory(raw);
    if (JSON.stringify(norm.description) !== JSON.stringify(raw.description)) {
      upserts.push({ col: 'categories', id: raw.id, data: norm, isNew: false });
    }
  });

  rawBanners.forEach((raw) => {
    const norm = normalizeLegacyBanner(raw);
    if (
      JSON.stringify(norm.headline) !== JSON.stringify(raw.headline) ||
      JSON.stringify(norm.subtitle) !== JSON.stringify(raw.subtitle)
    ) {
      upserts.push({ col: 'banners', id: raw.id, data: norm, isNew: false });
    }
  });

  rawSols.forEach((raw) => {
    const norm = normalizeLegacySolution(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'solutions', id: raw.id, data: norm, isNew: false });
    }
  });

  rawSrvs.forEach((raw) => {
    const norm = normalizeLegacyService(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'services', id: raw.id, data: norm, isNew: false });
    }
  });

  rawProjs.forEach((raw) => {
    const norm = normalizeLegacyProject(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'projects', id: raw.id, data: norm, isNew: false });
    }
  });

  rawArts.forEach((raw) => {
    const norm = normalizeLegacyArticle(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'articles', id: raw.id, data: norm, isNew: false });
    }
  });

  rawFaqs.forEach((raw) => {
    const norm = normalizeLegacyFaq(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'faqs', id: raw.id, data: norm, isNew: false });
    }
  });

  rawRevs.forEach((raw) => {
    const norm = normalizeLegacyReview(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'reviews', id: raw.id, data: norm, isNew: false });
    }
  });

  rawDls.forEach((raw) => {
    const norm = normalizeLegacyDownload(raw);
    if (JSON.stringify(norm) !== JSON.stringify(raw)) {
      upserts.push({ col: 'downloads', id: raw.id, data: norm, isNew: false });
    }
  });

  if (rawSettings) {
    const normSettings = normalizeLegacySiteSettings(rawSettings);
    if (JSON.stringify(normSettings) !== JSON.stringify(rawSettings)) {
      upserts.push({ col: 'siteSettings', id: 'main', data: normSettings });
    }
  }

  if (deletes.length === 0 && upserts.length === 0) return 0;

  const res = await apiRequest<{ count: number }>('/api/sync-missing', {
    method: 'POST',
    body: JSON.stringify({ deletes, upserts }),
  });
  return res.count ?? deletes.length + upserts.length;
}

export async function publishMissingStarterProjects(existingIds?: Set<string>): Promise<number> {
  const existing = await fetchCollection<Project>('projects', false);
  const knownIds = new Set<string>(existingIds ? Array.from(existingIds) : []);
  existing.forEach((p) => knownIds.add(p.id));

  const upserts = SEED_PROJECTS.filter((pr) => !knownIds.has(pr.id)).map((pr) => ({
    col: 'projects',
    id: pr.id,
    data: pr,
    isNew: true,
  }));

  if (upserts.length === 0) return 0;

  const res = await apiRequest<{ count: number }>('/api/sync-missing', {
    method: 'POST',
    body: JSON.stringify({ upserts }),
  });
  return res.count ?? upserts.length;
}

// ============================================================================
// CAREERS & PRIVATE JOB APPLICATION SERVICES
// ============================================================================

const CAREER_MAX_FILE_BYTES = 5 * 1024 * 1024;
const CV_EXT_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
const EXTRA_DOC_EXT_TO_MIME: Record<string, string> = {
  ...CV_EXT_TO_MIME,
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function getFileExtensionLower(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function validateCareerCvFile(
  file: File
): { ok: true; mimeType: string; ext: string } | { ok: false; code: 'INVALID_CV_TYPE' | 'INVALID_FILE_SIZE' } {
  const ext = getFileExtensionLower(file.name);
  const mimeType = CV_EXT_TO_MIME[ext];
  if (!mimeType) {
    return { ok: false, code: 'INVALID_CV_TYPE' };
  }
  if (file.size <= 0 || file.size > CAREER_MAX_FILE_BYTES) {
    return { ok: false, code: 'INVALID_FILE_SIZE' };
  }
  return { ok: true, mimeType, ext };
}

export function validateCareerExtraFile(
  file: File
): { ok: true; mimeType: string; ext: string } | { ok: false; code: 'INVALID_EXTRA_TYPE' | 'INVALID_FILE_SIZE' } {
  const ext = getFileExtensionLower(file.name);
  const mimeType = EXTRA_DOC_EXT_TO_MIME[ext];
  if (!mimeType) {
    return { ok: false, code: 'INVALID_EXTRA_TYPE' };
  }
  if (file.size <= 0 || file.size > CAREER_MAX_FILE_BYTES) {
    return { ok: false, code: 'INVALID_FILE_SIZE' };
  }
  return { ok: true, mimeType, ext };
}

function getTodayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isJobPositionActiveForPublic(pos: JobPosition): boolean {
  if (!pos.published || pos.status !== 'open') return false;
  if (pos.deadline && /^\d{4}-\d{2}-\d{2}$/.test(pos.deadline.trim())) {
    return pos.deadline.trim() >= getTodayIsoDate();
  }
  return true;
}

export async function listJobPositions(onlyPublishedActive = true): Promise<JobPosition[]> {
  const rows = await fetchCollection<JobPosition>(
    'jobPositions',
    onlyPublishedActive,
    onlyPublishedActive ? SEED_JOB_POSITIONS.map((j) => ({ ...j, createdAt: null, updatedAt: null })) : null
  );
  const filtered = onlyPublishedActive ? rows.filter(isJobPositionActiveForPublic) : rows;
  return filtered.sort((a, b) => {
    const ta = toTimestampMillis(a.createdAt);
    const tb = toTimestampMillis(b.createdAt);
    if (tb !== ta) return tb - ta;
    return (a.title?.en || '').localeCompare(b.title?.en || '');
  });
}

export async function getJobPositionById(positionId: string, allowDraft = false): Promise<JobPosition | null> {
  const safeId = slugify(positionId, 128);
  try {
    const res = await apiRequest<{ item?: JobPosition | null }>(
      `/api/collection/jobPositions/${encodeURIComponent(safeId)}?allowDraft=${allowDraft ? '1' : '0'}`
    );
    return res.item ?? null;
  } catch (err) {
    if (isBackendUnavailableError(err)) {
      const seedMatch = SEED_JOB_POSITIONS.find((j) => j.id === safeId);
      return seedMatch ? { ...seedMatch, createdAt: null, updatedAt: null } : null;
    }
    throw err;
  }
}

export async function saveJobPosition(
  item: Omit<JobPosition, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = slugify(item.id || item.title.en || `job-${Date.now()}`, 120);
  const employmentType: EmploymentType = ['full_time', 'part_time', 'contract', 'internship'].includes(
    item.employmentType
  )
    ? item.employmentType
    : 'full_time';
  const status: JobPositionStatus = item.status === 'closed' ? 'closed' : 'open';

  const base = {
    title: {
      en: clampText(item.title.en, 160),
      my: clampText(item.title.my, 240) || clampText(item.title.en, 240),
    },
    department: clampText(item.department, 100) || 'Operations',
    employmentType,
    location: clampText(item.location, 160) || 'Myitkyina',
    vacancies: Math.max(1, Math.min(500, Math.round(Number(item.vacancies) || 1))),
    description: {
      en: clampText(item.description.en, 4000),
      my: clampText(item.description.my, 5000),
    },
    responsibilities: {
      en: clampText(item.responsibilities.en, 4000),
      my: clampText(item.responsibilities.my, 5000),
    },
    requirements: {
      en: clampText(item.requirements.en, 4000),
      my: clampText(item.requirements.my, 5000),
    },
    experience: {
      en: clampText(item.experience.en, 1500),
      my: clampText(item.experience.my, 2000),
    },
    benefits: {
      en: clampText(item.benefits.en, 2000),
      my: clampText(item.benefits.my, 3000),
    },
    salary: clampText(item.salary, 120),
    workingHours: clampText(item.workingHours, 160),
    genderRequirement: clampText(item.genderRequirement, 60),
    ageRequirement: clampText(item.ageRequirement, 60),
    deadline: clampText(item.deadline, 40),
    status,
    published: Boolean(item.published),
    _isNew: isNew,
  };

  await apiRequest(`/api/collection/jobPositions/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function deleteJobPositionAdmin(positionId: string): Promise<void> {
  await deleteCollectionDoc('jobPositions', positionId);
}

export async function publishMissingStarterJobPositions(existingIds?: Set<string>): Promise<number> {
  const existing = await fetchCollection<JobPosition>('jobPositions', false);
  const knownIds = new Set<string>(existingIds ? Array.from(existingIds) : []);
  existing.forEach((j) => knownIds.add(j.id));

  const upserts = SEED_JOB_POSITIONS.filter((jp) => !knownIds.has(jp.id)).map((jp) => ({
    col: 'jobPositions',
    id: jp.id,
    data: jp,
    isNew: true,
  }));

  if (upserts.length === 0) return 0;

  const res = await apiRequest<{ count: number }>('/api/sync-missing', {
    method: 'POST',
    body: JSON.stringify({ upserts }),
  });
  return res.count ?? upserts.length;
}

export function checkCareerRateLimit(): number {
  try {
    const raw = localStorage.getItem(CAREER_RATE_LIMIT_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    if (Number.isFinite(elapsed) && elapsed < RATE_LIMIT_WINDOW_MS) {
      return Math.ceil((RATE_LIMIT_WINDOW_MS - elapsed) / 1000);
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

async function uploadCareerFileWithProgress(
  file: File,
  folder: 'career-cvs' | 'career-docs',
  applicationId: string,
  mimeType: string,
  onByteProgress: (bytesUploaded: number) => void
): Promise<ApplicationAttachment> {
  const fd = new FormData();
  fd.append('folder', folder);
  fd.append('applicationId', applicationId);
  fd.append('file', file);

  const res = await uploadFormDataWithProgress<{
    path: string;
    fileName: string;
    mimeType?: string;
    sizeBytes?: number;
  }>('/api/upload', fd, onByteProgress);

  return {
    path: res.path,
    fileName: res.fileName || clampText(file.name, 180),
    mimeType: res.mimeType || mimeType,
    sizeBytes: res.sizeBytes ?? file.size,
  };
}

export interface SubmitJobApplicationInput {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  dateOfBirth: string;
  positionId: string;
  positionTitle: string;
  preferredPosition: string;
  expectedSalary: string;
  education: string;
  experience: string;
  introduction: string;
  cvFile: File;
  additionalFiles: File[];
  privacyConsent: boolean;
  honeypot?: string;
  formLoadedAtMs?: number;
}

export interface SubmitJobApplicationResult {
  id: string;
  applicationReference: string;
  positionTitle: string;
  fullName: string;
}

export async function submitPublicJobApplication(
  input: SubmitJobApplicationInput,
  onProgress?: (percent: number) => void
): Promise<SubmitJobApplicationResult> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('SPAM_DETECTED');
  }
  if (input.formLoadedAtMs && Date.now() - input.formLoadedAtMs < 1500) {
    throw new Error('SPAM_DETECTED');
  }

  const waitSec = checkCareerRateLimit();
  if (waitSec > 0) {
    throw new Error(`RATE_LIMIT:${waitSec}`);
  }

  const fullName = clampText(input.fullName, 120);
  const phone = clampText(input.phone, 30);
  const email = clampText(input.email, 160);
  const address = clampText(input.address, 240);
  const dateOfBirth = clampText(input.dateOfBirth, 20);
  const positionId = slugify(input.positionId, 128);
  const positionTitle = clampText(input.positionTitle, 180);
  const preferredPosition = clampText(input.preferredPosition, 180);
  const expectedSalary = clampText(input.expectedSalary, 80);
  const education = clampText(input.education, 160);
  const experience = clampText(input.experience, 3000);
  const introduction = clampText(input.introduction, 3000);

  if (!positionId || positionTitle.length < 2) throw new Error('INVALID_POSITION');
  if (fullName.length < 2) throw new Error('INVALID_NAME');
  if (!isValidPhone(phone)) throw new Error('INVALID_PHONE');
  if (!isValidOptionalEmail(email)) throw new Error('INVALID_EMAIL');
  if (address.length < 2) throw new Error('INVALID_ADDRESS');
  if (education.length < 2) throw new Error('INVALID_EDUCATION');
  if (input.privacyConsent !== true) throw new Error('CONSENT_REQUIRED');

  const cvCheck = validateCareerCvFile(input.cvFile);
  if (!cvCheck.ok) {
    throw new Error(cvCheck.code);
  }

  const extraFiles = (input.additionalFiles || []).slice(0, 3);
  const extraChecks: { file: File; mimeType: string; ext: string }[] = [];
  for (const f of extraFiles) {
    const check = validateCareerExtraFile(f);
    if (!check.ok) {
      throw new Error(check.code);
    }
    extraChecks.push({ file: f, mimeType: check.mimeType, ext: check.ext });
  }

  const applicationReference = generateJobApplicationReference();
  const applicationId = applicationReference.toLowerCase();

  const totalBytes =
    input.cvFile.size + extraChecks.reduce((sum, item) => sum + item.file.size, 0);
  let completedBytes = 0;

  const updateProgress = (currentFileUploaded: number) => {
    if (!onProgress || totalBytes <= 0) return;
    const pct = Math.min(95, Math.round(((completedBytes + currentFileUploaded) / totalBytes) * 90));
    onProgress(pct);
  };

  onProgress?.(5);

  let uploadedCv: ApplicationAttachment;
  const uploadedExtras: ApplicationAttachment[] = [];

  try {
    uploadedCv = await uploadCareerFileWithProgress(
      input.cvFile,
      'career-cvs',
      applicationId,
      cvCheck.mimeType,
      updateProgress
    );
    completedBytes += input.cvFile.size;

    for (const item of extraChecks) {
      const uploaded = await uploadCareerFileWithProgress(
        item.file,
        'career-docs',
        applicationId,
        item.mimeType,
        updateProgress
      );
      completedBytes += item.file.size;
      uploadedExtras.push(uploaded);
    }
  } catch {
    throw new Error('UPLOAD_FAILED');
  }

  onProgress?.(96);

  try {
    const res = await apiRequest<SubmitJobApplicationResult>('/api/job-applications', {
      method: 'POST',
      body: JSON.stringify({
        applicationReference,
        fullName,
        phone,
        email,
        address,
        dateOfBirth,
        positionId,
        positionTitle,
        preferredPosition,
        expectedSalary,
        education,
        experience,
        introduction,
        cvStoragePath: uploadedCv.path,
        cvFileName: uploadedCv.fileName,
        cvMimeType: uploadedCv.mimeType,
        cvSizeBytes: uploadedCv.sizeBytes,
        additionalDocuments: uploadedExtras,
        privacyConsent: true,
        honeypot: input.honeypot || '',
      }),
    });
    onProgress?.(100);
    try {
      localStorage.setItem(CAREER_RATE_LIMIT_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
    return {
      id: res.id,
      applicationReference: res.applicationReference || applicationReference,
      positionTitle: res.positionTitle || positionTitle,
      fullName: res.fullName || fullName,
    };
  } catch (err) {
    if (err instanceof ApiError && err.code) {
      throw new Error(err.code);
    }
    throw new Error('SERVER_FAILED');
  }
}

export async function listJobApplications(): Promise<JobApplication[]> {
  const items = await fetchCollection<JobApplication>('jobApplications', false);
  return items.sort((a, b) => toTimestampMillis(b.submittedAt) - toTimestampMillis(a.submittedAt));
}

export async function updateJobApplicationAdmin(
  applicationId: string,
  updates: { status: JobApplicationStatus; adminNotes: string }
): Promise<void> {
  const safeId = slugify(applicationId, 128);
  await apiRequest(`/api/collection/jobApplications/${encodeURIComponent(safeId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: updates.status,
      adminNotes: clampText(updates.adminNotes, 4000),
    }),
  });
}

export async function deleteJobApplicationAdmin(app: JobApplication): Promise<void> {
  await deleteCollectionDoc('jobApplications', app.id);
}

export async function downloadPrivateCareerFile(storagePath: string, fileName: string): Promise<void> {
  await downloadAuthenticatedBlob(
    `/api/private-file?path=${encodeURIComponent(storagePath)}`,
    fileName || 'document'
  );
}

// ============================================================================
// POPUP ADVERTISEMENT CAMPAIGNS
// ============================================================================

function parsePopupScheduleBound(raw: string, isEndOfDay: boolean): number | null {
  const clean = (raw || '').trim();
  if (!clean) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    const dt = isEndOfDay
      ? new Date(y, m - 1, d, 23, 59, 59, 999)
      : new Date(y, m - 1, d, 0, 0, 0, 0);
    return Number.isNaN(dt.getTime()) ? null : dt.getTime();
  }
  const parsed = Date.parse(clean);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isPopupCampaignWithinSchedule(
  campaign: Pick<PopupCampaign, 'startDate' | 'endDate'>,
  now: Date = new Date()
): boolean {
  const nowMs = now.getTime();
  const startMs = parsePopupScheduleBound(campaign.startDate, false);
  const endMs = parsePopupScheduleBound(campaign.endDate, true);
  if (startMs !== null && nowMs < startMs) return false;
  if (endMs !== null && nowMs > endMs) return false;
  return true;
}

export function getPopupCampaignScheduleState(
  campaign: Pick<PopupCampaign, 'startDate' | 'endDate' | 'enabled' | 'published'>,
  now: Date = new Date()
): 'active' | 'scheduled' | 'expired' | 'disabled' | 'draft' {
  if (!campaign.published) return 'draft';
  if (!campaign.enabled) return 'disabled';
  const nowMs = now.getTime();
  const startMs = parsePopupScheduleBound(campaign.startDate, false);
  const endMs = parsePopupScheduleBound(campaign.endDate, true);
  if (endMs !== null && nowMs > endMs) return 'expired';
  if (startMs !== null && nowMs < startMs) return 'scheduled';
  return 'active';
}

export async function listPopupCampaigns(onlyActivePublished = true): Promise<PopupCampaign[]> {
  try {
    const rows = await fetchCollection<PopupCampaign>(
      'popupCampaigns',
      onlyActivePublished,
      onlyActivePublished ? [] : null
    );
    const filtered = onlyActivePublished
      ? rows.filter((c) => c.enabled && c.published && isPopupCampaignWithinSchedule(c))
      : rows;
    return filtered.sort((a, b) => {
      const orderDiff = (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
      if (orderDiff !== 0) return orderDiff;
      return toTimestampMillis(b.updatedAt) - toTimestampMillis(a.updatedAt);
    });
  } catch (err) {
    if (onlyActivePublished && isBackendUnavailableError(err)) {
      return [];
    }
    throw err;
  }
}

export async function savePopupCampaign(
  item: Omit<PopupCampaign, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const randomSuffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 4) || '01';
  const fallbackBase = slugify(item.title.en || 'promo', 48) || 'promo';
  const id = isNew
    ? slugify(item.id || `${fallbackBase}-${Date.now().toString(36)}-${randomSuffix}`, 100)
    : slugify(item.id, 100);

  const campaignType: PopupCampaignType = item.campaignType === 'event' ? 'event' : 'promotion';
  const allowedFreq: PopupDisplayFrequency[] = [
    'once_per_campaign',
    'once_per_session',
    'once_every_24h',
    'every_visit',
  ];
  const frequency: PopupDisplayFrequency = allowedFreq.includes(item.frequency)
    ? item.frequency
    : 'once_per_campaign';

  const safePosterEn = isSafeUrlOrPath(item.posterImage?.en || '') ? clampText(item.posterImage.en, 500) : '';
  const safePosterMy = isSafeUrlOrPath(item.posterImage?.my || '') ? clampText(item.posterImage.my, 500) : '';

  const base = {
    title: {
      en: clampText(item.title?.en || '', 160),
      my: clampText(item.title?.my || '', 240),
    },
    description: {
      en: clampText(item.description?.en || '', 1200),
      my: clampText(item.description?.my || '', 1800),
    },
    campaignType,
    posterImage: {
      en: safePosterEn,
      my: safePosterMy,
    },
    destinationUrl: isSafeUrlOrPath(item.destinationUrl || '') ? clampText(item.destinationUrl, 300) : '',
    showViewDetails: Boolean(item.showViewDetails),
    showContactUs: Boolean(item.showContactUs),
    startDate: clampText(item.startDate || '', 40),
    endDate: clampText(item.endDate || '', 40),
    frequency,
    delaySeconds: Math.max(0, Math.min(30, Math.round(Number(item.delaySeconds) ?? 2))),
    enabled: Boolean(item.enabled),
    published: Boolean(item.published),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(item.sortOrder) || 1))),
    _isNew: isNew,
  };

  await apiRequest(`/api/collection/popupCampaigns/${encodeURIComponent(id)}`, {
    method: isNew ? 'POST' : 'PUT',
    body: JSON.stringify(base),
  });
  return id;
}

export async function patchPopupCampaignAdmin(
  campaignId: string,
  updates: Partial<Pick<PopupCampaign, 'enabled' | 'published'>>
): Promise<void> {
  const safeId = slugify(campaignId, 100);
  const patch: Record<string, unknown> = {};
  if (typeof updates.enabled === 'boolean') patch.enabled = updates.enabled;
  if (typeof updates.published === 'boolean') patch.published = updates.published;
  await apiRequest(`/api/collection/popupCampaigns/${encodeURIComponent(safeId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePopupCampaignAdmin(campaignId: string): Promise<void> {
  await deleteCollectionDoc('popupCampaigns', slugify(campaignId, 100));
}

// ============================================================================
// VISITOR ANALYTICS
// ============================================================================

export async function trackPageVisit(input: {
  visitorId: string;
  pagePath: string;
  pageTitle: string;
  referrer: string;
  lang: 'en' | 'my';
}): Promise<void> {
  try {
    await apiRequest('/api/track-visit', {
      method: 'POST',
      body: JSON.stringify({
        visitorId: clampText(input.visitorId, 64),
        pagePath: clampText(input.pagePath || '/', 255),
        pageTitle: clampText(input.pageTitle || '', 180),
        referrer: clampText(input.referrer || '', 500),
        lang: input.lang === 'en' ? 'en' : 'my',
      }),
    });
  } catch {
    // Visit tracking should never disrupt public browsing
  }
}

export async function fetchAdminVisitorAnalytics(): Promise<VisitorAnalyticsData> {
  const res = await apiRequest<Partial<VisitorAnalyticsData>>('/api/admin/visitors');
  return {
    summary: {
      totalViews: Number(res.summary?.totalViews) || 0,
      uniqueVisitors: Number(res.summary?.uniqueVisitors) || 0,
      todayViews: Number(res.summary?.todayViews) || 0,
      todayUnique: Number(res.summary?.todayUnique) || 0,
      weekViews: Number(res.summary?.weekViews) || 0,
      weekUnique: Number(res.summary?.weekUnique) || 0,
    },
    topPages: Array.isArray(res.topPages) ? res.topPages : [],
    topSources: Array.isArray(res.topSources) ? res.topSources : [],
    devices: Array.isArray(res.devices) ? res.devices : [],
    dailyChart: Array.isArray(res.dailyChart) ? res.dailyChart : [],
    recentVisits: Array.isArray(res.recentVisits) ? res.recentVisits : [],
  };
}

export async function clearAdminVisitorLogs(): Promise<void> {
  await apiRequest('/api/admin/visitors', { method: 'DELETE' });
}
