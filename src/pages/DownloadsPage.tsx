import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Printer, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SEED_DOWNLOADS } from '../data/seedData';
import { getLocalized } from '../lib/format';
import { listDownloads } from '../services/api';
import type { DownloadItem, DownloadResourceType } from '../types/models';
import { SeoHead } from '../components/SeoHead';

const TYPES: ('all' | DownloadResourceType)[] = [
  'all',
  'datasheet',
  'manual',
  'warranty',
  'guide',
  'catalog',
];

export function DownloadsPage() {
  const { lang, t, siteSettings } = useApp();
  const [items, setItems] = useState<DownloadItem[]>(
    SEED_DOWNLOADS.map((d) => ({ ...d, createdAt: null, updatedAt: null }))
  );
  const [filter, setFilter] = useState<'all' | DownloadResourceType>('all');
  const [previewDoc, setPreviewDoc] = useState<DownloadItem | null>(null);

  useEffect(() => {
    listDownloads(true)
      .then((rows) => {
        if (rows.length > 0) setItems(rows);
      })
      .catch(() => {});
  }, []);

  const visible = filter === 'all' ? items : items.filter((d) => d.resourceType === filter);

  return (
    <>
      <SeoHead
        title={`${t.downloads.title} | XING TAI Solar Service Center`}
        description={t.downloads.subtitle}
      />

      <section className="bg-[#F5F7FA] border-b border-[#102D50]/10 py-10 sm:py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-[#2391FF]">{t.nav.downloads}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-[#102D50] tracking-tight">
            {t.downloads.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#102D50]/70 max-w-2xl leading-relaxed">
            {t.downloads.subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 border-b border-[#102D50]/10">
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === type
                  ? 'bg-[#102D50] text-white'
                  : 'bg-[#F5F7FA] text-[#102D50]/75 hover:bg-[#EDF2F7]'
              }`}
            >
              {type === 'all' ? t.downloads.allTypes : t.resourceType[type]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="mt-10 p-10 bg-[#F5F7FA] rounded-xl text-center text-sm text-[#102D50]/70">
            {t.downloads.empty}
          </div>
        ) : (
          <div className="mt-6 divide-y divide-[#102D50]/10 border border-[#102D50]/12 rounded-xl overflow-hidden bg-white">
            {visible.map((item) => (
              <div
                key={item.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F7FA]/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="h-11 w-11 rounded-lg bg-[#2391FF]/10 text-[#2391FF] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-[#102D50]/55">
                      {t.resourceType[item.resourceType]} ·{' '}
                      <span className="font-mono">{item.fileSizeLabel || 'PDF'}</span>
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-[#102D50]">
                      {getLocalized(item.title, lang)}
                    </h2>
                    <p className="mt-1 text-sm text-[#102D50]/70 max-w-2xl">
                      {getLocalized(item.description, lang)}
                    </p>
                    {item.productName && item.productId && (
                      <p className="mt-1.5 text-xs text-[#102D50]/60">
                        {t.downloads.linkedProduct}:{' '}
                        <Link
                          to={`/products/${item.productId}`}
                          className="text-[#2391FF] hover:underline font-medium"
                        >
                          {item.productName}
                        </Link>
                      </p>
                    )}
                  </div>
                </div>

                <div className="w-full sm:w-auto shrink-0">
                  {item.fileUrl ? (
                    <a
                      href={item.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={item.fileName}
                      className="w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      {t.common.downloadPdf}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(item)}
                      className="w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-[#102D50] border border-[#102D50]/20 hover:bg-[#F5F7FA] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#2391FF]" />
                      {t.downloads.printSummary}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B203A]/70 backdrop-blur-xs"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#102D50]/12">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#2391FF]">
                  {t.resourceType[previewDoc.resourceType]}
                </p>
                <h3 className="mt-1 text-base sm:text-lg font-bold text-[#102D50] break-words">
                  {getLocalized(previewDoc.title, lang)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F7FA] shrink-0 cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#102D50]/78 leading-relaxed">
              {getLocalized(previewDoc.description, lang)}
            </p>
            <div className="p-4 bg-[#F5F7FA] rounded-lg text-xs text-[#102D50]/75 space-y-1">
              <p className="font-semibold text-[#102D50]">
                {getLocalized(siteSettings.companyName, lang)}
              </p>
              <p>{getLocalized(siteSettings.address, lang)}</p>
              <p className="font-mono break-all">
                {siteSettings.phones.join(' · ')} · {siteSettings.email}
              </p>
              <p className="pt-2 text-[#102D50]/55">
                {lang === 'my'
                  ? 'မူရင်း PDF ဖိုင်ကို Admin Dashboard > CMS > Downloads တွင် တင်နိုင်ပါသည်။'
                  : 'The full factory PDF file can be uploaded by the main administrator in Admin Dashboard → CMS → Downloads.'}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#102D50] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
              <Link
                to={`/quote?message=${encodeURIComponent(
                  `Please send full PDF document: ${previewDoc.title.en}`
                )}`}
                className="w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center text-xs font-semibold text-white bg-[#2391FF] rounded-lg"
              >
                {t.common.requestQuote}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
