import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SEED_FAQS, XING_TAI_MAPS_URL } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listFaqs } from '../services/api';
import type { FaqItem } from '../types/models';
import { QuoteForm } from '../components/QuoteForm';
import { SeoHead } from '../components/SeoHead';

export function ContactPage() {
  const { lang, t, siteSettings } = useApp();
  const [searchParams] = useSearchParams();
  const preProduct = searchParams.get('product') || '';
  const preModel = searchParams.get('model') || '';

  const [faqs, setFaqs] = useState<FaqItem[]>(
    SEED_FAQS.map((f) => ({ ...f, createdAt: null, updatedAt: null }))
  );
  const [openId, setOpenId] = useState('faq-pricing');

  useEffect(() => {
    listFaqs(true)
      .then((rows) => {
        if (rows.length > 0) setFaqs(rows);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <SeoHead
        title={`${t.contact.title} | XING TAI Solar Service Center`}
        description={t.contact.subtitle}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.nav.contact}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {t.contact.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/78 max-w-2xl leading-relaxed">
            {t.contact.subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-10 sm:space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-4 sm:p-6 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#2391FF] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h2 className="font-semibold text-[#102D50]">{t.contact.addressLabel}</h2>
                  <p className="mt-1 text-[#102D50]/78 leading-relaxed">
                    {getLocalized(siteSettings.address, lang)}
                  </p>
                  <a
                    href={XING_TAI_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2391FF] hover:text-[#127CE6]"
                  >
                    <span>{t.footer.openMaps}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#102D50]/10">
                <Phone className="w-5 h-5 text-[#2391FF] shrink-0 mt-0.5" />
                <div className="w-full min-w-0">
                  <h2 className="font-semibold text-[#102D50]">{t.contact.phoneLabel}</h2>
                  <div className="mt-2 flex flex-col gap-2">
                    {siteSettings.phones.map((ph) => (
                      <a
                        key={ph}
                        href={`tel:${ph.replace(/[^0-9+]/g, '')}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white border border-[#102D50]/12 rounded-lg font-mono tabular-nums font-semibold text-[#102D50] hover:border-[#2391FF] transition-colors"
                      >
                        <span>{ph}</span>
                        <span className="text-xs font-sans font-semibold text-[#2391FF]">
                          {t.common.callNow}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#102D50]/10">
                <Mail className="w-5 h-5 text-[#2391FF] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-semibold text-[#102D50]">{t.contact.emailLabel}</h2>
                  <a
                    href={`mailto:${siteSettings.email}`}
                    className="mt-1 inline-block text-[#102D50]/82 hover:text-[#2391FF] break-all"
                  >
                    {siteSettings.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#102D50]/10">
                <Clock className="w-5 h-5 text-[#2391FF] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-semibold text-[#102D50]">{t.contact.hoursLabel}</h2>
                  <p className="mt-1 text-[#102D50]/78">
                    {getLocalized(siteSettings.businessHours, lang)}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#102D50]/10">
                <h2 className="font-semibold text-[#102D50] mb-3">{t.contact.messagingLabel}</h2>
                <div className="flex flex-wrap gap-2">
                  {siteSettings.social.viber && (
                    <a
                      href={siteSettings.social.viber}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold bg-white border border-[#102D50]/14 rounded-lg hover:border-[#2391FF]"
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
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold bg-white border border-[#102D50]/14 rounded-lg hover:border-[#2391FF]"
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
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold bg-white border border-[#102D50]/14 rounded-lg hover:border-[#2391FF]"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#2391FF]" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 lg:p-8">
            <h2 className="text-xl font-bold text-[#102D50] mb-6">{t.contact.formTitle}</h2>
            <QuoteForm
              mode={preProduct ? 'product_quote' : 'general_contact'}
              initialProductName={preProduct}
              initialProductModel={preModel}
            />
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl">
          <h2 className="text-xl sm:text-2xl font-bold text-[#102D50] mb-6">{t.contact.faqTitle}</h2>
          <div className="divide-y divide-[#102D50]/12 border border-[#102D50]/12 rounded-xl overflow-hidden bg-white">
            {faqs.map((f) => {
              const open = openId === f.id;
              return (
                <div key={f.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? '' : f.id)}
                    aria-expanded={open}
                    className="w-full px-4 sm:px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F5F7FA]/60 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#102D50]">
                      {getLocalized(f.question, lang)}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#102D50]/55 transition-transform ${
                        open ? 'rotate-180 text-[#2391FF]' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 sm:px-5 pb-4 text-sm text-[#102D50]/75 leading-relaxed">
                      {getLocalized(f.answer, lang)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
