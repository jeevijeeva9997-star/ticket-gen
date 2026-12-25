import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileImage,
  FileText,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { ExtractionProgress, UploadedPreview } from '../types/ticket';

interface UploadPanelProps {
  onFileSelected: (file: File) => void;
  onLoadSample: (type: 'connecting' | 'oneway') => void;
  onReparseText?: (rawText: string) => void;
  progress: ExtractionProgress;
  uploadedPreview: UploadedPreview | null;
  rawText: string;
  sourceMethod: string;
  portalDetected: string;
}

export function UploadPanel({
  onFileSelected,
  onLoadSample,
  onReparseText,
  progress,
  uploadedPreview,
  rawText,
  sourceMethod,
  portalDetected,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const [showRawText, setShowRawText] = useState(false);
  const [editableRaw, setEditableRaw] = useState('');

  const isBusy =
    progress.stage === 'reading-pdf' ||
    progress.stage === 'rendering-pages' ||
    progress.stage === 'running-ocr' ||
    progress.stage === 'parsing';

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPageIdx(0);
    onFileSelected(files[0]);
  };

  const methodLabel =
    sourceMethod === 'pdf-text'
      ? 'PDF Text'
      : sourceMethod === 'ocr'
      ? 'OCR Scan'
      : sourceMethod === 'hybrid'
      ? 'PDF + OCR'
      : sourceMethod === 'sample'
      ? 'Sample Data'
      : 'Manual';

  return (
    <div className="space-y-4">
      {/* Simple, Clean Upload Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isBusy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!isBusy) handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-5 transition-colors sm:p-6 ${
          dragging
            ? 'border-[#B88A32] bg-[#FBF7EE]'
            : 'border-slate-300 bg-white hover:border-[#0B1F3A]/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
          aria-label="Upload flight ticket file"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#E2C47F]">
              {isBusy ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#0B1F3A]">
                Upload Flight Ticket
              </h2>
              <p className="mt-0.5 text-sm leading-snug text-slate-600 sm:text-xs">
                Drop any PDF, JPG, or PNG ticket from Riya, Akbar, Alhind, TBO, IndiGo, Air India Express, SriLankan, or Etihad.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132D52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B88A32] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px] sm:w-auto sm:text-xs whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span>Choose File</span>
          </button>
        </div>

        {/* Progress Bar */}
        {(isBusy || progress.stage === 'error') && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className={
                  progress.stage === 'error'
                    ? 'font-semibold text-red-700'
                    : 'font-medium text-[#0B1F3A]'
                }
              >
                {progress.message}
              </span>
              {isBusy && (
                <span className="font-mono text-xs font-semibold text-[#7A591B] tabular-nums">
                  {progress.percent}%
                </span>
              )}
            </div>
            {isBusy && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#B88A32] transition-all duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Quiet Sample Links */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>Try sample:</span>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onLoadSample('connecting')}
            className="font-semibold text-[#0B1F3A] underline decoration-slate-300 underline-offset-2 hover:text-[#7A591B] hover:decoration-[#B88A32] disabled:opacity-50 whitespace-nowrap"
          >
            Connecting (EK · 2 Pax)
          </button>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onLoadSample('oneway')}
            className="font-semibold text-[#0B1F3A] underline decoration-slate-300 underline-offset-2 hover:text-[#7A591B] hover:decoration-[#B88A32] disabled:opacity-50 whitespace-nowrap"
          >
            One-Way (6E · MAA→DXB)
          </button>
        </div>
      </div>

      {/* Uploaded Ticket Preview */}
      {uploadedPreview && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F8FAFC] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              {uploadedPreview.fileType === 'pdf' ? (
                <FileText className="h-4 w-4 shrink-0 text-[#0B1F3A]" />
              ) : (
                <FileImage className="h-4 w-4 shrink-0 text-[#0B1F3A]" />
              )}
              <span className="truncate font-semibold text-[#0B1F3A]">
                {uploadedPreview.fileName}
              </span>
              {portalDetected && (
                <span className="hidden text-slate-400 sm:inline">· {portalDetected}</span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{methodLabel}</span>
              {uploadedPreview.pageDataUrls.length > 1 && (
                <div className="ml-1 flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={pageIdx <= 0}
                    onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-1 font-mono text-xs tabular-nums">
                    {pageIdx + 1}/{uploadedPreview.pageDataUrls.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={pageIdx >= uploadedPreview.pageDataUrls.length - 1}
                    onClick={() =>
                      setPageIdx((p) =>
                        Math.min(uploadedPreview.pageDataUrls.length - 1, p + 1)
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="clean-scroll max-h-[340px] overflow-auto bg-slate-100 p-3">
            {uploadedPreview.pageDataUrls[pageIdx] ? (
              <img
                src={uploadedPreview.pageDataUrls[pageIdx]}
                alt={`Uploaded ticket preview page ${pageIdx + 1}`}
                className="mx-auto max-w-full rounded border border-slate-200 bg-white"
              />
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                Preview unavailable for this file.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Raw Text Inspector */}
      {rawText && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => {
              const next = !showRawText;
              setShowRawText(next);
              if (next) setEditableRaw(rawText);
            }}
            className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            <span>Extracted Text ({methodLabel})</span>
            <span className="font-medium text-[#7A591B]">
              {showRawText ? 'Hide' : 'View / Re-parse'}
            </span>
          </button>

          {showRawText && (
            <div className="space-y-3 border-t border-slate-200 p-4">
              <textarea
                value={editableRaw}
                onChange={(e) => setEditableRaw(e.target.value)}
                rows={7}
                className="clean-scroll w-full rounded-lg border border-slate-300 bg-[#FAFBFC] p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                placeholder="Inspect or edit extracted ticket text here…"
              />
              {onReparseText && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs text-slate-500">
                    Fix OCR typos above and extract again.
                  </span>
                  <button
                    type="button"
                    onClick={() => onReparseText(editableRaw)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#0B1F3A] px-4 py-2 text-xs font-semibold text-[#0B1F3A] transition-colors hover:bg-[#0B1F3A] hover:text-white whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Re-parse</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
