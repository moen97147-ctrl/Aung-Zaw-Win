import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getLocalized } from '../lib/format';
import { getJobPositionById, isJobPositionActiveForPublic } from '../services/api';
import type { JobPosition } from '../types/models';
import { SeoHead } from '../components/SeoHead';

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function JobDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { lang, t } = useApp();

  const [position, setPosition] = useState<JobPosition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getJobPositionById(id, false)
      .then((item) => {
        if (active) setPosition(item);
      })
      .catch(() => {
        if (active) setPosition(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="h-8 w-44 rounded bg-[#F5F7FA] animate-pulse" />
        <div className="h-44 rounded-xl bg-[#F5F7FA] animate-pulse" />
        <div className="h-72 rounded-xl bg-[#F5F7FA] animate-pulse" />
      </div>
    );
  }

  if (!position) {
    return (
      <>
        <SeoHead
          title={`${t.careers.jobNotFoundTitle} | XING TAI Solar Service Center`}
          description={t.careers.jobNotFoundBody}
        />
        <section className="max-w-[720px] mx-auto px-4 py-20 text-center space-y-4">
          <Briefcase className="w-11 h-11 text-[#2391FF] mx-auto" />
          <h1 className="text-2xl font-bold text-[#102D50]">{t.careers.jobNotFoundTitle}</h1>
          <p className="text-sm text-[#102D50]/70 leading-relaxed">{t.careers.jobNotFoundBody}</p>
          <div className="pt-2">
            <Link
              to="/careers"
              className="h-11 px-6 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.careers.backToPositions}</span>
            </Link>
          </div>
        </section>
      </>
    );
  }

  const titleText = getLocalized(position.title, lang);
  const descText = getLocalized(position.description, lang);
  const respLines = splitLines(getLocalized(position.responsibilities, lang));
  const reqLines = splitLines(getLocalized(position.requirements, lang));
  const expText = getLocalized(position.experience, lang);
  const benefitLines = splitLines(getLocalized(position.benefits, lang));
  const isActive = isJobPositionActiveForPublic(position);
  const typeLabel = t.employmentType[position.employmentType] || position.employmentType;

  return (
    <>
      <SeoHead
        title={`${titleText} | ${t.nav.careers} – XING TAI Solar Service Center`}
        description={descText.slice(0, 158)}
      />

      {/* Top Navy Header */}
      <section className="bg-[#102D50] text-white py-10 sm:py-12 lg:py-14">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Link
            to="/careers"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.careers.backToPositions}</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-[#2391FF]">{position.department}</span>
                <span className="text-white/40">·</span>
                <span className="text-white/85">{typeLabel}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight break-words">
                {titleText}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs sm:text-sm text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#2391FF] shrink-0" />
                  {position.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#2391FF] shrink-0" />
                  <strong className="font-mono tabular-nums text-white">{position.vacancies}</strong>{' '}
                  {t.careers.vacancyUnit}
                </span>
                {position.deadline && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-[#2391FF] shrink-0" />
                    {t.careers.deadlineLabel}:{' '}
                    <span className="font-mono tabular-nums text-white">{position.deadline}</span>
                  </span>
                )}
              </div>
            </div>

            {isActive && (
              <Link
                to={`/careers/apply/${position.id}`}
                className="w-full md:w-auto h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors shrink-0"
              >
                <span>{t.careers.applyForPosition}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {!isActive && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <span>{t.careers.jobNotFoundBody}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Detailed Sections */}
          <div className="lg:col-span-8 space-y-6 sm:space-y-8 min-w-0">
            <div className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-8 space-y-3">
              <h2 className="text-lg font-bold text-[#102D50]">{t.careers.descriptionLabel}</h2>
              <p className="text-sm sm:text-[15.5px] text-[#102D50]/80 leading-relaxed whitespace-pre-line break-words">
                {descText}
              </p>
            </div>

            {respLines.length > 0 && (
              <div className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-8 space-y-4">
                <h2 className="text-lg font-bold text-[#102D50]">
                  {t.careers.responsibilitiesLabel}
                </h2>
                <ul className="space-y-3 text-sm sm:text-[15px] text-[#102D50]/82 leading-relaxed">
                  {respLines.map((line, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#2391FF] shrink-0 mt-1" />
                      <span className="break-words">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {reqLines.length > 0 && (
              <div className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-8 space-y-4">
                <h2 className="text-lg font-bold text-[#102D50]">
                  {t.careers.qualificationsLabel}
                </h2>
                <ul className="space-y-3 text-sm sm:text-[15px] text-[#102D50]/82 leading-relaxed">
                  {reqLines.map((line, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#102D50]/55 shrink-0 mt-1" />
                      <span className="break-words">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {expText && (
              <div className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-8 space-y-2.5">
                <h2 className="text-lg font-bold text-[#102D50]">{t.careers.experienceLabel}</h2>
                <p className="text-sm sm:text-[15px] text-[#102D50]/80 leading-relaxed whitespace-pre-line break-words">
                  {expText}
                </p>
              </div>
            )}

            {benefitLines.length > 0 && (
              <div className="bg-[#F5F7FA] border border-[#102D50]/10 rounded-xl p-5 sm:p-8 space-y-4">
                <h2 className="text-lg font-bold text-[#102D50]">{t.careers.benefitsLabel}</h2>
                <ul className="space-y-2.5 text-sm sm:text-[15px] text-[#102D50]/82">
                  {benefitLines.map((line, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                      <span className="break-words">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Summary Sidebar */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24 min-w-0">
            <div className="bg-white border border-[#102D50]/12 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
              <div className="space-y-3 divide-y divide-[#102D50]/8">
                <div className="pt-1">
                  <div className="text-xs text-[#102D50]/55">{t.careers.departmentLabel}</div>
                  <div className="mt-0.5 font-semibold text-[#102D50] flex items-center gap-2 min-w-0">
                    <Building2 className="w-4 h-4 text-[#2391FF] shrink-0" />
                    <span className="break-words">{position.department}</span>
                  </div>
                </div>

                <div className="pt-3">
                  <div className="text-xs text-[#102D50]/55">{t.careers.jobTypeLabel}</div>
                  <div className="mt-0.5 font-semibold text-[#102D50] break-words">{typeLabel}</div>
                </div>

                <div className="pt-3">
                  <div className="text-xs text-[#102D50]/55">{t.careers.locationLabel}</div>
                  <div className="mt-0.5 font-semibold text-[#102D50] break-words">{position.location}</div>
                </div>

                <div className="pt-3">
                  <div className="text-xs text-[#102D50]/55">{t.careers.vacanciesLabel}</div>
                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-[#102D50]">
                    {position.vacancies} {t.careers.vacancyUnit}
                  </div>
                </div>

                {position.salary && (
                  <div className="pt-3">
                    <div className="text-xs text-[#102D50]/55">{t.careers.salaryLabel}</div>
                    <div className="mt-0.5 font-semibold text-[#102D50] break-words">{position.salary}</div>
                  </div>
                )}

                {position.workingHours && (
                  <div className="pt-3">
                    <div className="text-xs text-[#102D50]/55">{t.careers.workingHoursLabel}</div>
                    <div className="mt-0.5 font-medium text-[#102D50] flex items-start gap-2">
                      <Clock className="w-4 h-4 text-[#2391FF] shrink-0 mt-0.5" />
                      <span>{position.workingHours}</span>
                    </div>
                  </div>
                )}

                {/* Gender & Age shown ONLY if specified by employer */}
                {position.genderRequirement && position.genderRequirement.trim().length > 0 && (
                  <div className="pt-3">
                    <div className="text-xs text-[#102D50]/55">{t.careers.genderLabel}</div>
                    <div className="mt-0.5 font-semibold text-[#102D50]">
                      {position.genderRequirement}
                    </div>
                  </div>
                )}

                {position.ageRequirement && position.ageRequirement.trim().length > 0 && (
                  <div className="pt-3">
                    <div className="text-xs text-[#102D50]/55">{t.careers.ageLabel}</div>
                    <div className="mt-0.5 font-semibold text-[#102D50]">
                      {position.ageRequirement}
                    </div>
                  </div>
                )}

                {position.deadline && (
                  <div className="pt-3">
                    <div className="text-xs text-[#102D50]/55">{t.careers.deadlineLabel}</div>
                    <div className="mt-0.5 font-mono tabular-nums font-semibold text-[#102D50]">
                      {position.deadline}
                    </div>
                  </div>
                )}
              </div>

              {isActive && (
                <div className="pt-2">
                  <Link
                    to={`/careers/apply/${position.id}`}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors"
                  >
                    <span>{t.careers.applyForPosition}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
