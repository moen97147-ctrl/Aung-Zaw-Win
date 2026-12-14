import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Paperclip, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatFileSize, isValidOptionalEmail, isValidPhone } from '../lib/format';
import { submitPublicInquiry, uploadStorageFile } from '../services/api';
import type { InquiryType, Product } from '../types/models';
import { getLocalized } from '../lib/format';

interface QuoteFormProps {
  mode: InquiryType;
  initialProductId?: string;
  initialProductName?: string;
  initialProductModel?: string;
  initialCapacity?: string;
  initialMessage?: string;
  initialService?: string;
  products?: Product[];
  compact?: boolean;
}

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function QuoteForm({
  mode,
  initialProductId = '',
  initialProductName = '',
  initialProductModel = '',
  initialCapacity = '',
  initialMessage = '',
  initialService = '',
  products = [],
  compact = false,
}: QuoteFormProps) {
  const { lang, t } = useApp();
  const loadedAtRef = useRef<number>(Date.now());

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [cityTownship, setCityTownship] = useState('');
  const [productId, setProductId] = useState(initialProductId);
  const [productName, setProductName] = useState(initialProductName);
  const [productModel, setProductModel] = useState(initialProductModel);
  const [quantity, setQuantity] = useState<number>(1);
  const [requiredService, setRequiredService] = useState(
    initialService || t.quote.serviceOptions[mode === 'installation' ? 1 : 0]
  );
  const [estimatedCapacity, setEstimatedCapacity] = useState(initialCapacity);
  const [message, setMessage] = useState(initialMessage);
  const [honeypot, setHoneypot] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadWarning, setUploadWarning] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialProductId) setProductId(initialProductId);
    if (initialProductName) setProductName(initialProductName);
    if (initialProductModel) setProductModel(initialProductModel);
  }, [initialProductId, initialProductName, initialProductModel]);

  useEffect(() => {
    if (initialCapacity) setEstimatedCapacity(initialCapacity);
    if (initialMessage) setMessage(initialMessage);
  }, [initialCapacity, initialMessage]);

  const handleProductSelect = (value: string) => {
    setProductId(value);
    const found = products.find((p) => p.id === value);
    if (found) {
      setProductName(getLocalized(found.name, lang));
      setProductModel(found.model);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadWarning('');
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      setErrorMsg(t.quote.errFileType);
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg(t.quote.errFileSize);
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleCopyRef = async () => {
    if (!submittedRef) return;
    try {
      await navigator.clipboard.writeText(submittedRef);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const resetForm = () => {
    setCustomerName('');
    setPhone('');
    setEmail('');
    setCityTownship('');
    setQuantity(1);
    setMessage('');
    setSelectedFile(null);
    setUploadWarning('');
    setErrorMsg('');
    setSubmittedRef('');
    loadedAtRef.current = Date.now();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setUploadWarning('');

    if (customerName.trim().length < 2 || customerName.trim().length > 120) {
      setErrorMsg(t.quote.errName);
      return;
    }
    if (!isValidPhone(phone)) {
      setErrorMsg(t.quote.errPhone);
      return;
    }
    if (!isValidOptionalEmail(email)) {
      setErrorMsg(t.quote.errEmail);
      return;
    }
    if (cityTownship.trim().length < 2) {
      setErrorMsg(t.quote.errCity);
      return;
    }

    setSubmitting(true);
    let attachmentUrl = '';
    let attachmentName = '';

    try {
      if (selectedFile) {
        try {
          const uploaded = await uploadStorageFile(selectedFile, 'inquiries');
          attachmentUrl = uploaded.url;
          attachmentName = uploaded.fileName;
        } catch {
          // If Firebase Storage rules/bucket are not yet active, continue saving the inquiry honestly with notice
          setUploadWarning(t.quote.errUploadFallback);
          attachmentName = `${selectedFile.name.slice(0, 120)} (pending manual send)`;
        }
      }

      const result = await submitPublicInquiry({
        inquiryType: mode,
        customerName,
        phone,
        email,
        cityTownship,
        productId,
        productName,
        productModel,
        quantity: mode === 'product_quote' ? quantity : 1,
        requiredService,
        estimatedCapacity,
        message,
        attachmentUrl,
        attachmentName,
        honeypot,
        formLoadedAtMs: loadedAtRef.current,
      });

      setSubmittedRef(result.referenceNumber);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'SPAM_DETECTED') {
        setErrorMsg(t.quote.errSpam);
      } else if (msg.startsWith('RATE_LIMIT:')) {
        const sec = msg.split(':')[1] || '20';
        setErrorMsg(`${t.quote.errRateLimit} (${sec}s)`);
      } else if (msg === 'INVALID_NAME') {
        setErrorMsg(t.quote.errName);
      } else if (msg === 'INVALID_PHONE') {
        setErrorMsg(t.quote.errPhone);
      } else if (msg === 'INVALID_EMAIL') {
        setErrorMsg(t.quote.errEmail);
      } else if (msg === 'INVALID_CITY') {
        setErrorMsg(t.quote.errCity);
      } else {
        setErrorMsg(t.quote.errServer);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="bg-[#F5F7FA] border border-[#102D50]/12 rounded-xl p-5 sm:p-8 text-center">
        <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" strokeWidth={1.7} />
        <h3 className="mt-4 text-xl font-semibold text-[#102D50]">{t.quote.successTitle}</h3>
        <p className="mt-2 text-sm text-[#102D50]/70 max-w-md mx-auto leading-relaxed">
          {t.quote.successBody}
        </p>

        <div className="mt-6 inline-flex flex-col items-center bg-white border border-[#102D50]/15 rounded-lg px-4 sm:px-6 py-4 max-w-full">
          <span className="text-xs text-[#102D50]/60">{t.quote.referenceLabel}</span>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <span className="font-mono tabular-nums text-lg sm:text-xl font-bold text-[#102D50] tracking-tight break-all">
              {submittedRef}
            </span>
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2391FF] hover:text-[#127CE6] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.quote.copiedRef : t.quote.copyRef}</span>
            </button>
          </div>
        </div>

        {uploadWarning && (
          <p className="mt-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 max-w-md mx-auto">
            {uploadWarning}
          </p>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={resetForm}
            className="h-10 px-5 text-sm font-semibold text-[#102D50] border border-[#102D50]/20 bg-white hover:bg-[#EDF2F7] rounded-lg transition-colors cursor-pointer"
          >
            {t.quote.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  const inputClass =
    'w-full h-11 px-3.5 text-sm text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg focus:border-[#2391FF] focus:outline-none placeholder:text-[#102D50]/38';
  const labelClass = 'block text-xs font-semibold text-[#102D50]/85 mb-1.5';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Honeypot field hidden from human users */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="xt_company_website">Website</label>
        <input
          id="xt_company_website"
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
          className="flex items-start gap-2.5 p-3.5 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>
            {t.quote.customerName} <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={t.quote.customerNamePh}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            {t.quote.phone} <span className="text-rose-600">*</span>
          </label>
          <input
            type="tel"
            required
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.quote.phonePh}
            className={`${inputClass} font-mono`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>{t.quote.email}</label>
          <input
            type="email"
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.quote.emailPh}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            {t.quote.cityTownship} <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={cityTownship}
            onChange={(e) => setCityTownship(e.target.value)}
            placeholder={t.quote.cityTownshipPh}
            className={inputClass}
          />
        </div>
      </div>

      {mode === 'product_quote' && (
        <>
          {products.length > 0 && (
            <div>
              <label className={labelClass}>{t.quote.productOfInterest}</label>
              <select
                value={productId}
                onChange={(e) => handleProductSelect(e.target.value)}
                className={inputClass}
              >
                <option value="">{t.quote.productOfInterestPh}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalized(p.name, lang)} ({p.model})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label className={labelClass}>{t.quote.productOfInterest}</label>
              <input
                type="text"
                maxLength={180}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. 10KW All In One Solar Cabinet (THE KING)"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-4">
              <label className={labelClass}>{t.quote.productModel}</label>
              <input
                type="text"
                maxLength={80}
                value={productModel}
                onChange={(e) => setProductModel(e.target.value)}
                placeholder={t.quote.productModelPh}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>{t.quote.quantity}</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>
        </>
      )}

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>{t.quote.requiredService}</label>
            <select
              value={requiredService}
              onChange={(e) => setRequiredService(e.target.value)}
              className={inputClass}
            >
              {t.quote.serviceOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>{t.quote.estimatedCapacity}</label>
            <input
              type="text"
              maxLength={80}
              value={estimatedCapacity}
              onChange={(e) => setEstimatedCapacity(e.target.value)}
              placeholder={t.quote.estimatedCapacityPh}
              className={inputClass}
            />
          </div>
        </div>
      )}

      <div>
        <label className={labelClass}>{t.quote.message}</label>
        <textarea
          rows={compact ? 3 : 4}
          maxLength={3000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t.quote.messagePh}
          className="w-full px-3.5 py-2.5 text-sm text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg focus:border-[#2391FF] focus:outline-none placeholder:text-[#102D50]/38 resize-y"
        />
      </div>

      {!compact && (
        <div>
          <label className={labelClass}>{t.quote.attachment}</label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 min-h-[44px] py-2 px-3.5 max-w-full min-w-0 text-xs font-medium text-[#102D50] bg-[#F5F7FA] border border-[#102D50]/15 rounded-lg hover:bg-[#EDF2F7] cursor-pointer transition-colors">
              <Paperclip className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
              <span className="truncate">{selectedFile ? selectedFile.name : t.quote.attachmentHint}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {selectedFile && (
              <span className="inline-flex items-center gap-2 text-xs text-[#102D50]/65 font-mono">
                {formatFileSize(selectedFile.size)}
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-rose-600 hover:text-rose-800 cursor-pointer"
                  aria-label="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
        </div>
      )}

      <div className="pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto h-11 px-7 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
        >
          {submitting ? t.quote.submittingBtn : t.quote.submitBtn}
        </button>
      </div>
    </form>
  );
}
