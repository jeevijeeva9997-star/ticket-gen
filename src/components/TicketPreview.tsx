import { useEffect, useState } from 'react';
import { Check, Copy, Plane, ShieldAlert, X } from 'lucide-react';
import { AirlineLogo } from './AirlineLogo';
import { lookupAirline } from '../data/airlines';
import { AgencyConfig, TicketData } from '../types/ticket';
import { buildQrPayload, generateQrCodeDataUrl, MMS_LOGO_URL } from '../lib/branding';

interface TicketPreviewProps {
  ticket: TicketData;
  agency: AgencyConfig;
  darkMode?: boolean;
}

function baggageText(value?: string): { text: string; missing: boolean } {
  const clean = (value || '').trim();
  if (!clean) return { text: 'BAGGAGE NOT SPECIFIED', missing: true };
  return { text: clean.toUpperCase(), missing: false };
}

export function TicketPreview({ ticket, agency, darkMode = false }: TicketPreviewProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [copiedQr, setCopiedQr] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const qrPayload = buildQrPayload(ticket, agency);

  useEffect(() => {
    let active = true;
    generateQrCodeDataUrl(qrPayload)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const showFare = ticket.fare.showFareOnTicket && (ticket.fare.totalFare || ticket.fare.baseFare);
  const statusStr = (ticket.bookingStatus || 'UNSPECIFIED').toUpperCase();
  const isConfirmed = /CONFIRM|TICKET/i.test(statusStr);
  const hasRemarks = Boolean(ticket.notes?.trim());

  // Theme tokens: high-contrast Dark Navy preview mode always reverts to crisp white on print
  const sheetCls = darkMode
    ? 'border-[#1E3A5F] bg-[#071426] text-slate-100 print:border-slate-200 print:bg-white print:text-[#0F1E33]'
    : 'border-slate-200 bg-white text-[#0F1E33]';
  const cardCls = darkMode
    ? 'border-[#23436D] bg-[#0E2442] print:border-slate-200 print:bg-white'
    : 'border-slate-200 bg-white';
  const subHeaderCls = darkMode
    ? 'border-[#23436D] bg-[#122C50] text-slate-100 print:border-slate-200 print:bg-[#F8FAFC] print:text-[#0B1F3A]'
    : 'border-slate-200 bg-[#F8FAFC] text-[#0B1F3A]';
  const subtleStripCls = darkMode
    ? 'border-[#23436D] bg-[#0B1D36] text-slate-200 print:border-slate-100 print:bg-[#FAFBFC] print:text-slate-600'
    : 'border-slate-100 bg-[#FAFBFC] text-slate-600';
  const headingCls = darkMode ? 'text-white print:text-[#0B1F3A]' : 'text-[#0B1F3A]';
  const bodyCls = darkMode ? 'text-slate-200 print:text-slate-700' : 'text-slate-700';
  const mutedCls = darkMode ? 'text-slate-300 print:text-slate-500' : 'text-slate-500';
  const dividerCls = darkMode ? 'border-[#23436D] print:border-slate-200' : 'border-slate-200';
  const softDividerCls = darkMode ? 'border-[#1E3B61] print:border-slate-100' : 'border-slate-100';
  const goldLabelCls = darkMode ? 'text-[#E2C47F] print:text-[#7A591B]' : 'text-[#7A591B]';
  const missingCls = darkMode ? 'text-amber-300 print:text-amber-800' : 'text-amber-800';
  const highlightEvenCls = darkMode ? 'bg-[#10294A] print:bg-[#FBF7EE]' : 'bg-[#FBF7EE]';
  const highlightOddCls = darkMode ? 'bg-[#0B1F3A] print:bg-white' : 'bg-white';
  const remarksBoxCls = darkMode
    ? 'border-[#C59B43]/70 bg-[#152E52] print:border-[#E2C47F] print:bg-[#FBF7EE]'
    : 'border-[#E2C47F] bg-[#FBF7EE]';
  const termsBoxCls = darkMode
    ? 'border-[#23436D] bg-[#0E2442] print:border-slate-200 print:bg-[#F8FAFC]'
    : 'border-slate-200 bg-[#F8FAFC]';

  return (
    <div
      id="mms-ticket-print-area"
      className={`print-ticket-sheet mx-auto w-full max-w-[820px] overflow-hidden rounded-xl border shadow-sm transition-colors ${sheetCls}`}
    >
      {/* 1. Navy & Gold Brand Header */}
      <div className="relative bg-[#0B1F3A] px-4 py-4 text-white sm:px-6 sm:py-5">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-48 opacity-25 sm:block"
          style={{
            background:
              'linear-gradient(135deg, transparent 35%, #1D3E6B 35%, #1D3E6B 100%)',
          }}
        />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            {!logoFailed ? (
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-white p-0.5 ring-2 ring-[#E2C47F] sm:h-16 sm:w-16">
                <img
                  src={MMS_LOGO_URL}
                  alt="MMS Air Travels Official Logo"
                  onError={() => setLogoFailed(true)}
                  className="h-full w-full rounded-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#E2C47F] bg-[#132D52] font-display text-xs font-extrabold text-[#E2C47F] sm:h-16 sm:w-16 sm:text-sm">
                MMS
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold leading-tight tracking-wide text-white sm:text-2xl">
                {agency.name || 'MMS AIR TRAVELS'}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-[#E2C47F] sm:text-xs">
                {agency.tagline}
              </p>
              <p className="mt-1 break-words text-[10.5px] text-slate-200 sm:text-[11px]">
                {[agency.phone, agency.email, agency.website].filter(Boolean).join('  ·  ')}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-baseline justify-between gap-2 border-t border-white/15 pt-2.5 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
            <div>
              <div className="text-[9.5px] font-bold tracking-[0.12em] text-[#E2C47F] sm:text-[10px]">
                MMS AIR TRAVELS
              </div>
              <div className="font-display text-xs font-extrabold leading-tight tracking-wide text-white sm:mt-0.5 sm:text-sm">
                ITINERARY / BOOKING COPY
              </div>
            </div>
            <div className="text-[10px] text-slate-300 sm:mt-1">
              Not an airline-issued ticket
            </div>
          </div>
        </div>
      </div>
      <div className="h-[3px] w-full bg-gradient-to-r from-[#997023] via-[#E2C47F] to-[#B88A32]" />

      <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-6">
        {/* 2. Booking Reference + QR Code Strip */}
        <div
          className={`print-break-avoid grid grid-cols-1 gap-4 rounded-lg border p-3.5 sm:grid-cols-[1.1fr_1fr_auto] sm:items-center sm:p-4 ${cardCls}`}
        >
          <div className={`border-b pb-3 sm:border-r sm:border-b-0 sm:pr-4 sm:pb-0 ${softDividerCls}`}>
            <div className={`text-[10px] font-bold tracking-[0.12em] ${mutedCls}`}>
              PNR / BOOKING REFERENCE
            </div>
            <div className={`mt-0.5 font-mono text-2xl font-bold tracking-wider tabular-nums sm:mt-1 sm:text-3xl ${darkMode ? 'text-[#F2D89B] print:text-[#0B1F3A]' : 'text-[#0B1F3A]'}`}>
              {ticket.pnr?.trim() || 'PENDING'}
            </div>
            <div className={`mt-1 text-[11px] ${mutedCls}`}>
              {ticket.airlineLocator && ticket.airlineLocator !== ticket.pnr
                ? `Agency / Airline Ref: ${ticket.airlineLocator}`
                : `${ticket.tripType} · ${ticket.passengers.length} Passenger${ticket.passengers.length === 1 ? '' : 's'}`}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
            <div>
              <div className={`text-[10px] font-bold tracking-wide ${mutedCls}`}>
                STATUS
              </div>
              <div
                className={`mt-0.5 inline-block rounded px-2 py-0.5 text-[10.5px] font-bold ${
                  isConfirmed
                    ? darkMode
                      ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200 print:border-0 print:bg-emerald-50 print:text-emerald-800'
                      : 'bg-emerald-50 text-emerald-800'
                    : darkMode
                    ? 'border border-amber-400/40 bg-amber-500/20 text-amber-200 print:border-0 print:bg-amber-50 print:text-amber-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {statusStr}
              </div>
            </div>

            <div>
              <div className={`text-[10px] font-bold tracking-wide ${mutedCls}`}>
                PRIMARY TICKET
              </div>
              <div className={`mt-0.5 break-all font-mono text-[11px] font-semibold tabular-nums ${headingCls}`}>
                {ticket.passengers[0]?.ticketNumber || 'Not specified'}
              </div>
            </div>

            <div>
              <div className={`text-[10px] font-bold tracking-wide ${mutedCls}`}>
                ISSUE DATE
              </div>
              <div className={`mt-0.5 text-[11px] font-semibold tabular-nums ${bodyCls}`}>
                {ticket.bookingDate || 'Not specified'}
              </div>
            </div>

            <div>
              <div className={`text-[10px] font-bold tracking-wide ${mutedCls}`}>
                FLIGHTS / PAX
              </div>
              <div className={`mt-0.5 text-[11px] font-semibold tabular-nums ${bodyCls}`}>
                {ticket.segments.length} Flight{ticket.segments.length === 1 ? '' : 's'} · {ticket.passengers.length} Pax
              </div>
            </div>
          </div>

          <div
            className={`flex items-center gap-3 border-t pt-3 sm:flex-col sm:justify-center sm:gap-1.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4 ${softDividerCls}`}
          >
            {qrDataUrl ? (
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                title="Tap to enlarge QR code for scanning"
                className="shrink-0 rounded bg-white p-0.5 shadow-xs transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B43] print:pointer-events-none"
              >
                <img
                  src={qrDataUrl}
                  alt="Booking reference QR code"
                  style={{ imageRendering: 'pixelated' }}
                  className="h-[88px] w-[88px] sm:h-[96px] sm:w-[96px]"
                />
              </button>
            ) : (
              <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-[10px] text-slate-400 sm:h-[96px] sm:w-[96px]">
                QR
              </div>
            )}
            <div className="text-left sm:text-center">
              <div className={`text-[10px] font-bold tracking-wider ${mutedCls}`}>
                SCAN DETAILS
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className={`no-print mt-0.5 text-[10px] font-semibold underline underline-offset-2 ${darkMode ? 'text-[#E2C47F]' : 'text-[#0B1F3A]'}`}
              >
                Tap to enlarge
              </button>
            </div>
          </div>
        </div>

        {/* 3. LARGE HIGHLIGHT SECTION: TRAVEL DATE | SECTOR | BAGGAGE KG */}
        <section className={`print-break-avoid overflow-hidden rounded-lg border ${darkMode ? 'border-[#C59B43] print:border-[#E2C47F]' : 'border-[#E2C47F]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B1F3A] px-3.5 py-2 sm:px-4">
            <span className="text-[10.5px] font-bold tracking-[0.1em] text-[#E2C47F] sm:text-[11px]">
              TRAVEL DATE  |  SECTOR  |  BAGGAGE KG
            </span>
            {ticket.segments.length > 1 && (
              <span className="text-[10.5px] font-medium text-slate-300">
                {ticket.segments.length} Segments
              </span>
            )}
          </div>

          {ticket.segments.length === 0 ? (
            <div className={`px-4 py-5 text-center text-xs font-semibold sm:text-sm ${highlightEvenCls} ${missingCls}`}>
              No flight segments added yet.
            </div>
          ) : (
            <div className={`divide-y ${darkMode ? 'divide-[#C59B43]/50 print:divide-[#E2C47F]' : 'divide-[#E2C47F]'}`}>
              {ticket.segments.map((seg, idx) => {
                const checkIn = baggageText(seg.checkInBaggage);
                const cabin = baggageText(seg.cabinBaggage);
                return (
                  <div
                    key={seg.id}
                    className={`grid grid-cols-2 gap-x-3 gap-y-3 px-3.5 py-3 sm:grid-cols-4 sm:gap-0 sm:px-4 sm:py-3.5 ${
                      idx % 2 === 0 ? highlightEvenCls : highlightOddCls
                    }`}
                  >
                    <div className={`sm:border-r sm:pr-3 ${darkMode ? 'sm:border-[#C59B43]/40 sm:print:border-[#E2C47F]/80' : 'sm:border-[#E2C47F]/80'}`}>
                      <div className={`text-[9.5px] font-bold tracking-wider sm:text-[10px] ${goldLabelCls}`}>
                        {ticket.segments.length > 1
                          ? `FLIGHT ${idx + 1} DATE`
                          : 'TRAVEL DATE'}
                      </div>
                      <div className={`mt-0.5 font-display text-base font-extrabold tracking-tight tabular-nums sm:mt-1 sm:text-[18px] ${headingCls}`}>
                        {seg.departureDate?.trim() || 'NOT SPECIFIED'}
                      </div>
                    </div>

                    <div className={`sm:border-r sm:px-3 ${darkMode ? 'sm:border-[#C59B43]/40 sm:print:border-[#E2C47F]/80' : 'sm:border-[#E2C47F]/80'}`}>
                      <div className={`text-[9.5px] font-bold tracking-wider sm:text-[10px] ${goldLabelCls}`}>
                        SECTOR
                      </div>
                      <div className={`mt-0.5 font-display text-base font-extrabold tracking-tight sm:mt-1 sm:text-[19px] ${headingCls}`}>
                        {seg.originCode || '---'}
                        <span className={`mx-1 ${darkMode ? 'text-[#E2C47F] print:text-[#B88A32]' : 'text-[#B88A32]'}`}>→</span>
                        {seg.destinationCode || '---'}
                      </div>
                    </div>

                    <div className={`sm:border-r sm:px-3 ${darkMode ? 'sm:border-[#C59B43]/40 sm:print:border-[#E2C47F]/80' : 'sm:border-[#E2C47F]/80'}`}>
                      <div className={`text-[9.5px] font-bold tracking-wider sm:text-[10px] ${goldLabelCls}`}>
                        CHECK-IN KG
                      </div>
                      <div
                        className={`mt-0.5 font-display font-extrabold tracking-tight sm:mt-1 ${
                          checkIn.missing
                            ? `text-[11px] leading-snug ${missingCls}`
                            : `text-base sm:text-[18px] ${headingCls}`
                        }`}
                      >
                        {checkIn.text}
                      </div>
                    </div>

                    <div className="sm:pl-3">
                      <div className={`text-[9.5px] font-bold tracking-wider sm:text-[10px] ${goldLabelCls}`}>
                        CABIN KG
                      </div>
                      <div
                        className={`mt-0.5 font-display font-extrabold tracking-tight sm:mt-1 ${
                          cabin.missing
                            ? `text-[11px] leading-snug ${missingCls}`
                            : `text-base sm:text-[18px] ${headingCls}`
                        }`}
                      >
                        {cabin.text}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Flight Itinerary Cards */}
        {ticket.segments.length > 0 && (
          <section className="space-y-3">
            <div className={`flex items-center justify-between border-b pb-1.5 ${dividerCls}`}>
              <h3 className={`font-display text-sm font-bold ${headingCls}`}>
                Flight Itinerary
              </h3>
              <span className={`text-[11px] ${mutedCls}`}>Local airport times</span>
            </div>

            {ticket.segments.map((seg, idx) => {
              const airlineMeta = lookupAirline(seg.airlineCode || seg.airlineName);
              const badgeColor = airlineMeta?.accentHex || '#132D52';
              const checkIn = baggageText(seg.checkInBaggage);
              const cabin = baggageText(seg.cabinBaggage);

              return (
                <div key={seg.id} className="space-y-2.5">
                  {idx > 0 && seg.layoverDuration && (
                    <div
                      className={`print-break-avoid mx-auto max-w-md rounded-md border px-3 py-1.5 text-center text-[11px] font-bold tracking-wide ${remarksBoxCls} ${goldLabelCls}`}
                    >
                      TRANSIT · {seg.layoverDuration.toUpperCase()}
                    </div>
                  )}

                  <div className={`print-break-avoid overflow-hidden rounded-lg border ${cardCls}`}>
                    <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 sm:px-4 ${subHeaderCls}`}>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <AirlineLogo
                          code={seg.airlineCode}
                          name={seg.airlineName}
                          accentHex={badgeColor}
                          size="md"
                        />
                        <span className={`font-display text-xs font-bold sm:text-sm ${headingCls}`}>
                          {seg.airlineName || 'Airline Not Specified'}
                        </span>
                        <span className={darkMode ? 'text-slate-500 print:text-slate-300' : 'text-slate-300'}>·</span>
                        <span className={`font-mono text-xs font-bold tabular-nums ${darkMode ? 'text-[#E2C47F] print:text-[#0B1F3A]' : 'text-[#0B1F3A]'}`}>
                          {`${seg.airlineCode} ${seg.flightNumber}`.trim() || 'TBD'}
                        </span>
                      </div>
                      <div className={`text-[11px] font-medium ${mutedCls}`}>
                        {[seg.cabinClass, seg.aircraft, seg.status?.toUpperCase()]
                          .filter(Boolean)
                          .join(' · ') || `Segment ${idx + 1}`}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 px-3.5 py-3.5 sm:grid-cols-[1.2fr_0.85fr_1.2fr] sm:items-center sm:px-4 sm:py-4">
                      {/* Origin */}
                      <div className="flex items-start justify-between gap-2 sm:block">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className={`font-display text-2xl font-extrabold ${headingCls}`}>
                              {seg.originCode || '---'}
                            </span>
                            <span className={`font-mono text-lg font-bold tabular-nums ${darkMode ? 'text-[#F2D89B] print:text-[#0B1F3A]' : 'text-[#0B1F3A]'}`}>
                              {seg.departureTime || '--:--'}
                            </span>
                          </div>
                          <div className={`mt-0.5 text-xs font-bold tabular-nums ${bodyCls}`}>
                            {seg.departureDate || 'Date not specified'}
                          </div>
                        </div>
                        <div className={`max-w-[150px] text-right text-[11px] sm:mt-0.5 sm:max-w-none sm:text-left ${mutedCls}`}>
                          {[
                            seg.originCity,
                            seg.originTerminal
                              ? `Terminal ${seg.originTerminal.replace(/^T/i, '')}`
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Departure pending'}
                        </div>
                      </div>

                      {/* Route Connector */}
                      <div className="flex items-center justify-center gap-3 text-center sm:flex-col sm:gap-1">
                        <div className={`text-[11px] font-bold tabular-nums ${bodyCls}`}>
                          {seg.duration || 'Non-stop'}
                        </div>
                        <div className="flex max-w-[180px] flex-1 items-center gap-1.5 sm:w-full">
                          <span className={`h-2 w-2 rounded-full ${darkMode ? 'bg-[#E2C47F] print:bg-[#B88A32]' : 'bg-[#B88A32]'}`} />
                          <span className={`h-[2px] flex-1 bg-gradient-to-r ${darkMode ? 'from-[#E2C47F] to-white print:from-[#B88A32] print:to-[#0B1F3A]' : 'from-[#B88A32] to-[#0B1F3A]'}`} />
                          <Plane className={`h-3.5 w-3.5 shrink-0 rotate-45 ${headingCls}`} />
                        </div>
                        <div className={`text-[10px] font-medium ${darkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                          {idx + 1} / {ticket.segments.length}
                        </div>
                      </div>

                      {/* Destination */}
                      <div className="flex items-start justify-between gap-2 sm:block sm:text-right">
                        <div>
                          <div className="flex items-baseline gap-2 sm:justify-end">
                            <span className={`font-mono text-lg font-bold tabular-nums ${darkMode ? 'text-[#F2D89B] print:text-[#0B1F3A]' : 'text-[#0B1F3A]'}`}>
                              {seg.arrivalTime || '--:--'}
                            </span>
                            <span className={`font-display text-2xl font-extrabold ${headingCls}`}>
                              {seg.destinationCode || '---'}
                            </span>
                          </div>
                          <div className={`mt-0.5 text-xs font-bold tabular-nums ${bodyCls}`}>
                            {seg.arrivalDate || seg.departureDate || 'Date not specified'}
                          </div>
                        </div>
                        <div className={`max-w-[150px] text-right text-[11px] sm:mt-0.5 sm:max-w-none ${mutedCls}`}>
                          {[
                            seg.destinationCity,
                            seg.destinationTerminal
                              ? `Terminal ${seg.destinationTerminal.replace(/^T/i, '')}`
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Arrival pending'}
                        </div>
                      </div>
                    </div>

                    <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2 text-[11px] sm:px-4 ${subtleStripCls}`}>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>
                          <span className={mutedCls}>Check-in: </span>
                          <strong className={checkIn.missing ? missingCls : headingCls}>
                            {checkIn.text}
                          </strong>
                        </span>
                        <span>
                          <span className={mutedCls}>Cabin: </span>
                          <strong className={cabin.missing ? missingCls : headingCls}>
                            {cabin.text}
                          </strong>
                        </span>
                      </div>
                      <div className={`flex flex-wrap items-center gap-x-3 ${mutedCls}`}>
                        {seg.seatNumber && <span>Seat: <strong className={headingCls}>{seg.seatNumber}</strong></span>}
                        {seg.mealInfo && <span>Meal: <strong className={headingCls}>{seg.mealInfo}</strong></span>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* 5. Passenger Details — Stacked cards on mobile, clean table on tablet/laptop/print */}
        <section className="print-break-avoid">
          <div className={`mb-2 flex items-center justify-between border-b pb-1.5 ${dividerCls}`}>
            <h3 className={`font-display text-sm font-bold ${headingCls}`}>
              Passengers ({ticket.passengers.length})
            </h3>
          </div>

          {/* Mobile cards */}
          <div className="space-y-2.5 sm:hidden print:hidden">
            {ticket.passengers.map((pax, idx) => {
              const s0 = ticket.segments[0];
              const ci = s0?.checkInBaggage?.trim() || 'NOT SPECIFIED';
              const cb = s0?.cabinBaggage?.trim() || 'NOT SPECIFIED';
              return (
                <div
                  key={pax.id}
                  className={`space-y-1.5 rounded-lg border p-3 text-xs ${cardCls}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className={`font-bold ${headingCls}`}>
                      {idx + 1}. {pax.title ? `${pax.title} ` : ''}
                      {pax.fullName || 'UNNAMED PASSENGER'}
                    </div>
                    <span className={`shrink-0 text-[11px] font-medium ${mutedCls}`}>
                      {pax.type}
                    </span>
                  </div>
                  <div className={`flex flex-wrap gap-x-3 gap-y-1 text-[11px] ${mutedCls}`}>
                    <span>
                      Ticket:{' '}
                      <strong className={`font-mono ${headingCls}`}>
                        {pax.ticketNumber || 'Not specified'}
                      </strong>
                    </span>
                    {pax.passportNumber && <span>PP: <strong className={`font-mono ${headingCls}`}>{pax.passportNumber}</strong></span>}
                    {pax.defaultSeat && <span>Seat: <strong className={`font-mono ${headingCls}`}>{pax.defaultSeat}</strong></span>}
                  </div>
                  <div className={`text-[11px] ${mutedCls}`}>
                    Check-in: <strong className={headingCls}>{ci}</strong>
                    <span className="mx-1.5 opacity-40">|</span>
                    Cabin: <strong className={headingCls}>{cb}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tablet / Desktop / Print Table */}
          <div className={`hidden overflow-x-auto rounded-lg border sm:block print:block ${dividerCls}`}>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className={`text-[10px] font-bold tracking-wider ${darkMode ? 'bg-[#132D52] text-[#E2C47F] print:bg-[#0B1F3A] print:text-white' : 'bg-[#0B1F3A] text-white'}`}>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">PASSENGER NAME</th>
                  <th className="px-3 py-2">TYPE</th>
                  <th className="px-3 py-2">E-TICKET NO.</th>
                  <th className="px-3 py-2">PASSPORT / SEAT</th>
                  <th className="px-3 py-2">BAGGAGE (CHECK-IN / CABIN)</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${darkMode ? 'divide-[#1E3B61] print:divide-slate-200' : 'divide-slate-200'}`}>
                {ticket.passengers.map((pax, idx) => {
                  const hasOverrides = ticket.segments.some(
                    (s) =>
                      pax.segmentOverrides?.[s.id]?.checkIn?.trim() ||
                      pax.segmentOverrides?.[s.id]?.cabin?.trim()
                  );
                  return (
                    <tr
                      key={pax.id}
                      className={
                        idx % 2 === 0
                          ? darkMode
                            ? 'bg-[#0E2442] print:bg-white'
                            : 'bg-white'
                          : darkMode
                          ? 'bg-[#0B1D36] print:bg-[#F8FAFC]'
                          : 'bg-[#F8FAFC]'
                      }
                    >
                      <td className={`px-3 py-2.5 font-semibold tabular-nums ${mutedCls}`}>
                        {idx + 1}
                      </td>
                      <td className={`px-3 py-2.5 font-bold ${headingCls}`}>
                        {pax.title ? `${pax.title} ` : ''}
                        {pax.fullName || 'UNNAMED PASSENGER'}
                      </td>
                      <td className={`px-3 py-2.5 ${bodyCls}`}>{pax.type}</td>
                      <td className={`px-3 py-2.5 font-mono text-[11px] font-semibold tabular-nums ${headingCls}`}>
                        {pax.ticketNumber || 'Not specified'}
                      </td>
                      <td className={`px-3 py-2.5 text-[11px] ${mutedCls}`}>
                        {[
                          pax.passportNumber ? `PP: ${pax.passportNumber}` : '',
                          pax.defaultSeat ? `Seat: ${pax.defaultSeat}` : '',
                          pax.defaultMeal || '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-[11px]">
                        {hasOverrides ? (
                          <div className="space-y-0.5">
                            {ticket.segments.map((s) => {
                              const ov = pax.segmentOverrides?.[s.id];
                              const ci = ov?.checkIn?.trim() || s.checkInBaggage?.trim() || 'NOT SPECIFIED';
                              const cb = ov?.cabin?.trim() || s.cabinBaggage?.trim() || 'NOT SPECIFIED';
                              return (
                                <div key={s.id} className="whitespace-nowrap">
                                  <span className={`font-mono font-semibold ${mutedCls}`}>
                                    {s.originCode || 'S'}-{s.destinationCode || 'D'}:
                                  </span>{' '}
                                  <strong className={headingCls}>{ci}</strong>
                                  <span className="mx-1 opacity-40">/</span>
                                  <strong className={headingCls}>{cb}</strong>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div>
                            <span className={mutedCls}>In: </span>
                            <strong className={headingCls}>
                              {ticket.segments[0]?.checkInBaggage?.trim() || 'NOT SPECIFIED'}
                            </strong>
                            <span className="mx-1.5 opacity-40">|</span>
                            <span className={mutedCls}>Cab: </span>
                            <strong className={headingCls}>
                              {ticket.segments[0]?.cabinBaggage?.trim() || 'NOT SPECIFIED'}
                            </strong>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Fare Summary (full width) */}
        {showFare && (
          <section className={`print-break-avoid overflow-hidden rounded-lg border ${cardCls}`}>
            <div className={`border-b px-4 py-2 text-[11px] font-bold tracking-wider ${subHeaderCls}`}>
              FARE SUMMARY
            </div>
            <div className="space-y-1.5 px-4 py-3 text-xs">
              {ticket.fare.baseFare && (
                <div className="flex justify-between">
                  <span className={mutedCls}>Base Fare</span>
                  <span className={`font-mono font-medium tabular-nums ${bodyCls}`}>
                    {ticket.fare.currency} {ticket.fare.baseFare}
                  </span>
                </div>
              )}
              {ticket.fare.taxesAndFees && (
                <div className="flex justify-between">
                  <span className={mutedCls}>Taxes &amp; Fees</span>
                  <span className={`font-mono font-medium tabular-nums ${bodyCls}`}>
                    {ticket.fare.currency} {ticket.fare.taxesAndFees}
                  </span>
                </div>
              )}
              {ticket.fare.serviceFee && ticket.fare.serviceFee !== '0' && (
                <div className="flex justify-between">
                  <span className={mutedCls}>Service Fee</span>
                  <span className={`font-mono font-medium tabular-nums ${bodyCls}`}>
                    {ticket.fare.currency} {ticket.fare.serviceFee}
                  </span>
                </div>
              )}
              {ticket.fare.discount && ticket.fare.discount !== '0' && (
                <div className="flex justify-between">
                  <span className={mutedCls}>Discount</span>
                  <span className={`font-mono font-medium tabular-nums ${darkMode ? 'text-emerald-300 print:text-emerald-700' : 'text-emerald-700'}`}>
                    - {ticket.fare.currency} {ticket.fare.discount}
                  </span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-[#C59B43] pt-2">
                <span className={`font-display text-xs font-extrabold tracking-wide ${headingCls}`}>
                  TOTAL FARE
                </span>
                <span className={`font-mono text-base font-bold tabular-nums ${darkMode ? 'text-[#F2D89B] print:text-[#0B1F3A]' : 'text-[#0B1F3A]'}`}>
                  {ticket.fare.currency} {ticket.fare.totalFare || ticket.fare.baseFare}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* 7. Terms & Conditions (includes Special Flight Remarks / Passenger Requests) */}
        <section className={`print-break-avoid rounded-lg border px-3.5 py-3 sm:px-4 ${termsBoxCls}`}>
          <div className={`mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider ${headingCls}`}>
            <ShieldAlert className={`h-3.5 w-3.5 shrink-0 ${darkMode ? 'text-[#E2C47F] print:text-[#997023]' : 'text-[#997023]'}`} />
            <span>IMPORTANT TRAVEL INFORMATION &amp; TERMS</span>
          </div>

          {hasRemarks && (
            <div className={`mb-2.5 rounded-md border px-3 py-2 ${remarksBoxCls}`}>
              <div className={`text-[10px] font-bold tracking-wider ${goldLabelCls}`}>
                SPECIAL FLIGHT REMARKS / PASSENGER REQUESTS
              </div>
              <p className={`mt-1 whitespace-pre-wrap text-[11.5px] font-medium leading-relaxed ${headingCls}`}>
                {ticket.notes.trim()}
              </p>
            </div>
          )}

          <ol className={`list-decimal space-y-1 pl-4 text-[10.5px] leading-relaxed ${mutedCls}`}>
            {agency.terms
              .filter((t) => t.trim())
              .map((term, i) => (
                <li key={i}>{term}</li>
              ))}
          </ol>
        </section>

        {/* 8. Footer */}
        <footer className="print-break-avoid border-t-2 border-[#B88A32] pt-3">
          <div className="flex flex-col gap-1 text-[11px] sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <div>
              <span className={`font-display font-bold ${headingCls}`}>
                {agency.name}
              </span>
              {agency.iataRef && (
                <span className={`ml-2 ${mutedCls}`}>· {agency.iataRef}</span>
              )}
            </div>
            <div className={bodyCls}>
              {[
                agency.phone ? `Tel: ${agency.phone}` : '',
                agency.email,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
          {agency.address && !agency.address.includes('Update agency address') && (
            <p className={`mt-1 text-[10.5px] ${mutedCls}`}>{agency.address}</p>
          )}
        </footer>
      </div>

      {/* Enlarged QR Code Modal for easy phone camera scanning */}
      {qrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged ticket QR code"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 text-[#0F1E33] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Ticket QR Code
                </h3>
                <p className="text-[11px] text-slate-500">
                  Point your phone camera or Google Lens here
                </p>
              </div>
              <button
                type="button"
                aria-label="Close QR preview"
                onClick={() => setQrModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {qrDataUrl && (
              <div className="my-4 flex justify-center rounded-lg border border-slate-200 bg-white p-3">
                <img
                  src={qrDataUrl}
                  alt="Enlarged ticket QR code"
                  style={{ imageRendering: 'pixelated' }}
                  className="h-56 w-56"
                />
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-slate-500">
                  TEXT STORED IN QR
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(qrPayload).catch(() => {});
                    setCopiedQr(true);
                    window.setTimeout(() => setCopiedQr(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B1F3A] hover:underline"
                >
                  {copiedQr ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#0B1F3A]">
                {qrPayload}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
