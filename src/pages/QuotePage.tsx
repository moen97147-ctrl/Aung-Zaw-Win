import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getLocalized } from '../lib/format';
import { listProducts } from '../services/api';
import type { InquiryType, Product } from '../types/models';
import { QuoteForm } from '../components/QuoteForm';
import { SeoHead } from '../components/SeoHead';

export function QuotePage() {
  const { lang, t, siteSettings } = useApp();
  const [searchParams] = useSearchParams();

  const preProduct = searchParams.get('product') || '';
  const preModel = searchParams.get('model') || '';
  const preProductId = searchParams.get('productId') || '';
  const preCapacity = searchParams.get('capacity') || '';
  const preMessage = searchParams.get('message') || '';
  const preService = searchParams.get('service') || '';
  const rawTab = searchParams.get('type');

  const [tab, setTab] = useState<InquiryType>(() => {
    if (rawTab === 'system_quote') return 'system_quote';
    if (rawTab === 'installation') return 'installation';
    if (preProduct || preModel) return 'product_quote';
    return 'product_quote';
  });

  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    listProducts(true)
      .then(setProducts)
      .catch(() => setProducts([]));
  }, []);

  return (
    <>
      <SeoHead
        title={`${t.quote.pageTitle} | XING TAI Solar Service Center`}
        description={t.quote.pageSubtitle}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.nav.getQuote}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {t.quote.pageTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/75 max-w-2xl leading-relaxed">
            {t.quote.pageSubtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Quotation Form */}
          <div className="lg:col-span-8 bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 sm:inline-flex w-full sm:w-auto gap-1 p-1 bg-[#F5F7FA] rounded-lg mb-6 sm:mb-7">
              {(
                [
                  { id: 'product_quote', label: t.quote.tabProduct },
                  { id: 'system_quote', label: t.quote.tabSystem },
                  { id: 'installation', label: t.quote.tabInstallation },
                ] as { id: InquiryType; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer text-center ${
                    tab === item.id
                      ? 'bg-white text-[#102D50] shadow-xs'
                      : 'text-[#102D50]/65 hover:text-[#102D50]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <QuoteForm
              key={tab}
              mode={tab}
              initialProductId={preProductId}
              initialProductName={preProduct}
              initialProductModel={preModel}
              initialCapacity={preCapacity}
              initialMessage={preMessage}
              initialService={preService}
              products={products}
            />
          </div>

          {/* Direct Support Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl p-4 sm:p-6 space-y-4">
              <h2 className="text-lg font-semibold text-[#102D50]">{t.quote.directHelpTitle}</h2>
              <p className="text-sm text-[#102D50]/70 leading-relaxed">
                {t.quote.directHelpBody}
              </p>

              <div className="pt-2 space-y-3 text-sm">
                {siteSettings.phones.map((ph) => (
                  <a
                    key={ph}
                    href={`tel:${ph.replace(/[^0-9+]/g, '')}`}
                    className="flex items-center gap-3 px-4 py-3 bg-white border border-[#102D50]/12 rounded-lg hover:border-[#2391FF] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#2391FF] shrink-0" />
                    <span className="font-mono tabular-nums font-semibold text-[#102D50]">
                      {ph}
                    </span>
                  </a>
                ))}

                <a
                  href={`mailto:${siteSettings.email}`}
                  className="flex items-center gap-3 px-4 py-3 bg-white border border-[#102D50]/12 rounded-lg hover:border-[#2391FF] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#2391FF] shrink-0" />
                  <span className="text-xs sm:text-sm font-medium text-[#102D50] break-all">
                    {siteSettings.email}
                  </span>
                </a>
              </div>

              <div className="pt-3 border-t border-[#102D50]/10 flex flex-wrap gap-2">
                {siteSettings.social.viber && (
                  <a
                    href={siteSettings.social.viber}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102D50] bg-white border border-[#102D50]/14 rounded-lg hover:border-[#2391FF]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#2391FF]" />
                    Viber
                  </a>
                )}
                {siteSettings.social.messenger && (
                  <a
                    href={siteSettings.social.messenger}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102D50] bg-white border border-[#102D50]/14 rounded-lg hover:border-[#2391FF]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#2391FF]" />
                    Messenger
                  </a>
                )}
                {siteSettings.social.whatsapp && (
                  <a
                    href={siteSettings.social.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102D50] bg-white border border-[#102D50]/14 rounded-lg hover:border-[#2391FF]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#2391FF]" />
                    WhatsApp
                  </a>
                )}
              </div>

              <div className="pt-3 border-t border-[#102D50]/10 flex items-start gap-2.5 text-xs text-[#102D50]/70">
                <MapPin className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#102D50]">
                    {getLocalized(siteSettings.address, lang)}
                  </p>
                  <p className="mt-1">{getLocalized(siteSettings.businessHours, lang)}</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
