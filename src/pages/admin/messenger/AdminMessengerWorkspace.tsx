import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  HelpCircle,
  History,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type {
  Category,
  FaqItem,
  PopupCampaign,
  Product,
  ServiceItem,
} from '../../../types/models';
import { AdminProductsModule } from '../AdminProductsModule';
import { AdminPopupsModule } from '../AdminPopupsModule';
import { MessengerOverviewTab } from './MessengerOverviewTab';
import { MessengerInboxTab } from './MessengerInboxTab';
import { MessengerAiSettingsTab } from './MessengerAiSettingsTab';
import { MessengerKnowledgeWarrantyTab } from './MessengerKnowledgeWarrantyTab';
import { MessengerServicesFaqTab } from './MessengerServicesFaqTab';
import { MessengerSupportHistorySystemTab } from './MessengerSupportHistorySystemTab';

export type MessengerNavTab =
  | 'overview'
  | 'conversations'
  | 'ai-settings'
  | 'knowledge'
  | 'products'
  | 'warranty'
  | 'services'
  | 'promotions'
  | 'faqs'
  | 'support'
  | 'history'
  | 'system';

interface AdminMessengerWorkspaceProps {
  products: Product[];
  categories: Category[];
  services: ServiceItem[];
  faqs: FaqItem[];
  popupCampaigns: PopupCampaign[];
  onReloadWebsiteData: () => Promise<void>;
  onBackToWebsiteCms: () => void;
}

const MESSENGER_NAV_ITEMS: {
  id: MessengerNavTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: '1. Overview', icon: LayoutDashboard },
  { id: 'conversations', label: '2. Messenger Conversations', icon: MessageSquare },
  { id: 'ai-settings', label: '3. AI Agent Settings', icon: Bot },
  { id: 'knowledge', label: '4. Product Knowledge Base', icon: BookOpen },
  { id: 'products', label: '5. Product & Price Management', icon: Package },
  { id: 'warranty', label: '6. Warranty Information', icon: ShieldCheck },
  { id: 'services', label: '7. Installation & Services', icon: Wrench },
  { id: 'promotions', label: '8. Promotions', icon: Megaphone },
  { id: 'faqs', label: '9. Frequently Asked Questions', icon: HelpCircle },
  { id: 'support', label: '10. Human Support', icon: UserCheck },
  { id: 'history', label: '11. Chat History', icon: History },
  { id: 'system', label: '12. System Settings', icon: Settings },
];

export function AdminMessengerWorkspace({
  products,
  categories,
  services,
  faqs,
  popupCampaigns,
  onReloadWebsiteData,
  onBackToWebsiteCms,
}: AdminMessengerWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<MessengerNavTab>('overview');
  const [selectedConversationPsid, setSelectedConversationPsid] = useState<string | null>(null);

  const handleOpenConversation = (psid: string) => {
    setSelectedConversationPsid(psid);
    setActiveTab('conversations');
  };

  return (
    <div className="space-y-5">
      {/* Messenger Module Header Bar */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#102D50] text-white flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5 text-[#2391FF]" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#102D50]">
              XING TAI Solar — Facebook Messenger AI Customer Service Agent
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Messenger-only automation backed by your live z.com MySQL catalog, promotions, warranties, services &amp; FAQs.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToWebsiteCms}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#102D50] hover:bg-[#F8FAFC] shrink-0 self-start md:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Website Overview
        </button>
      </div>

      {/* 12-Item Workspace Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <aside className="xl:col-span-3 rounded-lg border border-[#E2E8F0] bg-white p-2">
          <nav className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1 gap-1">
            {MESSENGER_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-semibold text-left transition ${
                    active
                      ? 'bg-[#2391FF] text-white'
                      : 'text-[#102D50]/80 hover:bg-[#F1F5F9] hover:text-[#102D50]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="xl:col-span-9 min-w-0">
          {activeTab === 'overview' && (
            <MessengerOverviewTab
              onNavigateTab={(tab) => setActiveTab(tab as MessengerNavTab)}
              onOpenConversation={handleOpenConversation}
            />
          )}

          {activeTab === 'conversations' && (
            <MessengerInboxTab initialPsid={selectedConversationPsid} />
          )}

          {activeTab === 'ai-settings' && <MessengerAiSettingsTab />}

          {activeTab === 'knowledge' && <MessengerKnowledgeWarrantyTab mode="knowledge" />}

          {activeTab === 'products' && (
            <div className="space-y-3">
              <div className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs text-[#102D50]">
                Unified Product Catalog: Edits saved here immediately update both{' '}
                <strong>xingtaisolar.com</strong> and the <strong>Messenger AI Agent</strong>.
              </div>
              <AdminProductsModule
                products={products}
                categories={categories}
                onReload={onReloadWebsiteData}
              />
            </div>
          )}

          {activeTab === 'warranty' && <MessengerKnowledgeWarrantyTab mode="warranty" />}

          {activeTab === 'services' && (
            <MessengerServicesFaqTab
              mode="services"
              services={services}
              faqs={faqs}
              onReload={onReloadWebsiteData}
            />
          )}

          {activeTab === 'promotions' && (
            <div className="space-y-3">
              <div className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs text-[#102D50]">
                Active promotions &amp; discount campaigns here are shared with website popups and automatically quoted by Messenger AI when customers ask for discounts.
              </div>
              <AdminPopupsModule
                campaigns={popupCampaigns}
                onReload={onReloadWebsiteData}
              />
            </div>
          )}

          {activeTab === 'faqs' && (
            <MessengerServicesFaqTab
              mode="faqs"
              services={services}
              faqs={faqs}
              onReload={onReloadWebsiteData}
            />
          )}

          {activeTab === 'support' && (
            <MessengerSupportHistorySystemTab
              mode="support"
              onOpenConversation={handleOpenConversation}
            />
          )}

          {activeTab === 'history' && (
            <MessengerSupportHistorySystemTab
              mode="history"
              onOpenConversation={handleOpenConversation}
            />
          )}

          {activeTab === 'system' && (
            <MessengerSupportHistorySystemTab
              mode="system"
              onOpenConversation={handleOpenConversation}
            />
          )}
        </div>
      </div>
    </div>
  );
}
