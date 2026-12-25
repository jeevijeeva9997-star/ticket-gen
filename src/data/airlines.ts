export interface AirlineInfo {
  code: string;
  name: string;
  aliases: string[];
  accentHex: string;
  ticketPrefix?: string;
}

export interface AirportInfo {
  code: string;
  city: string;
  airport: string;
  country: string;
}

export const AIRLINES: AirlineInfo[] = [
  { code: '6E', name: 'IndiGo', aliases: ['indigo', 'interglobe aviation', '6e'], accentHex: '#1D4ED8', ticketPrefix: '312' },
  { code: 'AI', name: 'Air India', aliases: ['air india', 'airindia'], accentHex: '#B91C1C', ticketPrefix: '098' },
  { code: 'IX', name: 'Air India Express', aliases: ['air india express', 'airindia express', 'aix'], accentHex: '#C2410C', ticketPrefix: '675' },
  { code: 'UL', name: 'SriLankan Airlines', aliases: ['srilankan', 'sri lankan', 'srilankan airlines'], accentHex: '#1E3A8A', ticketPrefix: '603' },
  { code: 'QR', name: 'Qatar Airways', aliases: ['qatar airways', 'qatar air', 'qatar'], accentHex: '#6D2841', ticketPrefix: '157' },
  { code: 'EK', name: 'Emirates', aliases: ['emirates', 'emirates airline'], accentHex: '#B91C1C', ticketPrefix: '176' },
  { code: 'G9', name: 'Air Arabia', aliases: ['air arabia', 'airarabia'], accentHex: '#BE123C', ticketPrefix: '514' },
  { code: 'SV', name: 'Saudi Airlines', aliases: ['saudia', 'saudi airlines', 'saudi arabian airlines'], accentHex: '#166534', ticketPrefix: '065' },
  { code: 'WY', name: 'Oman Air', aliases: ['oman air', 'omanair'], accentHex: '#0F766E', ticketPrefix: '910' },
  { code: 'EY', name: 'Etihad Airways', aliases: ['etihad', 'etihad airways'], accentHex: '#92400E', ticketPrefix: '607' },
  { code: 'FZ', name: 'flydubai', aliases: ['flydubai', 'fly dubai'], accentHex: '#0369A1', ticketPrefix: '141' },
  { code: 'SG', name: 'SpiceJet', aliases: ['spicejet', 'spice jet'], accentHex: '#DC2626', ticketPrefix: '775' },
  { code: 'QP', name: 'Akasa Air', aliases: ['akasa air', 'akasa'], accentHex: '#C2410C', ticketPrefix: '' },
  { code: 'UK', name: 'Vistara', aliases: ['vistara', 'tata sia'], accentHex: '#581C87', ticketPrefix: '228' },
  { code: 'KU', name: 'Kuwait Airways', aliases: ['kuwait airways', 'kuwait air'], accentHex: '#1D4ED8', ticketPrefix: '229' },
  { code: 'GF', name: 'Gulf Air', aliases: ['gulf air', 'gulfair'], accentHex: '#854D0E', ticketPrefix: '072' },
  { code: 'J9', name: 'Jazeera Airways', aliases: ['jazeera', 'jazeera airways'], accentHex: '#0284C7', ticketPrefix: '486' },
  { code: 'OV', name: 'SalamAir', aliases: ['salamair', 'salam air'], accentHex: '#0D9488', ticketPrefix: '' },
  { code: 'XY', name: 'flynas', aliases: ['flynas', 'fly nas'], accentHex: '#0F766E', ticketPrefix: '593' },
  { code: 'AK', name: 'AirAsia', aliases: ['airasia', 'air asia'], accentHex: '#DC2626', ticketPrefix: '807' },
  { code: 'FD', name: 'Thai AirAsia', aliases: ['thai airasia'], accentHex: '#DC2626', ticketPrefix: '' },
  { code: 'MH', name: 'Malaysia Airlines', aliases: ['malaysia airlines', 'mas'], accentHex: '#1E3A8A', ticketPrefix: '232' },
  { code: 'SQ', name: 'Singapore Airlines', aliases: ['singapore airlines', 'sia'], accentHex: '#1E3A8A', ticketPrefix: '618' },
  { code: 'TR', name: 'Scoot', aliases: ['scoot', 'scoot tigerair'], accentHex: '#CA8A04', ticketPrefix: '668' },
  { code: 'TG', name: 'Thai Airways', aliases: ['thai airways'], accentHex: '#6B21A8', ticketPrefix: '217' },
  { code: 'OD', name: 'Batik Air', aliases: ['batik air', 'malindo'], accentHex: '#1E40AF', ticketPrefix: '816' },
  { code: 'BA', name: 'British Airways', aliases: ['british airways'], accentHex: '#1E3A8A', ticketPrefix: '125' },
  { code: 'LH', name: 'Lufthansa', aliases: ['lufthansa'], accentHex: '#1E3A8A', ticketPrefix: '220' },
  { code: 'TK', name: 'Turkish Airlines', aliases: ['turkish airlines', 'turkish'], accentHex: '#B91C1C', ticketPrefix: '235' },
  { code: 'CX', name: 'Cathay Pacific', aliases: ['cathay pacific', 'cathay'], accentHex: '#0F766E', ticketPrefix: '160' },
  { code: '9I', name: 'Alliance Air', aliases: ['alliance air'], accentHex: '#1D4ED8', ticketPrefix: '' },
  { code: '3L', name: 'Air Arabia Abu Dhabi', aliases: ['air arabia abu dhabi'], accentHex: '#BE123C', ticketPrefix: '' },
  { code: 'E5', name: 'Air Arabia Egypt', aliases: ['air arabia egypt'], accentHex: '#BE123C', ticketPrefix: '' },
  { code: 'BS', name: 'US-Bangla Airlines', aliases: ['us-bangla', 'us bangla'], accentHex: '#0284C7', ticketPrefix: '' },
  { code: 'BG', name: 'Biman Bangladesh', aliases: ['biman', 'biman bangladesh'], accentHex: '#15803D', ticketPrefix: '997' },
  { code: 'PK', name: 'PIA', aliases: ['pakistan international', 'pia'], accentHex: '#166534', ticketPrefix: '214' },
];

export const AIRLINE_BY_CODE: Record<string, AirlineInfo> = Object.fromEntries(
  AIRLINES.map((a) => [a.code, a])
);

export const AIRLINE_BY_PREFIX: Record<string, AirlineInfo> = Object.fromEntries(
  AIRLINES.filter((a) => a.ticketPrefix).map((a) => [a.ticketPrefix!, a])
);

export const BOOKING_PORTALS: { name: string; keywords: string[] }[] = [
  { name: 'Riya Travel', keywords: ['riya travel', 'riya.travel', 'riya connect', 'riya holidays', 'riya tours', 'riya'] },
  { name: 'Akbar Travels', keywords: ['akbar travels', 'akbartravels', 'akbar online', 'akbartravelsonline'] },
  { name: 'Alhind Tours & Travels', keywords: ['alhind', 'al hind', 'alhind.com', 'alhindonline'] },
  { name: 'Safiya Go', keywords: ['safiya go', 'safiyago', 'safiya'] },
  { name: 'TBO (Travel Boutique Online)', keywords: ['tbo', 'travel boutique online', 'tboholidays', 'tektravels'] },
  { name: 'Trinity Air Travel', keywords: ['trinity air', 'trinity travel', 'trinity'] },
  { name: 'MakeMyTrip', keywords: ['makemytrip', 'mmt'] },
  { name: 'Goibibo', keywords: ['goibibo'] },
  { name: 'Cleartrip', keywords: ['cleartrip'] },
  { name: 'EaseMyTrip', keywords: ['easemytrip'] },
  { name: 'Yatra', keywords: ['yatra.com', 'yatra online'] },
];

export const AIRPORTS: Record<string, AirportInfo> = {
  // India
  MAA: { code: 'MAA', city: 'Chennai', airport: 'Chennai International Airport', country: 'India' },
  DEL: { code: 'DEL', city: 'New Delhi', airport: 'Indira Gandhi International Airport', country: 'India' },
  BOM: { code: 'BOM', city: 'Mumbai', airport: 'Chhatrapati Shivaji Maharaj Intl', country: 'India' },
  BLR: { code: 'BLR', city: 'Bengaluru', airport: 'Kempegowda International Airport', country: 'India' },
  COK: { code: 'COK', city: 'Kochi', airport: 'Cochin International Airport', country: 'India' },
  HYD: { code: 'HYD', city: 'Hyderabad', airport: 'Rajiv Gandhi International Airport', country: 'India' },
  CCU: { code: 'CCU', city: 'Kolkata', airport: 'Netaji Subhas Chandra Bose Intl', country: 'India' },
  TRV: { code: 'TRV', city: 'Thiruvananthapuram', airport: 'Trivandrum International Airport', country: 'India' },
  CCJ: { code: 'CCJ', city: 'Kozhikode', airport: 'Calicut International Airport', country: 'India' },
  CNN: { code: 'CNN', city: 'Kannur', airport: 'Kannur International Airport', country: 'India' },
  IXM: { code: 'IXM', city: 'Madurai', airport: 'Madurai International Airport', country: 'India' },
  TRZ: { code: 'TRZ', city: 'Tiruchirappalli', airport: 'Trichy International Airport', country: 'India' },
  CJB: { code: 'CJB', city: 'Coimbatore', airport: 'Coimbatore International Airport', country: 'India' },
  IXE: { code: 'IXE', city: 'Mangaluru', airport: 'Mangaluru International Airport', country: 'India' },
  AMD: { code: 'AMD', city: 'Ahmedabad', airport: 'Sardar Vallabhbhai Patel Intl', country: 'India' },
  PNQ: { code: 'PNQ', city: 'Pune', airport: 'Pune Airport', country: 'India' },
  GOI: { code: 'GOI', city: 'Goa', airport: 'Dabolim Airport', country: 'India' },
  GOX: { code: 'GOX', city: 'Goa (Mopa)', airport: 'Manohar International Airport', country: 'India' },
  JAI: { code: 'JAI', city: 'Jaipur', airport: 'Jaipur International Airport', country: 'India' },
  LKO: { code: 'LKO', city: 'Lucknow', airport: 'Chaudhary Charan Singh Intl', country: 'India' },
  ATQ: { code: 'ATQ', city: 'Amritsar', airport: 'Sri Guru Ram Dass Jee Intl', country: 'India' },
  IXC: { code: 'IXC', city: 'Chandigarh', airport: 'Shaheed Bhagat Singh Intl', country: 'India' },
  IXZ: { code: 'IXZ', city: 'Port Blair', airport: 'Veer Savarkar Intl Airport', country: 'India' },
  VTZ: { code: 'VTZ', city: 'Visakhapatnam', airport: 'Visakhapatnam Airport', country: 'India' },
  SXR: { code: 'SXR', city: 'Srinagar', airport: 'Sheikh ul-Alam Intl Airport', country: 'India' },
  GAU: { code: 'GAU', city: 'Guwahati', airport: 'Lokpriya Gopinath Bordoloi Intl', country: 'India' },
  PAT: { code: 'PAT', city: 'Patna', airport: 'Jay Prakash Narayan Airport', country: 'India' },
  VNS: { code: 'VNS', city: 'Varanasi', airport: 'Lal Bahadur Shastri Intl', country: 'India' },
  IXB: { code: 'IXB', city: 'Bagdogra', airport: 'Bagdogra Airport', country: 'India' },
  NAG: { code: 'NAG', city: 'Nagpur', airport: 'Dr. Babasaheb Ambedkar Intl', country: 'India' },
  IDR: { code: 'IDR', city: 'Indore', airport: 'Devi Ahilya Bai Holkar Airport', country: 'India' },
  STV: { code: 'STV', city: 'Surat', airport: 'Surat International Airport', country: 'India' },
  TUT: { code: 'TUT', city: 'Thoothukudi', airport: 'Tuticorin Airport', country: 'India' },
  TCR: { code: 'TCR', city: 'Thoothukudi', airport: 'Tuticorin Airport', country: 'India' },
  SXV: { code: 'SXV', city: 'Salem', airport: 'Salem Airport', country: 'India' },

  // Gulf / Middle East
  DXB: { code: 'DXB', city: 'Dubai', airport: 'Dubai International Airport', country: 'UAE' },
  XNB: { code: 'XNB', city: 'Dubai', airport: 'Dubai Bus Station (Etihad Coach)', country: 'UAE' },
  DWC: { code: 'DWC', city: 'Dubai (Al Maktoum)', airport: 'Al Maktoum International Airport', country: 'UAE' },
  SHJ: { code: 'SHJ', city: 'Sharjah', airport: 'Sharjah International Airport', country: 'UAE' },
  AUH: { code: 'AUH', city: 'Abu Dhabi', airport: 'Zayed International Airport', country: 'UAE' },
  RKT: { code: 'RKT', city: 'Ras Al Khaimah', airport: 'Ras Al Khaimah Intl Airport', country: 'UAE' },
  DOH: { code: 'DOH', city: 'Doha', airport: 'Hamad International Airport', country: 'Qatar' },
  RUH: { code: 'RUH', city: 'Riyadh', airport: 'King Khalid International Airport', country: 'Saudi Arabia' },
  JED: { code: 'JED', city: 'Jeddah', airport: 'King Abdulaziz International Airport', country: 'Saudi Arabia' },
  DMM: { code: 'DMM', city: 'Dammam', airport: 'King Fahd International Airport', country: 'Saudi Arabia' },
  MED: { code: 'MED', city: 'Madinah', airport: 'Prince Mohammad Bin Abdulaziz Intl', country: 'Saudi Arabia' },
  AHB: { code: 'AHB', city: 'Abha', airport: 'Abha International Airport', country: 'Saudi Arabia' },
  ELQ: { code: 'ELQ', city: 'Gassim', airport: 'Prince Naif bin Abdulaziz Intl', country: 'Saudi Arabia' },
  TIF: { code: 'TIF', city: 'Taif', airport: 'Taif International Airport', country: 'Saudi Arabia' },
  KWI: { code: 'KWI', city: 'Kuwait City', airport: 'Kuwait International Airport', country: 'Kuwait' },
  MCT: { code: 'MCT', city: 'Muscat', airport: 'Muscat International Airport', country: 'Oman' },
  SLL: { code: 'SLL', city: 'Salalah', airport: 'Salalah International Airport', country: 'Oman' },
  BAH: { code: 'BAH', city: 'Bahrain', airport: 'Bahrain International Airport', country: 'Bahrain' },
  AMM: { code: 'AMM', city: 'Amman', airport: 'Queen Alia International Airport', country: 'Jordan' },
  IST: { code: 'IST', city: 'Istanbul', airport: 'Istanbul Airport', country: 'Turkey' },
  SAW: { code: 'SAW', city: 'Istanbul (Sabiha)', airport: 'Sabiha Gokcen Intl Airport', country: 'Turkey' },
  CAI: { code: 'CAI', city: 'Cairo', airport: 'Cairo International Airport', country: 'Egypt' },

  // South & SE Asia
  CMB: { code: 'CMB', city: 'Colombo', airport: 'Bandaranaike International Airport', country: 'Sri Lanka' },
  JAF: { code: 'JAF', city: 'Jaffna', airport: 'Jaffna International Airport', country: 'Sri Lanka' },
  MLE: { code: 'MLE', city: 'Male', airport: 'Velana International Airport', country: 'Maldives' },
  DAC: { code: 'DAC', city: 'Dhaka', airport: 'Hazrat Shahjalal Intl Airport', country: 'Bangladesh' },
  KTM: { code: 'KTM', city: 'Kathmandu', airport: 'Tribhuvan International Airport', country: 'Nepal' },
  KUL: { code: 'KUL', city: 'Kuala Lumpur', airport: 'Kuala Lumpur International Airport', country: 'Malaysia' },
  PEN: { code: 'PEN', city: 'Penang', airport: 'Penang International Airport', country: 'Malaysia' },
  LGK: { code: 'LGK', city: 'Langkawi', airport: 'Langkawi International Airport', country: 'Malaysia' },
  SIN: { code: 'SIN', city: 'Singapore', airport: 'Singapore Changi Airport', country: 'Singapore' },
  BKK: { code: 'BKK', city: 'Bangkok', airport: 'Suvarnabhumi Airport', country: 'Thailand' },
  DMK: { code: 'DMK', city: 'Bangkok (Don Mueang)', airport: 'Don Mueang Intl Airport', country: 'Thailand' },
  HKT: { code: 'HKT', city: 'Phuket', airport: 'Phuket International Airport', country: 'Thailand' },
  HKG: { code: 'HKG', city: 'Hong Kong', airport: 'Hong Kong International Airport', country: 'Hong Kong' },
  CGK: { code: 'CGK', city: 'Jakarta', airport: 'Soekarno-Hatta Intl Airport', country: 'Indonesia' },
  DPS: { code: 'DPS', city: 'Bali', airport: 'Ngurah Rai International Airport', country: 'Indonesia' },
  SGN: { code: 'SGN', city: 'Ho Chi Minh City', airport: 'Tan Son Nhat Intl Airport', country: 'Vietnam' },
  HAN: { code: 'HAN', city: 'Hanoi', airport: 'Noi Bai International Airport', country: 'Vietnam' },
  MNL: { code: 'MNL', city: 'Manila', airport: 'Ninoy Aquino Intl Airport', country: 'Philippines' },

  // Europe / UK / North America / Africa
  LHR: { code: 'LHR', city: 'London', airport: 'Heathrow Airport', country: 'United Kingdom' },
  LGW: { code: 'LGW', city: 'London (Gatwick)', airport: 'Gatwick Airport', country: 'United Kingdom' },
  MAN: { code: 'MAN', city: 'Manchester', airport: 'Manchester Airport', country: 'United Kingdom' },
  BHX: { code: 'BHX', city: 'Birmingham', airport: 'Birmingham Airport', country: 'United Kingdom' },
  CDG: { code: 'CDG', city: 'Paris', airport: 'Charles de Gaulle Airport', country: 'France' },
  FRA: { code: 'FRA', city: 'Frankfurt', airport: 'Frankfurt Airport', country: 'Germany' },
  MUC: { code: 'MUC', city: 'Munich', airport: 'Munich Airport', country: 'Germany' },
  AMS: { code: 'AMS', city: 'Amsterdam', airport: 'Schiphol Airport', country: 'Netherlands' },
  ZRH: { code: 'ZRH', city: 'Zurich', airport: 'Zurich Airport', country: 'Switzerland' },
  MXP: { code: 'MXP', city: 'Milan', airport: 'Malpensa Airport', country: 'Italy' },
  FCO: { code: 'FCO', city: 'Rome', airport: 'Leonardo da Vinci–Fiumicino', country: 'Italy' },
  JFK: { code: 'JFK', city: 'New York', airport: 'John F. Kennedy Intl Airport', country: 'USA' },
  EWR: { code: 'EWR', city: 'Newark', airport: 'Newark Liberty Intl Airport', country: 'USA' },
  ORD: { code: 'ORD', city: 'Chicago', airport: "O'Hare International Airport", country: 'USA' },
  YYZ: { code: 'YYZ', city: 'Toronto', airport: 'Toronto Pearson Intl Airport', country: 'Canada' },
  SYD: { code: 'SYD', city: 'Sydney', airport: 'Sydney Airport', country: 'Australia' },
  MEL: { code: 'MEL', city: 'Melbourne', airport: 'Melbourne Airport', country: 'Australia' },
  NBO: { code: 'NBO', city: 'Nairobi', airport: 'Jomo Kenyatta Intl Airport', country: 'Kenya' },
};

export function lookupAirline(codeOrName: string): AirlineInfo | undefined {
  if (!codeOrName) return undefined;
  const trimmed = codeOrName.trim();
  const upper = trimmed.toUpperCase();
  if (AIRLINE_BY_CODE[upper]) return AIRLINE_BY_CODE[upper];
  const lower = trimmed.toLowerCase();
  return AIRLINES.find(
    (a) => a.name.toLowerCase() === lower || a.aliases.some((al) => lower.includes(al))
  );
}

export function lookupAirport(code: string): AirportInfo | undefined {
  return AIRPORTS[code.trim().toUpperCase()];
}

export function findAirportByCity(text: string): AirportInfo | undefined {
  const lower = text.toLowerCase();
  return Object.values(AIRPORTS).find((ap) => lower.includes(ap.city.toLowerCase()));
}
