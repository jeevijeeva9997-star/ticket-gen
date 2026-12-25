export type PassengerType = 'Adult' | 'Child' | 'Infant';

export interface PassengerSegmentBaggage {
  checkIn: string;
  cabin: string;
  seat?: string;
  meal?: string;
}

export interface Passenger {
  id: string;
  title: string;
  fullName: string;
  type: PassengerType;
  ticketNumber: string;
  passportNumber: string;
  passportExpiry: string;
  nationality: string;
  frequentFlyer: string;
  defaultSeat: string;
  defaultMeal: string;
  /** Optional segment-specific baggage/seat/meal overrides keyed by segment.id */
  segmentOverrides: Record<string, PassengerSegmentBaggage>;
}

export interface FlightSegment {
  id: string;
  airlineName: string;
  airlineCode: string;
  flightNumber: string;
  originCode: string;
  originCity: string;
  originAirport: string;
  originTerminal: string;
  destinationCode: string;
  destinationCity: string;
  destinationAirport: string;
  destinationTerminal: string;
  departureDate: string; // Normalized DD MMM YYYY
  departureTime: string; // HH:MM (24h or AM/PM preserved clearly)
  arrivalDate: string;   // Normalized DD MMM YYYY
  arrivalTime: string;
  duration: string;
  cabinClass: string;
  aircraft: string;
  status: string;
  /** Check-in baggage e.g. "30 KG" — empty string means BAGGAGE NOT SPECIFIED */
  checkInBaggage: string;
  /** Cabin baggage e.g. "7 KG" — empty string means BAGGAGE NOT SPECIFIED */
  cabinBaggage: string;
  seatNumber: string;
  mealInfo: string;
  layoverDuration: string;
}

export interface FareBreakdown {
  currency: string;
  baseFare: string;
  taxesAndFees: string;
  serviceFee: string;
  discount: string;
  totalFare: string;
  paymentStatus: string;
  showFareOnTicket: boolean;
}

export interface ExtractionWarning {
  id: string;
  field: string;
  message: string;
  severity: 'warning' | 'info';
  targetTab: 'booking' | 'flights' | 'passengers' | 'fare';
}

export interface AgencyConfig {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  emergencyPhone: string;
  iataRef: string;
  terms: string[];
}

export type ExtractionMethod = 'pdf-text' | 'ocr' | 'hybrid' | 'manual' | 'sample';

export interface TicketData {
  id: string;
  pnr: string;
  airlineLocator: string;
  bookingPortal: string;
  bookingDate: string;
  bookingStatus: string;
  tripType: 'One-Way' | 'Round-Trip' | 'Connecting' | 'Multi-City';
  passengers: Passenger[];
  segments: FlightSegment[];
  fare: FareBreakdown;
  warnings: ExtractionWarning[];
  sourceFileName: string;
  sourceMethod: ExtractionMethod;
  portalDetected: string;
  rawText: string;
  extractedAt: string;
  notes: string;
}

export interface UploadedPreview {
  fileName: string;
  fileType: 'pdf' | 'image';
  fileSize: number;
  pageDataUrls: string[];
  totalPages: number;
}

export interface ExtractionProgress {
  stage: 'idle' | 'reading-pdf' | 'rendering-pages' | 'running-ocr' | 'parsing' | 'done' | 'error';
  message: string;
  percent: number;
}

export interface SavedHistoryItem {
  id: string;
  pnr: string;
  leadPassenger: string;
  primarySector: string;
  travelDate: string;
  airlineSummary: string;
  savedAt: string;
  data: TicketData;
}
