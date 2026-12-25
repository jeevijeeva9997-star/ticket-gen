import jsPDF from 'jspdf';
import { lookupAirline } from '../data/airlines';
import { AgencyConfig, TicketData } from '../types/ticket';
import { loadAirlineLogoPngDataUrl, resolveAirlineIataCode } from './airlineLogos';
import {
  buildQrPayload,
  generateQrCodeDataUrl,
  getMmsLogoPngDataUrl,
  sanitizeFilenameSegment,
} from './branding';

const NAVY: [number, number, number] = [11, 31, 58];
const NAVY_MID: [number, number, number] = [19, 45, 82];
const GOLD: [number, number, number] = [184, 138, 50];
const GOLD_DARK: [number, number, number] = [138, 99, 28];
const GOLD_BG: [number, number, number] = [251, 247, 238];
const GOLD_BORDER: [number, number, number] = [226, 196, 127];
const SLATE_BG: [number, number, number] = [244, 246, 249];
const BORDER: [number, number, number] = [212, 220, 230];
const TEXT_DARK: [number, number, number] = [15, 30, 51];
const TEXT_MUTED: [number, number, number] = [90, 106, 128];
const WHITE: [number, number, number] = [255, 255, 255];
const GREEN_TEXT: [number, number, number] = [22, 101, 52];
const GREEN_BG: [number, number, number] = [236, 253, 245];
const AMBER_TEXT: [number, number, number] = [146, 64, 14];
const AMBER_BG: [number, number, number] = [255, 247, 237];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return NAVY_MID;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function baggageDisplay(val: string | undefined): string {
  const clean = (val || '').trim();
  return clean ? clean.toUpperCase() : 'BAGGAGE NOT SPECIFIED';
}

export async function generateTicketPdf(
  ticket: TicketData,
  agency: AgencyConfig
): Promise<{ doc: jsPDF; fileName: string }> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 186
  const footerReserved = 18;
  const maxY = pageHeight - footerReserved;

  const uniqueAirlineCodes = Array.from(
    new Set(
      ticket.segments
        .map((s) => resolveAirlineIataCode(s.airlineCode, s.airlineName))
        .filter(Boolean)
    )
  );

  const [logoPng, qrPng, airlineLogoEntries] = await Promise.all([
    getMmsLogoPngDataUrl('light').catch(() => ''),
    generateQrCodeDataUrl(buildQrPayload(ticket, agency)).catch(() => ''),
    Promise.all(
      uniqueAirlineCodes.map(async (code) => {
        const dataUrl = await loadAirlineLogoPngDataUrl(code).catch(() => null);
        return [code, dataUrl] as const;
      })
    ),
  ]);
  const airlineLogoMap = new Map<string, string | null>(airlineLogoEntries);

  let y = 0;

  const drawContinuationHeader = () => {
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageWidth, 14, 'F');
    doc.setFillColor(...GOLD);
    doc.rect(0, 14, pageWidth, 1.1, 'F');

    doc.setTextColor(...WHITE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(agency.name, margin, 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GOLD_BORDER);
    doc.text(
      `ITINERARY / BOOKING COPY   |   PNR: ${ticket.pnr || 'PENDING'}`,
      pageWidth - margin,
      9,
      { align: 'right' }
    );
    y = 21;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > maxY) {
      doc.addPage();
      drawContinuationHeader();
    }
  };

  // ==================== 1. BRAND HEADER ====================
  const headerH = 34;
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, headerH, 'F');
  // Subtle geometric accent bar
  doc.setFillColor(...NAVY_MID);
  doc.triangle(pageWidth - 65, 0, pageWidth, 0, pageWidth, headerH, 'F');
  // Gold bottom stripe
  doc.setFillColor(...GOLD);
  doc.rect(0, headerH, pageWidth, 1.6, 'F');

  if (logoPng) {
    doc.addImage(logoPng, 'PNG', margin, 6.5, 21, 21);
  }

  const brandX = logoPng ? margin + 25 : margin;
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(agency.name || 'MMS AIR TRAVELS', brandX, 15.5);

  doc.setTextColor(...GOLD_BORDER);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(agency.tagline || 'Air Ticketing · Visa Assistance · Holiday Packages', brandX, 21.2);

  doc.setTextColor(210, 222, 238);
  doc.setFontSize(7.5);
  const contactBits = [agency.phone, agency.email, agency.website].filter(Boolean);
  doc.text(contactBits.join('   |   '), brandX, 26.5);

  // Right-hand document classification label
  doc.setTextColor(...GOLD_BORDER);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('MMS AIR TRAVELS', pageWidth - margin, 12.5, { align: 'right' });

  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('ITINERARY /', pageWidth - margin, 18.2, { align: 'right' });
  doc.text('BOOKING COPY', pageWidth - margin, 23.2, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(200, 214, 232);
  doc.text('Not an airline-issued ticket', pageWidth - margin, 28, { align: 'right' });

  y = headerH + 6;

  // ==================== 2. BOOKING SUMMARY + QR ====================
  const summaryH = 32;
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentWidth, summaryH, 2.2, 2.2, 'FD');

  // QR Box on the right (white quiet zone built into PNG, no hugging border line)
  const qrBoxSize = 26;
  const qrX = margin + contentWidth - qrBoxSize - 3;
  const qrY = y + 3;
  if (qrPng) {
    doc.addImage(qrPng, 'PNG', qrX, qrY, qrBoxSize, qrBoxSize);
  }

  // Vertical divider before QR
  doc.setDrawColor(...BORDER);
  doc.line(qrX - 3, y + 3, qrX - 3, y + summaryH - 3);

  // Left: PNR prominently displayed
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('PNR / BOOKING REFERENCE', margin + 5, y + 7.5);

  doc.setTextColor(...NAVY);
  doc.setFont('courier', 'bold');
  doc.setFontSize(22);
  doc.text(ticket.pnr?.trim() || 'PENDING', margin + 5, y + 17);

  if (ticket.airlineLocator && ticket.airlineLocator !== ticket.pnr) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`Airline Locator: ${ticket.airlineLocator}`, margin + 5, y + 23.5);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      `Trip Type: ${ticket.tripType}  ·  ${ticket.passengers.length} Passenger${ticket.passengers.length === 1 ? '' : 's'}`,
      margin + 5,
      y + 23.5
    );
  }

  // Middle columns: Status, Issue Date, Ticket No / Lead Pax
  const metaStartX = margin + 62;
  const colW = 46;

  // Status
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('BOOKING STATUS', metaStartX, y + 7.5);
  const statusStr = (ticket.bookingStatus || 'UNSPECIFIED').toUpperCase();
  const isConfirmed = /CONFIRM|TICKET/i.test(statusStr);
  doc.setFillColor(...(isConfirmed ? GREEN_BG : AMBER_BG));
  doc.roundedRect(metaStartX, y + 9.2, 31, 6.2, 1.2, 1.2, 'F');
  doc.setTextColor(...(isConfirmed ? GREEN_TEXT : AMBER_TEXT));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.text(statusStr.slice(0, 14), metaStartX + 2.5, y + 13.5);

  // Issue Date
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('BOOKING / ISSUE DATE', metaStartX, y + 20.5);
  doc.setTextColor(...TEXT_DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(ticket.bookingDate || 'Not specified', metaStartX, y + 25.2);

  // Lead Ticket No & Total Pax
  const metaCol2X = metaStartX + colW - 2;
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('PRIMARY TICKET NO.', metaCol2X, y + 7.5);
  doc.setTextColor(...TEXT_DARK);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text(ticket.passengers[0]?.ticketNumber || 'Not specified', metaCol2X, y + 13.2);

  doc.setTextColor(...TEXT_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('PASSENGERS / SECTORS', metaCol2X, y + 20.5);
  doc.setTextColor(...TEXT_DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    `${ticket.passengers.length} Pax   ·   ${ticket.segments.length} Flight${ticket.segments.length === 1 ? '' : 's'}`,
    metaCol2X,
    y + 25.2
  );

  y += summaryH + 5;

  // ==================== 3. LARGE HIGHLIGHT BANNER: TRAVEL DATE | SECTOR | BAGGAGE KG ====================
  const segCount = Math.max(ticket.segments.length, 1);
  const highlightRowH = 16;
  const highlightHeaderH = 8.2;

  ensureSpace(highlightHeaderH + segCount * highlightRowH + 4);

  // Gold-accented dark navy header bar
  doc.setFillColor(...NAVY);
  doc.roundedRect(margin, y, contentWidth, highlightHeaderH, 1.8, 1.8, 'F');
  doc.rect(margin, y + highlightHeaderH - 2, contentWidth, 2, 'F');

  doc.setTextColor(...GOLD_BORDER);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('KEY TRAVEL SUMMARY  —  TRAVEL DATE   |   SECTOR   |   CHECK-IN KG   |   CABIN KG', margin + 4.5, y + 5.3);

  y += highlightHeaderH;

  if (ticket.segments.length === 0) {
    doc.setFillColor(...GOLD_BG);
    doc.setDrawColor(...GOLD_BORDER);
    doc.setLineWidth(0.35);
    doc.rect(margin, y, contentWidth, highlightRowH, 'FD');
    doc.setTextColor(...AMBER_TEXT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('NO FLIGHT SEGMENTS ADDED — PLEASE VERIFY ITINERARY', margin + contentWidth / 2, y + 10, {
      align: 'center',
    });
    y += highlightRowH;
  } else {
    ticket.segments.forEach((seg, idx) => {
      ensureSpace(highlightRowH + 2);
      doc.setFillColor(...(idx % 2 === 0 ? GOLD_BG : WHITE));
      doc.setDrawColor(...GOLD_BORDER);
      doc.setLineWidth(0.35);
      doc.rect(margin, y, contentWidth, highlightRowH, 'FD');

      const c1 = margin + 4.5;      // Travel Date
      const c2 = margin + 52;       // Sector
      const c3 = margin + 105;      // Check-in Baggage
      const c4 = margin + 148;      // Cabin Baggage

      // Subtle vertical dividers
      doc.setDrawColor(...GOLD_BORDER);
      doc.setLineWidth(0.2);
      doc.line(c2 - 4, y + 2.5, c2 - 4, y + highlightRowH - 2.5);
      doc.line(c3 - 4, y + 2.5, c3 - 4, y + highlightRowH - 2.5);
      doc.line(c4 - 4, y + 2.5, c4 - 4, y + highlightRowH - 2.5);

      // Column labels
      doc.setTextColor(...GOLD_DARK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.text(
        ticket.segments.length > 1 ? `FLIGHT ${idx + 1} TRAVEL DATE` : 'TRAVEL DATE',
        c1,
        y + 4.8
      );
      doc.text('SECTOR', c2, y + 4.8);
      doc.text('CHECK-IN BAGGAGE', c3, y + 4.8);
      doc.text('CABIN BAGGAGE', c4, y + 4.8);

      // LARGE BOLD VALUES
      doc.setTextColor(...NAVY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12.2);
      doc.text((seg.departureDate || 'NOT SPECIFIED').toUpperCase(), c1, y + 11.8);

      const sectorText = `${seg.originCode || '---'} -> ${seg.destinationCode || '---'}`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(sectorText, c2, y + 11.8);

      // Check-in KG
      const checkInStr = baggageDisplay(seg.checkInBaggage);
      const isCheckInMissing = !seg.checkInBaggage?.trim();
      doc.setTextColor(...(isCheckInMissing ? AMBER_TEXT : NAVY));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isCheckInMissing ? 7.6 : 12.2);
      doc.text(checkInStr, c3, y + (isCheckInMissing ? 11.2 : 11.8), {
        maxWidth: 38,
      });

      // Cabin KG
      const cabinStr = baggageDisplay(seg.cabinBaggage);
      const isCabinMissing = !seg.cabinBaggage?.trim();
      doc.setTextColor(...(isCabinMissing ? AMBER_TEXT : NAVY));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isCabinMissing ? 7.4 : 12.2);
      doc.text(cabinStr, c4, y + (isCabinMissing ? 11.2 : 11.8), {
        maxWidth: 34,
      });

      y += highlightRowH;
    });
  }

  y += 6;

  // ==================== 4. FLIGHT ITINERARY CARDS ====================
  if (ticket.segments.length > 0) {
    ensureSpace(14);
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Flight Itinerary Details', margin, y + 4);
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.7);
    doc.line(margin, y + 5.8, margin + 42, y + 5.8);
    y += 9;

    ticket.segments.forEach((seg, idx) => {
      // Layover banner between connecting segments
      if (idx > 0 && seg.layoverDuration) {
        ensureSpace(9);
        doc.setFillColor(...GOLD_BG);
        doc.setDrawColor(...GOLD_BORDER);
        doc.setLineWidth(0.25);
        doc.roundedRect(margin + 10, y, contentWidth - 20, 6.6, 1.2, 1.2, 'FD');
        doc.setTextColor(...GOLD_DARK);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.text(
          `CONNECTING TRANSIT  ·  ${seg.layoverDuration.toUpperCase()}`,
          margin + contentWidth / 2,
          y + 4.4,
          { align: 'center' }
        );
        y += 8.6;
      }

      const cardH = 40;
      ensureSpace(cardH + 4);

      doc.setFillColor(...WHITE);
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.35);
      doc.roundedRect(margin, y, contentWidth, cardH, 2.2, 2.2, 'FD');

      // Card top strip
      doc.setFillColor(...SLATE_BG);
      doc.rect(margin + 0.2, y + 0.2, contentWidth - 0.4, 9.5, 'F');
      doc.setDrawColor(...BORDER);
      doc.line(margin, y + 9.7, margin + contentWidth, y + 9.7);

      // Real airline logo tile (with crisp IATA monogram fallback if offline/unavailable)
      const airlineMeta = lookupAirline(seg.airlineCode || seg.airlineName);
      const resolvedCode = resolveAirlineIataCode(seg.airlineCode, seg.airlineName);
      const airlineLogoPng = resolvedCode ? airlineLogoMap.get(resolvedCode) || null : null;
      let airlineTextX = margin + 15.5;

      if (airlineLogoPng) {
        const logoBoxW = 19;
        const logoBoxH = 7.2;
        doc.setFillColor(...WHITE);
        doc.setDrawColor(...BORDER);
        doc.setLineWidth(0.25);
        doc.roundedRect(margin + 3.2, y + 1.35, logoBoxW, logoBoxH, 1.0, 1.0, 'FD');
        doc.addImage(airlineLogoPng, 'PNG', margin + 3.6, y + 1.65, logoBoxW - 0.8, logoBoxH - 0.6);
        airlineTextX = margin + 3.2 + logoBoxW + 3;
      } else {
        const badgeRgb = airlineMeta ? hexToRgb(airlineMeta.accentHex) : NAVY_MID;
        doc.setFillColor(...badgeRgb);
        doc.roundedRect(margin + 3.5, y + 1.9, 9.5, 6.2, 1.1, 1.1, 'F');
        doc.setTextColor(...WHITE);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.text((resolvedCode || seg.airlineCode || 'FL').slice(0, 3).toUpperCase(), margin + 8.25, y + 6.1, {
          align: 'center',
        });
      }

      // Airline Name + Flight Number
      doc.setTextColor(...NAVY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      const flLabel = `${seg.airlineName || 'Airline Not Specified'}   ·   ${`${seg.airlineCode} ${seg.flightNumber}`.trim() || 'Flight No. Pending'}`;
      doc.text(flLabel, airlineTextX, y + 6.2);

      // Right side of strip: cabin / aircraft / status
      const rightMeta = [
        seg.cabinClass,
        seg.aircraft,
        seg.status ? seg.status.toUpperCase() : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      doc.setTextColor(...TEXT_MUTED);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.text(rightMeta || `SEGMENT ${idx + 1}`, margin + contentWidth - 4, y + 6.1, {
        align: 'right',
      });

      // Main departure -> duration -> arrival block
      const bodyY = y + 15;

      // Departure column
      doc.setTextColor(...NAVY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);
      doc.text(seg.originCode || '---', margin + 4.5, bodyY + 2);

      doc.setFont('courier', 'bold');
      doc.setFontSize(12);
      doc.text(seg.departureTime || '--:--', margin + 24, bodyY + 2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...TEXT_DARK);
      doc.text(seg.departureDate || 'Date TBD', margin + 4.5, bodyY + 7.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(...TEXT_MUTED);
      const origLine = [
        seg.originCity,
        seg.originTerminal ? `Terminal ${seg.originTerminal.replace(/^T/i, '')}` : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      doc.text(origLine || 'Departure airport', margin + 4.5, bodyY + 11.4, { maxWidth: 62 });

      // Center connector line + duration
      const lineStartX = margin + 71;
      const lineEndX = margin + 114;
      const midX = (lineStartX + lineEndX) / 2;
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.5);
      doc.line(lineStartX, bodyY + 0.5, lineEndX, bodyY + 0.5);
      doc.setFillColor(...GOLD);
      doc.circle(lineStartX, bodyY + 0.5, 1, 'F');
      doc.triangle(lineEndX - 2.2, bodyY - 1.1, lineEndX + 0.8, bodyY + 0.5, lineEndX - 2.2, bodyY + 2.1, 'F');

      doc.setTextColor(...TEXT_DARK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.text(seg.duration || 'Direct', midX, bodyY - 2, { align: 'center' });

      doc.setTextColor(...TEXT_MUTED);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      doc.text(`Flight ${idx + 1} of ${ticket.segments.length}`, midX, bodyY + 5, {
        align: 'center',
      });

      // Arrival column
      const arrX = margin + 122;
      doc.setTextColor(...NAVY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);
      doc.text(seg.destinationCode || '---', arrX, bodyY + 2);

      doc.setFont('courier', 'bold');
      doc.setFontSize(12);
      doc.text(seg.arrivalTime || '--:--', arrX + 20, bodyY + 2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...TEXT_DARK);
      doc.text(seg.arrivalDate || seg.departureDate || 'Date TBD', arrX, bodyY + 7.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(...TEXT_MUTED);
      const destLine = [
        seg.destinationCity,
        seg.destinationTerminal ? `Terminal ${seg.destinationTerminal.replace(/^T/i, '')}` : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      doc.text(destLine || 'Arrival airport', arrX, bodyY + 11.4, { maxWidth: 60 });

      // Bottom metadata strip (Baggage, Seat, Meal)
      const footY = y + 30.5;
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.2);
      doc.line(margin + 3.5, footY, margin + contentWidth - 3.5, footY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(...NAVY);
      doc.text(`Check-in: ${baggageDisplay(seg.checkInBaggage)}`, margin + 4.5, footY + 5.7);
      doc.text(`Cabin: ${baggageDisplay(seg.cabinBaggage)}`, margin + 56, footY + 5.7);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...TEXT_MUTED);
      const extras = [
        seg.seatNumber ? `Seat: ${seg.seatNumber}` : '',
        seg.mealInfo ? `Meal: ${seg.mealInfo}` : '',
      ]
        .filter(Boolean)
        .join('   ·   ');
      if (extras) {
        doc.text(extras, margin + contentWidth - 4.5, footY + 5.7, { align: 'right' });
      }

      y += cardH + 4;
    });
    y += 2;
  }

  // ==================== 5. PASSENGER DETAILS TABLE ====================
  ensureSpace(24);
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Passenger Details (${ticket.passengers.length})`, margin, y + 4);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.line(margin, y + 5.8, margin + 42, y + 5.8);
  y += 9;

  // Table header
  const colPositions = {
    num: margin + 3,
    name: margin + 10,
    type: margin + 62,
    ticket: margin + 76,
    passport: margin + 108,
    baggage: margin + 132,
  };
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, contentWidth, 7.6, 'F');
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.9);
  doc.text('#', colPositions.num, y + 5);
  doc.text('PASSENGER NAME', colPositions.name, y + 5);
  doc.text('TYPE', colPositions.type, y + 5);
  doc.text('E-TICKET NUMBER', colPositions.ticket, y + 5);
  doc.text('PASSPORT / SEAT', colPositions.passport, y + 5);
  doc.text('BAGGAGE (CHECK-IN / CABIN)', colPositions.baggage, y + 5);
  y += 7.6;

  ticket.passengers.forEach((pax, pIdx) => {
    // Check if per-segment overrides exist
    const hasOverrides =
      ticket.segments.length > 0 &&
      ticket.segments.some((s) => pax.segmentOverrides?.[s.id]?.checkIn || pax.segmentOverrides?.[s.id]?.cabin);

    const bagLines: string[] = [];
    if (hasOverrides) {
      ticket.segments.forEach((s) => {
        const ov = pax.segmentOverrides?.[s.id];
        const ci = ov?.checkIn?.trim() || s.checkInBaggage?.trim() || 'NOT SPECIFIED';
        const cb = ov?.cabin?.trim() || s.cabinBaggage?.trim() || 'NOT SPECIFIED';
        bagLines.push(`${s.originCode || 'S'}-${s.destinationCode || 'D'}: ${ci} / ${cb}`);
      });
    } else {
      const s0 = ticket.segments[0];
      const ci = s0?.checkInBaggage?.trim() || 'NOT SPECIFIED';
      const cb = s0?.cabinBaggage?.trim() || 'NOT SPECIFIED';
      bagLines.push(`Check-in: ${ci} | Cabin: ${cb}`);
    }

    const rowH = Math.max(9.5, 5 + bagLines.length * 4.2);
    ensureSpace(rowH + 2);

    doc.setFillColor(...(pIdx % 2 === 0 ? WHITE : SLATE_BG));
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(margin, y, contentWidth, rowH, 'FD');

    doc.setTextColor(...TEXT_MUTED);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.text(String(pIdx + 1), colPositions.num, y + 5.8);

    const displayName = `${pax.title ? pax.title + ' ' : ''}${pax.fullName || 'UNNAMED PASSENGER'}`.toUpperCase();
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.9);
    doc.text(displayName, colPositions.name, y + 5.8, { maxWidth: 50 });

    doc.setTextColor(...TEXT_DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.text(pax.type, colPositions.type, y + 5.8);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.text(pax.ticketNumber || 'Not specified', colPositions.ticket, y + 5.8, { maxWidth: 30 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    const ppSeat = [
      pax.passportNumber ? `PP: ${pax.passportNumber}` : '',
      pax.defaultSeat ? `Seat: ${pax.defaultSeat}` : '',
      pax.defaultMeal ? pax.defaultMeal : '',
    ]
      .filter(Boolean)
      .join(' · ');
    doc.text(ppSeat || '—', colPositions.passport, y + 5.8, { maxWidth: 23 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.9);
    doc.setTextColor(...TEXT_DARK);
    bagLines.forEach((bl, bi) => {
      doc.text(bl, colPositions.baggage, y + 5.4 + bi * 4, { maxWidth: 52 });
    });

    y += rowH;
  });

  y += 6;

  // ==================== 6. FARE BREAKDOWN ====================
  const showFare = ticket.fare.showFareOnTicket && (ticket.fare.totalFare || ticket.fare.baseFare);
  if (showFare) {
    const fareRows: [string, string][] = [];
    const curr = ticket.fare.currency || 'INR';
    if (ticket.fare.baseFare) fareRows.push(['Base Fare', `${curr} ${ticket.fare.baseFare}`]);
    if (ticket.fare.taxesAndFees) fareRows.push(['Taxes & Airline Fees', `${curr} ${ticket.fare.taxesAndFees}`]);
    if (ticket.fare.serviceFee && ticket.fare.serviceFee !== '0')
      fareRows.push(['Service / Handling Fee', `${curr} ${ticket.fare.serviceFee}`]);
    if (ticket.fare.discount && ticket.fare.discount !== '0')
      fareRows.push(['Discount', `- ${curr} ${ticket.fare.discount}`]);

    const boxH = Math.max(24, 15 + fareRows.length * 5.2);
    ensureSpace(boxH + 6);

    const fareW = contentWidth;
    doc.setFillColor(...WHITE);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, fareW, boxH, 2, 2, 'FD');

    doc.setFillColor(...SLATE_BG);
    doc.rect(margin + 0.2, y + 0.2, fareW - 0.4, 7.2, 'F');
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('FARE SUMMARY', margin + 4, y + 5);

    let fy = y + 11.5;
    fareRows.forEach(([label, val]) => {
      doc.setTextColor(...TEXT_MUTED);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.text(label, margin + 4, fy);
      doc.setTextColor(...TEXT_DARK);
      doc.setFont('courier', 'normal');
      doc.setFontSize(7.8);
      doc.text(val, margin + fareW - 4, fy, { align: 'right' });
      fy += 5;
    });

    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.4);
    doc.line(margin + 4, y + boxH - 8.5, margin + fareW - 4, y + boxH - 8.5);

    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.text('TOTAL FARE', margin + 4, y + boxH - 3.3);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10.5);
    doc.text(
      `${ticket.fare.currency || 'INR'} ${ticket.fare.totalFare || ticket.fare.baseFare}`,
      margin + fareW - 4,
      y + boxH - 3.2,
      { align: 'right' }
    );

    y += boxH + 6;
  }

  // ==================== 7. TERMS & CONDITIONS + SPECIAL FLIGHT REMARKS ====================
  const termsLines = agency.terms.filter((t) => t.trim().length > 0);
  const remarksText = (ticket.notes || '').trim();
  if (termsLines.length > 0 || remarksText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const wrappedTerms = termsLines.map((t, i) =>
      doc.splitTextToSize(`${i + 1}. ${t}`, contentWidth - 8)
    );
    const totalTermLines = wrappedTerms.reduce((acc, arr) => acc + arr.length, 0);

    let wrappedRemarks: string[] = [];
    if (remarksText) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.3);
      wrappedRemarks = doc.splitTextToSize(remarksText, contentWidth - 12);
    }
    const remarksH = remarksText ? 8.5 + wrappedRemarks.length * 3.8 + 3 : 0;
    const termsH = 10 + totalTermLines * 3.55 + remarksH;

    ensureSpace(termsH + 4);
    doc.setFillColor(...SLATE_BG);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y, contentWidth, termsH, 1.8, 1.8, 'FD');

    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.text('IMPORTANT TRAVEL INFORMATION & TERMS', margin + 4, y + 5.5);

    let ty = y + 9.6;

    if (remarksText) {
      const boxTop = ty - 2.2;
      const boxInnerH = 6.5 + wrappedRemarks.length * 3.8;
      doc.setFillColor(...GOLD_BG);
      doc.setDrawColor(...GOLD_BORDER);
      doc.setLineWidth(0.3);
      doc.roundedRect(margin + 3.5, boxTop, contentWidth - 7, boxInnerH, 1.2, 1.2, 'FD');

      doc.setTextColor(...GOLD_DARK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.text('SPECIAL FLIGHT REMARKS / PASSENGER REQUESTS', margin + 6, boxTop + 4);

      doc.setTextColor(...NAVY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.3);
      doc.text(wrappedRemarks, margin + 6, boxTop + 8);
      ty = boxTop + boxInnerH + 4;
    }

    doc.setTextColor(...TEXT_MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    wrappedTerms.forEach((lines) => {
      doc.text(lines, margin + 4, ty);
      ty += lines.length * 3.55;
    });
  }

  // ==================== 8. FOOTER ON EVERY PAGE ====================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const fy = pageHeight - 13;

    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(margin, fy, pageWidth - margin, fy);

    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.text(agency.name, margin, fy + 4.8);

    doc.setTextColor(...TEXT_MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    const footerContact = [
      agency.phone ? `Tel: ${agency.phone}` : '',
      agency.whatsapp ? `WhatsApp: ${agency.whatsapp}` : '',
      agency.email,
      agency.address && !agency.address.includes('Update agency address') ? agency.address : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
    doc.text(footerContact, margin, fy + 8.6, { maxWidth: contentWidth - 28 });

    doc.setTextColor(...TEXT_MUTED);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, fy + 6.4, { align: 'right' });
  }

  const pnrPart = sanitizeFilenameSegment(ticket.pnr || 'ITINERARY');
  const fileName = `MMS_AIR_TRAVELS_${pnrPart}.pdf`;
  return { doc, fileName };
}
