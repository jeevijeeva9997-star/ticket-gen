import { useEffect, useState } from 'react';
import { lookupAirline } from '../data/airlines';
import { getAirlineLogoUrl, resolveAirlineIataCode } from '../lib/airlineLogos';

interface AirlineLogoProps {
  code?: string;
  name?: string;
  accentHex?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Displays the real airline logo inside a crisp white rounded tile so it reads
 * cleanly on Light mode, Dark Navy mode, and printed A4 copies.
 * Automatically falls back to a colored IATA monogram badge if offline or unavailable.
 */
export function AirlineLogo({
  code,
  name,
  accentHex,
  size = 'md',
  className = '',
}: AirlineLogoProps) {
  const iata = resolveAirlineIataCode(code, name);
  const logoUrl = getAirlineLogoUrl(iata, name, 200, 80);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedUrl(null);
  }, [logoUrl]);

  const meta = lookupAirline(iata || name || '');
  const badgeColor = accentHex || meta?.accentHex || '#132D52';
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl;

  const tileDims =
    size === 'sm'
      ? 'h-6 min-w-[52px] max-w-[72px] px-1.5 py-0.5'
      : 'h-7 min-w-[64px] max-w-[92px] px-2 py-0.5 sm:h-8 sm:min-w-[72px]';
  const fallbackDims =
    size === 'sm'
      ? 'h-6 min-w-[32px] px-1.5 text-[10.5px]'
      : 'h-7 min-w-[36px] px-2 text-[11px]';

  if (showImage && logoUrl) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded border border-slate-200 bg-white shadow-2xs ${tileDims} ${className}`}
        title={name || meta?.name || iata}
      >
        <img
          src={logoUrl}
          alt={`${name || meta?.name || iata} logo`}
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-contain"
          loading="eager"
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded font-mono font-bold text-white ${fallbackDims} ${className}`}
      style={{ backgroundColor: badgeColor }}
      title={name || meta?.name || iata || 'Airline'}
    >
      {(iata || 'FL').toUpperCase()}
    </span>
  );
}
