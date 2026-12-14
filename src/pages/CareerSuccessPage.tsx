import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Briefcase, Check, CheckCircle2, Copy } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SeoHead } from '../components/SeoHead';
import { CAREER_LAST_SUBMISSION_KEY } from './CareerApplyPage';

interface CareerSuccessState {
  applicationReference?: string;
  positionTitle?: string;
  fullName?: string;
}

export function CareerSuccessPage() {
  const { t } = useApp();
  const location = useLocation();
  const [copied, setCopied] = useState(false);

  const [submission, setSubmission] = useState<CareerSuccessState>(() => {
    const state = (location.state as CareerSuccessState | null) || null;
    if (state?.applicationReference) return state;
    try {
      const raw = sessionStorage.getItem(CAREER_LAST_SUBMISSION_KEY);
      if (raw) return JSON.parse(raw) as CareerSuccessState;
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    const state = (location.state as CareerSuccessState | null) || null;
    if (state?.applicationReference) {
      setSubmission(state);
    }
  }, [location.state]);

  const handleCopyRef = async () => {
    if (!submission.applicationReference) return;
    try {
      await navigator.clipboard.writeText(submission.applicationReference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <SeoHead
        title={`${t.careers.success.pageTitle} | XING TAI Solar Service Center`}
        description={t.careers.success.body}
      />

      <section className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
        <div className="bg-white border border-[#102D50]/12 rounded-2xl p-5 sm:p-8 lg:p-10 text-center space-y-6 shadow-xs">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9 text-emerald-600" strokeWidth={1.8} />
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#102D50] tracking-tight">
              {t.careers.success.headline}
            </h1>
            <p className="text-sm sm:text-base text-[#102D50]/75 max-w-xl mx-auto leading-relaxed">
              {t.careers.success.body}
            </p>
          </div>

          {submission.applicationReference && (
            <div className="bg-[#F5F7FA] border border-[#102D50]/12 rounded-xl p-4 sm:p-5 max-w-md mx-auto space-y-3">
              <div>
                <div className="text-xs text-[#102D50]/60">{t.careers.success.referenceLabel}</div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                  <span className="font-mono tabular-nums text-lg sm:text-xl font-bold text-[#102D50] tracking-tight break-all">
                    {submission.applicationReference}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyRef()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2391FF] hover:text-[#127CE6] cursor-pointer py-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? t.careers.success.copiedRef : t.careers.success.copyRef}</span>
                  </button>
                </div>
              </div>

              {(submission.positionTitle || submission.fullName) && (
                <div className="pt-3 border-t border-[#102D50]/10 grid grid-cols-1 gap-1.5 text-xs text-[#102D50]/80">
                  {submission.fullName && (
                    <div className="break-words">
                      <span className="text-[#102D50]/55">{t.careers.success.applicantLabel}: </span>
                      <span className="font-semibold text-[#102D50]">{submission.fullName}</span>
                    </div>
                  )}
                  {submission.positionTitle && (
                    <div className="break-words">
                      <span className="text-[#102D50]/55">{t.careers.success.positionLabel}: </span>
                      <span className="font-semibold text-[#102D50]">{submission.positionTitle}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 text-left max-w-lg mx-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">
              {t.careers.success.nextStepsTitle}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#102D50]/78 leading-relaxed">
              {t.careers.success.nextStepsBody}
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-center justify-center gap-3">
            <Link
              to="/careers"
              className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg transition-colors"
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>{t.careers.success.viewMoreJobs}</span>
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#102D50] border border-[#102D50]/18 hover:bg-[#F5F7FA] rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t.careers.success.backHome}</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
