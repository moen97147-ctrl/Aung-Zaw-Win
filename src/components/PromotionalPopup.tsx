import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CalendarDays, MessageCircle, Tag, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { translations } from '../i18n/translations';
import { isSafeUrlOrPath } from '../lib/format';
import { isPopupCampaignWithinSchedule, listPopupCampaigns } from '../services/api';
import type { Language, PopupCampaign } from '../types/models';

const STORAGE_PREFIX_CAMPAIGN = 'xt_popup_campaign_seen_';
const STORAGE_PREFIX_SESSION = 'xt_popup_session_seen_';
const STORAGE_PREFIX_24H = 'xt_popup_24h_seen_';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// In-memory tracker for `every_visit` so dismissing stays closed across SPA route navigation until next browser visit
const dismissedInCurrentVisit = new Set<string>();

function isCampaignEligibleByFrequency(campaign: PopupCampaign): boolean {
  const id = campaign.id;
  if (!id) return false;
  if (dismissedInCurrentVisit.has(id)) return false;

  try {
    switch (campaign.frequency) {
      case 'once_per_campaign':
        return localStorage.getItem(`${STORAGE_PREFIX_CAMPAIGN}${id}`) !== '1';
      case 'once_per_session':
        return sessionStorage.getItem(`${STORAGE_PREFIX_SESSION}${id}`) !== '1';
      case 'once_every_24h': {
        const raw = localStorage.getItem(`${STORAGE_PREFIX_24H}${id}`);
        if (!raw) return true;
        const elapsed = Date.now() - Number(raw);
        return !Number.isFinite(elapsed) || elapsed >= ONE_DAY_MS;
      }
      case 'every_visit':
      default:
        return true;
    }
  } catch {
    return true;
  }
}

function recordCampaignDismissal(campaign: PopupCampaign): void {
  const id = campaign.id;
  if (!id) return;
  dismissedInCurrentVisit.add(id);

  try {
    switch (campaign.frequency) {
      case 'once_per_campaign':
        localStorage.setItem(`${STORAGE_PREFIX_CAMPAIGN}${id}`, '1');
        break;
      case 'once_per_session':
        sessionStorage.setItem(`${STORAGE_PREFIX_SESSION}${id}`, '1');
        break;
      case 'once_every_24h':
        localStorage.setItem(`${STORAGE_PREFIX_24H}${id}`, String(Date.now()));
        break;
      case 'every_visit':
      default:
        break;
    }
  } catch {
    // ignore browser storage restrictions
  }
}

export function resolvePopupPosterUrl(campaign: PopupCampaign, lang: Language): string {
  const preferred = (campaign.posterImage?.[lang] || '').trim();
  const fallback = (campaign.posterImage?.[lang === 'en' ? 'my' : 'en'] || '').trim();
  const chosen = preferred || fallback;
  return chosen && isSafeUrlOrPath(chosen) ? chosen : '';
}

function resolveLocalizedWithFallback(
  map: { en: string; my: string } | undefined,
  lang: Language
): string {
  if (!map) return '';
  const primary = (map[lang] || '').trim();
  const secondary = (map[lang === 'en' ? 'my' : 'en'] || '').trim();
  return primary || secondary;
}

interface PopupModalDialogProps {
  campaign: PopupCampaign;
  lang: Language;
  onClose: () => void;
  isPreview?: boolean;
  viewportMode?: 'responsive' | 'desktop' | 'mobile';
}

export function PopupModalDialog({
  campaign,
  lang,
  onClose,
  isPreview = false,
  viewportMode = 'responsive',
}: PopupModalDialogProps) {
  const dict = translations[lang];
  const posterUrl = resolvePopupPosterUrl(campaign, lang);
  const title = resolveLocalizedWithFallback(campaign.title, lang);
  const description = resolveLocalizedWithFallback(campaign.description, lang);
  const destinationUrl =
    campaign.destinationUrl && isSafeUrlOrPath(campaign.destinationUrl)
      ? campaign.destinationUrl.trim()
      : '';

  const isInternalDest = destinationUrl.startsWith('/');
  const hasClickableDest = destinationUrl.length > 0;
  const showDetailsBtn = Boolean(campaign.showViewDetails && hasClickableDest);
  const showContactBtn = Boolean(campaign.showContactUs);
  const hasTextSection = Boolean(title || description || showDetailsBtn || showContactBtn);

  const isEvent = campaign.campaignType === 'event';
  const badgeText = isEvent ? dict.popup.eventBadge : dict.popup.promotionBadge;
  const dateLabel =
    campaign.startDate || campaign.endDate
      ? [campaign.startDate, campaign.endDate].filter(Boolean).join(' – ')
      : '';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const widthClass =
    viewportMode === 'mobile'
      ? 'w-[340px] max-w-full'
      : 'w-[calc(100vw-2rem)] max-w-[390px] sm:max-w-[540px] md:max-w-[600px]';

  const posterNode = posterUrl ? (
    <div className="relative w-full bg-[#F5F7FA] flex items-center justify-center overflow-hidden">
      <img
        src={posterUrl}
        alt={title || badgeText}
        referrerPolicy="no-referrer"
        className="w-full max-h-[46vh] sm:max-h-[56vh] object-contain block select-none"
      />
    </div>
  ) : (
    <div className="w-full py-12 px-6 bg-gradient-to-br from-[#102D50] via-[#173F6E] to-[#2391FF] text-white text-center">
      <div className="text-xs font-semibold tracking-wider uppercase text-white/80">
        XING TAI Solar Service Center
      </div>
      <div className="mt-2 font-display text-xl sm:text-2xl font-bold text-white">
        {title || badgeText}
      </div>
    </div>
  );

  const renderPosterWrapped = () => {
    if (!hasClickableDest || isPreview) {
      return posterNode;
    }
    if (isInternalDest) {
      return (
        <Link
          to={destinationUrl}
          onClick={onClose}
          aria-label={title || dict.popup.openLinkLabel}
          className="block group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2391FF]"
        >
          {posterNode}
        </Link>
      );
    }
    return (
      <a
        href={destinationUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClose}
        aria-label={title || dict.popup.openLinkLabel}
        className="block group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2391FF]"
      >
        {posterNode}
      </a>
    );
  };

  const renderDetailsButton = () => {
    if (!showDetailsBtn) return null;
    const cls =
      'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-4 sm:px-5 rounded-lg bg-[#2391FF] hover:bg-[#127CE6] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer';
    if (isPreview) {
      return (
        <button type="button" onClick={onClose} className={cls}>
          <span>{dict.popup.viewDetails}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      );
    }
    if (isInternalDest) {
      return (
        <Link to={destinationUrl} onClick={onClose} className={cls}>
          <span>{dict.popup.viewDetails}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      );
    }
    return (
      <a href={destinationUrl} target="_blank" rel="noopener noreferrer" onClick={onClose} className={cls}>
        <span>{dict.popup.viewDetails}</span>
        <ArrowRight className="w-4 h-4" />
      </a>
    );
  };

  const renderContactButton = () => {
    if (!showContactBtn) return null;
    const cls =
      'flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-4 sm:px-5 rounded-lg border border-[#102D50]/20 bg-white hover:bg-[#F5F7FA] text-[#102D50] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer';
    if (isPreview) {
      return (
        <button type="button" onClick={onClose} className={cls}>
          <MessageCircle className="w-4 h-4 text-[#2391FF]" />
          <span>{dict.popup.contactUs}</span>
        </button>
      );
    }
    return (
      <Link to="/contact" onClick={onClose} className={cls}>
        <MessageCircle className="w-4 h-4 text-[#2391FF]" />
        <span>{dict.popup.contactUs}</span>
      </Link>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || badgeText}
      className="relative z-10 flex items-center justify-center w-full"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative ${widthClass} max-h-[88dvh] flex flex-col rounded-2xl bg-white shadow-2xl border border-[#102D50]/15 overflow-hidden transition-all duration-200`}
      >
        {/* Top Advertising Frame Header */}
        <div className="bg-[#102D50] text-white px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0 text-xs font-semibold tracking-wide">
            {isEvent ? (
              <CalendarDays className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
            ) : (
              <Tag className="w-3.5 h-3.5 text-[#2391FF] shrink-0" />
            )}
            <span className="truncate">{badgeText}</span>
            {dateLabel && (
              <>
                <span className="text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-white/75 shrink-0">
                  {dateLabel}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={dict.popup.closeLabel}
            className="w-8 h-8 -mr-1 rounded-full bg-white/15 hover:bg-[#2391FF] text-white inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body (keeps close button always visible even on very short phones) */}
        <div className="overflow-y-auto flex-1">
          {/* Primary Poster Focus */}
          <div className="relative">
            {renderPosterWrapped()}
            {isPreview && (
              <span className="absolute bottom-2 left-2 rounded bg-[#102D50]/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                {dict.popup.previewBadge}
              </span>
            )}
          </div>

          {/* Copy + Actions Footer */}
          {hasTextSection && (
            <div className="px-4 sm:px-6 py-4 sm:py-5 bg-white border-t border-[#102D50]/10 space-y-3.5">
              {(title || description) && (
                <div className="space-y-1">
                  {title && (
                    <h2 className="font-display text-base sm:text-xl font-bold text-[#102D50] leading-snug text-balance">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="text-xs sm:text-sm text-[#102D50]/75 leading-relaxed whitespace-pre-line">
                      {description}
                    </p>
                  )}
                </div>
              )}

              {(showDetailsBtn || showContactBtn) && (
                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  {renderDetailsButton()}
                  {renderContactButton()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PromotionalPopup() {
  const { lang } = useApp();
  const location = useLocation();
  const [activeCampaign, setActiveCampaign] = useState<PopupCampaign | null>(null);
  const [visible, setVisible] = useState(false);

  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute) {
      setVisible(false);
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;

    async function loadAndSchedulePopup() {
      try {
        const campaigns = await listPopupCampaigns(true);
        if (cancelled) return;

        const chosen = campaigns.find(
          (c) => isPopupCampaignWithinSchedule(c) && isCampaignEligibleByFrequency(c)
        );
        if (!chosen) return;

        setActiveCampaign(chosen);
        const delayMs = Math.max(1000, Math.min(30000, (chosen.delaySeconds ?? 2) * 1000));
        timerId = window.setTimeout(() => {
          if (!cancelled) {
            setVisible(true);
          }
        }, delayMs);
      } catch {
        // Non-blocking promotional overlay: never break public page rendering
      }
    }

    void loadAndSchedulePopup();

    return () => {
      cancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isAdminRoute]);

  const handleClose = useCallback(() => {
    if (activeCampaign) {
      recordCampaignDismissal(activeCampaign);
    }
    setVisible(false);
  }, [activeCampaign]);

  if (isAdminRoute || !visible || !activeCampaign) {
    return null;
  }

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102D50]/65 backdrop-blur-xs"
    >
      <PopupModalDialog campaign={activeCampaign} lang={lang} onClose={handleClose} />
    </div>
  );
}
