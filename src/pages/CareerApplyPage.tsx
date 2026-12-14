import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  Paperclip,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  formatFileSize,
  getLocalized,
  isValidOptionalEmail,
  isValidPhone,
} from '../lib/format';
import {
  listJobPositions,
  submitPublicJobApplication,
  validateCareerCvFile,
  validateCareerExtraFile,
} from '../services/api';
import type { JobPosition } from '../types/models';
import { SeoHead } from '../components/SeoHead';

export const CAREER_LAST_SUBMISSION_KEY = 'xt_last_career_submission';

export function CareerApplyPage() {
  const { positionId: routePositionId = '' } = useParams<{ positionId?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useApp();
  const loadedAtRef = useRef<number>(Date.now());
  const cvInputRef = useRef<HTMLInputElement>(null);
  const extraInputRef = useRef<HTMLInputElement>(null);

  const [positions, setPositions] = useState<JobPosition[]>([]);
  const [loadingPositions, setLoadingPositions] = useState(true);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const [selectedPositionId, setSelectedPositionId] = useState(routePositionId);
  const [preferredPosition, setPreferredPosition] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');

  const [education, setEducation] = useState('');
  const [experience, setExperience] = useState('');
  const [introduction, setIntroduction] = useState('');

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingPositions(true);
    listJobPositions(true)
      .then((items) => {
        if (!active) return;
        setPositions(items);
        if (routePositionId) {
          const match = items.find((p) => p.id === routePositionId);
          if (match) {
            setSelectedPositionId(match.id);
          }
        }
      })
      .catch(() => {
        if (active) setPositions([]);
      })
      .finally(() => {
        if (active) setLoadingPositions(false);
      });
    return () => {
      active = false;
    };
  }, [routePositionId]);

  const selectedPosition = positions.find((p) => p.id === selectedPositionId) || null;

  const handleCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateCareerCvFile(file);
    if (!check.ok) {
      setErrorMsg(check.code === 'INVALID_CV_TYPE' ? t.careers.form.errCvType : t.careers.form.errFileSize);
      e.target.value = '';
      return;
    }
    setCvFile(file);
    e.target.value = '';
  };

  const handleExtraFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    if (extraFiles.length + picked.length > 3) {
      setErrorMsg(t.careers.form.errExtraCount);
      return;
    }

    const validated: File[] = [];
    for (const f of picked) {
      const check = validateCareerExtraFile(f);
      if (!check.ok) {
        setErrorMsg(check.code === 'INVALID_EXTRA_TYPE' ? t.careers.form.errExtraType : t.careers.form.errFileSize);
        return;
      }
      validated.push(f);
    }

    setExtraFiles((prev) => [...prev, ...validated].slice(0, 3));
  };

  const removeExtraFile = (idx: number) => {
    setExtraFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedPosition) {
      setErrorMsg(t.careers.form.errSelectPosition);
      return;
    }
    if (fullName.trim().length < 2 || fullName.trim().length > 120) {
      setErrorMsg(t.careers.form.errFullName);
      return;
    }
    if (!isValidPhone(phone)) {
      setErrorMsg(t.careers.form.errPhone);
      return;
    }
    if (!isValidOptionalEmail(email)) {
      setErrorMsg(t.careers.form.errEmail);
      return;
    }
    if (address.trim().length < 2) {
      setErrorMsg(t.careers.form.errAddress);
      return;
    }
    if (education.trim().length < 2) {
      setErrorMsg(t.careers.form.errEducation);
      return;
    }
    if (!cvFile) {
      setErrorMsg(t.careers.form.errCvRequired);
      return;
    }
    if (!privacyConsent) {
      setErrorMsg(t.careers.form.errConsent);
      return;
    }

    setSubmitting(true);
    setUploadProgress(4);

    try {
      const result = await submitPublicJobApplication(
        {
          fullName,
          phone,
          email,
          address,
          dateOfBirth,
          positionId: selectedPosition.id,
          positionTitle: selectedPosition.title.en || getLocalized(selectedPosition.title, lang),
          preferredPosition,
          expectedSalary,
          education,
          experience,
          introduction,
          cvFile,
          additionalFiles: extraFiles,
          privacyConsent: true,
          honeypot,
          formLoadedAtMs: loadedAtRef.current,
        },
        (pct) => setUploadProgress(pct)
      );

      const confirmationState = {
        applicationReference: result.applicationReference,
        positionTitle: getLocalized(selectedPosition.title, lang),
        fullName: result.fullName,
      };
      try {
        sessionStorage.setItem(CAREER_LAST_SUBMISSION_KEY, JSON.stringify(confirmationState));
      } catch {
        // ignore storage errors
      }

      navigate('/careers/success', { state: confirmationState });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'SPAM_DETECTED') {
        setErrorMsg(t.careers.form.errSpam);
      } else if (msg.startsWith('RATE_LIMIT:')) {
        const sec = msg.split(':')[1] || '20';
        setErrorMsg(`${t.careers.form.errRateLimit} (${sec}s)`);
      } else if (msg === 'INVALID_POSITION') {
        setErrorMsg(t.careers.form.errSelectPosition);
      } else if (msg === 'INVALID_NAME') {
        setErrorMsg(t.careers.form.errFullName);
      } else if (msg === 'INVALID_PHONE') {
        setErrorMsg(t.careers.form.errPhone);
      } else if (msg === 'INVALID_EMAIL') {
        setErrorMsg(t.careers.form.errEmail);
      } else if (msg === 'INVALID_ADDRESS') {
        setErrorMsg(t.careers.form.errAddress);
      } else if (msg === 'INVALID_EDUCATION') {
        setErrorMsg(t.careers.form.errEducation);
      } else if (msg === 'INVALID_CV_TYPE') {
        setErrorMsg(t.careers.form.errCvType);
      } else if (msg === 'INVALID_EXTRA_TYPE') {
        setErrorMsg(t.careers.form.errExtraType);
      } else if (msg === 'INVALID_FILE_SIZE') {
        setErrorMsg(t.careers.form.errFileSize);
      } else if (msg === 'CONSENT_REQUIRED') {
        setErrorMsg(t.careers.form.errConsent);
      } else if (msg === 'UPLOAD_FAILED') {
        setErrorMsg(t.careers.form.errUploadFail);
      } else {
        setErrorMsg(t.careers.form.errServerFail);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 text-sm text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg focus:border-[#2391FF] focus:outline-none placeholder:text-[#102D50]/38';
  const labelClass = 'block text-xs font-semibold text-[#102D50]/85 mb-1.5';

  return (
    <>
      <SeoHead
        title={`${t.careers.form.pageTitle} | XING TAI Solar Service Center`}
        description={t.careers.form.pageSubtitle}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-12 lg:py-14">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <Link
            to="/careers"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.careers.backToCareers}</span>
          </Link>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
            {t.careers.form.pageTitle}
          </h1>
          <p className="text-sm sm:text-base text-white/75 max-w-2xl leading-relaxed">
            {t.careers.form.pageSubtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
        {!loadingPositions && positions.length === 0 ? (
          <div className="bg-[#F5F7FA] border border-[#102D50]/12 rounded-xl p-6 sm:p-8 text-center space-y-3">
            <h2 className="text-lg font-bold text-[#102D50]">{t.careers.noPositionsTitle}</h2>
            <p className="text-sm text-[#102D50]/70 max-w-md mx-auto">
              {t.careers.noPositionsBody}
            </p>
            <div className="pt-2">
              <Link
                to="/careers"
                className="h-10 px-5 inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#102D50] rounded-lg"
              >
                {t.careers.backToCareers}
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 lg:p-8 space-y-7 sm:space-y-8"
          >
            {/* Honeypot anti-bot field */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="xt_career_website">Website</label>
              <input
                id="xt_career_website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Section A: Personal Information */}
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#102D50] pb-2 border-b border-[#102D50]/10">
                {t.careers.form.sectionPersonal}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    {t.careers.form.fullName} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.careers.form.fullNamePh}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.phone} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.careers.form.phonePh}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.email}{' '}
                    <span className="font-normal text-[#102D50]/50">({t.common.optional})</span>
                  </label>
                  <input
                    type="email"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.careers.form.emailPh}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.dateOfBirth}{' '}
                    <span className="font-normal text-[#102D50]/50">({t.common.optional})</span>
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    {t.careers.form.address} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={240}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.careers.form.addressPh}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Section B: Job Information */}
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#102D50] pb-2 border-b border-[#102D50]/10">
                {t.careers.form.sectionJob}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    {t.careers.form.selectPosition} <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    disabled={loadingPositions}
                    value={selectedPositionId}
                    onChange={(e) => setSelectedPositionId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{t.careers.form.selectPositionPh}</option>
                    {positions.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {getLocalized(pos.title, lang)} — {pos.department} ({pos.location})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.preferredPosition}{' '}
                    <span className="font-normal text-[#102D50]/50">({t.common.optional})</span>
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={preferredPosition}
                    onChange={(e) => setPreferredPosition(e.target.value)}
                    placeholder={t.careers.form.preferredPositionPh}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.expectedSalary}{' '}
                    <span className="font-normal text-[#102D50]/50">({t.common.optional})</span>
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={expectedSalary}
                    onChange={(e) => setExpectedSalary(e.target.value)}
                    placeholder={t.careers.form.expectedSalaryPh}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Section C: Education and Experience */}
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#102D50] pb-2 border-b border-[#102D50]/10">
                {t.careers.form.sectionEduExp}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>
                    {t.careers.form.education} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder={t.careers.form.educationPh}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.experience}{' '}
                    <span className="font-normal text-[#102D50]/50">({t.common.optional})</span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={3000}
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder={t.careers.form.experiencePh}
                    className="w-full px-3.5 py-2.5 text-sm text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg focus:border-[#2391FF] focus:outline-none placeholder:text-[#102D50]/38 resize-y"
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t.careers.form.introduction}{' '}
                    <span className="font-normal text-[#102D50]/50">({t.common.optional})</span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={3000}
                    value={introduction}
                    onChange={(e) => setIntroduction(e.target.value)}
                    placeholder={t.careers.form.introductionPh}
                    className="w-full px-3.5 py-2.5 text-sm text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg focus:border-[#2391FF] focus:outline-none placeholder:text-[#102D50]/38 resize-y"
                  />
                </div>
              </div>
            </div>

            {/* Section D: CV Upload */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#102D50] pb-2 border-b border-[#102D50]/10">
                {t.careers.form.sectionCv} <span className="text-rose-600">*</span>
              </h2>
              <p className="text-xs text-[#102D50]/65">{t.careers.form.cvHint}</p>

              <input
                ref={cvInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleCvChange}
                className="sr-only"
              />

              {cvFile ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#2391FF]/40 bg-[#EFF6FF] p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-5 h-5 text-[#2391FF] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#102D50] truncate">
                        {cvFile.name}
                      </div>
                      <div className="text-xs font-mono text-[#102D50]/65">
                        {formatFileSize(cvFile.size)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => cvInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 h-10 sm:h-9 px-3 text-xs font-semibold text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg hover:bg-[#F5F7FA] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{t.careers.form.cvReplace}</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setCvFile(null)}
                      className="inline-flex items-center gap-1 h-10 sm:h-9 px-3 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t.careers.form.cvRemove}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => cvInputRef.current?.click()}
                  className="w-full rounded-xl border-2 border-dashed border-[#102D50]/20 hover:border-[#2391FF] bg-[#F5F7FA] hover:bg-[#EFF6FF]/60 p-4 sm:p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                >
                  <Upload className="w-6 h-6 text-[#2391FF]" />
                  <span className="text-sm font-semibold text-[#102D50]">
                    {t.careers.form.cvChoose}
                  </span>
                  <span className="text-xs text-[#102D50]/60">{t.careers.form.cvHint}</span>
                </button>
              )}
            </div>

            {/* Section E: Optional Attachments */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#102D50] pb-2 border-b border-[#102D50]/10">
                {t.careers.form.sectionExtra}
              </h2>
              <p className="text-xs text-[#102D50]/65">{t.careers.form.extraHint}</p>

              <input
                ref={extraInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                onChange={handleExtraFilesChange}
                className="sr-only"
              />

              {extraFiles.length > 0 && (
                <div className="space-y-2">
                  {extraFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#102D50]/12 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Paperclip className="w-4 h-4 text-[#2391FF] shrink-0" />
                        <span className="font-medium text-[#102D50] truncate">{f.name}</span>
                        <span className="font-mono text-[#102D50]/60 shrink-0">
                          ({formatFileSize(f.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => removeExtraFile(idx)}
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer shrink-0"
                        aria-label="Remove attachment"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {extraFiles.length < 3 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => extraInputRef.current?.click()}
                  className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-[#102D50] bg-[#F5F7FA] border border-[#102D50]/16 rounded-lg hover:bg-[#EDF2F7] cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5 text-[#2391FF]" />
                  <span>{t.careers.form.extraAdd}</span>
                </button>
              )}
            </div>

            {/* Required Privacy Consent */}
            <div className="rounded-xl bg-[#F5F7FA] border border-[#102D50]/12 p-4">
              <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-[#102D50]/85 leading-relaxed">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 shrink-0 rounded border-[#102D50]/30 text-[#2391FF] focus:ring-[#2391FF]"
                />
                <span>
                  {t.careers.form.privacyConsent} <span className="text-rose-600">*</span>
                </span>
              </label>
            </div>

            {/* Upload Progress Bar */}
            {submitting && (
              <div className="space-y-2 rounded-lg border border-[#2391FF]/25 bg-[#EFF6FF] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#102D50]">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#2391FF]" />
                    {t.careers.form.uploadingProgress}
                  </span>
                  <span className="font-mono tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2391FF] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Submit */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting || loadingPositions}
                className="w-full sm:w-auto h-11 px-8 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {submitting ? t.careers.form.submittingBtn : t.careers.form.submitBtn}
                </span>
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
