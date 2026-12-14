import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ASSETS } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listJobPositions } from '../services/api';
import type { EmploymentType, JobPosition } from '../types/models';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

function firstLinesPreview(text: string, maxLines = 2): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, maxLines);
}

export function CareersPage() {
  const { lang, t, siteSettings } = useApp();

  const [positions, setPositions] = useState<JobPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorLoad, setErrorLoad] = useState(false);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | EmploymentType>('all');

  const fetchPositions = async () => {
    setLoading(true);
    setErrorLoad(false);
    try {
      const items = await listJobPositions(true);
      setPositions(items);
    } catch {
      setErrorLoad(true);
      setPositions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPositions();
  }, []);

  const departments = useMemo(() => {
    const set = new Set<string>();
    positions.forEach((p) => {
      if (p.department?.trim()) set.add(p.department.trim());
    });
    return Array.from(set).sort();
  }, [positions]);

  const filteredPositions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return positions.filter((p) => {
      if (deptFilter !== 'all' && p.department !== deptFilter) return false;
      if (typeFilter !== 'all' && p.employmentType !== typeFilter) return false;
      if (!q) return true;
      return (
        p.title.en.toLowerCase().includes(q) ||
        p.title.my.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.description.en.toLowerCase().includes(q) ||
        p.description.my.toLowerCase().includes(q)
      );
    });
  }, [positions, search, deptFilter, typeFilter]);

  const benefitIcons = [HeartHandshake, TrendingUp, Sparkles, ShieldCheck];

  return (
    <>
      <SeoHead
        title={`${t.careers.mainHeading} | ${t.nav.careers} – XING TAI Solar Service Center`}
        description={t.careers.description}
      />

      {/* Recruitment Hero Banner */}
      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2391FF]">
                <Briefcase className="w-4 h-4 shrink-0" />
                <span>{t.careers.badge}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.15]">
                {t.careers.mainHeading}
              </h1>
              <p className="text-base sm:text-xl font-medium text-white/92">
                {t.careers.subtitle}
              </p>
              <p className="text-sm sm:text-base text-white/75 max-w-2xl leading-relaxed">
                {t.careers.description}
              </p>
              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <a
                  href="#open-positions"
                  className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors"
                >
                  <span>{t.careers.explorePositions}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </a>
                <Link
                  to="/careers/apply"
                  className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors"
                >
                  {t.careers.applyOnlineNow}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[1495/1052] rounded-xl overflow-hidden border border-white/15 shadow-lg">
                <ResilientImage
                  src={ASSETS.aboutTeam}
                  alt="XING TAI Solar Service Center Team"
                  fit="cover"
                  containerClassName="w-full h-full"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Company Introduction */}
      <section className="border-b border-[#102D50]/10 bg-[#F5F7FA]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold text-[#2391FF]">{t.careers.introKicker}</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
              {t.careers.introTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-[15.5px] text-[#102D50]/78 leading-relaxed">
              {t.careers.introBody}
            </p>
          </div>
        </div>
      </section>

      {/* Dynamic Available Job Positions */}
      <section id="open-positions" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#2391FF]">{t.careers.positionsKicker}</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
              {t.careers.positionsTitle}
            </h2>
            <p className="mt-2 text-sm text-[#102D50]/70 max-w-2xl leading-relaxed">
              {t.careers.positionsSubtitle}
            </p>
          </div>
          {!loading && positions.length > 0 && (
            <div className="text-xs font-semibold text-[#102D50]/75 font-mono tabular-nums bg-[#F5F7FA] border border-[#102D50]/10 px-3.5 py-2 rounded-lg self-start md:self-auto">
              {filteredPositions.length} / {positions.length}
            </div>
          )}
        </div>

        {/* Search & Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-8">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[#102D50]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.careers.searchPlaceholder}
              className="w-full h-11 pl-10 pr-4 text-sm text-[#102D50] bg-white border border-[#102D50]/16 rounded-lg focus:border-[#2391FF] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full h-11 px-3.5 text-sm text-[#102D50] bg-white border border-[#102D50]/16 rounded-lg focus:border-[#2391FF] focus:outline-none"
            >
              <option value="all">{t.careers.filterDepartment}</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | EmploymentType)}
              className="w-full h-11 px-3.5 text-sm text-[#102D50] bg-white border border-[#102D50]/16 rounded-lg focus:border-[#2391FF] focus:outline-none"
            >
              <option value="all">{t.careers.filterType}</option>
              <option value="full_time">{t.employmentType.full_time}</option>
              <option value="part_time">{t.employmentType.part_time}</option>
              <option value="contract">{t.employmentType.contract}</option>
              <option value="internship">{t.employmentType.internship}</option>
            </select>
          </div>
        </div>

        {/* Dynamic Positions List */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-72 rounded-xl border border-[#102D50]/10 bg-[#F5F7FA] animate-pulse"
              />
            ))}
          </div>
        ) : errorLoad ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-rose-800">{t.common.errorLoad}</p>
            <button
              type="button"
              onClick={() => void fetchPositions()}
              className="h-10 px-5 text-xs font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg cursor-pointer"
            >
              {t.common.retry}
            </button>
          </div>
        ) : filteredPositions.length === 0 ? (
          <div className="rounded-xl border border-[#102D50]/12 bg-[#F5F7FA] p-10 text-center space-y-3">
            <Briefcase className="w-9 h-9 text-[#2391FF] mx-auto" />
            <h3 className="text-lg font-bold text-[#102D50]">{t.careers.noPositionsTitle}</h3>
            <p className="text-sm text-[#102D50]/70 max-w-lg mx-auto leading-relaxed">
              {t.careers.noPositionsBody}
            </p>
            {(search || deptFilter !== 'all' || typeFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDeptFilter('all');
                  setTypeFilter('all');
                }}
                className="mt-2 h-10 px-4 text-xs font-semibold text-[#102D50] bg-white border border-[#102D50]/15 rounded-lg hover:bg-[#EDF2F7] cursor-pointer"
              >
                {t.catalog.resetFilters}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredPositions.map((pos) => {
              const titleText = getLocalized(pos.title, lang);
              const descText = getLocalized(pos.description, lang);
              const reqLines = firstLinesPreview(getLocalized(pos.requirements, lang), 2);
              const respLines = firstLinesPreview(getLocalized(pos.responsibilities, lang), 2);
              const typeLabel = t.employmentType[pos.employmentType] || pos.employmentType;

              return (
                <article
                  key={pos.id}
                  className="flex flex-col bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 hover:border-[#2391FF]/45 hover:shadow-md transition-all"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
                    <div className="space-y-1 min-w-0">
                      <span className="inline-block text-xs font-semibold text-[#2391FF]">
                        {pos.department}
                      </span>
                      <h3 className="text-lg sm:text-xl font-bold text-[#102D50] tracking-tight break-words">
                        <Link
                          to={`/careers/positions/${pos.id}`}
                          className="hover:text-[#2391FF] transition-colors"
                        >
                          {titleText}
                        </Link>
                      </h3>
                    </div>
                    <span className="inline-flex items-center text-xs font-semibold text-[#102D50]/75 shrink-0">
                      {typeLabel}
                    </span>
                  </div>

                  {/* Key Metadata Grid */}
                  <div className="mt-4 grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs text-[#102D50]/78 bg-[#F5F7FA] rounded-lg p-3">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
                      <span className="truncate">{pos.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
                      <span>
                        <strong className="font-mono tabular-nums text-[#102D50]">{pos.vacancies}</strong>{' '}
                        {t.careers.vacancyUnit}
                      </span>
                    </div>
                    {pos.deadline && (
                      <div className="flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
                        <span className="font-mono tabular-nums">{pos.deadline}</span>
                      </div>
                    )}
                    {pos.salary && (
                      <div className="min-[420px]:col-span-2 sm:col-span-3 flex items-start gap-1.5 pt-1.5 border-t border-[#102D50]/8 text-[#102D50] font-medium min-w-0">
                        <Building2 className="w-3.5 h-3.5 text-[#2391FF] shrink-0 mt-0.5" />
                        <span className="break-words">
                          {t.careers.salaryLabel}: {pos.salary}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Short Description */}
                  <p className="mt-4 text-sm text-[#102D50]/78 leading-relaxed line-clamp-3">
                    {descText}
                  </p>

                  {/* Responsibilities & Requirements Preview */}
                  {(respLines.length > 0 || reqLines.length > 0) && (
                    <div className="mt-4 pt-4 border-t border-[#102D50]/8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      {respLines.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="font-semibold text-[#102D50]">
                            {t.careers.responsibilitiesLabel}
                          </div>
                          <ul className="space-y-1 text-[#102D50]/72">
                            {respLines.map((line, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#2391FF] shrink-0 mt-0.5" />
                                <span className="line-clamp-2">{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {reqLines.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="font-semibold text-[#102D50]">
                            {t.careers.qualificationsLabel}
                          </div>
                          <ul className="space-y-1 text-[#102D50]/72">
                            {reqLines.map((line, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#102D50]/50 shrink-0 mt-0.5" />
                                <span className="line-clamp-2">{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-auto pt-5 grid grid-cols-1 min-[400px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                    <Link
                      to={`/careers/apply/${pos.id}`}
                      className="h-10 px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors"
                    >
                      <span>{t.careers.applyNow}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                    <Link
                      to={`/careers/positions/${pos.id}`}
                      className="h-10 px-4 inline-flex items-center justify-center text-xs sm:text-sm font-semibold text-[#102D50] border border-[#102D50]/18 hover:bg-[#F5F7FA] rounded-lg transition-colors"
                    >
                      {t.careers.viewJobDetails}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Benefits & Workplace */}
      <section className="bg-[#F5F7FA] border-y border-[#102D50]/10 py-10 sm:py-14 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#2391FF]">{t.careers.benefitsKicker}</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
              {t.careers.benefitsTitle}
            </h2>
            <p className="mt-2 text-sm text-[#102D50]/70 leading-relaxed">
              {t.careers.benefitsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.careers.benefitItems.map((item, idx) => {
              const Icon = benefitIcons[idx % benefitIcons.length];
              return (
                <div
                  key={item.title}
                  className="bg-white border border-[#102D50]/10 rounded-xl p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#2391FF]/10 text-[#2391FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#102D50]">{item.title}</h3>
                  <p className="text-sm text-[#102D50]/72 leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How to Apply + Contact Info */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 space-y-10 sm:space-y-12">
        <div>
          <p className="text-xs font-semibold text-[#2391FF]">{t.careers.howToApplyKicker}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
            {t.careers.howToApplyTitle}
          </h2>
          <div className="mt-6 sm:mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {t.careers.howToApplySteps.map((s) => (
              <div
                key={s.step}
                className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-6 space-y-2.5"
              >
                <span className="inline-block font-mono text-sm font-bold text-[#2391FF]">
                  {s.step}
                </span>
                <h3 className="text-base font-bold text-[#102D50]">{s.title}</h3>
                <p className="text-sm text-[#102D50]/72 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recruitment Contact Card */}
        <div className="bg-[#102D50] text-white rounded-2xl p-5 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-8">
          <div className="space-y-3 max-w-2xl min-w-0">
            <h3 className="text-xl sm:text-2xl font-bold">{t.careers.contactCardTitle}</h3>
            <p className="text-sm text-white/78 leading-relaxed">{t.careers.contactCardBody}</p>
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-white/85">
              <div className="flex items-start gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                <span className="break-words">{getLocalized(siteSettings.address, lang)}</span>
              </div>
              <div className="flex items-start gap-2 min-w-0">
                <Clock className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                <span className="break-words">{getLocalized(siteSettings.businessHours, lang)}</span>
              </div>
              <div className="flex items-start gap-2 font-mono tabular-nums min-w-0">
                <Phone className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                <span className="break-words">{siteSettings.phones.join(' · ')}</span>
              </div>
              <div className="flex items-start gap-2 min-w-0">
                <Mail className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                <a href={`mailto:${siteSettings.email}`} className="hover:underline break-all">
                  {siteSettings.email}
                </a>
              </div>
            </div>
          </div>

          <div className="shrink-0 w-full lg:w-auto">
            <Link
              to="/careers/apply"
              className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors"
            >
              <span>{t.careers.applyOnlineNow}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
