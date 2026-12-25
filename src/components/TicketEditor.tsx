import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { AirlineLogo } from './AirlineLogo';
import { AIRLINES, lookupAirline, lookupAirport } from '../data/airlines';
import { normalizeDateToDDMMMYYYY } from '../lib/parser';
import { FlightSegment, Passenger, TicketData } from '../types/ticket';

export type EditorTab = 'flights' | 'passengers' | 'booking' | 'fare';

interface TicketEditorProps {
  ticket: TicketData;
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  onChange: (updated: TicketData) => void;
}

// 14px–16px on mobile prevents iOS Safari auto-zoom on input focus; compact on laptop
const inputCls =
  'min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10 sm:min-h-[38px] sm:rounded-md sm:px-2.5 sm:py-1.5 sm:text-xs';
const labelCls = 'mb-1 block text-xs font-medium text-slate-600 sm:text-[11px] sm:font-semibold';

export function TicketEditor({
  ticket,
  activeTab,
  onTabChange,
  onChange,
}: TicketEditorProps) {
  const updateField = <K extends keyof TicketData>(key: K, value: TicketData[K]) => {
    onChange({ ...ticket, [key]: value });
  };

  const updateSegment = (index: number, patch: Partial<FlightSegment>) => {
    const next = ticket.segments.map((seg, i) =>
      i === index ? { ...seg, ...patch } : seg
    );
    updateField('segments', next);
  };

  const addSegment = () => {
    const prev = ticket.segments[ticket.segments.length - 1];
    const newSeg: FlightSegment = {
      id: `seg_${Date.now().toString(36)}`,
      airlineName: prev?.airlineName || '',
      airlineCode: prev?.airlineCode || '',
      flightNumber: '',
      originCode: prev?.destinationCode || '',
      originCity: prev?.destinationCity || '',
      originAirport: prev?.destinationAirport || '',
      originTerminal: prev?.destinationTerminal || '',
      destinationCode: '',
      destinationCity: '',
      destinationAirport: '',
      destinationTerminal: '',
      departureDate: prev?.arrivalDate || prev?.departureDate || '',
      departureTime: '',
      arrivalDate: prev?.arrivalDate || prev?.departureDate || '',
      arrivalTime: '',
      duration: '',
      cabinClass: prev?.cabinClass || 'Economy',
      aircraft: '',
      status: 'Confirmed',
      checkInBaggage: prev?.checkInBaggage || '',
      cabinBaggage: prev?.cabinBaggage || '',
      seatNumber: '',
      mealInfo: '',
      layoverDuration: '',
    };
    updateField('segments', [...ticket.segments, newSeg]);
  };

  const removeSegment = (index: number) => {
    if (ticket.segments.length <= 1) return;
    updateField(
      'segments',
      ticket.segments.filter((_, i) => i !== index)
    );
  };

  const updatePassenger = (index: number, patch: Partial<Passenger>) => {
    const next = ticket.passengers.map((p, i) =>
      i === index ? { ...p, ...patch } : p
    );
    updateField('passengers', next);
  };

  const updatePaxOverride = (
    paxIdx: number,
    segId: string,
    field: 'checkIn' | 'cabin' | 'seat' | 'meal',
    val: string
  ) => {
    const pax = ticket.passengers[paxIdx];
    const current = pax.segmentOverrides?.[segId] || { checkIn: '', cabin: '' };
    updatePassenger(paxIdx, {
      segmentOverrides: {
        ...pax.segmentOverrides,
        [segId]: { ...current, [field]: val },
      },
    });
  };

  const addPassenger = () => {
    const newPax: Passenger = {
      id: `pax_${Date.now().toString(36)}`,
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
    };
    updateField('passengers', [...ticket.passengers, newPax]);
  };

  const removePassenger = (index: number) => {
    if (ticket.passengers.length <= 1) return;
    updateField(
      'passengers',
      ticket.passengers.filter((_, i) => i !== index)
    );
  };

  const tabs: { id: EditorTab; label: string; shortLabel: string; count?: number }[] = [
    { id: 'flights', label: 'Flights & Baggage', shortLabel: 'Flights', count: ticket.segments.length },
    { id: 'passengers', label: 'Passengers', shortLabel: 'Passengers', count: ticket.passengers.length },
    { id: 'booking', label: 'Booking & PNR', shortLabel: 'PNR' },
    { id: 'fare', label: 'Fare & Notes', shortLabel: 'Fare' },
  ];

  const warningCountForTab = (tabId: EditorTab) =>
    ticket.warnings.filter((w) => w.targetTab === tabId && w.severity === 'warning').length;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Clean Responsive Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 bg-[#F8FAFC] sm:flex sm:overflow-x-auto sm:px-2 sm:pt-1.5">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          const warns = warningCountForTab(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1 border-b-2 px-2 py-2.5 text-xs font-semibold transition-colors sm:min-h-[40px] sm:justify-start sm:gap-1.5 sm:px-3.5 sm:rounded-t-lg whitespace-nowrap ${
                active
                  ? 'border-[#0B1F3A] bg-white text-[#0B1F3A]'
                  : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.label}</span>
              {typeof t.count === 'number' && (
                <span className="hidden font-mono text-[11px] text-slate-400 tabular-nums sm:inline">
                  ({t.count})
                </span>
              )}
              {warns > 0 && (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-label={`${warns} missing`} />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5">
        {/* TAB 1: FLIGHTS & BAGGAGE */}
        {activeTab === 'flights' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-600">
                Check Travel Date (<strong className="text-[#0B1F3A]">DD MMM YYYY</strong>),
                Sector, and separate Check-in &amp; Cabin KG.
              </p>
              <button
                type="button"
                onClick={addSegment}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] transition-colors hover:bg-[#0B1F3A] hover:text-white sm:min-h-[34px] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Connecting Flight</span>
              </button>
            </div>

            {ticket.segments.map((seg, idx) => (
              <div
                key={seg.id}
                className="space-y-4 rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <AirlineLogo
                      code={seg.airlineCode}
                      name={seg.airlineName}
                      size="sm"
                    />
                    <span className="truncate font-display text-sm font-bold text-[#0B1F3A] sm:text-xs">
                      Flight {idx + 1}
                      {seg.originCode || seg.destinationCode
                        ? ` · ${seg.originCode || '---'} → ${seg.destinationCode || '---'}`
                        : ''}
                    </span>
                  </div>
                  {ticket.segments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSegment(idx)}
                      className="inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-semibold text-red-700 hover:underline whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                {/* Priority Fields */}
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#E2C47F] bg-[#FBF7EE] p-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>Travel Date (DD MMM YYYY)</label>
                    <input
                      type="text"
                      value={seg.departureDate}
                      placeholder="28 JAN 2027"
                      onChange={(e) =>
                        updateSegment(idx, { departureDate: e.target.value.toUpperCase() })
                      }
                      onBlur={(e) => {
                        const norm = normalizeDateToDDMMMYYYY(e.target.value);
                        if (norm) updateSegment(idx, { departureDate: norm });
                      }}
                      className={`${inputCls} font-mono font-bold`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:col-span-1 lg:col-span-2">
                    <div>
                      <label className={labelCls}>From (IATA)</label>
                      <input
                        type="text"
                        maxLength={3}
                        value={seg.originCode}
                        placeholder="TRZ"
                        onChange={(e) => {
                          const code = e.target.value.toUpperCase();
                          const ap = lookupAirport(code);
                          updateSegment(idx, {
                            originCode: code,
                            ...(ap ? { originCity: ap.city, originAirport: ap.airport } : {}),
                          });
                        }}
                        className={`${inputCls} font-mono font-bold uppercase`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>To (IATA)</label>
                      <input
                        type="text"
                        maxLength={3}
                        value={seg.destinationCode}
                        placeholder="DXB"
                        onChange={(e) => {
                          const code = e.target.value.toUpperCase();
                          const ap = lookupAirport(code);
                          updateSegment(idx, {
                            destinationCode: code,
                            ...(ap ? { destinationCity: ap.city, destinationAirport: ap.airport } : {}),
                          });
                        }}
                        className={`${inputCls} font-mono font-bold uppercase`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 lg:col-span-1">
                    <div>
                      <label className={labelCls}>Check-in KG</label>
                      <input
                        type="text"
                        value={seg.checkInBaggage}
                        placeholder="30 KG"
                        onChange={(e) =>
                          updateSegment(idx, { checkInBaggage: e.target.value.toUpperCase() })
                        }
                        className={`${inputCls} font-mono font-bold`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Cabin KG</label>
                      <input
                        type="text"
                        value={seg.cabinBaggage}
                        placeholder="7 KG"
                        onChange={(e) =>
                          updateSegment(idx, { cabinBaggage: e.target.value.toUpperCase() })
                        }
                        className={`${inputCls} font-mono font-bold`}
                      />
                    </div>
                  </div>
                </div>

                {/* Airline & Flight Details */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>Airline</label>
                    <input
                      type="text"
                      list="mms-airlines-list"
                      value={seg.airlineName}
                      placeholder="Air India Express"
                      onChange={(e) => {
                        const name = e.target.value;
                        const found = lookupAirline(name);
                        updateSegment(idx, {
                          airlineName: name,
                          ...(found ? { airlineCode: found.code } : {}),
                        });
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:col-span-1 lg:col-span-2">
                    <div>
                      <label className={labelCls}>Code</label>
                      <input
                        type="text"
                        maxLength={3}
                        value={seg.airlineCode}
                        placeholder="IX"
                        onChange={(e) => {
                          const code = e.target.value.toUpperCase();
                          const found = lookupAirline(code);
                          const currentMatch = seg.airlineName ? lookupAirline(seg.airlineName) : undefined;
                          const shouldReplaceName =
                            found &&
                            found.code === code &&
                            (!seg.airlineName ||
                              (currentMatch && currentMatch.name.toLowerCase() === seg.airlineName.trim().toLowerCase()));
                          updateSegment(idx, {
                            airlineCode: code,
                            ...(shouldReplaceName ? { airlineName: found.name } : {}),
                          });
                        }}
                        className={`${inputCls} font-mono uppercase`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Flight No.</label>
                      <input
                        type="text"
                        value={seg.flightNumber}
                        placeholder="619"
                        onChange={(e) => updateSegment(idx, { flightNumber: e.target.value })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Cabin Class</label>
                    <input
                      type="text"
                      value={seg.cabinClass}
                      placeholder="Economy"
                      onChange={(e) => updateSegment(idx, { cabinClass: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Timings & Terminals */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>Departure Time</label>
                    <input
                      type="text"
                      value={seg.departureTime}
                      placeholder="00:45"
                      onChange={(e) => updateSegment(idx, { departureTime: e.target.value })}
                      className={`${inputCls} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Dep. Terminal</label>
                    <input
                      type="text"
                      value={seg.originTerminal}
                      placeholder="T1"
                      onChange={(e) => updateSegment(idx, { originTerminal: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Arrival Time</label>
                    <input
                      type="text"
                      value={seg.arrivalTime}
                      placeholder="03:55"
                      onChange={(e) => updateSegment(idx, { arrivalTime: e.target.value })}
                      className={`${inputCls} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Arr. Terminal</label>
                    <input
                      type="text"
                      value={seg.destinationTerminal}
                      placeholder="T2"
                      onChange={(e) => updateSegment(idx, { destinationTerminal: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Cities, Arrival Date & Duration */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>Origin City</label>
                    <input
                      type="text"
                      value={seg.originCity}
                      placeholder="Tiruchirappalli"
                      onChange={(e) => updateSegment(idx, { originCity: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Destination City</label>
                    <input
                      type="text"
                      value={seg.destinationCity}
                      placeholder="Dubai"
                      onChange={(e) => updateSegment(idx, { destinationCity: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Arrival Date</label>
                    <input
                      type="text"
                      value={seg.arrivalDate}
                      placeholder="28 JAN 2027"
                      onChange={(e) =>
                        updateSegment(idx, { arrivalDate: e.target.value.toUpperCase() })
                      }
                      onBlur={(e) => {
                        const norm = normalizeDateToDDMMMYYYY(e.target.value);
                        if (norm) updateSegment(idx, { arrivalDate: norm });
                      }}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Duration</label>
                    <input
                      type="text"
                      value={seg.duration}
                      placeholder="4h 20m"
                      onChange={(e) => updateSegment(idx, { duration: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Optional Extras */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>Aircraft</label>
                    <input
                      type="text"
                      value={seg.aircraft}
                      placeholder="A320 / B777"
                      onChange={(e) => updateSegment(idx, { aircraft: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Seat</label>
                    <input
                      type="text"
                      value={seg.seatNumber}
                      placeholder="12A"
                      onChange={(e) => updateSegment(idx, { seatNumber: e.target.value.toUpperCase() })}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Meal</label>
                    <input
                      type="text"
                      value={seg.mealInfo}
                      placeholder="VGML / MOML"
                      onChange={(e) => updateSegment(idx, { mealInfo: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      {idx > 0 ? 'Transit / Layover' : 'Status'}
                    </label>
                    {idx > 0 ? (
                      <input
                        type="text"
                        value={seg.layoverDuration}
                        placeholder="2h 15m in DXB"
                        onChange={(e) => updateSegment(idx, { layoverDuration: e.target.value })}
                        className={inputCls}
                      />
                    ) : (
                      <input
                        type="text"
                        value={seg.status}
                        placeholder="Confirmed"
                        onChange={(e) => updateSegment(idx, { status: e.target.value })}
                        className={inputCls}
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Special Flight Remarks / Passenger Requests (shown in Terms section) */}
            <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5 sm:p-4">
              <label htmlFor="special-flight-remarks" className={labelCls}>
                Special Flight Remarks / Passenger Requests
              </label>
              <p className="mb-2 text-[11px] text-slate-500">
                Displayed directly inside the Itinerary Terms section on preview and PDF.
              </p>
              <textarea
                id="special-flight-remarks"
                rows={2}
                value={ticket.notes}
                placeholder="e.g. Wheelchair assistance requested, OK to Board confirmed, vegetarian meal…"
                onChange={(e) => updateField('notes', e.target.value)}
                className={inputCls}
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  'OK to Board confirmed',
                  'Wheelchair assistance requested',
                  'Special meal requested',
                  'Meet & assist requested',
                  'Transit visa verified',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const existing = ticket.notes.trim();
                      if (existing.toLowerCase().includes(preset.toLowerCase())) return;
                      updateField('notes', existing ? `${existing}; ${preset}` : preset);
                    }}
                    className="min-h-[32px] rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-[#0B1F3A] hover:text-[#0B1F3A]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <datalist id="mms-airlines-list">
              {AIRLINES.map((a) => (
                <option key={a.code} value={a.name}>
                  {a.code}
                </option>
              ))}
            </datalist>
          </div>
        )}

        {/* TAB 2: PASSENGERS */}
        {activeTab === 'passengers' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-600">
                Edit passenger details or set separate baggage KG per passenger and sector.
              </p>
              <button
                type="button"
                onClick={addPassenger}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] transition-colors hover:bg-[#0B1F3A] hover:text-white sm:min-h-[34px] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Passenger</span>
              </button>
            </div>

            {ticket.passengers.map((pax, pIdx) => (
              <div
                key={pax.id}
                className="space-y-3 rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5 sm:p-4"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-display text-sm font-bold text-[#0B1F3A] sm:text-xs">
                    Passenger {pIdx + 1}
                    {pax.fullName ? ` · ${pax.fullName}` : ''}
                  </span>
                  {ticket.passengers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePassenger(pIdx)}
                      className="inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-semibold text-red-700 hover:underline whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                  <div>
                    <label className={labelCls}>Title</label>
                    <select
                      value={pax.title}
                      onChange={(e) => updatePassenger(pIdx, { title: e.target.value })}
                      className={inputCls}
                    >
                      <option value="">—</option>
                      <option value="MR">MR</option>
                      <option value="MRS">MRS</option>
                      <option value="MS">MS</option>
                      <option value="MISS">MISS</option>
                      <option value="MSTR">MSTR</option>
                      <option value="DR">DR</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelCls}>Full Name</label>
                    <input
                      type="text"
                      value={pax.fullName}
                      placeholder="Full name as on passport"
                      onChange={(e) =>
                        updatePassenger(pIdx, { fullName: e.target.value.toUpperCase() })
                      }
                      className={`${inputCls} font-semibold uppercase`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Type</label>
                    <select
                      value={pax.type}
                      onChange={(e) =>
                        updatePassenger(pIdx, {
                          type: e.target.value as Passenger['type'],
                        })
                      }
                      className={inputCls}
                    >
                      <option value="Adult">Adult</option>
                      <option value="Child">Child</option>
                      <option value="Infant">Infant</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div>
                    <label className={labelCls}>E-Ticket Number</label>
                    <input
                      type="text"
                      value={pax.ticketNumber}
                      placeholder="603-2116104387"
                      onChange={(e) => updatePassenger(pIdx, { ticketNumber: e.target.value })}
                      className={`${inputCls} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Passport No.</label>
                    <input
                      type="text"
                      value={pax.passportNumber}
                      placeholder="Optional"
                      onChange={(e) =>
                        updatePassenger(pIdx, { passportNumber: e.target.value.toUpperCase() })
                      }
                      className={`${inputCls} font-mono uppercase`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Seat</label>
                    <input
                      type="text"
                      value={pax.defaultSeat}
                      placeholder="12A"
                      onChange={(e) =>
                        updatePassenger(pIdx, { defaultSeat: e.target.value.toUpperCase() })
                      }
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Meal</label>
                    <input
                      type="text"
                      value={pax.defaultMeal}
                      placeholder="MOML / VGML"
                      onChange={(e) => updatePassenger(pIdx, { defaultMeal: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                {ticket.segments.length > 0 && (
                  <div className="border-t border-slate-200 pt-2.5">
                    <div className="mb-2 text-xs font-medium text-slate-500 sm:text-[11px]">
                      Per-Segment Baggage Override (optional)
                    </div>
                    <div className="space-y-2">
                      {ticket.segments.map((seg, sIdx) => {
                        const ov = pax.segmentOverrides?.[seg.id] || { checkIn: '', cabin: '' };
                        return (
                          <div
                            key={seg.id}
                            className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[110px_1fr_1fr]"
                          >
                            <span className="font-mono text-xs font-semibold text-[#0B1F3A] sm:text-[11px]">
                              F{sIdx + 1}: {seg.originCode || '---'}→{seg.destinationCode || '---'}
                            </span>
                            <input
                              type="text"
                              value={ov.checkIn}
                              placeholder={`Check-in (${seg.checkInBaggage || 'Default'})`}
                              onChange={(e) =>
                                updatePaxOverride(
                                  pIdx,
                                  seg.id,
                                  'checkIn',
                                  e.target.value.toUpperCase()
                                )
                              }
                              className={`${inputCls} font-mono`}
                            />
                            <input
                              type="text"
                              value={ov.cabin}
                              placeholder={`Cabin (${seg.cabinBaggage || 'Default'})`}
                              onChange={(e) =>
                                updatePaxOverride(
                                  pIdx,
                                  seg.id,
                                  'cabin',
                                  e.target.value.toUpperCase()
                                )
                              }
                              className={`${inputCls} font-mono`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: BOOKING & PNR */}
        {activeTab === 'booking' && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={labelCls}>PNR / Booking Reference</label>
              <input
                type="text"
                value={ticket.pnr}
                placeholder="e.g. KB7ERN"
                onChange={(e) => updateField('pnr', e.target.value.toUpperCase())}
                className={`${inputCls} font-mono font-bold uppercase tracking-wider`}
              />
            </div>
            <div>
              <label className={labelCls}>Airline / Agency Ref (optional)</label>
              <input
                type="text"
                value={ticket.airlineLocator}
                placeholder="Optional"
                onChange={(e) => updateField('airlineLocator', e.target.value.toUpperCase())}
                className={`${inputCls} font-mono uppercase`}
              />
            </div>
            <div>
              <label className={labelCls}>Booking Status</label>
              <select
                value={ticket.bookingStatus}
                onChange={(e) => updateField('bookingStatus', e.target.value)}
                className={inputCls}
              >
                <option value="">Unspecified</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Ticketed">Ticketed</option>
                <option value="On Hold">On Hold</option>
                <option value="Pending">Pending</option>
                <option value="Waitlisted">Waitlisted</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Trip Type</label>
              <select
                value={ticket.tripType}
                onChange={(e) =>
                  updateField('tripType', e.target.value as TicketData['tripType'])
                }
                className={inputCls}
              >
                <option value="One-Way">One-Way</option>
                <option value="Round-Trip">Round-Trip</option>
                <option value="Connecting">Connecting</option>
                <option value="Multi-City">Multi-City</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Booking / Issue Date</label>
              <input
                type="text"
                value={ticket.bookingDate}
                placeholder="23 DEC 2026"
                onChange={(e) => updateField('bookingDate', e.target.value.toUpperCase())}
                onBlur={(e) => {
                  const norm = normalizeDateToDDMMMYYYY(e.target.value);
                  if (norm) updateField('bookingDate', norm);
                }}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Source Portal / Airline</label>
              <input
                type="text"
                value={ticket.bookingPortal}
                placeholder="Akbar / Riya / Alhind"
                onChange={(e) => updateField('bookingPortal', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* TAB 4: FARE & NOTES */}
        {activeTab === 'fare' && (
          <div className="space-y-4">
            <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
              <div>
                <div className="font-semibold text-[#0B1F3A]">Show Fare on Ticket &amp; PDF</div>
                <div className="text-[11px] text-slate-500">
                  Turn off to hide fare amounts on the customer copy.
                </div>
              </div>
              <input
                type="checkbox"
                checked={ticket.fare.showFareOnTicket}
                onChange={(e) =>
                  updateField('fare', {
                    ...ticket.fare,
                    showFareOnTicket: e.target.checked,
                  })
                }
                className="h-5 w-5 shrink-0 accent-[#0B1F3A] sm:h-4 sm:w-4"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Currency</label>
                <select
                  value={ticket.fare.currency}
                  onChange={(e) =>
                    updateField('fare', { ...ticket.fare, currency: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="INR">INR</option>
                  <option value="AED">AED</option>
                  <option value="SAR">SAR</option>
                  <option value="QAR">QAR</option>
                  <option value="OMR">OMR</option>
                  <option value="KWD">KWD</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                  <option value="LKR">LKR</option>
                  <option value="SGD">SGD</option>
                  <option value="MYR">MYR</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Base Fare</label>
                <input
                  type="text"
                  value={ticket.fare.baseFare}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('fare', { ...ticket.fare, baseFare: e.target.value })
                  }
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Taxes &amp; Fees</label>
                <input
                  type="text"
                  value={ticket.fare.taxesAndFees}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('fare', { ...ticket.fare, taxesAndFees: e.target.value })
                  }
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Service Fee</label>
                <input
                  type="text"
                  value={ticket.fare.serviceFee}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('fare', { ...ticket.fare, serviceFee: e.target.value })
                  }
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Discount</label>
                <input
                  type="text"
                  value={ticket.fare.discount}
                  placeholder="0"
                  onChange={(e) =>
                    updateField('fare', { ...ticket.fare, discount: e.target.value })
                  }
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Total Fare</label>
                <input
                  type="text"
                  value={ticket.fare.totalFare}
                  placeholder="20,179"
                  onChange={(e) =>
                    updateField('fare', { ...ticket.fare, totalFare: e.target.value })
                  }
                  className={`${inputCls} font-mono font-bold tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>
                Special Flight Remarks / Passenger Requests
              </label>
              <p className="mb-1.5 text-[11px] text-slate-500">
                Shown inside the Itinerary Terms section (synced with Flights tab).
              </p>
              <textarea
                rows={3}
                value={ticket.notes}
                placeholder="e.g. OK to Board confirmed, wheelchair assistance requested…"
                onChange={(e) => updateField('notes', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
