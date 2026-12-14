import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  ASSETS,
  LEGACY_INVERTER_10KW_URL,
  LEGACY_INVERTER_15KW_URL,
  LEGACY_SERVICE_TEAM_URL,
  SEED_SERVICES,
} from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listServices } from '../services/api';
import type { ServiceItem } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function ServicesPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { lang, t } = useApp();
  const [services, setServices] = useState<ServiceItem[]>(
    SEED_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
  );

  useEffect(() => {
    listServices(true)
      .then((rows) => {
        if (rows.length > 0) setServices(rows);
      })
      .catch(() => {});
  }, []);

  const activeService = slug ? services.find((s) => s.slug === slug) || services[0] : services[0];

  return (
    <>
      <SeoHead
        title={`${slug && activeService ? getLocalized(activeService.title, lang) : t.home.servicesTitle} | XING TAI Solar`}
        description={t.home.servicesSubtitle}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.home.servicesKicker}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {t.home.servicesTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/78 max-w-2xl leading-relaxed">
            {t.home.servicesSubtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Service Navigation List: horizontal scroll bar on mobile/tablet, stacked sidebar on desktop */}
          <aside className="lg:col-span-4 flex lg:flex-col gap-2 lg:gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {services.map((svc, idx) => {
              const selected = activeService?.slug === svc.slug;
              return (
                <Link
                  key={svc.id}
                  to={`/services/${svc.slug}`}
                  className={`flex items-center justify-between px-3.5 sm:px-4 py-2.5 lg:py-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors shrink-0 lg:shrink whitespace-nowrap lg:whitespace-normal ${
                    selected
                      ? 'bg-[#102D50] text-white border-[#102D50]'
                      : 'bg-white text-[#102D50] border-[#102D50]/12 hover:bg-[#F5F7FA]'
                  }`}
                >
                  <span className="lg:truncate lg:pr-2">
                    <span className={`font-mono text-xs mr-1.5 sm:mr-2 ${selected ? 'text-[#7CC2FF]' : 'text-[#2391FF]'}`}>
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {getLocalized(svc.title, lang)}
                  </span>
                  <ArrowRight className="hidden lg:inline w-4 h-4 shrink-0 opacity-60" />
                </Link>
              );
            })}
          </aside>

          {/* Active Service Detail */}
          {activeService && (() => {
            const resolvedImage =
              activeService.slug === 'solar-system-installation' &&
              (!activeService.image ||
                activeService.image === ASSETS.serviceTeam ||
                activeService.image === LEGACY_SERVICE_TEAM_URL)
                ? ASSETS.solarSystemInstall
                : activeService.slug === 'lithium-battery-installation' &&
                    (!activeService.image || activeService.image === ASSETS.heroStorage)
                  ? ASSETS.batteryInstall
                  : activeService.slug === 'inverter-installation' &&
                      (!activeService.image ||
                        activeService.image === ASSETS.inverter15kw ||
                        activeService.image === LEGACY_INVERTER_15KW_URL)
                    ? ASSETS.inverterInstall
                    : activeService.slug === 'repair-troubleshooting' &&
                        (!activeService.image ||
                          activeService.image === ASSETS.inverter10kw ||
                          activeService.image === LEGACY_INVERTER_10KW_URL)
                      ? ASSETS.repairService
                      : activeService.image === LEGACY_SERVICE_TEAM_URL
                        ? ASSETS.solarSystemInstall
                        : activeService.image;
            const isSolarSystemInstallPhoto = resolvedImage === ASSETS.solarSystemInstall;
            const isFourThreeInstallPhoto =
              resolvedImage === ASSETS.batteryInstall || resolvedImage === ASSETS.repairService;
            const isInverterInstallPhoto = resolvedImage === ASSETS.inverterInstall;
            const isFullBleedInstallPhoto =
              isSolarSystemInstallPhoto || isFourThreeInstallPhoto || isInverterInstallPhoto;
            const aspectClass = isSolarSystemInstallPhoto
              ? 'aspect-[16/9] sm:aspect-[3/1]'
              : isFourThreeInstallPhoto
                ? 'aspect-[4/3]'
                : isInverterInstallPhoto
                  ? 'aspect-[16/9] sm:aspect-[1871/840]'
                  : 'aspect-[16/9]';
            const fitMode =
              !isFullBleedInstallPhoto && resolvedImage.includes('/assets/aistudio/')
                ? 'contain'
                : 'cover';
            return (
            <div className="lg:col-span-8 bg-white border border-[#102D50]/12 rounded-xl overflow-hidden">
              <div className={`${aspectClass} w-full overflow-hidden`}>
                <ResilientImage
                  src={resolvedImage}
                  alt={getLocalized(activeService.title, lang)}
                  fit={fitMode}
                  containerClassName="w-full h-full"
                />
              </div>
              <div className="p-5 sm:p-8 space-y-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
                    {getLocalized(activeService.title, lang)}
                  </h2>
                  <p className="mt-2 text-base text-[#102D50]/72">
                    {getLocalized(activeService.summary, lang)}
                  </p>
                </div>

                <p className="text-sm sm:text-[15px] text-[#102D50]/80 leading-relaxed whitespace-pre-line">
                  {getLocalized(activeService.description, lang)}
                </p>

                <div className="p-5 bg-[#F5F7FA] rounded-xl border border-[#102D50]/10">
                  <h3 className="text-sm font-semibold text-[#102D50] mb-3">
                    {lang === 'my' ? 'ဝန်ဆောင်မှုတွင် ပါဝင်သောအချက်များ' : 'Included Engineering Scope'}
                  </h3>
                  <ul className="space-y-2.5">
                    {(lang === 'my' && activeService.highlightsMy.length
                      ? activeService.highlightsMy
                      : activeService.highlightsEn
                    ).map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-[#102D50]/82">
                        <Check className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
                  <Link
                    to={`/quote?type=installation&service=${encodeURIComponent(
                      activeService.title.en
                    )}&message=${encodeURIComponent(`Requesting ${activeService.title.en}`)}`}
                    className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
                  >
                    {t.common.requestQuote}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/contact"
                    className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center text-sm font-semibold text-[#102D50] border border-[#102D50]/18 rounded-lg hover:bg-[#F5F7FA]"
                  >
                    {t.common.contactInquiry}
                  </Link>
                </div>
              </div>
            </div>
            );
          })()}
        </div>
      </section>
    </>
  );
}
