import QRCode from 'qrcode';
import { AgencyConfig, TicketData } from '../types/ticket';

export const MMS_LOGO_URL = '/assets/aistudio/image_422d6d25.png';

export const DEFAULT_AGENCY_CONFIG: AgencyConfig = {
  name: 'MMS AIR TRAVELS',
  tagline: 'in the name of Allah... · Air Ticketing · Cargo Services',
  phone: '9500567442 / 9384567442',
  whatsapp: '9500567442',
  email: 'mmsairtravels.booking@gmail.com',
  website: '',
  address: 'Adirampattinam  |  Madukkur, Thanjavur, Tamil Nadu - 614903',
  emergencyPhone: '9384567442',
  iataRef: 'Adirampattinam | Madukkur',
  terms: [
    'This document is an MMS AIR TRAVELS Itinerary / Booking Copy prepared for passenger convenience. It is not an airline-issued ticket or boarding pass.',
    'Please carry a valid passport (minimum 6 months validity for international travel), visa, OK TO BOARD (where applicable for Middle East countries), and valid government photo ID for domestic sectors.',
    'Report at the airport check-in counter at least 4 hours before international departures and 2–3 hours before domestic departures. Check-in counters close strictly prior to departure.',
    'Baggage allowance, terminal, and flight timings are subject to airline rules and operational changes. Always verify latest status directly with the operating airline before travel.',
    'Fare changes, cancellations, date modifications, and no-show refunds are governed strictly by airline fare rules plus applicable agency service charges.',
  ],
};

export function getMmsLogoSvgMarkup(variant: 'light' | 'dark' = 'light'): string {
  const gold = variant === 'light' ? '#E2C47F' : '#B88A32';
  const goldDeep = variant === 'light' ? '#C59B43' : '#997023';
  const ringBg = variant === 'light' ? '#132D52' : '#0B1F3A';
  const planeFill = '#FFFFFF';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
    <defs>
      <linearGradient id="mmsGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${gold}"/>
        <stop offset="100%" stop-color="${goldDeep}"/>
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="88" height="88" rx="18" fill="${ringBg}" stroke="url(#mmsGold)" stroke-width="3.5"/>
    <path d="M18 62 C30 58, 44 48, 78 24" stroke="url(#mmsGold)" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-dasharray="4 4"/>
    <path d="M68 23 L78 24 L74 33" stroke="url(#mmsGold)" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M22 49 L44 45 L62 29 C65 26.5 69 27 69 30 C69 32 67 34 64 36 L52 46 L61 61 L55 64 L44 51 L33 55 L35 63 L30 65 L25 56 L17 53 Z" fill="${planeFill}"/>
    <circle cx="20" cy="64" r="3.5" fill="url(#mmsGold)"/>
    <text x="48" y="81" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="800" letter-spacing="2.2" fill="url(#mmsGold)">MMS</text>
  </svg>`;
}

export async function getMmsLogoPngDataUrl(variant: 'light' | 'dark' = 'light'): Promise<string> {
  // Prefer the user's official MMS AIR TRAVELS logo PNG
  const officialLoaded = await new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 320;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      // Clean white circular backing for crisp navy-header presentation
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, 0, 0, size, size);
      ctx.restore();
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = MMS_LOGO_URL;
  });
  if (officialLoaded) return officialLoaded;

  // Fallback SVG emblem
  const svg = getMmsLogoSvgMarkup(variant);
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize canvas context'));
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed to render MMS logo'));
    img.src = encoded;
  });
}

export function buildQrPayload(ticket: TicketData, agency: AgencyConfig): string {
  const firstSeg = ticket.segments[0];
  const lastSeg = ticket.segments[ticket.segments.length - 1];
  const sector = firstSeg
    ? `${firstSeg.originCode || '---'}-${lastSeg?.destinationCode || firstSeg.destinationCode || '---'}`
    : 'N/A';
  const rawPax = (ticket.passengers[0]?.fullName || 'PASSENGER').trim();
  const leadPax = rawPax.length > 28 ? rawPax.slice(0, 28).trim() : rawPax;
  const paxSuffix = ticket.passengers.length > 1 ? ` +${ticket.passengers.length - 1}` : '';
  const flightNo = firstSeg ? `${firstSeg.airlineCode} ${firstSeg.flightNumber}`.trim() : 'TBD';
  const checkIn = firstSeg?.checkInBaggage?.trim() || 'N/A';
  const cabin = firstSeg?.cabinBaggage?.trim() || 'N/A';
  const agencyShort = (agency.name || 'MMS AIR TRAVELS').replace(/[^\x20-\x7E]/g, '').trim();

  const lines = [
    agencyShort,
    `PNR: ${(ticket.pnr || 'PENDING').trim()}`,
    `PAX: ${leadPax}${paxSuffix}`,
    `FLT: ${flightNo}`,
    `${sector} | ${(firstSeg?.departureDate || 'TBD').trim()}`,
    `BAG: ${checkIn} / ${cabin}`,
  ];
  if (ticket.passengers[0]?.ticketNumber?.trim()) {
    lines.push(`TKT: ${ticket.passengers[0].ticketNumber.trim()}`);
  }
  if (agency.phone?.trim()) {
    lines.push(`TEL: ${agency.phone.split('/')[0].trim()}`);
  }
  return lines.join('\n').replace(/[^\x0A\x20-\x7E]/g, ' ');
}

export async function generateQrCodeDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 480,
    margin: 4,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });
}

export function sanitizeFilenameSegment(val: string): string {
  const clean = (val || 'ITINERARY')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return clean || 'ITINERARY';
}

export function buildWhatsAppMessage(ticket: TicketData, agency: AgencyConfig): string {
  const lines: string[] = [];
  lines.push(`*${agency.name}*`);
  lines.push(`_Itinerary / Booking Copy_`);
  lines.push('');
  lines.push(`*PNR / Ref:* ${ticket.pnr || 'NOT SPECIFIED'}`);
  if (ticket.bookingStatus) lines.push(`*Status:* ${ticket.bookingStatus}`);
  lines.push('');

  lines.push(`*PASSENGER(S) (${ticket.passengers.length}):*`);
  ticket.passengers.forEach((p, idx) => {
    const tkt = p.ticketNumber ? ` | Tkt: ${p.ticketNumber}` : '';
    lines.push(`${idx + 1}. ${p.title ? p.title + ' ' : ''}${p.fullName || 'UNNAMED PASSENGER'} (${p.type})${tkt}`);
  });
  lines.push('');

  lines.push(`*FLIGHT ITINERARY & BAGGAGE:*`);
  ticket.segments.forEach((s, idx) => {
    const checkIn = s.checkInBaggage?.trim() ? s.checkInBaggage.trim() : 'BAGGAGE NOT SPECIFIED';
    const cabin = s.cabinBaggage?.trim() ? s.cabinBaggage.trim() : 'BAGGAGE NOT SPECIFIED';
    lines.push(`*Flight ${idx + 1}:* ${s.originCode || '---'} → ${s.destinationCode || '---'}`);
    lines.push(`• Date: *${s.departureDate || 'NOT SPECIFIED'}*`);
    lines.push(`• Airline: ${s.airlineName || s.airlineCode || 'N/A'} (${`${s.airlineCode} ${s.flightNumber}`.trim()})`);
    lines.push(`• Depart: ${s.departureTime || 'TBD'}${s.originTerminal ? ` (${s.originTerminal})` : ''} → Arrive: ${s.arrivalTime || 'TBD'}${s.destinationTerminal ? ` (${s.destinationTerminal})` : ''}`);
    lines.push(`• Check-in Baggage: *${checkIn}*`);
    lines.push(`• Cabin Baggage: *${cabin}*`);
    if (s.layoverDuration) lines.push(`• Transit / Layover: ${s.layoverDuration}`);
    lines.push('');
  });

  if (ticket.fare.showFareOnTicket && ticket.fare.totalFare) {
    lines.push(`*Total Fare:* ${ticket.fare.currency} ${ticket.fare.totalFare}`);
    lines.push('');
  }

  lines.push(`_Note: This is an MMS AIR TRAVELS Itinerary / Booking Copy and not an airline-issued ticket. Please reconfirm timings before departure._`);
  if (agency.phone) lines.push(`Support: ${agency.phone}`);
  return lines.join('\n');
}
