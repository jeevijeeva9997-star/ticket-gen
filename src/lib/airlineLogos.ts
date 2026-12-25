import { lookupAirline } from '../data/airlines';

const logoDataUrlCache = new Map<string, Promise<string | null>>();

/**
 * Normalizes an airline IATA code or name into a clean 2–3 character uppercase IATA code.
 */
export function resolveAirlineIataCode(code?: string, name?: string): string {
  const cleanCode = (code || '').trim().toUpperCase();
  if (/^[A-Z0-9]{2,3}$/.test(cleanCode)) {
    return cleanCode;
  }
  if (name) {
    const matched = lookupAirline(name);
    if (matched?.code) return matched.code.toUpperCase();
  }
  if (code) {
    const matched = lookupAirline(code);
    if (matched?.code) return matched.code.toUpperCase();
  }
  return '';
}

/**
 * Returns the public airline logo URL (serves crisp transparent PNGs with CORS enabled).
 * Works dynamically for IX, 6E, EK, AI, UL, QR, EY, SV, WY, G9, FZ, SG, QP, UK, and any IATA carrier.
 */
export function getAirlineLogoUrl(
  code?: string,
  name?: string,
  width = 200,
  height = 80
): string | null {
  const iata = resolveAirlineIataCode(code, name);
  if (!iata) return null;
  return `https://pics.avs.io/${width}/${height}/${encodeURIComponent(iata)}.png`;
}

/**
 * Loads an airline logo PNG onto a clean white-padded canvas for jsPDF embedding.
 * Resolves to null cleanly if offline, blocked, or unavailable so callers fall back to a badge.
 */
export function loadAirlineLogoPngDataUrl(
  code?: string,
  name?: string
): Promise<string | null> {
  const iata = resolveAirlineIataCode(code, name);
  if (!iata) return Promise.resolve(null);

  const cached = logoDataUrlCache.get(iata);
  if (cached) return cached;

  const promise = new Promise<string | null>((resolve) => {
    const url = getAirlineLogoUrl(iata, undefined, 240, 96);
    if (!url || typeof Image === 'undefined') {
      resolve(null);
      return;
    }

    let settled = false;
    const finish = (value: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), 4000);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 240;
        const h = 96;
        const padX = 12;
        const padY = 8;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        const maxW = w - padX * 2;
        const maxH = h - padY * 2;
        const natW = img.naturalWidth || maxW;
        const natH = img.naturalHeight || maxH;
        const scale = Math.min(maxW / natW, maxH / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        ctx.drawImage(img, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);

        finish(canvas.toDataURL('image/png'));
      } catch {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = url;
  });

  logoDataUrlCache.set(iata, promise);
  return promise;
}
