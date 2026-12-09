import { useState } from 'react';
import { ASSETS, LEGACY_LOGO_URL } from '../data/seedData';

interface BrandLogoProps {
  logoUrl?: string;
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function BrandLogo({ logoUrl, variant = 'light', compact = false }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !logoUrl || logoUrl === LEGACY_LOGO_URL ? ASSETS.logo : logoUrl;

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <span
        className={`inline-flex items-center justify-center shrink-0 ${
          compact ? 'h-7' : 'h-8 sm:h-9'
        }`}
      >
        {!imgFailed ? (
          <img
            src={src}
            alt="Xing Tai Solar Logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-auto max-w-[56px] object-contain"
          />
        ) : (
          <span className="font-display font-bold text-sm text-[#2391FF]">XT</span>
        )}
      </span>
      <span
        className={`font-display font-bold tracking-tight leading-none ${
          compact ? 'text-[16px]' : 'text-[18px] sm:text-[19px]'
        }`}
      >
        <span className={variant === 'dark' ? 'text-[#3BA4FF]' : 'text-[#2391FF]'}>XING TAI</span>{' '}
        <span className={variant === 'dark' ? 'text-[#FB923C]' : 'text-[#F97316]'}>Solar</span>
      </span>
    </span>
  );
}
