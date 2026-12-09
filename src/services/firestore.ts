import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore/lite';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  clampText,
  generateInquiryReference,
  isSafeUrlOrPath,
  isValidOptionalEmail,
  isValidPhone,
  slugify,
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
  SEED_PRODUCTS,
  SEED_PROJECTS,
  SEED_REVIEWS,
  SEED_SERVICES,
  SEED_SOLUTIONS,
} from '../data/seedData';
import type {
  Article,
  BannerSlide,
  Category,
  DownloadItem,
  FaqItem,
  Inquiry,
  InquiryStatus,
  InquiryType,
  Product,
  Project,
  ReviewItem,
  ServiceItem,
  SiteSettings,
  SolutionItem,
} from '../types/models';

const RATE_LIMIT_KEY = 'xt_last_inquiry_ts';
const RATE_LIMIT_WINDOW_MS = 25000;

function mapDoc<T>(id: string, data: DocumentData): T {
  return { id, ...data } as T;
}

function sortByOrder<T extends { sortOrder?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
}

// Generic bounded list reader (enforces `where('published', '==', true)` for public callers per Pillar 8)
async function fetchCollection<T>(
  colName: string,
  onlyPublished: boolean,
  maxDocs = 100
): Promise<T[]> {
  try {
    const colRef = collection(db, colName);
    const q = onlyPublished
      ? query(colRef, where('published', '==', true), limit(maxDocs))
      : query(colRef, limit(maxDocs));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<T>(d.id, d.data()));
  } catch (error) {
    if (onlyPublished && isFirestoreOfflineError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.LIST, colName);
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
  if (!input || !/pure\s*sine|sine\s*wave/i.test(input)) return input;
  return input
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

const SKIP_TEXT_KEYS = new Set(['id', 'slug', 'productId', 'categoryId', 'fileUrl', 'image', 'coverImage', 'featuredImage', 'datasheetUrl', 'logoUrl']);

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
    if (cleaned.name?.en === '150KW Industrial 3-Phase Solar Inverter' || cleaned.name?.en === '130KW Industrial 3-Phase Solar Inverter') {
      nextName = {
        en: seed.name.en,
        my:
          cleaned.name.my?.includes('Hybrid')
            ? cleaned.name.my
            : seed.name.my,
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

  if (
    cleaned.id === '10kw-all-in-one' &&
    nextSpecs?.voltage === '51.2V' &&
    nextSpecs?.capacityAh === 400 &&
    nextSpecs?.energyKWh === 20.5
  ) {
    nextSpecs = { ...nextSpecs, energyKWh: 21 };
    if (
      nextDescription?.en?.includes('20.48–21 kWh') ||
      nextDescription?.my?.includes('20.48–21 kWh')
    ) {
      nextDescription = {
        en: nextDescription.en.replace(/20\.48–21\s*kWh/g, '21 kWh'),
        my: nextDescription.my.replace(/20\.48–21\s*kWh/g, '21 kWh'),
      };
    }
  } else if (
    cleaned.id === '6kw-all-in-one' &&
    nextSpecs?.voltage === '51.2V' &&
    nextSpecs?.capacityAh === 200
  ) {
    nextSpecs = { ...nextSpecs, voltage: '24V', capacityAh: 400, energyKWh: 10 };
    if (seed) {
      nextDescription = {
        en: nextDescription.en.includes('51.2V 200Ah') ? seed.description.en : nextDescription.en,
        my: nextDescription.my.includes('51.2V 200Ah') ? seed.description.my : nextDescription.my,
      };
    }
  } else if (
    cleaned.id === '3kw-all-in-one' &&
    nextSpecs?.voltage === '51.2V' &&
    nextSpecs?.capacityAh === 100
  ) {
    nextSpecs = { ...nextSpecs, voltage: '12V', capacityAh: 400, energyKWh: 5 };
    if (seed) {
      nextDescription = {
        en: nextDescription.en.includes('25.6V/51.2V') ? seed.description.en : nextDescription.en,
        my:
          nextDescription.my === 'နေရာယူသက်သာပြီး အသံတိတ်ဆိတ်သော 3 kW All In One အိမ်သုံးဆိုလာစနစ်။ မီးလုံး၊ Wi-Fi၊ ကွန်ပျူတာ၊ TV၊ ပန်ကာ၊ ထမင်းပေါင်းအိုးနှင့် ရေခဲသေတ္တာတို့အတွက် အဆင်ပြေပါသည်။'
            ? seed.description.my
            : nextDescription.my,
      };
    }
  }

  if (
    imagesChanged ||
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
      images: imagesChanged ? mappedImages : cleaned.images,
    };
  }
  return cleaned;
}

// Public & Admin Reads
export async function listProducts(onlyPublished = true): Promise<Product[]> {
  const rows = await fetchCollection<Product>('products', onlyPublished, 120);
  return sortByOrder(rows.map(normalizeLegacyProduct));
}

export async function getProductBySlug(slug: string, allowDraft = false): Promise<Product | null> {
  const safeSlug = slugify(slug, 120);
  const candidateSlugs =
    safeSlug === '15kw-hybrid-solar-inverter'
      ? ['15kw-hybrid-solar-inverter', '15kw-pure-sine-inverter']
      : safeSlug === '15kw-pure-sine-inverter'
        ? ['15kw-pure-sine-inverter', '15kw-hybrid-solar-inverter']
        : [safeSlug];
  try {
    const colRef = collection(db, 'products');
    for (const candidate of candidateSlugs) {
      const q = allowDraft
        ? query(colRef, where('slug', '==', candidate), limit(1))
        : query(colRef, where('published', '==', true), where('slug', '==', candidate), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return normalizeLegacyProduct(mapDoc<Product>(d.id, d.data()));
      }
    }
    // Fallback check by document ID if matching
    const directId = safeSlug === '15kw-hybrid-solar-inverter' ? '15kw-pure-sine-inverter' : safeSlug;
    const direct = await getDoc(doc(db, 'products', directId));
    if (direct.exists()) {
      const data = direct.data();
      if (allowDraft || data.published === true) {
        return normalizeLegacyProduct(mapDoc<Product>(direct.id, data));
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${safeSlug}`);
  }
}

export async function listCategories(onlyPublished = true): Promise<Category[]> {
  const rows = await fetchCollection<Category>('categories', onlyPublished, 50);
  return sortByOrder(rows.map((r) => normalizeTextFields(r)));
}

export async function listProjects(onlyPublished = true): Promise<Project[]> {
  const rows = await fetchCollection<Project>('projects', onlyPublished, 80);
  return rows
    .map((r) => normalizeTextFields(r))
    .sort((a, b) => (b.installationDate || '').localeCompare(a.installationDate || ''));
}

export async function listServices(onlyPublished = true): Promise<ServiceItem[]> {
  const rows = await fetchCollection<ServiceItem>('services', onlyPublished, 50);
  return sortByOrder(rows.map((r) => normalizeTextFields(r)));
}

export async function listSolutions(onlyPublished = true): Promise<SolutionItem[]> {
  const rows = await fetchCollection<SolutionItem>('solutions', onlyPublished, 30);
  return sortByOrder(rows.map((r) => normalizeTextFields(r)));
}

export async function listArticles(onlyPublished = true): Promise<Article[]> {
  const rows = await fetchCollection<Article>('articles', onlyPublished, 80);
  return rows
    .map((r) => normalizeTextFields(r))
    .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
}

export async function getArticleBySlug(slug: string, allowDraft = false): Promise<Article | null> {
  const safeSlug = slugify(slug, 140);
  try {
    const colRef = collection(db, 'articles');
    const q = allowDraft
      ? query(colRef, where('slug', '==', safeSlug), limit(1))
      : query(colRef, where('published', '==', true), where('slug', '==', safeSlug), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return normalizeTextFields(mapDoc<Article>(snap.docs[0].id, snap.docs[0].data()));
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `articles/${safeSlug}`);
  }
}

export async function listFaqs(onlyPublished = true): Promise<FaqItem[]> {
  const rows = await fetchCollection<FaqItem>('faqs', onlyPublished, 80);
  return sortByOrder(rows.map((r) => normalizeTextFields(r)));
}

export async function listReviews(onlyPublished = true): Promise<ReviewItem[]> {
  const rows = await fetchCollection<ReviewItem>('reviews', onlyPublished, 60);
  return sortByOrder(rows.map((r) => normalizeTextFields(r)));
}

export async function listBanners(onlyPublished = true): Promise<BannerSlide[]> {
  const rows = await fetchCollection<BannerSlide>('banners', onlyPublished, 20);
  return sortByOrder(rows.map((r) => normalizeTextFields(r)));
}

export async function listDownloads(onlyPublished = true): Promise<DownloadItem[]> {
  const rows = await fetchCollection<DownloadItem>('downloads', onlyPublished, 80);
  return rows.map((r) => normalizeTextFields(r));
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'main'));
    if (!snap.exists()) return null;
    return normalizeTextFields(snap.data() as SiteSettings);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, 'siteSettings/main');
  }
}

// Admin-Only Inquiries
export async function listInquiries(): Promise<Inquiry[]> {
  try {
    const q = query(collection(db, 'inquiries'), limit(250));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapDoc<Inquiry>(d.id, d.data()));
    return items.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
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

export async function submitPublicInquiry(input: SubmitInquiryInput): Promise<{ id: string; referenceNumber: string }> {
  // Spam protections: honeypot & rapid bot submission timer
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('SPAM_DETECTED');
  }
  if (input.formLoadedAtMs && Date.now() - input.formLoadedAtMs < 1500) {
    throw new Error('SPAM_DETECTED');
  }

  // Client rate limiting cooldown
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

  const safeAttachmentUrl = isSafeUrlOrPath(input.attachmentUrl || '')
    ? clampText(input.attachmentUrl || '', 500)
    : '';

  const quantity = Math.min(10000, Math.max(0, Math.round(Number(input.quantity) || 1)));
  const referenceNumber = generateInquiryReference();
  const docId = referenceNumber.toLowerCase();

  const payload = {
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
    status: 'new' as const,
    adminNotes: '',
    quotedAmountMMK: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', docId), payload);
    try {
      localStorage.setItem(RATE_LIMIT_KEY, String(Date.now()));
    } catch {
      // ignore storage quota errors
    }
    return { id: docId, referenceNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${docId}`);
  }
}

export async function updateInquiryAdmin(
  inquiryId: string,
  updates: { status: InquiryStatus; adminNotes: string; quotedAmountMMK: number }
): Promise<void> {
  const safeId = slugify(inquiryId, 128);
  const path = `inquiries/${safeId}`;
  try {
    await updateDoc(doc(db, 'inquiries', safeId), {
      status: updates.status,
      adminNotes: clampText(updates.adminNotes, 4000),
      quotedAmountMMK: Math.min(100000000000, Math.max(0, Math.round(Number(updates.quotedAmountMMK) || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryAdmin(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Validated Firebase Storage Uploads
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_INQUIRY_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

export async function uploadStorageFile(
  file: File,
  folder: 'products' | 'projects' | 'banners' | 'articles' | 'services' | 'branding' | 'downloads' | 'inquiries'
): Promise<{ url: string; fileName: string }> {
  if (folder === 'downloads') {
    if (file.type !== 'application/pdf') {
      throw new Error('Only PDF files are allowed for the Download Center.');
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('PDF file size must not exceed 15 MB.');
    }
  } else if (folder === 'inquiries') {
    if (!ALLOWED_INQUIRY_TYPES.has(file.type)) {
      throw new Error('INVALID_FILE_TYPE');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('INVALID_FILE_SIZE');
    }
  } else {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      throw new Error('Only JPG, PNG, and WEBP image files are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image file size must not exceed 5 MB.');
    }
  }

  const cleanBase = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const uniqueName = `${Date.now()}_${cleanBase}`;
  const storageRef = ref(storage, `${folder}/${uniqueName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const url = await getDownloadURL(storageRef);
  return { url, fileName: file.name.slice(0, 160) };
}

// Admin Generic CRUD Helpers (synchronized strictly with blueprint keys & maxLength)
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
    categoryId: slugify(product.categoryId, 60),
    description: {
      en: clampText(product.description.en, 4000),
      my: clampText(product.description.my, 5000),
    },
    price: Math.max(0, Math.min(10000000000, Math.round(Number(product.price) || 0))),
    currency: 'MMK' as const,
    specifications: specs,
    warranty: { en: clampText(product.warranty.en, 120), my: clampText(product.warranty.my, 180) },
    images,
    datasheetUrl: isSafeUrlOrPath(product.datasheetUrl) ? clampText(product.datasheetUrl, 500) : '',
    featured: Boolean(product.featured),
    bestSeller: Boolean(product.bestSeller),
    published: Boolean(product.published),
    availability: product.availability,
    sortOrder: Number(product.sortOrder) || 10,
    updatedAt: serverTimestamp(),
  };

  const path = `products/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'products', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'products', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'categories', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `categories/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'banners', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'banners', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `banners/${id}`);
  }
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
    gallery: (item.gallery || []).map((u) => clampText(u, 500)).filter((u) => u && isSafeUrlOrPath(u)).slice(0, 10),
    featured: Boolean(item.featured),
    published: Boolean(item.published),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'projects', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'projects', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `projects/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'services', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'services', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `services/${id}`);
  }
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
    recommendedProductIds: (item.recommendedProductIds || []).map((s) => clampText(s, 120)).filter(Boolean).slice(0, 8),
    relatedServiceSlugs: (item.relatedServiceSlugs || []).map((s) => clampText(s, 80)).filter(Boolean).slice(0, 6),
    image: isSafeUrlOrPath(item.image) ? clampText(item.image, 500) : '',
    sortOrder: Number(item.sortOrder) || 10,
    published: Boolean(item.published),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'solutions', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'solutions', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `solutions/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'articles', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'articles', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `articles/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'faqs', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'faqs', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `faqs/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'reviews', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'reviews', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `reviews/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'downloads', id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'downloads', id), base);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `downloads/${id}`);
  }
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
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'siteSettings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function deleteCollectionDoc(colName: string, docId: string): Promise<void> {
  const path = `${colName}/${docId}`;
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Explicit Admin-Only One-Time Starter Dataset Seeder (idempotent by deterministic doc IDs)
export async function seedStarterDataToFirestore(adminUid?: string): Promise<number> {
  try {
    const batch = writeBatch(db);
    let count = 0;

    if (adminUid) {
      const existingAdmin = await getDoc(doc(db, 'admins', adminUid));
      if (!existingAdmin.exists()) {
        batch.set(doc(db, 'admins', adminUid), {
          email: 'xingtaisolar@gmail.com',
          role: 'main_admin',
          createdAt: serverTimestamp(),
        });
        count++;
      }
    }

    batch.set(doc(db, 'siteSettings', 'main'), {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    count++;

    for (const c of SEED_CATEGORIES) {
      const { id, ...rest } = c;
      batch.set(doc(db, 'categories', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const p of SEED_PRODUCTS) {
      const { id, ...rest } = p;
      batch.set(doc(db, 'products', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const b of DEFAULT_HERO_BANNERS) {
      const { id, ...rest } = b;
      batch.set(doc(db, 'banners', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const s of SEED_SOLUTIONS) {
      const { id, ...rest } = s;
      batch.set(doc(db, 'solutions', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const s of SEED_SERVICES) {
      const { id, ...rest } = s;
      batch.set(doc(db, 'services', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const pr of SEED_PROJECTS) {
      const { id, ...rest } = pr;
      batch.set(doc(db, 'projects', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const a of SEED_ARTICLES) {
      const { id, ...rest } = a;
      batch.set(doc(db, 'articles', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const f of SEED_FAQS) {
      const { id, ...rest } = f;
      batch.set(doc(db, 'faqs', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const r of SEED_REVIEWS) {
      const { id, ...rest } = r;
      batch.set(doc(db, 'reviews', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }
    for (const d of SEED_DOWNLOADS) {
      const { id, ...rest } = d;
      batch.set(doc(db, 'downloads', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      count++;
    }

    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

// Non-destructive Admin helper: publish missing starter products & patch untouched legacy images/15KW hybrid category without altering prices or createdAt
export async function publishMissingStarterProducts(existingIds?: Set<string>): Promise<number> {
  try {
    const snap = await getDocs(query(collection(db, 'products'), limit(120)));
    const existingDocs = new Map<string, DocumentData>();
    snap.docs.forEach((d) => existingDocs.set(d.id, d.data()));

    const knownIds = new Set<string>(existingIds ? Array.from(existingIds) : []);
    existingDocs.forEach((_, id) => knownIds.add(id));

    const batch = writeBatch(db);
    let count = 0;

    for (const p of SEED_PRODUCTS) {
      const { id, ...rest } = p;
      const existingData = existingDocs.get(id);
      if (!existingData && !knownIds.has(id)) {
        batch.set(doc(db, 'products', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      } else if (existingData) {
        const patch: Record<string, unknown> = {};
        const oldImages = Array.isArray(existingData.images) ? (existingData.images as string[]) : [];
        const newImages = oldImages.map((url) => LEGACY_PRODUCT_IMAGE_MAP[url] ?? url);
        if (newImages.some((url, i) => url !== oldImages[i])) {
          patch.images = newImages;
        }
        const normalized = normalizeLegacyProduct(mapDoc<Product>(id, existingData));
        if (normalized.slug !== existingData.slug) {
          patch.slug = normalized.slug;
        }
        if (normalized.categoryId !== existingData.categoryId) {
          patch.categoryId = normalized.categoryId;
        }
        if (
          normalized.name?.en !== existingData.name?.en ||
          normalized.name?.my !== existingData.name?.my
        ) {
          patch.name = normalized.name;
        }
        if (
          normalized.description?.en !== existingData.description?.en ||
          normalized.description?.my !== existingData.description?.my
        ) {
          patch.description = normalized.description;
        }
        if (JSON.stringify(normalized.specifications) !== JSON.stringify(existingData.specifications)) {
          patch.specifications = normalized.specifications;
        }
        if (Object.keys(patch).length > 0) {
          patch.updatedAt = serverTimestamp();
          batch.update(doc(db, 'products', id), patch);
          count++;
        }
      }
    }

    if (count > 0) {
      await batch.commit();
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products/batch_sync');
  }
}

export async function publishMissingStarterProjects(existingIds?: Set<string>): Promise<number> {
  try {
    const snap = await getDocs(query(collection(db, 'projects'), limit(80)));
    const existingDocs = new Map<string, DocumentData>();
    snap.docs.forEach((d) => existingDocs.set(d.id, d.data()));

    const knownIds = new Set<string>(existingIds ? Array.from(existingIds) : []);
    existingDocs.forEach((_, id) => knownIds.add(id));

    const batch = writeBatch(db);
    let count = 0;

    for (const pr of SEED_PROJECTS) {
      const { id, ...rest } = pr;
      if (!existingDocs.has(id) && !knownIds.has(id)) {
        batch.set(doc(db, 'projects', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    if (count > 0) {
      await batch.commit();
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'projects/batch_sync');
  }
}
