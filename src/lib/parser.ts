import {
  AIRLINE_BY_CODE,
  AIRLINE_BY_PREFIX,
  AIRLINES,
  AIRPORTS,
  BOOKING_PORTALS,
  lookupAirline,
  lookupAirport,
} from '../data/airlines';
import {
  ExtractionMethod,
  ExtractionWarning,
  FareBreakdown,
  FlightSegment,
  Passenger,
  PassengerType,
  TicketData,
} from '../types/ticket';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const STOP_3_LETTER = new Set([
  'THE', 'AND', 'FOR', 'NOT', 'ARE', 'BUT', 'ALL', 'ANY', 'CAN', 'HAS', 'HAD', 'ONE', 'OUR', 'OUT',
  'DAY', 'GET', 'MAY', 'NEW', 'NOW', 'OLD', 'SEE', 'TWO', 'WAY', 'WHO', 'ITS', 'LET', 'PUT', 'SAY',
  'TOO', 'USE', 'YES', 'AIR', 'PNR', 'TAX', 'GST', 'REF', 'PDF', 'WWW', 'COM', 'ORG', 'NET', 'INR',
  'USD', 'AED', 'SAR', 'QAR', 'OMR', 'KWD', 'GBP', 'EUR', 'LKR', 'MYR', 'SGD', 'THB', 'QTY', 'AMT',
  'DUE', 'FEE', 'BAG', 'KGS', 'PCS', 'TKT', 'PAX', 'ADT', 'CHD', 'INF', 'DEP', 'ARR', 'FLT', 'DUR',
  'CLS', 'ECO', 'BUS', 'FIR', 'HRS', 'MIN', 'SEC', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN',
  'JAN', 'FEB', 'MAR', 'APR', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'MR', 'MRS', 'SMS',
  'FAX', 'TEL', 'MOB', 'PIN', 'BOX', 'VIA', 'NON', 'LTD', 'PVT', 'INC', 'LLC', 'GOV', 'DOC', 'IDP',
  'DOB', 'AGE', 'SEX', 'WEB', 'APP', 'URL', 'EST', 'IST', 'GMT', 'UTC', 'STD', 'STA', 'ETD', 'ETA',
  'VIP', 'CIP', 'SSR', 'OSI', 'HK', 'CFM', 'CNF', 'OK', 'TBO', 'MMT', 'E-T', 'END', 'ROW', 'TOP',
  'PER', 'MAX', 'MIN', 'PAY', 'SUM', 'CRS', 'ADD', 'ONS', 'NIL', 'VEG', 'PN', 'YQ', 'UP', 'TO',
]);

const PNR_BLACKLIST = new Set([
  'FLIGHT', 'TRAVEL', 'STATUS', 'TICKET', 'NUMBER', 'ISSUED', 'RETURN', 'DEPART', 'ARRIVE',
  'INDIAN', 'AGENCY', 'ONLINE', 'BOOKED', 'TOTALS', 'AMOUNT', 'OFFICE', 'MOBILE', 'PLEASE',
  'BEFORE', 'CHANGE', 'CANCEL', 'REFUND', 'POLICY', 'PORTAL', 'RECORD', 'ADULT1', 'ADULT2',
  'CHILD1', 'INFANT', 'DIRECT', 'NONSTP', 'CABIN7', 'CHECKI', 'ORIGIN', 'WINDOW', 'MIDDLE',
  'GENDER', 'FEMALE', 'GLOBAL', 'CREDIT', 'DEBITC', 'METHOD', 'CHARGE', 'TAXES1', 'REPORT',
  'CARRIER', 'CONFIR', 'DETAIL', 'AIRWAY', 'INDIGO', 'QATAR1', 'EMIRAT', 'OMANAI', 'SAUDIA',
  'ALHIND', 'SAFIYA', 'TRAVELS', 'TRINITY', 'AKBAR1', 'PASSEN', 'SECTOR', 'BAGGAG', 'ALLOWE',
  'ONWARD', 'GROUP', 'FARES', 'LETTER', 'ECONOM', 'BUSINE', 'CLASS', 'AGENCY', 'PAYMENT',
  'CHECKED', 'CHECKIN', 'RECEIPT', 'INVOICE', 'BOOKING', 'DETAILS', 'SUMMARY', 'CONFIRM',
  'BAGGAGE', 'ALLOWAN', 'ALLOWA', 'EMIRATES', 'EMIRAT', 'AIRLINE', 'AIRLIN', 'RESERV',
  'LOCATOR', 'CONTACT', 'SUPPORT', 'ACTIVE', 'HOLDER', 'SINGLE', 'DOUBLE', 'LOUNGE',
  'MEMBER', 'SILVER', 'WEIGHT', 'PIECES', 'LUGGAG', 'ITINER', 'COUPON', 'VOUCHE', 'SYSTEM',
  'NORMAL', 'MARKET', 'PUBLIC', 'CUSTOM', 'POINTS', 'REWARD', 'ACCESS', 'VIEWER', 'UPDATE',
  'MANAGE', 'SEARCH', 'SELECT', 'SUBMIT', 'VERIFY', 'SECURE', 'NOTICE', 'ADVICE', 'SAFETY',
  'HEALTH', 'DANGER', 'CARRYO', 'EXPIRE', 'VALIDI', 'ONLINE', 'TRAVEL', 'PASSEN', 'ELECTR',
  'ISSUE', 'ORDER', 'ROUTE', 'CABIN', 'PRICE', 'TOTAL', 'TERMS', 'RULES', 'NOTES', 'BOARD',
  'CLICK', 'CHECK', 'SHARE', 'CLOSE', 'UNTIL', 'BELOW', 'ABOVE', 'MONTH', 'YEARS', 'PLACE',
  'VALID', 'EMPTY', 'OTHER', 'DATES', 'TIMES', 'NAMES', 'TYPES', 'STOPS', 'HOURS', 'VALUE',
]);

/** Extra spelling aliases found on real Gulf/South Indian airline & portal tickets */
const CITY_CODE_ALIASES: { code: string; patterns: string[] }[] = [
  { code: 'TRZ', patterns: ['tiruchchirappalli', 'tiruchirappalli', 'tiruchirappali', 'tiruchirapalli', 'tiruchirapally', 'trichy'] },
  { code: 'MAA', patterns: ['chennai', 'madras'] },
  { code: 'COK', patterns: ['kochi', 'cochin'] },
  { code: 'CCJ', patterns: ['kozhikode', 'calicut'] },
  { code: 'TRV', patterns: ['thiruvananthapuram', 'trivandrum'] },
  { code: 'BLR', patterns: ['bengaluru', 'bangalore'] },
  { code: 'BOM', patterns: ['mumbai', 'bombay'] },
  { code: 'DEL', patterns: ['new delhi', 'delhi'] },
  { code: 'HYD', patterns: ['hyderabad'] },
  { code: 'IXM', patterns: ['madurai'] },
  { code: 'CJB', patterns: ['coimbatore'] },
  { code: 'CCU', patterns: ['kolkata', 'calcutta'] },
  { code: 'DXB', patterns: ['dubai intl', 'dubai international', 'dubai'] },
  { code: 'XNB', patterns: ['dubai bus', 'xnb'] },
  { code: 'SHJ', patterns: ['sharjah'] },
  { code: 'AUH', patterns: ['abu dhabi', 'dhabi intl', 'zayed intl'] },
  { code: 'DOH', patterns: ['doha', 'hamad'] },
  { code: 'RUH', patterns: ['riyadh'] },
  { code: 'JED', patterns: ['jeddah'] },
  { code: 'DMM', patterns: ['dammam'] },
  { code: 'MED', patterns: ['madinah', 'medina'] },
  { code: 'KWI', patterns: ['kuwait'] },
  { code: 'MCT', patterns: ['muscat'] },
  { code: 'SLL', patterns: ['salalah'] },
  { code: 'BAH', patterns: ['bahrain'] },
  { code: 'CMB', patterns: ['colombo', 'bandaranaike'] },
  { code: 'KUL', patterns: ['kuala lumpur'] },
  { code: 'SIN', patterns: ['singapore', 'changi'] },
  { code: 'BKK', patterns: ['bangkok', 'suvarnabhumi'] },
  { code: 'LHR', patterns: ['heathrow', 'london'] },
];

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Normalizes noisy PDF/OCR text:
 * - Fixes wrapped hyphenated dates like "01-Jan-\n2027" -> "01-Jan-2027"
 * - Fixes spaced times like "00 :45" / "03 : 55" -> "00:45" / "03:55"
 * - Fixes glued unit suffixes like "7 KGBooking" -> "7 KG Booking"
 * - Fixes weird colon-dash separators like ":-:" -> ": "
 */
function preprocessTicketText(raw: string): string {
  return raw
    .replace(/\r/g, '')
    // Join wrapped hyphenated year e.g. "01-Jan-\n2027"
    .replace(/(\d{1,2}[\s\-/]+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\-/])\s*\n\s*(20\d{2})/gi, '$1$2')
    // Normalize spaced colons in times: "00 :45", "03 : 55"
    .replace(/\b([0-2]?\d)\s*:\s*([0-5]\d)\b/g, '$1:$2')
    // Separate glued trailing words after KG/KGS: "7 KGBooking" -> "7 KG Booking"
    .replace(/(\d\s*kgs?)([A-Za-z])/gi, '$1 $2')
    // Separate comma directly before date: "04:40,10 Feb 2027" -> "04:40, 10 Feb 2027"
    .replace(/(\d{2}:\d{2}),(\d)/g, '$1, $2')
    // Separate ":-:" or ":--"
    .replace(/:\s*[-–—]+\s*:/g, ': ')
    // Separate "MR/FIRST" or "MRS/FIRST" glued with slash (common on Emirates/Galileo)
    .replace(/\b(MR|MRS|MS|MISS|MSTR|DR)\s*\/\s*([A-Z])/gi, '$1 $2')
    // Separate glued trailing title in GDS style: "MOHAMMEDMR" -> "MOHAMMED MR"
    .replace(/\b([A-Z]{3,})(MR|MRS|MS|MISS|MSTR)\b(?=\s|$|\(|\/|\|)/g, (full, base, title) => {
      // Avoid breaking real words like "PALMR" or "CALMS"
      if (title === 'MS' && /(?:AL|AR|ER|IR|OR|UR|EE|OO|EA|AI|TE|SE|DE|LE|NE|RE|SY|TY|LY)MS$/i.test(full)) {
        return full;
      }
      return `${base} ${title}`;
    })
    // Normalize bullet glyphs
    .replace(/[•●]/g, ' · ');
}

export function normalizeDateToDDMMMYYYY(raw: string): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*[,\s.-]*/i, '')
    .replace(/\b(\d{1,2})(st|nd|rd|th)\b/gi, '$1')
    // Normalize "30, Dec 2026" -> "30 Dec 2026"
    .replace(/\b(\d{1,2}),\s*([A-Za-z]{3,9})/g, '$1 $2')
    .trim();

  // Pattern 1: DD MMM YYYY or DD-MMM-YY or DDMMMYYYY (e.g. 23Jan2027)
  // Negative lookahead prevents "Dec 26, 03:20" from parsing "03" as year 2003
  let m = cleaned.match(/\b(\d{1,2})[\s\-/.,]*(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]*(\d{2,4})(?!:\d{2})\b/i);
  if (m) {
    const day = m[1].padStart(2, '0');
    const monIdx = MONTH_MAP[m[2].toLowerCase()];
    let year = m[3];
    if (year.length === 2) year = `20${year}`;
    if (monIdx !== undefined && Number(day) >= 1 && Number(day) <= 31 && Number(year) >= 2000 && Number(year) <= 2100) {
      return `${day} ${MONTHS[monIdx]} ${year}`;
    }
  }

  // Pattern 2: MMM DD, YYYY (e.g. Feb 06 2027, Dec 28, 2026) — ignore "Dec 26, 03:20"
  m = cleaned.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]+(\d{1,2})[\s\-/.,]+(\d{2,4})(?!:\d{2})\b/i);
  if (m) {
    const monIdx = MONTH_MAP[m[1].toLowerCase()];
    const day = m[2].padStart(2, '0');
    let year = m[3];
    if (year.length === 2) year = `20${year}`;
    if (monIdx !== undefined && Number(day) >= 1 && Number(day) <= 31 && Number(year) >= 2000 && Number(year) <= 2100) {
      return `${day} ${MONTHS[monIdx]} ${year}`;
    }
  }

  // Pattern 3: YYYY-MM-DD
  m = cleaned.match(/\b(20\d{2})[\s\-/.](\d{1,2})[\s\-/.](\d{1,2})\b/);
  if (m) {
    const year = m[1];
    const monNum = Number(m[2]);
    const day = m[3].padStart(2, '0');
    if (monNum >= 1 && monNum <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${day} ${MONTHS[monNum - 1]} ${year}`;
    }
  }

  // Pattern 4: DD/MM/YYYY or DD-MM-YYYY
  m = cleaned.match(/\b(\d{1,2})[\-/](\d{1,2})[\-/](\d{2,4})\b/);
  if (m) {
    const dayNum = Number(m[1]);
    const monNum = Number(m[2]);
    let year = m[3];
    if (year.length === 2) year = `20${year}`;
    if (monNum >= 1 && monNum <= 12 && dayNum >= 1 && dayNum <= 31 && Number(year) >= 2000 && Number(year) <= 2100) {
      return `${String(dayNum).padStart(2, '0')} ${MONTHS[monNum - 1]} ${year}`;
    }
  }

  return '';
}

function formatKgUnit(val: string, rawUnit = 'KG'): string {
  const cleanVal = val.trim();
  const unit = /pc|piece/i.test(rawUnit) ? (Number(cleanVal) === 1 ? 'PC' : 'PCS') : 'KG';
  return `${cleanVal} ${unit}`;
}

export interface ParsedBaggage {
  checkIn: string;
  cabin: string;
}

/**
 * Strictly parses check-in and cabin baggage without ever swapping or assuming values.
 * Trained across real Riya, Akbar, Alhind, Trinity, TBO, IndiGo, Air India Express,
 * SriLankan Airlines, and Etihad tickets.
 */
export function extractBaggageFromText(text: string): ParsedBaggage {
  let checkIn = '';
  let cabin = '';

  // Exclude generic policy/disclaimer/rules sections & infant-only baggage notes
  // (e.g. "For Infant passenger Hand baggage of 10KG is allowed" in Riya/IX Rules & Regulations)
  const rawLinesAll = text.split('\n');
  const rawLines: string[] = [];
  for (const ln of rawLinesAll) {
    if (
      /^\s*(?:rules\s+and\s+regulations|terms\s*(?:&|and)\s*conditions|conditions\s+of\s+carriage|important\s+(?:notes?|information)\s*(?:&|and)\s*terms|general\s+conditions|terminal\s+information|domestic\s+terminal\s+information|flight\s+delay\s+or\s+cancellation|d\s*i\s*s\s*c\s*l\s*a\s*i\s*m\s*e\s*r)\s*$/i.test(
        ln
      )
    ) {
      if (rawLines.length > 0) break;
    }
    // Skip disclaimer / infant-only rule lines so they never pollute Adult/Child baggage
    if (
      /\b(?:disclaimer\s*:|for\s+infant(?:\s+passenger)?|infant\s+(?:bag|baggage|hand\s+baggage)\s+allowance|subject\s+to\s+the\s+airline'?s\s+policy|please\s+reconfirm\s+the\s+applicable\s+cabin|may\s+vary\s+by\s+airline\s+and\s+fare\s+type|does\s+not\s+apply\s+to\s+infants)\b/i.test(
        ln
      )
    ) {
      continue;
    }
    rawLines.push(ln);
  }
  const filteredText = rawLines.join('\n');

  // 0. Check tabular header row pattern:
  //    (a) Paired check-in + cabin columns ("Check-In-Baggage | Cabin Baggage", "Checked baggage | Carry-on baggage")
  //    (b) Single baggage column ("Flight | Date | From | To | Baggage | Status" -> "EK 542 | ... | 30KG | OK")
  for (let i = 0; i < rawLines.length - 1; i++) {
    const hLine = rawLines[i];
    const hasCheckInHeader = /(?:check[\s-]?in|checked(?:\s+baggage)?|hold\s+baggage|registered\s+bag)/i.test(hLine);
    const hasCabinHeader = /(?:cabin|hand\s*(?:baggage|bag|luggage)|carry[\s-]?on)/i.test(hLine);
    const hasGenericBagHeader = /\b(?:baggage(?:\s+allowance)?|bag\s*allow\.?|luggage|allowance)\b/i.test(hLine);

    if ((hasCheckInHeader && hasCabinHeader) || (hLine.includes('|') && (hasCheckInHeader || hasGenericBagHeader))) {
      const hCols = hLine.split('|').map((s) => s.trim());
      const vLine = rawLines[i + 1].trim() ? rawLines[i + 1] : rawLines[i + 2] || '';
      if (!vLine.trim()) continue;
      const vCols = vLine.split('|').map((s) => s.trim());
      const ciIdx = hCols.findIndex((c) => /(?:check[\s-]?in|checked|hold|registered|baggage|bag\s*allow|luggage|allowance)/i.test(c) && !/(?:cabin|hand|carry[\s-]?on)/i.test(c));
      const cbIdx = hCols.findIndex((c) => /(?:cabin|hand|carry[\s-]?on)/i.test(c));
      const offset = vCols.length - hCols.length;
      const ciCell = ciIdx >= 0 ? vCols[ciIdx + Math.max(0, offset)] || '' : '';
      const cbCell = cbIdx >= 0 ? vCols[cbIdx + Math.max(0, offset)] || '' : '';

      if (!checkIn && ciCell) {
        const pieceX = ciCell.match(/(\d)\s*(?:x|×|pc|pcs|pieces?|bags?)\s*(?:of|x|×|\/|up\s*to|\s*\()?\s*(\d{2})\s*(kgs?|kilograms?|k)\b/i);
        if (pieceX && Number(pieceX[2]) >= 10 && Number(pieceX[2]) <= 40) {
          checkIn = `${pieceX[1]} x ${pieceX[2]} KG`;
        } else {
          const m = ciCell.match(/(\d{1,3}(?:\.\d)?)\s*(kgs?|kilograms?|pc|pcs|pieces?|k)\b/i);
          if (m) {
            const num = Number(m[1]);
            const isPc = /pc|piece/i.test(m[2]);
            if ((isPc && num >= 1 && num <= 4) || (!isPc && num >= 10 && num <= 80)) {
              checkIn = formatKgUnit(m[1], m[2]);
            }
          }
        }
      }
      if (!cabin && cbCell) {
        const kgMatch = cbCell.match(/(\d{1,2}(?:\.\d)?)\s*(kgs?|kilograms?|k)\b/i);
        if (kgMatch && Number(kgMatch[1]) >= 1 && Number(kgMatch[1]) <= 15) {
          cabin = formatKgUnit(kgMatch[1], kgMatch[2]);
        }
      }
      // Fallback: match directly by column values if paired check-in/cabin header had no exact pipe offset
      if (hasCheckInHeader && hasCabinHeader && (!checkIn || !cabin)) {
        const kgPairs = [...vLine.matchAll(/(\d{1,3})\s*(kgs?|k)\b/gi)].map((x) => Number(x[1]));
        if (kgPairs.length >= 2) {
          const big = kgPairs.find((n) => n >= 15 && n <= 80);
          const small = kgPairs.find((n) => n >= 3 && n <= 12);
          if (!checkIn && big) checkIn = `${big} KG`;
          if (!cabin && small) cabin = `${small} KG`;
        }
      }
    }
  }

  const t = filteredText.replace(/\s+/g, ' ');

  // 1. Explicit Check-in patterns (including Emirates "Checked baggage: 30 kg", "2 pieces up to 23 kg", "30K", "CheckIn Baggage:-:30 KG")
  if (!checkIn) {
    const checkInPiecePatterns = [
      /(?:check[\s-]?in(?:\s+baggage|\s+bag|\s+allowance)?|checked[\s-]?(?:in|baggage|bag|allowance)?|free\s+baggage(?:\s+allowance)?|baggage(?:\s+allowance)?|bag\s*allow\.?|registered|hold(?:\s+baggage)?)\s*(?:\([^)]{1,24}\))?\s*[:\-|]*\s*(?:up\s*to\s*|max\.?\s*)?(?:adult\s*[-:]?\s*)?([1-3])\s*(?:x|×)\s*(\d{2})\s*(kgs?|kilograms?|k)\b/i,
      /(?:check[\s-]?in(?:\s+baggage|\s+bag|\s+allowance)?|checked[\s-]?(?:in|baggage|bag|allowance)?|free\s+baggage(?:\s+allowance)?|baggage(?:\s+allowance)?|bag\s*allow\.?|registered|hold(?:\s+baggage)?)\s*(?:\([^)]{1,24}\))?\s*[:\-|]*\s*([1-3])\s*(?:pc|pcs|pieces?|bags?)\s*(?:of|x|×|\/|up\s*to)?\s*\(?\s*(\d{2})\s*(kgs?|kilograms?|k)\b/i,
    ];
    for (const re of checkInPiecePatterns) {
      const m = t.match(re);
      if (m && m[1] && m[2]) {
        const kg = Number(m[2]);
        if (kg >= 10 && kg <= 40) {
          checkIn = `${m[1]} x ${m[2]} KG`;
          break;
        }
      }
    }
  }

  if (!checkIn) {
    const checkInPatterns = [
      /(?:check[\s-]?in(?:\s+baggage|\s+bag|\s+allowance)?|checked[\s-]?(?:in|baggage|bag|allowance)?|registered|hold(?:\s+baggage)?|free\s+baggage(?:\s+allowance)?|baggage\s+allowance|bag\s*allow\.?|allow\.?|allowance)\s*(?:\([^)]{1,24}\))?\s*[:\-|]*\s*(?:up\s*to\s*|max\.?\s*)?(?:adult\s*[-:]?\s*)?(\d{1,3}(?:\.\d)?)\s*(kgs?|kilograms?|pc|pcs|pieces?|k)\b/i,
      /(\d{1,3}(?:\.\d)?)\s*(kgs?|k)\s+(?:free\s+)?(?:check[\s-]?in|checked|registered|hold)/i,
    ];
    for (const re of checkInPatterns) {
      const m = t.match(re);
      if (m && m[1] && m[2]) {
        const num = Number(m[1]);
        const isPc = /pc|piece/i.test(m[2]);
        if (isPc && num >= 1 && num <= 4) {
          checkIn = formatKgUnit(m[1], m[2]);
          break;
        }
        if (!isPc && num >= 10 && num <= 80) {
          checkIn = formatKgUnit(m[1], m[2]);
          break;
        }
      }
    }
  }

  // 2. Explicit Cabin / Hand / Carry-on patterns (including Emirates "Carry-on baggage: 1 piece up to 7 kg", "7K", "Hand luggage: 7 kg")
  //    Skip matches tied to Infant-only rules or generic disclaimers
  if (!cabin) {
    const cabinPatterns = [
      /(?:cabin(?:\s+baggage|\s+bag|\s+allowance)?|hand(?:\s+baggage|\s+bag|\s+luggage)?|carry[\s-]?on(?:\s+baggage|\s+bag|\s+allowance)?)\s*(?:\([^)]{1,24}\))?\s*[:\-|]*\s*(?:(?:[1-2]\s*(?:x|×|pc|pcs|pieces?|bags?)\s*)?(?:of\s*|up\s*to\s*|max\.?\s*|\()?)?(?:adult\s*[-:]?\s*)?(\d{1,2}(?:\.\d)?)\s*(kgs?|kilograms?|k)\b/gi,
      /(\d{1,2}(?:\.\d)?)\s*(kgs?|k)\s+(?:cabin|hand|carry[\s-]?on)/gi,
    ];
    for (const re of cabinPatterns) {
      for (const m of t.matchAll(re)) {
        if (!m[1]) continue;
        const start = m.index ?? 0;
        const ctx = t.slice(Math.max(0, start - 36), start + m[0].length + 28).toLowerCase();
        if (/\binfant\b/.test(ctx) || /disclaimer|reconfirm|subject to/.test(ctx)) continue;
        const num = Number(m[1]);
        if (num >= 1 && num <= 15) {
          cabin = formatKgUnit(m[1], m[2]);
          break;
        }
      }
      if (cabin) break;
    }
  }

  // 2b. Reversed wrapped pattern like "7 kg Cabin Baggage + 30 kg [NAME] Check-in Baggage"
  if (!checkIn) {
    const revWrap = t.match(/cabin\s*(?:baggage|bag)?\s*\+\s*(\d{2}(?:\.\d)?)\s*(kgs?|k)\b/i);
    if (revWrap) {
      const num = Number(revWrap[1]);
      if (num >= 10 && num <= 80) checkIn = formatKgUnit(revWrap[1], revWrap[2]);
    }
  }

  // 3. Combined shorthand like "30 + 7 KG", "30KG + 7KG", "20kg+7kg", "30 / 7 kg", "30K / 7K"
  if (!checkIn || !cabin) {
    const combinedMatch = t.match(/\b(\d{2}(?:\.\d)?)\s*(?:kgs?|k)?\s*[+/]\s*(\d{1,2}(?:\.\d)?)\s*(kgs?|k)\b/i);
    if (combinedMatch) {
      const first = Number(combinedMatch[1]);
      const second = Number(combinedMatch[2]);
      if (first >= 10 && first <= 60 && second >= 3 && second <= 12) {
        if (!checkIn) checkIn = `${combinedMatch[1]} KG`;
        if (!cabin) cabin = `${combinedMatch[2]} KG`;
      }
    }
  }

  // 4. Generic "Baggage (4): 40KG", "Baggage: 30K", "BAG: 25KG", "Baggage (Adult): 35 kg", "Baggage: 2PC"
  if (!checkIn) {
    const genericMatches = [
      ...t.matchAll(/\b(baggage|bag\s+allowance|luggage|bag)\s*(?:\([^)]{1,18}\))?\s*[:\-|]?\s*(?:up\s*to\s*|max\.?\s*)?(?:adult\s*[-:]?\s*)?(\d{1,3})\s*(kgs?|pc|pcs|pieces?|k)\b/gi),
    ];
    for (const gm of genericMatches) {
      const start = gm.index ?? 0;
      const before = t.slice(Math.max(0, start - 22), start).toLowerCase();
      if (/cabin|hand|carry/.test(before)) continue;
      const num = Number(gm[2]);
      const isPc = /pc|piece/i.test(gm[3]);
      if (isPc && num >= 1 && num <= 4) {
        checkIn = formatKgUnit(gm[2], gm[3]);
        break;
      }
      if (!isPc && num >= 15 && num <= 80) {
        checkIn = formatKgUnit(gm[2], gm[3]);
        break;
      }
    }
  }

  // 5. Piece concept standalone e.g. "2 x 23 KG", "2 x 23K", or "2PC"
  if (!checkIn) {
    const pcMatch = t.match(/\b([1-3])\s*(?:x|×)\s*(\d{2})\s*(?:kgs?|k)\b/i);
    if (pcMatch) {
      checkIn = `${pcMatch[1]} x ${pcMatch[2]} KG`;
    } else {
      const pieceOnly = t.match(/(?:baggage|allowance|check[\s-]?in|checked|bag)\s*[:\-|]?\s*([1-3])\s*(pc|pcs|pieces?)\b/i);
      if (pieceOnly) {
        checkIn = formatKgUnit(pieceOnly[1], pieceOnly[2]);
      }
    }
  }

  // 6. Standalone IATA airline code baggage token like "30K", "35K", "40K", "23K", "32K", "30KG", "2PC" in Emirates/GDS itinerary rows
  if (!checkIn) {
    for (const ln of rawLines) {
      if (/(fare|total|tax|price|inr|aed|usd|sar|qar|omr|paid|fee|discount|seat|cabin|hand|carry)/i.test(ln) && !/\b(bag|baggage|ok|hk|cnf|confirmed|ek|qr|ey|sv|wy|g9|fz|ul|ai|ix)\b/i.test(ln)) {
        continue;
      }
      const kMatch = ln.match(/(?:^|[\s|,])([1234][05]|23|32)\s*(?:K|KGS?)(?=\s|$|\||,|;|\)|\/)/i);
      if (kMatch) {
        const isFullKg = /kg/i.test(kMatch[0]);
        const hasFlightContext = /\b(bag|baggage|ok|hk|cnf|confirmed|ek|qr|ey|sv|wy|g9|fz|ul|ai|ix|6e|economy|business|first)\b/i.test(ln);
        if (hasFlightContext || !isFullKg) {
          const val = Number(kMatch[1]);
          if (val >= 15 && val <= 50) {
            checkIn = `${val} KG`;
            break;
          }
        }
      }
      const pcToken = ln.match(/(?:^|[\s|,])([1-3])\s*PC(?=\s|$|\||,|;|\)|\/)/i);
      if (pcToken && /\b(ok|hk|cnf|bag|ek|qr|ey|sv|wy|economy|business|first)\b/i.test(ln)) {
        checkIn = `${pcToken[1]} ${Number(pcToken[1]) === 1 ? 'PC' : 'PCS'}`;
        break;
      }
    }
  }

  return { checkIn, cabin };
}

function detectPortal(text: string): string {
  const lower = text.toLowerCase();
  // Detect Akbar URL/domain or name
  if (/akbartravelsonline|akbar\s*travels|akbartravels/.test(lower)) return 'Akbar Travels';
  if (/\br\s*pnr\b|riya\s*travel|riya\s*connect|riya\.travel/.test(lower)) return 'Riya Travel';

  for (const portal of BOOKING_PORTALS) {
    const matched = portal.keywords.some((kw) => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
    });
    if (matched) return portal.name;
  }
  // Check longest airline aliases first so "Air India Express" wins over "Air India"
  const sortedAirlines = [...AIRLINES].sort(
    (a, b) => Math.max(...b.aliases.map((x) => x.length)) - Math.max(...a.aliases.map((x) => x.length))
  );
  for (const airline of sortedAirlines) {
    const matched = airline.aliases.some((al) => {
      const escaped = al.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
    });
    if (matched) return `${airline.name} (Direct / Portal)`;
  }
  return 'Travel Portal / Airline Ticket';
}

function detectPnr(text: string): { pnr: string; airlineLocator: string } {
  const lines = text.split('\n');
  let airlinePnr = '';
  let genericPnr = '';
  let bookingRef = '';

  const isValidPnrCandidate = (cand: string): boolean => {
    const up = cand.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (up.length < 5 || up.length > 8) return false;
    if (/^\d+$/.test(up)) return false;
    if (PNR_BLACKLIST.has(up)) return false;
    if (up.length > 6 && !/\d/.test(up)) return false;
    // Reject obvious English words of 5–6 letters without digits if common headers
    if (!/\d/.test(up) && /^(?:ADULT|CHILD|TOTAL|TAXES|DATES|TIMES|SEATS|MEALS|HOURS|VALUE|AGENT|PRINT|SHARE|CLOSE|EMAIL|PHONE|INDIA|DUBAI|DOHAQ|SHARJ|TRICH|CHENN|KOCHI|DELHI|MUMBA|FIRST|SAVER|PROMO|VALUE|GROUP|BASIC)$/i.test(up)) {
      return false;
    }
    return true;
  };

  // Priority 1: Explicit Airline PNR / Airline Ref / CRS Ref / Vendor Locator (supports optional "EK/H7M2PQ" carrier prefix)
  const p1 = /(?:airlines?\s*pnr|carrier\s*pnr|air\s*pnr|airline\s*(?:booking\s*)?(?:reference|ref\.?)(?:\s*(?:no\.?|number|code))?|crs\s*(?:reference|ref\.?)|vendor\s*locator|supplier\s*(?:reference|ref\.?)|record\s*locator|gds\s*pnr)\b(?:\s+is\b)?(?:\s*[:#\-|]\s*|\s+)(?:[A-Z0-9]{2}[\/\-*])?\*?([A-Z0-9]{5,8})\*?\b/gi;
  // Priority 2: PNR / PNR Number / PNR / Booking Ref
  const p2 = /\bpnr\b(?:\s*\/\s*(?:booking\s*(?:reference|ref\.?)|reference|ref\.?|gds|crs|airline\s*ref\.?)|\s*(?:no\.?|number|code))?(?:\s+is\b)?(?:\s*[:#\-|]\s*|\s+)(?:[A-Z0-9]{2}[\/\-*])?\*?([A-Z0-9]{5,8})\*?\b/gi;
  // Priority 3: Booking Ref / Booking Reference (Number/Code) / Reservation Code / Confirmation Code / Order Ref
  const p3 = /(?:booking\s*(?:reference|ref\.?|code|id)(?:\s*(?:no\.?|number|code)\b)?|booking\s*(?:no\.?|number)\b|reservation\s*(?:reference|ref\.?|code)(?:\s*(?:no\.?|number)\b)?|reservation\s*(?:no\.?|number)\b|confirmation\s*(?:no\.?|number|code)\b|itinerary\s*(?:reference|ref\.?)\b|ref\.?\s*no\.?\b)(?:\s+is\b)?(?:\s*[:#\-|]\s*|\s+)(?:[A-Z0-9]{2}[\/\-*])?\*?([A-Z0-9]{5,8})\*?\b/gi;

  const findNextNonEmpty = (startIdx: number): string => {
    for (let k = startIdx + 1; k <= Math.min(lines.length - 1, startIdx + 2); k++) {
      const trimmed = (lines[k] || '').trim();
      if (trimmed) return trimmed;
    }
    return '';
  };

  const scan = (re: RegExp, target: 'p1' | 'p2' | 'p3') => {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(line)) !== null) {
        const cand = m[1].toUpperCase();
        // Skip adjacent column header text (e.g. "Reservation Number | Issue Date" or "PNR | Booking Date")
        const after = line.slice(m.index + m[0].length);
        if (line.includes('|') && /^\s+(?:date|time|name|status|type|number|no\.?|code|details|ref|reference|info)\b/i.test(after) && !/\d/.test(cand)) {
          continue;
        }
        if (isValidPnrCandidate(cand)) {
          if (target === 'p1' && !airlinePnr) airlinePnr = cand;
          if (target === 'p2' && !genericPnr) genericPnr = cand;
          if (target === 'p3' && !bookingRef) bookingRef = cand;
        }
      }

      // Next-line cell & column-header check (Emirates, Qatar, Etihad, Akbar, TBO, Alhind, GDS)
      const labelMatches =
        (target === 'p1' && !airlinePnr && /(?:airlines?\s*(?:booking\s*)?ref|airlines?\s*pnr|crs\s*ref|record\s*locator|vendor\s*locator)/i.test(line)) ||
        (target === 'p2' && !genericPnr && /\bpnr\b/i.test(line)) ||
        (target === 'p3' && !bookingRef && /(?:booking\s*(?:ref|reference|code)|reservation\s*(?:code|number|ref)|confirmation\s*(?:code|number)|ref\.?\s*no)/i.test(line));

      if (labelMatches) {
        const nextLine = findNextNonEmpty(i);
        if (!nextLine) continue;

        // Column-aligned check when header & value rows both use pipe separators
        if (line.includes('|') && nextLine.includes('|')) {
          const hCols = line.split('|').map((s) => s.trim());
          const vCols = nextLine.split('|').map((s) => s.trim());
          const colIdx = hCols.findIndex((c) =>
            target === 'p1'
              ? /airline\s*(?:booking\s*)?ref|airline\s*pnr|crs\s*ref|locator/i.test(c)
              : target === 'p2'
              ? /\bpnr\b/i.test(c)
              : /booking\s*(?:ref|reference|code)|reservation|confirmation|ref\.?\s*no/i.test(c)
          );
          if (colIdx >= 0 && vCols[colIdx]) {
            const colMatch = vCols[colIdx].match(/^\*?([A-Z0-9]{5,8})\*?$/i);
            if (colMatch && isValidPnrCandidate(colMatch[1])) {
              const up = colMatch[1].toUpperCase();
              if (target === 'p1' && !airlinePnr) airlinePnr = up;
              if (target === 'p2' && !genericPnr) genericPnr = up;
              if (target === 'p3' && !bookingRef) bookingRef = up;
              continue;
            }
          }
        }

        // Single-value next line or trailing pipe cell: "Booking reference" -> "K9X2PL"
        const cells = nextLine.split('|').map((s) => s.trim()).filter(Boolean);
        let foundNext = false;
        for (const cell of [...cells].reverse()) {
          const mc = cell.match(/^(?:[A-Z0-9]{2}[\/\-*])?\*?([A-Z0-9]{5,8})\*?$/i);
          if (mc && isValidPnrCandidate(mc[1])) {
            const up = mc[1].toUpperCase();
            if (target === 'p1' && !airlinePnr) airlinePnr = up;
            if (target === 'p2' && !genericPnr) genericPnr = up;
            if (target === 'p3' && !bookingRef) bookingRef = up;
            foundNext = true;
            break;
          }
        }
        // Space-separated next line fallback (e.g. "K8X2MP   Issued: 12 Dec 2026")
        if (!foundNext && !nextLine.includes('|')) {
          const tokens = [...nextLine.matchAll(/(?:^|\s)\*?([A-Z0-9]{5,8})\*?(?=\s|$)/gi)]
            .map((x) => x[1].toUpperCase())
            .filter((tok) => isValidPnrCandidate(tok));
          const preferred = tokens.find((tok) => /\d/.test(tok)) || tokens[0];
          if (preferred) {
            if (target === 'p1' && !airlinePnr) airlinePnr = preferred;
            if (target === 'p2' && !genericPnr) genericPnr = preferred;
            if (target === 'p3' && !bookingRef) bookingRef = preferred;
          }
        }
      }
    }
  };

  scan(p1, 'p1');
  scan(p2, 'p2');
  scan(p3, 'p3');

  const pnr = airlinePnr || genericPnr || bookingRef;
  // Also look for agency R PNR (like Riya's "R PNR: RW23HL3448")
  const rPnrMatch = text.match(/\bR\s*PNR\s*[:#\-]?\s*([A-Z0-9]{6,12})\b/i);
  const airlineLocator =
    airlinePnr && rPnrMatch
      ? rPnrMatch[1].toUpperCase()
      : airlinePnr && genericPnr && airlinePnr !== genericPnr
      ? genericPnr
      : airlinePnr && bookingRef && airlinePnr !== bookingRef
      ? bookingRef
      : '';

  return { pnr, airlineLocator };
}

function detectBookingStatus(text: string): string {
  const match = text.match(/\b(CONFIRMED|TICKETED|CNF|HK|ON\s*HOLD|HOLD|PENDING|WAITLIST(?:ED)?|CANCELLED|REFUNDED|VOID)\b/i);
  if (!match) return '';
  const up = match[1].toUpperCase().replace(/\s+/g, ' ');
  if (up === 'HK' || up === 'CNF') return 'Confirmed';
  return up.charAt(0) + up.slice(1).toLowerCase();
}

function detectBookingDate(text: string): string {
  const m = text.match(/(?:booking\s*date|date\s*of\s*booking|issued?\s*date|date\s*of\s*issue|booked\s*on|issued\s*on|ticket\s*issue\s*date|booking\s*time)\s*[:\-|]?\s*(?:[A-Za-z]{3},?\s*)?([A-Za-z0-9,/\-\s]{6,22})/i);
  if (m) {
    const norm = normalizeDateToDDMMMYYYY(m[1]);
    if (norm) return norm;
  }
  // Tabular "Date of Booking:" followed on next line by "21/12/2026"
  const lines = text.split('\n');
  for (let i = 0; i < lines.length - 1; i++) {
    if (/date\s*of\s*booking|booking\s*date/i.test(lines[i])) {
      const norm = normalizeDateToDDMMMYYYY(lines[i + 1]);
      if (norm) return norm;
    }
  }
  return '';
}

function parsePassengers(text: string): Passenger[] {
  const passengers: Passenger[] = [];
  const seenNames = new Set<string>();
  const lines = text.split('\n');

  // 1. Extract all 13-digit e-ticket numbers (e.g. 603 2116104387, 6072420248962, 176-1234567890)
  const ticketNumbers: string[] = [];
  const ticketRegex = /\b(\d{3}[-\s]?\d{10})\b/g;
  let tm: RegExpExecArray | null;
  while ((tm = ticketRegex.exec(text)) !== null) {
    const raw = tm[1].replace(/[\s\-]/g, '');
    if (raw.length !== 13) continue;
    const prefix = raw.slice(0, 3);
    const formatted = `${prefix}-${raw.slice(3)}`;
    const context = text.slice(Math.max(0, tm.index - 28), tm.index + 32).toLowerCase();
    // Avoid Indian phone numbers (e.g. 919500567442 -> 12 digits anyway, safe)
    if (AIRLINE_BY_PREFIX[prefix] || /ticket|tkt|e-tkt|etkt/.test(context)) {
      if (!ticketNumbers.includes(formatted)) ticketNumbers.push(formatted);
    }
  }

  // Also grab alphanumeric portal ticket references like "A2030F6540" or Riya "RW24HL59991-1" in traveler rows
  const alphaTicketRegex = /\b([A-Z]\d[A-Z0-9]{7,9}(?:-\d{1,2})?|[A-Z0-9]{6}[A-Z]\d{2,3}(?:-\d{1,2})?|[A-Z0-9]{9,12}(?:-\d{1,2})?)\b/g;
  const portalTktCandidates: string[] = [];
  for (const line of lines) {
    if (/(mr\.?|mrs\.?|ms\.?|miss|mstr|dr\.?|adult|child)/i.test(line)) {
      alphaTicketRegex.lastIndex = 0;
      let am: RegExpExecArray | null;
      while ((am = alphaTicketRegex.exec(line)) !== null) {
        const cand = am[1].toUpperCase();
        // Exclude pure numbers (phones), emails, words
        if (/\d/.test(cand) && /[A-Z]/.test(cand) && cand.length >= 8 && cand.length <= 15) {
          if (!portalTktCandidates.includes(cand)) portalTktCandidates.push(cand);
        }
      }
    }
  }

  // Extract passport numbers
  const passports: string[] = [];
  const ppRegex = /(?:passport(?:\s*no|\s*number)?|pp\s*no)\s*[:#\-|]?\s*([A-Z]{1,2}\d{6,8})\b/gi;
  let pm: RegExpExecArray | null;
  while ((pm = ppRegex.exec(text)) !== null) {
    const pp = pm[1].toUpperCase();
    if (!passports.includes(pp)) passports.push(pp);
  }

  const pushPassenger = (title: string, rawName: string, lineContext: string, nextLine = '', titleLed = false) => {
    let cleaned = rawName
      .replace(/\s+/g, ' ')
      .replace(/\((?:ADT|CHD|INF|Adult|Child|Infant)\)/gi, '')
      .replace(/\b(ADULT|ADT|CHILD|CHD|INFANT|INF|MALE|FEMALE|CONFIRMED|TICKETED|TICKET|ETICKET|SEAT|MEAL|BAGGAGE|PASSPORT|PNR|CHECK|CABIN|STATUS|ECONOMY|BUSINESS|KG|KGS|NO|REF|DOB|AGE|TYPE|CNF|NIL|CONTACT|ADD\s*ONS|CARRY[\s-]?ON)\b.*$/i, '')
      .replace(/\b[A-Z0-9]{8,12}(?:-\d{1,2})?\b/g, (tok) => (/\d/.test(tok) ? '' : tok)) // strip alphanumeric tkt code
      .replace(/[|,.:]+$/g, '')
      .trim()
      .toUpperCase();

    // Handle multi-line wrapped names (e.g. "Mr ABISHEK | 7 kg Cabin..." followed by "GOWTHAMAN | Check-in...")
    if (cleaned.split(/\s+/).length <= 2 && nextLine) {
      const nextFirstCell = nextLine.split('|')[0].trim();
      if (
        /^[A-Z][A-Z\s'\-]{2,24}$/.test(nextFirstCell) &&
        !/(FLIGHT|PNR|SEAT|MEAL|BAGGAGE|CHECK|CABIN|STATUS|SELECTED|FARE|DOB|CONTACT|TRZ|DXB|SHJ|AUH|MAA|CMB|HYD|OPERATED|BOARDING|TERMINAL|ADDRESS|EMAIL|PHONE|ECONOMY|BUSINESS|FIRST|CLASS|EMIRATES|QATAR|ETIHAD|SAUDIA|OMAN|ARABIA|INDIGO|TICKET|RECEIPT|INVOICE|CONFIRMED|ISSUED|PASSENGER|TRAVELLER|TRAVELER|NAME|NUMBER|ALLOWANCE|TOTAL|AMOUNT|BOOKING|REFERENCE|DEPART|ARRIV|DATE|TIME|FROM|CITY|SUMMARY|DETAIL|INFO|REMARK|MILES|POINTS|SKYWARD|MEMBER|LUGGAG|HOLD|FREE|STOP|DURAT|GATE|ZONE|LOUNGE|TAX|FEE|PRICE|PAID|COST|BALANCE|VOUCH|CARD|VISA|CASH|BANK|HAND|CARRY|ADULT|CHILD|INFANT|MALE|FEMALE|GENDER|NATIONAL|COUNTRY|BIRTH|EXPIR|VALID|OFFICE|AGENT|AGENCY|TRAVEL|AIRWAY|AIRLIN|SPICE|AKASA|VISTARA|SRILANK|EXPRESS)/i.test(
          nextFirstCell
        )
      ) {
        cleaned = `${cleaned} ${nextFirstCell}`.trim();
      }
    }

    // Handle "SURNAME/FIRSTNAME" (Emirates/Qatar/Etihad/GDS) -> "FIRSTNAME SURNAME"
    // Keep natural order for salutation-led Indian/Riya names like "Mrs. Nikgath Nisha / Mohamed Fahadh"
    if (cleaned.includes('/')) {
      const parts = cleaned.split('/').map((s) => s.trim()).filter(Boolean);
      if (parts.length === 2 && !titleLed && !/^(MR|MRS|MS|MISS|MSTR|DR)$/i.test(parts[0])) {
        cleaned = `${parts[1]} ${parts[0]}`.trim();
      } else {
        cleaned = parts.join(' ');
      }
    }

    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 3 || cleaned.length > 56) return;
    if (/(AIR\s*TRAVELS|CARGO\s*SERVICES|SUNGARDEN|MADUKKUR|THANJAVUR|IMPORTANT|TERMS|CONDITIONS|ADDRESS|EMAIL|BOOKING|FLIGHT|REFUND|POLICY|AIRPORT|PASSENGER\s*ID|DEAR\s|E[\s-]*TICKET|RECEIPT|SKYWARDS|LOYALTY|CHECK[\s-]?IN|BOARDING\s*PASS|FREQUENT\s*FLYER|TICKET\s*NUMBER|MEMBERSHIP)/.test(cleaned)) {
      return;
    }

    const normKey = cleaned.replace(/\s+/g, ' ');
    if (seenNames.has(normKey)) return;
    seenNames.add(normKey);

    const lowerCtx = lineContext.toLowerCase();
    let type: PassengerType = 'Adult';
    if (title === 'MSTR' || /\b(child|chd)\b/.test(lowerCtx)) type = 'Child';
    if (/\b(infant|inf)\b/.test(lowerCtx)) type = 'Infant';

    const inlineTkt = lineContext.match(/\b(\d{3}[-\s]?\d{10})\b/);
    const inlinePortalTkt = lineContext.match(/\b([A-Z]\d[A-Z0-9]{7,9}-\d{1,2}|[A-Z0-9]{9,12}-\d{1,2})\b/i);
    const tktFormatted = inlineTkt
      ? inlineTkt[1].replace(/[\s\-]/g, '').replace(/^(\d{3})(\d{10})$/, '$1-$2')
      : inlinePortalTkt && /\d/.test(inlinePortalTkt[1]) && /[A-Z]/i.test(inlinePortalTkt[1])
      ? inlinePortalTkt[1].toUpperCase()
      : '';

    const inlinePp = lineContext.match(/\b([A-Z]{1,2}\d{7,8})\b/);
    const inlineSeat = lineContext.match(/\b(?:seat\s*[:\-]?\s*)(\d{1,2}[A-K])\b/i);
    const inlineMeal = lineContext.match(/\b(VGML|AVML|HNML|MOML|NVML|BBML|CHML|KSML|GFML|SPML|SFML|BLML)\b/i);

    passengers.push({
      id: uid('pax'),
      title: title.toUpperCase().replace('MASTER', 'MSTR').replace(/\./g, ''),
      fullName: normKey,
      type,
      ticketNumber: tktFormatted,
      passportNumber: inlinePp ? inlinePp[1].toUpperCase() : '',
      passportExpiry: '',
      nationality: '',
      frequentFlyer: '',
      defaultSeat: inlineSeat ? inlineSeat[1].toUpperCase() : '',
      defaultMeal: inlineMeal ? inlineMeal[1].toUpperCase() : '',
      segmentOverrides: {},
    });
  };

  const findLineAtOffset = (offset: number): string => {
    const start = text.lastIndexOf('\n', offset) + 1;
    const end = text.indexOf('\n', offset);
    return text.slice(start, end === -1 ? text.length : end);
  };

  // Pattern A: GDS / Emirates / Qatar / Etihad / SriLankan where title is AFTER the name:
  //   e.g. "Passenger: Subramanian Prakash Mr (ADT)", "Name: KHAN/MOHAMMED MR", "ALI AHMED MR (ADT)", "AL-MANSOOR/AHMED MR"
  const trailingTitleWithLabelRe = /(?:passenger(?:\s*name)?|pax(?:\s*name)?|travell?er(?:\s*name)?|guest(?:\s*name)?|full\s*name|name)\s*[:\-|]\s*(?:\d{1,2}[.)]\s+)?([A-Za-z][A-Za-z\s/'\-]{2,46}?)\s+(MR|MRS|MS|MISS|MSTR|DR)\.?(?:\s*\((ADT|CHD|INF|ADULT|CHILD|INFANT)\)|\s|$|\|)/gi;
  let trm: RegExpExecArray | null;
  while ((trm = trailingTitleWithLabelRe.exec(text)) !== null) {
    pushPassenger(trm[2], trm[1], findLineAtOffset(trm.index));
  }

  // Pattern A2: Bare GDS slash-name + trailing title on its own line/cell (NO "Passenger:" prefix required!)
  //   Supports multi-word surnames like "AL MANSOOR/FATIMA MRS (ADT)", "SYED MOHAMMED/ARIF MR", "KHAN/MOHAMMED MR"
  const bareSlashGdsRe = /(?:^|[|])\s*(?:\d{1,2}[.)]\s+)?([A-Z][A-Za-z'\-]*(?:\s+[A-Z][A-Za-z'\-]+){0,2}\s*\/\s*[A-Z][A-Za-z\s'\-]{1,32}?)\s+(MR|MRS|MS|MISS|MSTR|DR)\.?(?:\s*\((?:ADT|CHD|INF|ADULT|CHILD|INFANT)\)|\s|$|\|)/gm;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /(http|www\.|email|@|address|road|street|policy|terms)/i.test(line)) continue;
    bareSlashGdsRe.lastIndex = 0;
    let gm2: RegExpExecArray | null;
    while ((gm2 = bareSlashGdsRe.exec(line)) !== null) {
      pushPassenger(gm2[2], gm2[1], line);
    }
  }

  // Pattern A3: Bare name + trailing title without slash (e.g. "MOHAMMED KHAN MR" or "SUBRAMANIAN PRAKASH MR (ADT)")
  const bareTrailingTitleRe = /(?:^|[|])\s*(?:\d{1,2}[.)]\s+)?([A-Z][A-Za-z'\-]+(?:\s+[A-Z][A-Za-z'\-]+){1,4})\s+(MR|MRS|MS|MISS|MSTR|DR)\.?(?:\s*\((?:ADT|CHD|INF|ADULT|CHILD|INFANT)\)|\s+(?:ADULT|CHILD|INFANT)\b|\s*$|\s*\|)/gm;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /(http|www\.|email|@|address|road|street|salai|terms|policy|airline|emirates|qatar|etihad|flight|pnr|booking)/i.test(line)) continue;
    bareTrailingTitleRe.lastIndex = 0;
    let bt: RegExpExecArray | null;
    while ((bt = bareTrailingTitleRe.exec(line)) !== null) {
      pushPassenger(bt[2], bt[1], line);
    }
  }

  // Pattern A4: Bare GDS slash name WITHOUT title when row also carries a 13-digit e-ticket or ADT/CHD/INF marker
  //   e.g. "SHAIK/ABDUL RAHMAN  |  176-5551234567" or "AL MANSOOR/FATIMA (ADT)"
  const bareSlashNoTitleRe = /(?:^|[|])\s*(?:\d{1,2}[.)]\s+)?([A-Z][A-Z'\-]*(?:\s+[A-Z][A-Z'\-]+){0,2}\s*\/\s*[A-Z][A-Z\s'\-]{1,32}?)(?=\s*\((?:ADT|CHD|INF)\)|\s+\d{3}[-\s]?\d{10}|\s*\||\s*$)/gm;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /(http|www\.|email|@|address|road|street|policy|terms|economy|business|first\s*class|baggage|check[\s-]?in|carry[\s-]?on)/i.test(line)) continue;
    if (!/(\b\d{3}[-\s]?\d{10}\b|\b(?:ADT|CHD|INF|ADULT|CHILD|INFANT)\b)/i.test(line)) continue;
    bareSlashNoTitleRe.lastIndex = 0;
    let sn: RegExpExecArray | null;
    while ((sn = bareSlashNoTitleRe.exec(line)) !== null) {
      const candidate = sn[1].trim();
      if (/\b(?:MR|MRS|MS|MISS|MSTR|MASTER|DR)\.?$/i.test(candidate) || /^(?:MR|MRS|MS|MISS|MSTR|MASTER|DR)\.?\b/i.test(candidate)) {
        continue;
      }
      if (candidate.split('/').length === 2 && !/\b(?:DATE|TIME|FROM|TO|PNR|REF|FLIGHT|TICKET|STATUS|CLASS|FARE|TAX|FEE|BAG|KG|HRS|MIN|DEP|ARR|N\/A|OR|AND|ON|IN|BY|AT)\b/.test(candidate)) {
        pushPassenger('', candidate, line);
      }
    }
  }

  // Pattern B: Glued IndiGo PDF style: "MRDINESHRAJENDRAN Adult | 6369012360" or "MSRamani Eathirajulu Naidu Adult"
  const gluedRe = /\b(MR|MRS|MS|MISS|MSTR)([A-Z][A-Za-z'\-]{2,32}(?:\s+[A-Za-z'\-]{1,24}){0,4})\s+(?:ADULT|CHILD|INFANT)\b/g;
  let gm: RegExpExecArray | null;
  while ((gm = gluedRe.exec(text)) !== null) {
    pushPassenger(gm[1].toUpperCase(), gm[2].toUpperCase(), findLineAtOffset(gm.index));
  }

  // Pattern C: Standard salutation-led names ("Mr. ABDUL HAMEED", "Passenger:Mr Mohammed Khan", "MR/AHMED ALI")
  const titleNameRegex = /(?:^|[\s|,.;:\d/(])(MR|MRS|MS|MISS|MSTR|MASTER|DR)(?:(?:\.\s*)|\s+)([A-Z][A-Za-z'\-]{1,24}(?:[\s/]+[A-Z][A-Za-z'\-]{0,24}){0,5})/gi;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (/(address|road|street|email|www\.|http|copyright|terms|support|helpline|signature|authorized|dr\.?\s*rk\s*salai)/i.test(line)) {
      continue;
    }

    titleNameRegex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = titleNameRegex.exec(line)) !== null) {
      if (m[1].toUpperCase() === 'DR' && /salai|road|street|avenue/i.test(m[2])) continue;
      if (/^\s*\((ADT|CHD|INF)\)/i.test(m[2])) continue;
      pushPassenger(m[1], m[2], line, lines[i + 1] || '', true);
    }
  }

  // Pattern D: Labelled / multi-column passenger table header (Emirates, Qatar, Etihad, Saudia, portals)
  //   Handles both standalone ("Passenger name") and multi-column ("Passenger name | Ticket number | Booking reference")
  if (passengers.length === 0) {
    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const isSingleHeader = /^(?:passenger\s*(?:name|\(s\)|details)?|pax\s*(?:name|\(s\))|travell?er\s*(?:name|\(s\)|information|details)?|guest\s*(?:name|\(s\))|name\s*of\s*passenger)\s*[:\-]?$/i.test(line);
      let paxColIdx = 0;
      let isMultiHeader = false;
      if (!isSingleHeader && line.includes('|')) {
        const hCols = line.split('|').map((s) => s.trim());
        const foundIdx = hCols.findIndex((c) => /^(?:passenger\s*(?:name|\(s\))?|pax(?:\s*name)?|travell?er\s*(?:name|\(s\))?|guest\s*(?:name)?|name\s*of\s*passenger)$/i.test(c));
        if (foundIdx >= 0) {
          paxColIdx = foundIdx;
          isMultiHeader = true;
        }
      }

      if (isSingleHeader || isMultiHeader) {
        for (let k = i + 1; k <= Math.min(lines.length - 1, i + 8); k++) {
          const candLine = lines[k].trim();
          if (!candLine) continue;
          if (/^(?:ticket\s*(?:number|no)|e-?ticket|seat|meal|baggage|flight\s*(?:details|itinerary|info)|booking\s*(?:ref|details|date)|pnr|class|status|fare|passport|dob|date\s*of|skywards|frequently|from\s*\||to\s*\||departure|arrival|itinerary|important|terms|payment|price|total)/i.test(candLine)) {
            break;
          }
          const cols = candLine.split('|').map((s) => s.trim());
          const rawCell = (isMultiHeader ? cols[paxColIdx] || '' : cols[0] || '').replace(/^\d{1,2}[.)]\s+/, '').trim();
          if (!rawCell) continue;
          const titleLead = rawCell.match(/^(MR|MRS|MS|MISS|MSTR|MASTER|DR)\.?\s+(.+)$/i);
          const titleTrail = rawCell.match(/^(.+?)\s+(MR|MRS|MS|MISS|MSTR|MASTER|DR)\.?$/i);
          if (titleLead) {
            pushPassenger(titleLead[1], titleLead[2], candLine);
          } else if (titleTrail) {
            pushPassenger(titleTrail[2], titleTrail[1], candLine);
          } else if (/^[A-Za-z][A-Za-z\s/'\-]{3,42}$/.test(rawCell) && !/\b(name|adult|child|infant|status|ticket|seat|meal|baggage|emirates|qatar|etihad|saudia|oman|arabia|indigo|confirmed|economy|business|first|date|issued|reference|booking|number)\b/i.test(rawCell)) {
            pushPassenger('', rawCell, candLine);
          } else if (isMultiHeader && k > i + 1) {
            break;
          }
        }
        if (passengers.length > 0) break;
      }
    }
  }

  // Dedupe partial wrapped duplicates (prefix OR word-subset with same title) while preserving document order
  const droppedNames = new Set<string>();
  const sortedByLen = [...passengers].sort((a, b) => b.fullName.length - a.fullName.length);
  const keptByLen: Passenger[] = [];
  for (const cand of sortedByLen) {
    const candWords = cand.fullName.split(/\s+/).filter(Boolean);
    const isSubDup = keptByLen.some((kept) => {
      if (kept.title !== cand.title) return false;
      if (kept.fullName.startsWith(cand.fullName + ' ')) return true;
      const keptWords = new Set(kept.fullName.split(/\s+/).filter(Boolean));
      return candWords.length >= 2 && candWords.length < keptWords.size && candWords.every((w) => keptWords.has(w));
    });
    if (isSubDup) {
      droppedNames.add(`${cand.title}|${cand.fullName}`);
    } else {
      keptByLen.push(cand);
    }
  }
  const dedupedPassengers = passengers.filter((p) => !droppedNames.has(`${p.title}|${p.fullName}`));
  passengers.length = 0;
  passengers.push(...dedupedPassengers);

  // Assign e-ticket numbers (prefer 13-digit IATA, fall back to portal alphanumeric ticket code)
  const combinedTickets = [...ticketNumbers, ...portalTktCandidates];
  let tIdx = 0;
  let pIdx = 0;
  for (const pax of passengers) {
    if (!pax.ticketNumber && combinedTickets[tIdx]) {
      while (tIdx < combinedTickets.length && passengers.some((x) => x.ticketNumber === combinedTickets[tIdx])) {
        tIdx++;
      }
      if (combinedTickets[tIdx]) pax.ticketNumber = combinedTickets[tIdx++];
    }
    if (!pax.passportNumber && passports[pIdx]) {
      while (pIdx < passports.length && passengers.some((x) => x.passportNumber === passports[pIdx])) {
        pIdx++;
      }
      if (passports[pIdx]) pax.passportNumber = passports[pIdx++];
    }
  }

  // Fallback: inline "Passenger Name:" line if nothing matched
  if (passengers.length === 0) {
    const labelMatch = text.match(/(?:passenger\s*name|pax\s*name|travell?er\s*name|guest\s*name|booking\s*for|name\s*of\s*passenger)\s*[:\-|]\s*([A-Z][A-Za-z\s/'\-]{2,46})/i);
    if (labelMatch) {
      const firstVal = labelMatch[1].split('\n')[0].split('|')[0].trim();
      pushPassenger('', firstVal, labelMatch[0]);
    }
  }

  return passengers;
}

function isValidAirportCode(code: string): boolean {
  const up = code.toUpperCase();
  return up.length === 3 && !STOP_3_LETTER.has(up) && Boolean(AIRPORTS[up]);
}

function findCityCodesInOrder(text: string): string[] {
  const lower = text.toLowerCase();
  const hits: { pos: number; code: string }[] = [];

  for (const entry of CITY_CODE_ALIASES) {
    for (const pat of entry.patterns) {
      const idx = lower.indexOf(pat);
      if (idx >= 0) {
        hits.push({ pos: idx, code: entry.code });
        break;
      }
    }
  }

  hits.sort((a, b) => a.pos - b.pos);
  const result: string[] = [];
  for (const h of hits) {
    if (result[result.length - 1] !== h.code) {
      result.push(h.code);
    }
  }
  return result;
}

function extractSectorFromChunk(chunk: string): { origin: string; destination: string } | null {
  // Pattern 1: Explicit arrow / dash between two valid airport codes e.g. "MAA -> DXB", "SHJ-HYD", "TRZ - DXB"
  const arrowRe = /\b([A-Z]{3})\s*(?:→|->|=>|–|—|-|to)\s*([A-Z]{3})\b/gi;
  let m: RegExpExecArray | null;
  while ((m = arrowRe.exec(chunk)) !== null) {
    const a = m[1].toUpperCase();
    const b = m[2].toUpperCase();
    if (a !== b && isValidAirportCode(a) && isValidAirportCode(b)) {
      return { origin: a, destination: b };
    }
  }

  // Pattern 2: Bracketed/parenthesized codes: "Tiruchirappali (TRZ) to Abu Dhabi (AUH)" or "Dubai [DXB]"
  const bracketCodes = [...chunk.matchAll(/[\[(]([A-Z]{3})[\])]/g)]
    .map((x) => x[1].toUpperCase())
    .filter((c) => isValidAirportCode(c));
  const uniqueBracket: string[] = [];
  for (const c of bracketCodes) {
    if (!uniqueBracket.includes(c)) uniqueBracket.push(c);
  }
  if (uniqueBracket.length >= 2) {
    return { origin: uniqueBracket[0], destination: uniqueBracket[1] };
  }

  // Pattern 3: First two distinct known IATA codes appearing in the chunk
  const tokens = chunk.match(/\b[A-Z]{3}\b/g) || [];
  const validCodes: string[] = [];
  for (const tok of tokens) {
    const up = tok.toUpperCase();
    if (isValidAirportCode(up) && !validCodes.includes(up)) {
      validCodes.push(up);
      if (validCodes.length === 2) break;
    }
  }
  if (validCodes.length === 2) {
    return { origin: validCodes[0], destination: validCodes[1] };
  }

  // Pattern 4: Full city names (SriLankan UL226 "DUBAI DUBAI INTL | COLOMBO BANDARANAIKE INTL", TBO "Tiruchirapally, India | Dubai, UAE")
  const cityCodes = findCityCodesInOrder(chunk);
  if (cityCodes.length >= 2) {
    return { origin: cityCodes[0], destination: cityCodes[1] };
  }

  return null;
}

function parseMinutes(timeStr: string): number | null {
  const m = timeStr.match(/\b(\d{1,2}):(\d{2})\s*(AM|PM)?\b/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const mer = m[3]?.toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function calculateLayover(prev: FlightSegment, curr: FlightSegment): string {
  if (!prev.arrivalTime || !curr.departureTime) return '';
  if (prev.destinationCode && curr.originCode && prev.destinationCode !== curr.originCode) return '';

  const arrMin = parseMinutes(prev.arrivalTime);
  const depMin = parseMinutes(curr.departureTime);
  if (arrMin === null || depMin === null) return '';

  let dayDiff = 0;
  if (prev.arrivalDate && curr.departureDate) {
    const d1 = Date.parse(prev.arrivalDate);
    const d2 = Date.parse(curr.departureDate);
    if (!Number.isNaN(d1) && !Number.isNaN(d2)) {
      dayDiff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    }
  }

  const diff = dayDiff * 1440 + (depMin - arrMin);
  if (diff <= 0 || diff > 24 * 60 * 2) return '';
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${hrs}h ${mins}m transit in ${curr.originCity || curr.originCode}`;
}

function extractDuration(chunk: string): string {
  // Format: "04h:10m", "4h 15m", "4hrs 30min", "3 Hour 35 min", "2hrs 0min"
  // Iterate ALL matches so "closes: 03:40 hrs" (invalid 40h) does not block "Travel time 3 Hour 35 min"
  const durRe = /\b(\d{1,2})\s*(?:h|hr|hrs|hour|hours)[\s:]*(\d{1,2})?\s*(?:m|min|mins|minute|minutes)?\b/gi;
  for (const m of chunk.matchAll(durRe)) {
    const h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const before = chunk.slice(Math.max(0, (m.index ?? 0) - 24), m.index ?? 0);
    // Avoid matching "03:40 hrs" bag-drop times or "2026 hrs" (do NOT skip "Duration : 4hrs")
    if (/closes\s*:\s*\d{1,2}:\s*$/i.test(before) || /\d{1,2}:\s*$/.test(before)) continue;
    if (h >= 0 && h <= 24 && min >= 0 && min < 60 && (h > 0 || min > 0)) {
      return `${h}h${min > 0 ? ` ${min}m` : ''}`;
    }
  }
  // Format: "Duration: 04:20" or "Non-Stop, 04:10"
  const colonMatch = chunk.match(/(?:duration|non[\s-]?stop)\s*[,:]?\s*(\d{1,2}):(\d{2})\b/i);
  if (colonMatch) {
    return `${Number(colonMatch[1])}h ${Number(colonMatch[2])}m`;
  }
  return '';
}

function extractTerminals(chunk: string): { origTerm: string; destTerm: string } {
  const matches = [
    ...chunk.matchAll(/(?:terminal|term\.?)\s*[:\-]?\s*([A-Z0-9]{1,2})\b|\bT([1-5A])\b/gi),
  ];
  const valid: string[] = [];
  for (const m of matches) {
    const raw = (m[1] || m[2] || '').toUpperCase().replace(/^T/, '');
    if (!raw || raw === 'S' || raw === 'O') continue;
    // Ensure not matching "Terminal - ." or "Terminal ."
    if (/^[1-5A-E]$/.test(raw) || /^\d{1,2}$/.test(raw)) {
      valid.push(`T${raw}`);
    }
  }
  return { origTerm: valid[0] || '', destTerm: valid[1] || '' };
}

function extractSeatMapFromText(text: string): Record<string, string> {
  const seatMap: Record<string, string> = {};
  const lines = text.split('\n');
  for (const line of lines) {
    const sectorMatch = line.match(/\b([A-Z]{3})\s*[-→>]\s*([A-Z]{3})\b/);
    const seatMatch = line.match(/\b(\d{1,2}[A-K])(?:\s*\((?:Aisle|Window|Middle)\))?\b/i);
    if (sectorMatch && seatMatch && isValidAirportCode(sectorMatch[1]) && isValidAirportCode(sectorMatch[2])) {
      seatMap[`${sectorMatch[1]}-${sectorMatch[2]}`] = seatMatch[1].toUpperCase();
    }
  }
  return seatMap;
}

function parseFlightSegments(text: string): FlightSegment[] {
  const validAirlineCodes = new Set(Object.keys(AIRLINE_BY_CODE));
  const allLines = text.split('\n');
  // Cut off before Terms & Conditions / Terminal Information / Conditions of Carriage pages
  const lines: string[] = [];
  for (const ln of allLines) {
    if (/^\s*(?:terms\s*&\s*conditions|terminal\s+information|domestic\s+terminal\s+information|flight\s+delay\s+or\s+cancellation|rules\s+and\s+regulations|at\s+the\s+airport|d\s*i\s*s\s*c\s*l\s*a\s*i\s*m\s*e\s*r)\s*$/i.test(ln)) {
      if (lines.length > 6) break;
    }
    lines.push(ln);
  }

  const rawMatches: { lineIndex: number; code: string; number: string }[] = [];
  const seenNumbers = new Set<string>();
  const seenKeys = new Set<string>();

  const flightCodeRe = /\b(6E|AI|IX|UL|QR|EK|G9|SV|WY|EY|FZ|SG|QP|UK|KU|GF|J9|OV|XY|AK|FD|MH|SQ|TR|TG|OD|BA|LH|TK|CX|9I|3L|E5|BS|BG|PK)[\s\-]?(\d{2,4})\b/g;

  const sortedAirlinesForMatch = [...AIRLINES].sort(
    (a, b) => Math.max(...b.aliases.map((x) => x.length)) - Math.max(...a.aliases.map((x) => x.length))
  );

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/(gst|invoice|pin\s*code|zip|phone|mobile|fax|tel|pan\b|hsn|sac|call\s*centre|status.*st\[|for\s+example|seat\s*reservations)/i.test(line)) {
      continue;
    }
    // Stop scanning once we enter Seat Reservations summary (Riya/Etihad repeats flight numbers there)
    if (/^\s*seat\s*reservations\s*$/i.test(line) && rawMatches.length > 0) {
      break;
    }

    flightCodeRe.lastIndex = 0;
    let m: RegExpExecArray | null;
    let matchedOnLine = false;
    while ((m = flightCodeRe.exec(line)) !== null) {
      const code = m[1].toUpperCase();
      const num = m[2];
      if (!validAirlineCodes.has(code)) continue;
      if (num === '2024' || num === '2025' || num === '2026' || num === '2027' || num === '2028') continue;

      const key = `${code}${num}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      seenNumbers.add(num);
      rawMatches.push({ lineIndex: i, code, number: num });
      matchedOnLine = true;
    }

    // Fallback for split airline name + bare flight number (e.g. TBO: "Air India Express | ..." then next line "619 | Terminal-1")
    if (!matchedOnLine && rawMatches.length === 0) {
      const lineLower = line.toLowerCase();
      for (const airline of sortedAirlinesForMatch) {
        const hit = airline.aliases.some((al) => {
          const esc = al.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(`\\b${esc}\\b`, 'i').test(lineLower);
        });
        if (hit) {
          const nextLine = (lines[i + 1] || '').trim();
          const bareNum = nextLine.match(/^(\d{3,4})\b/);
          if (bareNum && bareNum[1] !== '2026' && bareNum[1] !== '2027' && !seenNumbers.has(bareNum[1])) {
            const key = `${airline.code}${bareNum[1]}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              seenNumbers.add(bareNum[1]);
              rawMatches.push({ lineIndex: i, code: airline.code, number: bareNum[1] });
            }
          }
          break; // STOP at first longest airline match!
        }
      }
    }
  }

  // Pull Riya/Etihad style baggage from full text (including Seat Reservations "Bag | 25KG")
  const globalBaggage = extractBaggageFromText(text);
  if (!globalBaggage.checkIn) {
    const riyaBagMatch = text.match(/\b(?:CNF|CONFIRMED)\s*\|\s*(\d{2})\s*KGS?\b/i);
    if (riyaBagMatch) globalBaggage.checkIn = `${riyaBagMatch[1]} KG`;
  }
  const seatMap = extractSeatMapFromText(text);
  const segments: FlightSegment[] = [];

  for (let idx = 0; idx < rawMatches.length; idx++) {
    const match = rawMatches[idx];
    // Strict non-overlapping boundaries: never steal lines from adjacent flight segments
    const hardPrevBoundary = idx === 0 ? 0 : rawMatches[idx - 1].lineIndex + 1;
    let startLine = idx === 0 ? Math.max(0, match.lineIndex - 5) : Math.max(hardPrevBoundary, match.lineIndex - 3);
    // Tighten startLine to right after any "layover" or "Onward -" header of a previous segment
    if (idx > 0) {
      for (let k = match.lineIndex; k >= hardPrevBoundary; k--) {
        if (/layover|change\s+of\s+aircraft/i.test(lines[k])) {
          startLine = k + 1;
          break;
        }
        if (/^(?:onward|return|inbound|outbound)\s*[-–]/i.test(lines[k].trim())) {
          startLine = k;
          break;
        }
        // SriLankan receipt: flight number AND departure/arrival HH:MM time sit on the exact same row
        if (
          k === match.lineIndex &&
          /\d{1,2}:\d{2}/.test(lines[k]) &&
          /^.{12,}\b(?:UL|EK|QR|EY|SV|WY|G9|6E|AI|IX)[\s\-]?\d{2,4}\b/i.test(lines[k])
        ) {
          startLine = k;
          break;
        }
      }
    }

    const hardNextBoundary = idx + 1 < rawMatches.length ? rawMatches[idx + 1].lineIndex : Math.min(lines.length, match.lineIndex + 8);
    let endLine = Math.min(hardNextBoundary, match.lineIndex + 8);
    for (let k = match.lineIndex + 1; k < endLine; k++) {
      if (/layover|change\s+of\s+aircraft|^(?:onward|return|inbound|outbound)\s*[-–]|^(?:departing|returning)$|^seat\s*reservations$|^passenger\s*details$|^traveler\(s\)/i.test(lines[k].trim())) {
        endLine = k;
        break;
      }
    }

    // For Riya/Etihad style where "Onward - ..." or "Return - ..." sits 2-3 lines above Flight No
    if (idx > 0 && /^(?:onward|return|inbound|outbound)\s*[-–]/i.test(lines[Math.max(0, startLine - 1)] || '')) {
      startLine = Math.max(hardPrevBoundary, startLine - 1);
    }

    const chunkLines = lines.slice(startLine, Math.max(startLine + 1, endLine));
    const chunk = chunkLines.join('\n');

    const airline = lookupAirline(match.code);
    const sector = extractSectorFromChunk(chunk);

    const originInfo = sector ? lookupAirport(sector.origin) : undefined;
    const destInfo = sector ? lookupAirport(sector.destination) : undefined;

    // Extract dates inside chunk (EXCLUDE generated/booked/issued/DOB lines & "Dec 26, 03:20" time-as-year!)
    const dateRegex = /\b(?:\d{1,2}[,\s\-/.]*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]*\d{2,4}(?!:\d{2})|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]+\d{1,2}(?:[\s\-/.,]+\d{2,4}(?!:\d{2}))?|20\d{2}[\-/]\d{1,2}[\-/]\d{1,2}|\d{1,2}[\-/]\d{1,2}[\-/]\d{2,4})\b/gi;
    const foundDates: string[] = [];
    const docYearMatch = text.match(/\b(202[5-9]|203\d)\b/);
    for (const cl of chunkLines) {
      if (/(generated\s*on|booked\s*on|date\s*of\s*booking|booking\s*time|booking\s*date|issued?\s*date|ticket\s*issue|dob\b|date\s*of\s*birth|nvb|nva)/i.test(cl)) {
        continue;
      }
      dateRegex.lastIndex = 0;
      let dm: RegExpExecArray | null;
      while ((dm = dateRegex.exec(cl)) !== null) {
        let norm = normalizeDateToDDMMMYYYY(dm[0]);
        if (!norm && docYearMatch) {
          // Handle yearless "Dec 26" or "Jan 24" alongside full date on header row
          const baseYear = foundDates[0] ? foundDates[0].slice(-4) : docYearMatch[1];
          const md = dm[0].match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/.,]+(\d{1,2})$/i);
          if (md) {
            norm = normalizeDateToDDMMMYYYY(`${md[2]} ${md[1]} ${baseYear}`);
          }
        }
        if (norm && !foundDates.includes(norm)) foundDates.push(norm);
      }
    }

    // Borrow year when chunk has "Jan 7, 09:55" without a year
    let fallbackMonthDay = '';
    if (foundDates.length === 0) {
      const mdMatch = chunk.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/i);
      const docYearMatch = text.match(/\b(202[5-9]|203\d)\b/);
      if (mdMatch && docYearMatch) {
        fallbackMonthDay = normalizeDateToDDMMMYYYY(`${mdMatch[2]} ${mdMatch[1]} ${docYearMatch[1]}`);
      }
    }

    // Extract times (skip bag-drop, booking time, generated time, duration hh:mm)
    const timeCandidates: string[] = [];
    for (const cl of chunkLines) {
      if (/(bag\s*drop\s*closes|date\s*of\s*booking|booking\s*time|generated\s*on|booked\s*on|boarding\s*time)/i.test(cl)) continue;
      const cleanedCl = cl
        .replace(/(?:duration|non[\s-]?stop)[\s:,]*\d{1,2}:\d{2}/gi, '')
        .replace(/\b\d{1,2}:\d{2}:\d{2}\b/g, '');
      const tms = [...cleanedCl.matchAll(/\b([0-2]?\d:[0-5]\d(?:\s*(?:AM|PM))?)\b/gi)];
      for (const tm of tms) {
        timeCandidates.push(tm[1].replace(/\s+/g, ' ').toUpperCase());
      }
    }

    const { origTerm, destTerm } = extractTerminals(chunk);
    // Extract duration excluding layover lines
    const durChunk = chunkLines.filter((cl) => !/layover/i.test(cl)).join('\n');
    const duration = extractDuration(durChunk);

    // Segment baggage (fall back to global ticket baggage when missing on this segment card)
    let segBag = extractBaggageFromText(chunk);
    if (!segBag.checkIn && globalBaggage.checkIn) segBag.checkIn = globalBaggage.checkIn;
    if (!segBag.cabin && globalBaggage.cabin) segBag.cabin = globalBaggage.cabin;

    const cabinMatch = chunk.match(/\b(First\s*Class|Business\s*Class|Business|Premium\s*Economy|Economy|Promo\s*Economy|Saver)\b/i);
    const seatKey = sector ? `${sector.origin}-${sector.destination}` : '';
    const seatMatch = chunk.match(/\bseat\s*[:\-]?\s*(\d{1,2}[A-K])\b/i);
    const detectedSeat = seatMap[seatKey] || (seatMatch ? seatMatch[1].toUpperCase() : '');

    const mealMatch = text.match(/\b(VGML|AVML|HNML|MOML|NVML|BBML|CHML|KSML|GFML|Local\s+Hits\s*\([^)]+\)(?:\s*\+\s*Beverage\s+of\s+choice)?|Meal\s+Included|Complimentary\s+Meal)\b/i);
    const aircraftMatch = chunk.match(/\b(A3[0-9]{2}(?:-\d{3}|neo)?|B7[0-9]{2}(?:-\d{3}|MAX)?|ATR\s*72|Boeing\s*7[0-9]{2}|Airbus\s*A3[0-9]{2}|BOEING)\b/i);
    const isBus = /operated\s*by\s*bus/i.test(chunk);

    segments.push({
      id: uid('seg'),
      airlineName: isBus ? `${airline?.name || match.code} (Bus / Coach)` : airline?.name || match.code,
      airlineCode: match.code,
      flightNumber: match.number,
      originCode: sector?.origin || '',
      originCity: originInfo?.city || '',
      originAirport: originInfo?.airport || '',
      originTerminal: origTerm,
      destinationCode: sector?.destination || '',
      destinationCity: destInfo?.city || '',
      destinationAirport: destInfo?.airport || '',
      destinationTerminal: destTerm,
      departureDate: foundDates[0] || fallbackMonthDay || '',
      departureTime: timeCandidates[0] || '',
      arrivalDate: foundDates[1] || foundDates[0] || fallbackMonthDay || '',
      arrivalTime: timeCandidates[1] || '',
      duration,
      cabinClass: cabinMatch ? cabinMatch[1] : '',
      aircraft: isBus ? 'Bus / Coach' : aircraftMatch ? aircraftMatch[1] : '',
      status: 'Confirmed',
      checkInBaggage: segBag.checkIn,
      cabinBaggage: segBag.cabin,
      seatNumber: detectedSeat,
      mealInfo: mealMatch ? mealMatch[1] : '',
      layoverDuration: '',
    });
  }

  // Fallback if no flight number matched
  if (segments.length === 0) {
    const sector = extractSectorFromChunk(text);
    const dateMatch = normalizeDateToDDMMMYYYY(text);
    const times = [...text.matchAll(/\b([0-2]?\d:[0-5]\d(?:\s*(?:AM|PM))?)\b/gi)].map((t) =>
      t[1].toUpperCase()
    );
    const detectedAirline = AIRLINES.find((a) =>
      a.aliases.some((al) => text.toLowerCase().includes(al))
    );

    if (sector || dateMatch || globalBaggage.checkIn || globalBaggage.cabin) {
      const originInfo = sector ? lookupAirport(sector.origin) : undefined;
      const destInfo = sector ? lookupAirport(sector.destination) : undefined;
      segments.push({
        id: uid('seg'),
        airlineName: detectedAirline?.name || '',
        airlineCode: detectedAirline?.code || '',
        flightNumber: '',
        originCode: sector?.origin || '',
        originCity: originInfo?.city || '',
        originAirport: originInfo?.airport || '',
        originTerminal: '',
        destinationCode: sector?.destination || '',
        destinationCity: destInfo?.city || '',
        destinationAirport: destInfo?.airport || '',
        destinationTerminal: '',
        departureDate: dateMatch || '',
        departureTime: times[0] || '',
        arrivalDate: dateMatch || '',
        arrivalTime: times[1] || '',
        duration: '',
        cabinClass: '',
        aircraft: '',
        status: '',
        checkInBaggage: globalBaggage.checkIn,
        cabinBaggage: globalBaggage.cabin,
        seatNumber: '',
        mealInfo: '',
        layoverDuration: '',
      });
    }
  }

  // Detect explicit layover lines (e.g. IndiGo "06 Hours 00 Mins layover at Hyderabad")
  const explicitLayover = text.match(/\b(\d{1,2})\s*hours?\s*(\d{1,2})\s*mins?\s*layover\s*(?:at\s*([A-Za-z\s]+))?/i);

  for (let i = 1; i < segments.length; i++) {
    segments[i].layoverDuration = calculateLayover(segments[i - 1], segments[i]);
    if (!segments[i].layoverDuration && explicitLayover) {
      const place = (explicitLayover[3] || segments[i].originCity || '').trim().split('\n')[0];
      segments[i].layoverDuration = `${Number(explicitLayover[1])}h ${Number(explicitLayover[2])}m transit in ${place}`;
    }
  }

  return segments;
}

function parseFare(text: string): FareBreakdown {
  let currency = 'INR';
  if (/\bAED\b/.test(text)) currency = 'AED';
  else if (/\bSAR\b/.test(text)) currency = 'SAR';
  else if (/\bQAR\b/.test(text)) currency = 'QAR';
  else if (/\bOMR\b/.test(text)) currency = 'OMR';
  else if (/\bUSD\b|\$\s?\d/.test(text)) currency = 'USD';
  else if (/\bKWD\b/.test(text)) currency = 'KWD';
  else if (/\bGBP\b|£\s?\d/.test(text)) currency = 'GBP';
  else if (/\bEUR\b|€\s?\d/.test(text)) currency = 'EUR';
  else if (/\bINR\b|₹|Rs\.?/i.test(text)) currency = 'INR';

  const extractAmt = (re: RegExp): string => {
    const m = text.match(re);
    if (!m) return '';
    const cleaned = m[1].replace(/[^\d.,]/g, '').replace(/^[,.\s]+|[,.\s]+$/g, '').trim();
    return /\d/.test(cleaned) ? cleaned : '';
  };

  const baseFare = extractAmt(/(?:total\s*airfare|airfare\s*charge|base\s*fare|air\s*fare|basic\s*fare)\s*[:\-|]*\s*(?:INR|AED|SAR|QAR|OMR|USD|GBP|EUR|KWD|Rs\.?|₹|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  const taxesAndFees = extractAmt(/(?:taxes?(?:\s*&\s*fees|\s*and\s*fees|\s*&\s*surcharges)?|yq\s*tax|airport\s*tax|fuel\s*(?:surcharge|charge)|surcharges?)\s*[:\-|]*\s*(?:INR|AED|SAR|QAR|OMR|USD|GBP|EUR|KWD|Rs\.?|₹|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  const serviceFee = extractAmt(/(?:service\s*fee|convenience\s*fee|agency\s*fee|handling\s*fee)\s*[:\-|]*\s*(?:INR|AED|SAR|QAR|OMR|USD|GBP|EUR|KWD|Rs\.?|₹|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  const discount = extractAmt(/(?:discount|promo|coupon)\s*[:\-|]*\s*-?\s*(?:INR|AED|SAR|QAR|OMR|USD|GBP|EUR|KWD|Rs\.?|₹|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  const totalFare =
    extractAmt(/(?:grand\s*total|total\s*fare|total\s*amount|net\s*total|total\s*price|amount\s*paid|total\s*payable|gross\s*fare)\s*[:\-|]*\s*(?:INR|AED|SAR|QAR|OMR|USD|GBP|EUR|KWD|Rs\.?|₹|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i) ||
    extractAmt(/(?:^|\n|\|)\s*fare\s*[:\-|]+\s*(?:INR|AED|SAR|QAR|OMR|USD|GBP|EUR|KWD|Rs\.?|₹|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);

  return {
    currency,
    baseFare,
    taxesAndFees,
    serviceFee,
    discount,
    totalFare,
    paymentStatus: totalFare ? 'Paid / Confirmed' : '',
    showFareOnTicket: Boolean(totalFare),
  };
}

export function buildWarnings(ticket: TicketData): ExtractionWarning[] {
  const warnings: ExtractionWarning[] = [];

  if (!ticket.pnr.trim()) {
    warnings.push({
      id: 'warn_pnr',
      field: 'PNR / Booking Reference',
      message: 'PNR was not detected automatically. Enter the exact airline booking reference.',
      severity: 'warning',
      targetTab: 'booking',
    });
  }

  if (ticket.passengers.length === 0 || !ticket.passengers[0]?.fullName.trim()) {
    warnings.push({
      id: 'warn_pax',
      field: 'Passenger Name',
      message: 'No passenger name could be confirmed. Verify and add all passenger names manually.',
      severity: 'warning',
      targetTab: 'passengers',
    });
  } else {
    const missingTkt = ticket.passengers.some((p) => !p.ticketNumber.trim());
    if (missingTkt) {
      warnings.push({
        id: 'warn_tkt',
        field: 'Ticket Number',
        message: 'One or more passengers are missing an e-ticket number.',
        severity: 'info',
        targetTab: 'passengers',
      });
    }
  }

  if (ticket.segments.length === 0) {
    warnings.push({
      id: 'warn_seg',
      field: 'Flight Itinerary',
      message: 'No flight segment was detected. Add travel date, sector, airline, and flight number.',
      severity: 'warning',
      targetTab: 'flights',
    });
  } else {
    ticket.segments.forEach((seg, i) => {
      const label = `Flight ${i + 1}`;
      if (!seg.departureDate.trim()) {
        warnings.push({
          id: `warn_date_${i}`,
          field: `${label} Travel Date`,
          message: `Travel date missing for ${label}. Format as DD MMM YYYY.`,
          severity: 'warning',
          targetTab: 'flights',
        });
      }
      if (!seg.originCode.trim() || !seg.destinationCode.trim()) {
        warnings.push({
          id: `warn_sector_${i}`,
          field: `${label} Sector`,
          message: `Origin or destination airport code missing for ${label}.`,
          severity: 'warning',
          targetTab: 'flights',
        });
      }
      if (!seg.checkInBaggage.trim()) {
        warnings.push({
          id: `warn_checkin_${i}`,
          field: `${label} Check-in Baggage`,
          message: `Check-in baggage KG not detected for ${label}. It will display "BAGGAGE NOT SPECIFIED" unless entered.`,
          severity: 'warning',
          targetTab: 'flights',
        });
      }
      if (!seg.cabinBaggage.trim()) {
        warnings.push({
          id: `warn_cabin_${i}`,
          field: `${label} Cabin Baggage`,
          message: `Cabin baggage is not mentioned on the ticket for ${label}. It will display "BAGGAGE NOT SPECIFIED" unless entered — verify with the airline.`,
          severity: 'warning',
          targetTab: 'flights',
        });
      }
      if (!seg.departureTime.trim() || !seg.arrivalTime.trim()) {
        warnings.push({
          id: `warn_time_${i}`,
          field: `${label} Timings`,
          message: `Departure or arrival time missing for ${label}.`,
          severity: 'warning',
          targetTab: 'flights',
        });
      }
    });
  }

  if (!ticket.fare.totalFare.trim()) {
    warnings.push({
      id: 'warn_fare',
      field: 'Total Fare',
      message: 'Total fare amount was not found. Enter it manually or keep fare hidden on the copy.',
      severity: 'info',
      targetTab: 'fare',
    });
  }

  return warnings;
}

function inferTripType(segments: FlightSegment[]): TicketData['tripType'] {
  if (segments.length <= 1) return 'One-Way';
  const first = segments[0];
  const last = segments[segments.length - 1];
  if (
    segments.length === 2 &&
    first.originCode &&
    last.destinationCode &&
    first.originCode === last.destinationCode
  ) {
    return 'Round-Trip';
  }
  if (segments.length >= 2) {
    const isConnected = segments.every((seg, i) => {
      if (i === 0) return true;
      return segments[i - 1].destinationCode === seg.originCode;
    });
    if (isConnected) return 'Connecting';
  }
  return 'Multi-City';
}

export function createEmptyTicket(): TicketData {
  const segId = uid('seg');
  const ticket: TicketData = {
    id: uid('tkt'),
    pnr: '',
    airlineLocator: '',
    bookingPortal: '',
    bookingDate: '',
    bookingStatus: 'Confirmed',
    tripType: 'One-Way',
    passengers: [
      {
        id: uid('pax'),
        title: 'MR',
        fullName: '',
        type: 'Adult',
        ticketNumber: '',
        passportNumber: '',
        passportExpiry: '',
        nationality: '',
        frequentFlyer: '',
        defaultSeat: '',
        defaultMeal: '',
        segmentOverrides: {},
      },
    ],
    segments: [
      {
        id: segId,
        airlineName: '',
        airlineCode: '',
        flightNumber: '',
        originCode: '',
        originCity: '',
        originAirport: '',
        originTerminal: '',
        destinationCode: '',
        destinationCity: '',
        destinationAirport: '',
        destinationTerminal: '',
        departureDate: '',
        departureTime: '',
        arrivalDate: '',
        arrivalTime: '',
        duration: '',
        cabinClass: 'Economy',
        aircraft: '',
        status: 'Confirmed',
        checkInBaggage: '',
        cabinBaggage: '',
        seatNumber: '',
        mealInfo: '',
        layoverDuration: '',
      },
    ],
    fare: {
      currency: 'INR',
      baseFare: '',
      taxesAndFees: '',
      serviceFee: '',
      discount: '',
      totalFare: '',
      paymentStatus: '',
      showFareOnTicket: true,
    },
    warnings: [],
    sourceFileName: '',
    sourceMethod: 'manual',
    portalDetected: '',
    rawText: '',
    extractedAt: new Date().toISOString(),
    notes: '',
  };
  ticket.warnings = buildWarnings(ticket);
  return ticket;
}

export function parseTicketText(
  rawText: string,
  sourceFileName: string,
  method: ExtractionMethod
): TicketData {
  const cleanedText = preprocessTicketText(rawText);
  const portalDetected = detectPortal(cleanedText);
  const { pnr, airlineLocator } = detectPnr(cleanedText);
  const bookingStatus = detectBookingStatus(cleanedText);
  const bookingDate = detectBookingDate(cleanedText);
  const passengers = parsePassengers(cleanedText);
  const segments = parseFlightSegments(cleanedText);
  const fare = parseFare(cleanedText);

  const ticket: TicketData = {
    id: uid('tkt'),
    pnr,
    airlineLocator,
    bookingPortal: portalDetected,
    bookingDate,
    bookingStatus: bookingStatus || '',
    tripType: inferTripType(segments),
    passengers:
      passengers.length > 0
        ? passengers
        : [
            {
              id: uid('pax'),
              title: '',
              fullName: '',
              type: 'Adult',
              ticketNumber: '',
              passportNumber: '',
              passportExpiry: '',
              nationality: '',
              frequentFlyer: '',
              defaultSeat: '',
              defaultMeal: '',
              segmentOverrides: {},
            },
          ],
    segments,
    fare,
    warnings: [],
    sourceFileName,
    sourceMethod: method,
    portalDetected,
    rawText,
    extractedAt: new Date().toISOString(),
    notes: '',
  };

  ticket.warnings = buildWarnings(ticket);
  return ticket;
}
