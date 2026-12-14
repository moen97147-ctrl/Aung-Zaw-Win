import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ASSETS } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function AboutPage() {
  const { lang, t, siteSettings } = useApp();

  return (
    <>
      <SeoHead
        title={`${t.about.title} | XING TAI Solar Service Center`}
        description={getLocalized(siteSettings.about.story, lang).slice(0, 158)}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.nav.about}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight max-w-3xl">
            {getLocalized(siteSettings.about.headline, lang)}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
            {getLocalized(siteSettings.tagline, lang)}
          </p>
        </div>
      </section>

      <section className="border-b border-[#102D50]/10 bg-[#F5F7FA]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {siteSettings.about.stats.map((st, i) => (
            <div key={i}>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#102D50]">{st.value}</p>
              <p className="mt-1 text-xs sm:text-sm text-[#102D50]/70">
                {getLocalized(st.label, lang)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10 sm:space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
              {getLocalized(siteSettings.companyName, lang)}
            </h2>
            <p className="text-[15px] sm:text-[15.5px] text-[#102D50]/80 leading-relaxed whitespace-pre-line">
              {getLocalized(siteSettings.about.story, lang)}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
              <Link
                to="/products"
                className="w-full sm:w-auto h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.nav.viewAllProducts}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/quote"
                className="w-full sm:w-auto h-11 px-5 inline-flex items-center justify-center text-sm font-semibold text-[#102D50] border border-[#102D50]/20 hover:bg-[#F5F7FA] rounded-lg"
              >
                {t.common.requestQuote}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 aspect-[1495/1052] rounded-xl overflow-hidden border border-[#102D50]/10">
            <ResilientImage
              src={ASSETS.aboutTeam}
              alt="XING TAI Solar Installation Team"
              fit="cover"
              containerClassName="w-full h-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 sm:p-8 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl">
            <h3 className="text-lg font-bold text-[#102D50]">{t.about.missionTitle}</h3>
            <p className="mt-3 text-sm sm:text-[15px] text-[#102D50]/78 leading-relaxed">
              {getLocalized(siteSettings.about.mission, lang)}
            </p>
          </div>
          <div className="p-5 sm:p-8 bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl">
            <h3 className="text-lg font-bold text-[#102D50]">{t.about.visionTitle}</h3>
            <p className="mt-3 text-sm sm:text-[15px] text-[#102D50]/78 leading-relaxed">
              {getLocalized(siteSettings.about.vision, lang)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-3 min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-[#102D50]">{t.about.showroomTitle}</h3>
            <p className="text-sm text-[#102D50]/78 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
              <span>{getLocalized(siteSettings.address, lang)}</span>
            </p>
            <p className="text-sm text-[#102D50]/78 flex items-start gap-2.5 font-mono tabular-nums break-words">
              <Phone className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
              <span>{siteSettings.phones.join(' · ')}</span>
            </p>
            <p className="text-sm text-[#102D50]/78 flex items-start gap-2.5 break-all">
              <Mail className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
              <span>{siteSettings.email}</span>
            </p>
          </div>
          <Link
            to="/contact"
            className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center text-sm font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg shrink-0"
          >
            {t.nav.contact}
          </Link>
        </div>
      </section>
    </>
  );
}
