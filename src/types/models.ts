export type AppTimestamp =
  | number
  | string
  | { toDate?: () => Date; toMillis?: () => number; seconds?: number }
  | null;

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
  brand?: string;
  categoryId: string;
  description: LocalizedText;
  price: number;
  originalPrice?: number;
  currency: 'MMK';
  specifications: ProductSpecifications;
  warranty: LocalizedText;
  images: string[];
  datasheetUrl: string;
  featured: boolean;
  bestSeller: boolean;
  published: boolean;
  installationAvailable?: boolean;
  availability: AvailabilityStatus;
  sortOrder: number;
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  sortOrder: number;
  published: boolean;
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
}

export interface FaqItem {
  id: string;
  category: string;
  question: LocalizedText;
  answer: LocalizedText;
  sortOrder: number;
  published: boolean;
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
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
  updatedAt?: AppTimestamp | null;
}

export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'internship';
export type JobPositionStatus = 'open' | 'closed';

export interface JobPosition {
  id: string;
  title: LocalizedText;
  department: string;
  employmentType: EmploymentType;
  location: string;
  vacancies: number;
  description: LocalizedText;
  responsibilities: LocalizedText;
  requirements: LocalizedText;
  experience: LocalizedText;
  benefits: LocalizedText;
  salary: string;
  workingHours: string;
  genderRequirement: string;
  ageRequirement: string;
  deadline: string;
  status: JobPositionStatus;
  published: boolean;
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
}

export type JobApplicationStatus =
  | 'new'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'accepted'
  | 'rejected';

export interface ApplicationAttachment {
  path: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface JobApplication {
  id: string;
  applicationReference: string;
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
  cvStoragePath: string;
  cvFileName: string;
  cvMimeType: string;
  cvSizeBytes: number;
  additionalDocuments: ApplicationAttachment[];
  privacyConsent: boolean;
  status: JobApplicationStatus;
  adminNotes: string;
  submittedAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
}

export type PopupCampaignType = 'promotion' | 'event';

export type PopupDisplayFrequency =
  | 'once_per_campaign'
  | 'once_per_session'
  | 'once_every_24h'
  | 'every_visit';

export interface PopupCampaign {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  campaignType: PopupCampaignType;
  posterImage: LocalizedText;
  destinationUrl: string;
  showViewDetails: boolean;
  showContactUs: boolean;
  startDate: string;
  endDate: string;
  frequency: PopupDisplayFrequency;
  delaySeconds: number;
  enabled: boolean;
  published: boolean;
  sortOrder: number;
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
}

export interface VisitorLogEntry {
  id: number;
  visitorId: string;
  ipAddress: string;
  country: string;
  pagePath: string;
  pageTitle: string;
  referrerHost: string;
  deviceType: string;
  browser: string;
  os: string;
  lang: string;
  visitorTotalHits: number;
  visitedAt: AppTimestamp | null;
}

export interface VisitorAnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  todayViews: number;
  todayUnique: number;
  weekViews: number;
  weekUnique: number;
}

export interface VisitorAnalyticsData {
  summary: VisitorAnalyticsSummary;
  topPages: { pagePath: string; views: number; uniqueVisitors: number }[];
  topSources: { source: string; views: number }[];
  devices: { deviceType: string; views: number }[];
  dailyChart: { date: string; views: number; uniqueVisitors: number }[];
  recentVisits: VisitorLogEntry[];
}

export interface MessengerAiSettings {
  aiEnabled: boolean;
  messengerRepliesEnabled: boolean;
  testingMode: boolean;
  agentName: string;
  modelName:
    | 'gemini-4-hydrogen'
    | 'gemini-4-neon'
    | 'gemini-3.5-flash-lite'
    | 'gemini-2.5-flash'
    | 'gemini-2.5-flash-lite';
  defaultTone: string;
  systemInstructions: string;
  fallbackMessageEn: string;
  fallbackMessageMy: string;
  handoverKeywords: string[];
  maxHistoryTurns: number;
  rateLimitPerMin: number;
  updatedAt?: AppTimestamp | null;
}

export interface MessengerKnowledgeItem {
  id: string;
  category: string;
  title: string;
  contentEn: string;
  contentMy: string;
  tags: string;
  published: boolean;
  sortOrder: number;
  updatedAt?: AppTimestamp | null;
}

export interface MessengerWarrantyItem {
  id: string;
  productModel: string;
  productName: string;
  warrantyPeriod: string;
  coverageEn: string;
  coverageMy: string;
  exclusionsEn: string;
  exclusionsMy: string;
  claimProcessEn: string;
  claimProcessMy: string;
  published: boolean;
  updatedAt?: AppTimestamp | null;
}

export interface MessengerStaffMember {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  active: boolean;
  updatedAt?: AppTimestamp | null;
}

export type MessengerConversationStatus = 'ai_active' | 'human_handover' | 'resolved';
export type MessengerHandlingMode = 'ai' | 'human';

export interface MessengerConversation {
  psid: string;
  customerName: string;
  profilePic: string;
  status: MessengerConversationStatus;
  handlingMode: MessengerHandlingMode;
  assignedStaffId: string;
  assignedStaffName: string;
  staffNotes: string;
  lastMessage: string;
  lastMessageAt: AppTimestamp | null;
  lastCustomerMessageAt: AppTimestamp | null;
  within24hWindow: boolean;
  unreadCount: number;
  detectedLang: Language;
  askedTopics: string[];
  createdAt?: AppTimestamp | null;
  updatedAt?: AppTimestamp | null;
}

export interface MessengerMessage {
  id: number;
  psid: string;
  mid: string;
  senderType: 'customer' | 'ai' | 'staff' | 'system';
  staffName: string;
  messageText: string;
  payloadType: 'text' | 'postback';
  confidence: string;
  handoverTriggered: boolean;
  intent: string;
  referencedProducts: string[];
  deliveryStatus: 'received' | 'sent' | 'failed' | 'simulated';
  apiError: string;
  createdAt: AppTimestamp | null;
  customerName?: string;
  handlingMode?: MessengerHandlingMode;
  conversationStatus?: MessengerConversationStatus;
}

export interface MessengerHandoverItem {
  id: number;
  psid: string;
  customerName: string;
  triggerType: string;
  reason: string;
  summary: string;
  status: 'open' | 'in_progress' | 'resolved';
  assignedStaffId: string;
  assignedStaffName: string;
  createdAt: AppTimestamp | null;
  updatedAt: AppTimestamp | null;
}

export interface MessengerSystemLog {
  id: number;
  level: 'info' | 'warn' | 'error';
  source: string;
  event: string;
  details: string;
  createdAt: AppTimestamp | null;
}

export interface MessengerOverviewData {
  stats: {
    totalConversations: number;
    totalMessagesReceived: number;
    aiAnsweredConversations: number;
    humanHandledConversations: number;
    unansweredQuestions: number;
  };
  topAskedProducts: { productId: string; name: string; model: string; count: number }[];
  recentConversations: MessengerConversation[];
  aiSettings: MessengerAiSettings;
  connectionStatus: {
    geminiConfigured: boolean;
    metaAppSecretConfigured: boolean;
    metaPageTokenConfigured: boolean;
    metaVerifyTokenConfigured: boolean;
    metaPageIdConfigured: boolean;
  };
}

export interface MessengerTestChatResult {
  ok: boolean;
  error: string;
  detectedLang: Language;
  intent: string;
  reply: string;
  confidence: 'high' | 'medium' | 'low';
  needsHumanHandover: boolean;
  handoverReason: string;
  referencedProductIds: string[];
}

export interface MessengerTestStatusData {
  secrets: {
    GEMINI_API_KEY: boolean;
    META_APP_ID: boolean;
    META_APP_SECRET: boolean;
    META_PAGE_ID: boolean;
    META_PAGE_ACCESS_TOKEN: boolean;
    META_VERIFY_TOKEN: boolean;
    META_GRAPH_API_VERSION: string;
  };
  metaPing: {
    checked: boolean;
    connected: boolean;
    pageName: string;
    pageId: string;
    error: string;
  };
  settings: MessengerAiSettings;
}


