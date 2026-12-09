import type { Timestamp } from 'firebase/firestore/lite';

export type Language = 'en' | 'my';

export interface LocalizedText {
  en: string;
  my: string;
}

export type AvailabilityStatus = 'in_stock' | 'low_stock' | 'pre_order' | 'out_of_stock';

export interface ProductSpecifications {
  powerKW: number;
  batteryType: string;
  voltage: string;
  capacityAh: number;
  energyKWh: number;
  mpptRange?: string;
  efficiency?: string;
  phase?: string;
  dimensions?: string;
  weightKg?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: LocalizedText;
  model: string;
  categoryId: string;
  description: LocalizedText;
  price: number;
  currency: 'MMK';
  specifications: ProductSpecifications;
  warranty: LocalizedText;
  images: string[];
  datasheetUrl: string;
  featured: boolean;
  bestSeller: boolean;
  published: boolean;
  availability: AvailabilityStatus;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type InquiryType = 'product_quote' | 'system_quote' | 'installation' | 'general_contact';

export type InquiryStatus =
  | 'new'
  | 'contacted'
  | 'quoted'
  | 'approved'
  | 'completed'
  | 'cancelled';

export interface Inquiry {
  id: string;
  referenceNumber: string;
  inquiryType: InquiryType;
  customerName: string;
  phone: string;
  email: string;
  cityTownship: string;
  productId: string;
  productName: string;
  productModel: string;
  quantity: number;
  requiredService: string;
  estimatedCapacity: string;
  message: string;
  attachmentUrl: string;
  attachmentName: string;
  status: InquiryStatus;
  adminNotes: string;
  quotedAmountMMK: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ProjectCategory =
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'off_grid'
  | 'hybrid'
  | 'backup';

export interface Project {
  id: string;
  slug: string;
  title: LocalizedText;
  location: LocalizedText;
  capacity: string;
  category: ProjectCategory;
  description: LocalizedText;
  metrics: LocalizedText;
  installationDate: string;
  coverImage: string;
  gallery: string[];
  featured: boolean;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  description: LocalizedText;
  highlightsEn: string[];
  highlightsMy: string[];
  image: string;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SolutionItem {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  introduction: LocalizedText;
  benefitsEn: string[];
  benefitsMy: string[];
  typicalConfig: LocalizedText;
  recommendedProductIds: string[];
  relatedServiceSlugs: string[];
  image: string;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Article {
  id: string;
  slug: string;
  category: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  featuredImage: string;
  publishedDate: string;
  seoTitle: string;
  seoDescription: string;
  status: 'draft' | 'published';
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FaqItem {
  id: string;
  category: string;
  question: LocalizedText;
  answer: LocalizedText;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ReviewItem {
  id: string;
  customerName: string;
  roleOrg: LocalizedText;
  location: LocalizedText;
  systemInstalled: string;
  quote: LocalizedText;
  rating: number;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BannerSlide {
  id: string;
  kicker: LocalizedText;
  headline: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  ctaLink: string;
  secondaryLabel: LocalizedText;
  secondaryLink: string;
  image: string;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type DownloadResourceType = 'datasheet' | 'manual' | 'warranty' | 'guide' | 'catalog';

export interface DownloadItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  resourceType: DownloadResourceType;
  fileUrl: string;
  fileName: string;
  fileSizeLabel: string;
  productId: string;
  productName: string;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WhyChooseItem {
  title: LocalizedText;
  description: LocalizedText;
  metric: string;
}

export interface AboutStat {
  value: string;
  label: LocalizedText;
}

export interface HomepageSectionVisibility {
  hero: boolean;
  intro: boolean;
  categories: boolean;
  featuredProducts: boolean;
  bestSellers: boolean;
  solutions: boolean;
  services: boolean;
  whyChoose: boolean;
  projects: boolean;
  testimonials: boolean;
  news: boolean;
  faqs: boolean;
  cta: boolean;
  contact: boolean;
}

export interface SiteSettings {
  companyName: LocalizedText;
  tagline: LocalizedText;
  address: LocalizedText;
  phones: string[];
  email: string;
  businessHours: LocalizedText;
  logoUrl: string;
  social: {
    viber: string;
    messenger: string;
    whatsapp: string;
    facebook: string;
  };
  defaultLanguage: Language;
  seo: {
    siteTitle: LocalizedText;
    metaDescription: LocalizedText;
  };
  homepage: {
    introTitle: LocalizedText;
    introBody: LocalizedText;
    whyChooseTitle: LocalizedText;
    whyChooseSubtitle: LocalizedText;
    whyChooseItems: WhyChooseItem[];
    ctaTitle: LocalizedText;
    ctaBody: LocalizedText;
    sectionVisibility: HomepageSectionVisibility;
  };
  about: {
    headline: LocalizedText;
    story: LocalizedText;
    mission: LocalizedText;
    vision: LocalizedText;
    stats: AboutStat[];
  };
  updatedAt?: Timestamp | null;
}
