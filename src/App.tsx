import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MessageCircle,
  Moon,
  Printer,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react';
import { AgencySettings } from './components/AgencySettings';
import { EditorTab, TicketEditor } from './components/TicketEditor';
import { TicketPreview } from './components/TicketPreview';
import { UploadPanel } from './components/UploadPanel';
import { WhatsAppModal } from './components/WhatsAppModal';
import { getSampleConnectingTicket, getSampleIndigoTicket } from './data/sampleTickets';
import { DEFAULT_AGENCY_CONFIG, MMS_LOGO_URL } from './lib/branding';
import { extractTicketContent } from './lib/extractor';
import { buildWarnings, createEmptyTicket, parseTicketText } from './lib/parser';
import { generateTicketPdf } from './lib/pdfGenerator';
import {
  AgencyConfig,
  ExtractionProgress,
  SavedHistoryItem,
  TicketData,
  UploadedPreview,
} from './types/ticket';

type WorkspaceView = 'generator' | 'history' | 'settings';
type MobilePane = 'edit' | 'preview';

const AGENCY_STORAGE_KEY = 'mms_air_travels_agency_v2';
const HISTORY_STORAGE_KEY = 'mms_air_travels_history_v1';

function loadAgencyConfig(): AgencyConfig {
  try {
    const raw = localStorage.getItem(AGENCY_STORAGE_KEY);
    if (!raw) return DEFAULT_AGENCY_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AgencyConfig>;
    return {
      ...DEFAULT_AGENCY_CONFIG,
      ...parsed,
      terms:
        Array.isArray(parsed.terms) && parsed.terms.length > 0
          ? parsed.terms
          : DEFAULT_AGENCY_CONFIG.terms,
    };
  } catch {
    return DEFAULT_AGENCY_CONFIG;
  }
}

function loadHistory(): SavedHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState<WorkspaceView>('generator');
  const [mobilePane, setMobilePane] = useState<MobilePane>('edit');
  const [agency, setAgency] = useState<AgencyConfig>(loadAgencyConfig);
  const [ticket, setTicket] = useState<TicketData>(() => createEmptyTicket());
  const [editorTab, setEditorTab] = useState<EditorTab>('flights');
  const [uploadedPreview, setUploadedPreview] = useState<UploadedPreview | null>(null);
  const [progress, setProgress] = useState<ExtractionProgress>({
    stage: 'idle',
    message: '',
    percent: 0,
  });
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'info' | 'error' } | null>(
    null
  );
  const [history, setHistory] = useState<SavedHistoryItem[]>(loadHistory);
  const [showWarnings, setShowWarnings] = useState(true);
  const [darkPreview, setDarkPreview] = useState(false);

  const showToast = (text: string, tone: 'success' | 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    try {
      localStorage.setItem(AGENCY_STORAGE_KEY, JSON.stringify(agency));
    } catch {
      // Ignore storage errors
    }
  }, [agency]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const handleTicketChange = (next: TicketData) => {
    setTicket({ ...next, warnings: buildWarnings(next) });
  };

  const saveToHistory = (t: TicketData) => {
    if (!t.pnr.trim() && !t.passengers[0]?.fullName.trim()) return;
    const first = t.segments[0];
    const last = t.segments[t.segments.length - 1];
    const item: SavedHistoryItem = {
      id: `${t.pnr || 'PNR'}_${Date.now()}`,
      pnr: t.pnr || 'PENDING',
      leadPassenger: t.passengers[0]?.fullName || 'Unnamed Passenger',
      primarySector: first
        ? `${first.originCode || '---'} → ${last?.destinationCode || first.destinationCode || '---'}`
        : 'N/A',
      travelDate: first?.departureDate || 'TBD',
      airlineSummary: first
        ? `${first.airlineName || first.airlineCode} ${first.flightNumber}`.trim()
        : 'Flight TBD',
      savedAt: new Date().toISOString(),
      data: t,
    };
    setHistory((prev) => {
      const filtered = prev.filter((x) => !(x.pnr === item.pnr && item.pnr !== 'PENDING'));
      return [item, ...filtered].slice(0, 15);
    });
  };

  const handleFileSelected = async (file: File) => {
    setConfirmReset(false);
    setShowWarnings(true);

    try {
      const result = await extractTicketContent(file, setProgress);
      setUploadedPreview(result.preview);

      const parsed = parseTicketText(result.text, file.name, result.method);
      setTicket(parsed);
      setProgress({
        stage: 'done',
        message: 'Done. Please double-check the extracted details before downloading.',
        percent: 100,
      });
      showToast('Ticket details extracted. Please verify before downloading.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read uploaded ticket file.';
      setProgress({ stage: 'error', message: msg, percent: 0 });
      showToast(msg, 'error');
    }
  };

  const handleReparseText = (rawText: string) => {
    const parsed = parseTicketText(
      rawText,
      ticket.sourceFileName || 'Manual Raw Text',
      ticket.sourceMethod === 'manual' ? 'manual' : ticket.sourceMethod
    );
    setTicket(parsed);
    showToast('Details updated from text.', 'success');
  };

  const handleLoadSample = (type: 'connecting' | 'oneway') => {
    const sample = type === 'connecting' ? getSampleConnectingTicket() : getSampleIndigoTicket();
    setTicket(sample);
    setUploadedPreview(null);
    setProgress({ stage: 'idle', message: '', percent: 0 });
    showToast(
      type === 'connecting'
        ? 'Loaded connecting sample (EK · 2 Pax).'
        : 'Loaded one-way sample (6E · MAA→DXB).',
      'info'
    );
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const { doc, fileName } = await generateTicketPdf(ticket, agency);
      doc.save(fileName);
      saveToHistory(ticket);
      showToast(`Saved ${fileName}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate PDF.';
      showToast(msg, 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    saveToHistory(ticket);
    window.print();
  };

  const handleReset = () => {
    setTicket(createEmptyTicket());
    setUploadedPreview(null);
    setProgress({ stage: 'idle', message: '', percent: 0 });
    setConfirmReset(false);
    setEditorTab('flights');
    setMobilePane('edit');
    showToast('Cleared for a new ticket.', 'info');
  };

  const warningItems = ticket.warnings.filter((w) => w.severity === 'warning');
  const hasAnyContent =
    Boolean(ticket.pnr.trim()) ||
    Boolean(ticket.passengers[0]?.fullName.trim()) ||
    Boolean(ticket.segments[0]?.originCode.trim()) ||
    Boolean(uploadedPreview);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#F3F5F8] text-[#0F1E33]">
      {/* Simple, Clean, Responsive Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-[#0B1F3A] text-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
          <button
            type="button"
            onClick={() => setView('generator')}
            className="flex min-w-0 items-center gap-2 whitespace-nowrap sm:gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2C47F]"
          >
            <img
              src={MMS_LOGO_URL}
              alt="MMS Air Travels"
              className="h-8 w-8 shrink-0 rounded-full bg-white object-contain p-0.5 sm:h-9 sm:w-9"
            />
            <span className="truncate font-display text-sm font-extrabold tracking-wide text-white sm:text-base">
              MMS AIR TRAVELS
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 text-xs font-medium text-slate-300 md:flex">
            {(
              [
                ['generator', 'Generator'],
                ['history', 'Recent Copies'],
                ['settings', 'Agency Info'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={`border-b-2 pb-1 transition-colors whitespace-nowrap shrink-0 ${
                  view === id
                    ? 'border-[#E2C47F] text-white'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Single Primary Header CTA */}
          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[#C59B43] px-3 py-1.5 text-xs font-bold text-[#0B1F3A] transition-colors hover:bg-[#E2C47F] disabled:opacity-60 sm:min-h-[38px] sm:gap-2 sm:px-4 sm:py-2 whitespace-nowrap"
          >
            {isGeneratingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span className="sm:hidden">PDF</span>
            <span className="hidden sm:inline">Download PDF</span>
          </button>
        </div>

        {/* Mobile Navigation Strip */}
        <div className="grid grid-cols-3 border-t border-white/10 text-xs md:hidden">
          {(
            [
              ['generator', 'Generator'],
              ['history', 'History'],
              ['settings', 'Agency Info'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`min-h-[40px] border-b-2 font-medium transition-colors whitespace-nowrap ${
                view === id
                  ? 'border-[#E2C47F] bg-white/5 text-white'
                  : 'border-transparent text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Subtle Toast */}
      {toast && (
        <div
          className={`no-print fixed right-4 bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-semibold shadow-lg sm:left-auto sm:max-w-sm ${
            toast.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : toast.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-[#E2C47F] bg-[#FBF7EE] text-[#0B1F3A]'
          }`}
          role="status"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#997023]" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-3.5 sm:px-6 sm:py-6">
        {view === 'generator' && (
          <div className="space-y-4">
            {/* Clean Compact Action Bar */}
            <div className="no-print flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3">
              <div>
                <h1 className="font-display text-base font-bold text-[#0B1F3A]">
                  Ticket Generator
                </h1>
                <p className="text-xs text-slate-500">
                  Upload ticket, verify details, and download branded A4 copy.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={handleDownloadPdf}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132D52] disabled:opacity-50 sm:min-h-[36px] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:min-h-[36px] whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWhatsappOpen(true)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-emerald-700/25 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 sm:min-h-[36px] whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-red-300 hover:text-red-700 sm:min-h-[36px] whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-[40px] flex-1 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 sm:min-h-[36px] whitespace-nowrap"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[40px] rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:min-h-[36px]"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile & Tablet Switcher: Edit vs Preview (avoids endless scrolling) */}
            <div className="no-print grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobilePane('edit')}
                className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
                  mobilePane === 'edit'
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                1. Upload &amp; Edit
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
                  mobilePane === 'preview'
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                2. Ticket Preview
              </button>
            </div>

            {/* Responsive Split Layout: single pane on mobile/tablet, 2-column on laptop/desktop */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:items-start">
              {/* Left: Upload + Verification + Editor */}
              <div
                className={`no-print space-y-4 ${
                  mobilePane === 'preview' ? 'hidden lg:block' : 'block'
                }`}
              >
                <UploadPanel
                  onFileSelected={handleFileSelected}
                  onLoadSample={handleLoadSample}
                  onReparseText={handleReparseText}
                  progress={progress}
                  uploadedPreview={uploadedPreview}
                  rawText={ticket.rawText}
                  sourceMethod={ticket.sourceMethod}
                  portalDetected={ticket.portalDetected}
                />

                {hasAnyContent && warningItems.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-amber-300 bg-amber-50">
                    <button
                      type="button"
                      onClick={() => setShowWarnings((s) => !s)}
                      className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                        <span>
                          Check {warningItems.length} missing{' '}
                          {warningItems.length === 1 ? 'field' : 'fields'}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-amber-800">
                        {showWarnings ? 'Hide' : 'Show'}
                      </span>
                    </button>

                    {showWarnings && (
                      <div className="divide-y divide-amber-200/70 border-t border-amber-200 px-4 py-1">
                        {warningItems.map((w) => (
                          <div
                            key={w.id}
                            className="flex items-center justify-between gap-3 py-2 text-xs text-amber-900"
                          >
                            <span>
                              <strong>{w.field}:</strong> {w.message}
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditorTab(w.targetTab)}
                              className="font-semibold text-[#0B1F3A] underline underline-offset-2 whitespace-nowrap shrink-0"
                            >
                              Edit
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <TicketEditor
                  ticket={ticket}
                  activeTab={editorTab}
                  onTabChange={setEditorTab}
                  onChange={handleTicketChange}
                />
              </div>

              {/* Right: Live Branded Ticket Preview */}
              <div
                className={`print-only-root lg:sticky lg:top-[76px] ${
                  mobilePane === 'edit' ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="no-print mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <div>
                    <div className="text-xs font-bold text-[#0B1F3A]">
                      Ticket Preview (A4 Format)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {darkPreview
                        ? 'Preview only · PDF exports print-ready white'
                        : 'Updates live as you edit'}
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label="Ticket preview theme"
                    className="inline-flex shrink-0 items-center rounded-lg border border-slate-300 bg-white p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={!darkPreview}
                      onClick={() => setDarkPreview(false)}
                      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        !darkPreview
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={darkPreview}
                      onClick={() => setDarkPreview(true)}
                      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        darkPreview
                          ? 'bg-[#0B1F3A] text-[#E2C47F]'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" />
                      <span>Dark Navy</span>
                    </button>
                  </div>
                </div>
                <TicketPreview ticket={ticket} agency={agency} darkMode={darkPreview} />
              </div>
            </div>
          </div>
        )}

        {/* HISTORY VIEW */}
        {view === 'history' && (
          <div className="no-print mx-auto max-w-5xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Recent Copies
                </h1>
                <p className="text-xs text-slate-600">
                  Saved locally in your browser when you download or print a PDF.
                </p>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    showToast('Cleared recent history.', 'info');
                  }}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Clear All
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <Clock className="mx-auto h-7 w-7 text-slate-400" />
                <h3 className="mt-3 font-display text-sm font-bold text-[#0B1F3A]">
                  No recent copies yet
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Download or print a ticket to keep a copy here for quick access.
                </p>
                <button
                  type="button"
                  onClick={() => setView('generator')}
                  className="mt-4 min-h-[40px] rounded-lg bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132D52]"
                >
                  Open Generator
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="space-y-2.5 sm:hidden">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-sm font-bold text-[#0B1F3A]">
                            {item.pnr}
                          </div>
                          <div className="text-xs font-semibold text-slate-800">
                            {item.leadPassenger}
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#7A591B]">
                          {item.primarySector}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.travelDate} · {item.airlineSummary}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setTicket(item.data);
                            setView('generator');
                            setMobilePane('preview');
                          }}
                          className="min-h-[38px] flex-1 rounded-lg bg-[#0B1F3A] text-xs font-semibold text-white"
                        >
                          Open Ticket
                        </button>
                        <button
                          type="button"
                          aria-label="Delete saved copy"
                          onClick={() =>
                            setHistory((prev) => prev.filter((x) => x.id !== item.id))
                          }
                          className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tablet & Laptop Table */}
                <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white sm:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold text-slate-600">
                        <th className="px-4 py-3">PNR</th>
                        <th className="px-4 py-3">Passenger</th>
                        <th className="px-4 py-3">Sector</th>
                        <th className="px-4 py-3">Travel Date</th>
                        <th className="px-4 py-3">Airline</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {history.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3 font-mono font-bold text-[#0B1F3A]">
                            {item.pnr}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {item.leadPassenger}
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold text-[#0B1F3A]">
                            {item.primarySector}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {item.travelDate}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{item.airlineSummary}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setTicket(item.data);
                                  setView('generator');
                                }}
                                className="rounded-md border border-[#0B1F3A] px-3 py-1.5 text-[11px] font-semibold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white whitespace-nowrap"
                              >
                                Open
                              </button>
                              <button
                                type="button"
                                aria-label="Delete saved item"
                                onClick={() =>
                                  setHistory((prev) => prev.filter((x) => x.id !== item.id))
                                }
                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* AGENCY SETTINGS */}
        {view === 'settings' && (
          <div className="no-print py-1">
            <AgencySettings
              agency={agency}
              onSave={(next) => setAgency(next)}
            />
          </div>
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="no-print border-t border-slate-200 bg-white px-4 py-3 text-center text-[11px] text-slate-500">
        <span className="font-semibold text-[#0B1F3A]">{agency.name}</span>
        {agency.iataRef ? ` · ${agency.iataRef}` : ''}
        {agency.phone ? ` · ${agency.phone}` : ''}
        {agency.email ? ` · ${agency.email}` : ''}
      </footer>

      <WhatsAppModal
        open={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        ticket={ticket}
        agency={agency}
      />
    </div>
  );
}
