import { useState } from 'react';
import { Sun } from 'lucide-react';
import {
  ASSETS,
  DARK_BACKDROP_IMAGES,
  LEGACY_ALL_IN_ONE_10KW_URL,
  LEGACY_ALL_IN_ONE_3KW_URL,
  LEGACY_ALL_IN_ONE_6KW_URL,
  LEGACY_BATTERY400_URL,
  LEGACY_BATTERY600_URL,
  LEGACY_INVERTER_10KW_URL,
  LEGACY_INVERTER_15KW_URL,
  LEGACY_SERVICE_TEAM_URL,
} from '../data/seedData';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fit?: 'cover' | 'contain';
  priority?: boolean;
  fallbackLabel?: string;
  containerClassName?: string;
}

const LEGACY_IMAGE_REDIRECTS: Record<string, string> = {
  [LEGACY_BATTERY400_URL]: ASSETS.battery400,
  [LEGACY_BATTERY600_URL]: ASSETS.battery600,
  [LEGACY_ALL_IN_ONE_6KW_URL]: ASSETS.allInOne6kw,
  [LEGACY_ALL_IN_ONE_10KW_URL]: ASSETS.allInOne10kw,
  [LEGACY_ALL_IN_ONE_3KW_URL]: ASSETS.allInOne3kw,
  [LEGACY_INVERTER_15KW_URL]: ASSETS.inverter15kw,
  [LEGACY_INVERTER_10KW_URL]: ASSETS.inverter10kw,
  [LEGACY_SERVICE_TEAM_URL]: ASSETS.serviceTeam,
};

export function ResilientImage({
  src,
  alt,
  className = '',
  fit = 'cover',
  priority = false,
  fallbackLabel,
  containerClassName = '',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = src ? (LEGACY_IMAGE_REDIRECTS[src] ?? src) : src;
  const hasDarkBg = resolvedSrc ? DARK_BACKDROP_IMAGES.has(resolvedSrc) : false;

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F5F7FA] to-[#E6EEF8] text-[#102D50]/50 p-4 text-center ${containerClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sun className="w-8 h-8 text-[#2391FF]/60 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#102D50]/65 line-clamp-2 max-w-[180px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden ${
        fit === 'contain' ? (hasDarkBg ? 'bg-[#070B11]' : 'bg-[#F5F7FA]') : 'bg-[#0B203A]'
      } ${containerClassName}`}
    >
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
        className={`w-full h-full ${
          fit === 'contain' ? 'object-contain p-3' : 'object-cover'
        } ${className}`}
      />
    </div>
  );
}
