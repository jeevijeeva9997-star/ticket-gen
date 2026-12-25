import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
import { ExtractionMethod, ExtractionProgress, UploadedPreview } from '../types/ticket';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

export interface RawExtractionResult {
  text: string;
  method: ExtractionMethod;
  preview: UploadedPreview;
}

function groupPdfItemsIntoLines(items: PositionedTextItem[]): string {
  if (items.length === 0) return '';

  // Sort top-to-bottom (PDF y decreases downward), then left-to-right
  const sorted = [...items]
    .filter((i) => i.str && i.str.trim().length > 0)
    .sort((a, b) => {
      const yDiff = Math.abs(b.y - a.y);
      if (yDiff > 4.2) return b.y - a.y;
      return a.x - b.x;
    });

  const rows: PositionedTextItem[][] = [];
  for (const item of sorted) {
    const lastRow = rows[rows.length - 1];
    if (lastRow && Math.abs(lastRow[0].y - item.y) <= 4.2) {
      lastRow.push(item);
    } else {
      rows.push([item]);
    }
  }

  return rows
    .map((row) => {
      row.sort((a, b) => a.x - b.x);
      let line = '';
      let prevRight = -999;
      for (const cell of row) {
        if (prevRight >= 0) {
          const gap = cell.x - prevRight;
          if (gap > 22) {
            line += '  |  ';
          } else if (gap > 2.5) {
            line += ' ';
          }
        }
        line += cell.str.trim();
        prevRight = cell.x + (cell.width || cell.str.length * 4.5);
      }
      return line.trim();
    })
    .filter(Boolean)
    .join('\n');
}

async function preprocessImageForOcr(source: HTMLCanvasElement | HTMLImageElement): Promise<string> {
  const srcW = source instanceof HTMLCanvasElement ? source.width : source.naturalWidth || source.width;
  const srcH = source instanceof HTMLCanvasElement ? source.height : source.naturalHeight || source.height;

  // Upscale smaller screenshots so Tesseract reads flight numbers & KG accurately
  const minWidth = 1600;
  const scale = srcW < minWidth ? Math.min(2.4, minWidth / Math.max(srcW, 1)) : 1;
  const targetW = Math.round(srcW * scale);
  const targetH = Math.round(srcH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return source instanceof HTMLCanvasElement ? source.toDataURL('image/png') : '';
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);

  // Subtle grayscale + contrast enhancement (safe for colored ticket headers)
  try {
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const data = imgData.data;
    const contrast = 1.22;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      let enhanced = (gray - 128) * contrast + 132;
      if (enhanced < 0) enhanced = 0;
      if (enhanced > 255) enhanced = 255;
      data[i] = enhanced;
      data[i + 1] = enhanced;
      data[i + 2] = enhanced;
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore pixel access error if canvas is tainted
  }

  return canvas.toDataURL('image/png');
}

async function runTesseractOcr(
  images: string[],
  onProgress: (progress: ExtractionProgress) => void,
  basePercent = 40,
  spanPercent = 50
): Promise<string> {
  if (images.length === 0) return '';

  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  try {
    onProgress({
      stage: 'running-ocr',
      message: 'Initializing local OCR engine (Tesseract.js)…',
      percent: basePercent,
    });

    worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          const pct = Math.round(basePercent + (m.progress * spanPercent) / Math.max(images.length, 1));
          onProgress({
            stage: 'running-ocr',
            message: `Scanning text via OCR (${Math.round(m.progress * 100)}%)…`,
            percent: Math.min(92, pct),
          });
        }
      },
    });

    const pagesText: string[] = [];
    for (let i = 0; i < images.length; i++) {
      onProgress({
        stage: 'running-ocr',
        message: `Running OCR on page ${i + 1} of ${images.length}…`,
        percent: Math.min(92, Math.round(basePercent + (i / images.length) * spanPercent)),
      });
      const result = await worker.recognize(images[i]);
      if (result.data.text?.trim()) {
        pagesText.push(result.data.text.trim());
      }
    }

    return pagesText.join('\n\n--- PAGE BREAK ---\n\n');
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

async function loadFileAsImage(file: File): Promise<{ dataUrl: string; img: HTMLImageElement }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode uploaded image.'));
    el.src = dataUrl;
  });

  return { dataUrl, img };
}

export async function extractTicketContent(
  file: File,
  onProgress: (progress: ExtractionProgress) => void
): Promise<RawExtractionResult> {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isImage =
    file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);

  if (!isPdf && !isImage) {
    throw new Error('Unsupported file type. Please upload a PDF, JPG, JPEG, or PNG ticket.');
  }

  if (isImage) {
    onProgress({
      stage: 'reading-pdf',
      message: 'Preparing image for OCR scanning…',
      percent: 15,
    });
    const { dataUrl, img } = await loadFileAsImage(file);
    const preprocessed = await preprocessImageForOcr(img);

    const ocrText = await runTesseractOcr([preprocessed || dataUrl], onProgress, 28, 64);

    onProgress({
      stage: 'parsing',
      message: 'Extracting flights, baggage, PNR, and passengers…',
      percent: 94,
    });

    return {
      text: ocrText,
      method: 'ocr',
      preview: {
        fileName: file.name,
        fileType: 'image',
        fileSize: file.size,
        pageDataUrls: [dataUrl],
        totalPages: 1,
      },
    };
  }

  // PDF Processing: text extraction first, render preview pages, OCR fallback if scanned
  onProgress({
    stage: 'reading-pdf',
    message: 'Opening PDF and extracting selectable text…',
    percent: 12,
  });

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  const maxPagesToRead = Math.min(totalPages, 6);
  const maxPagesToPreview = Math.min(totalPages, 4);
  const maxPagesToOcr = Math.min(totalPages, 3);

  const pageTexts: string[] = [];
  for (let p = 1; p <= maxPagesToRead; p++) {
    onProgress({
      stage: 'reading-pdf',
      message: `Extracting text from PDF page ${p} of ${maxPagesToRead}…`,
      percent: Math.round(12 + (p / maxPagesToRead) * 24),
    });
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    const positioned: PositionedTextItem[] = [];
    for (const rawItem of textContent.items) {
      if ('str' in rawItem && 'transform' in rawItem) {
        positioned.push({
          str: rawItem.str,
          x: rawItem.transform[4] ?? 0,
          y: rawItem.transform[5] ?? 0,
          width: rawItem.width ?? 0,
        });
      }
    }
    const pageText = groupPdfItemsIntoLines(positioned);
    if (pageText) pageTexts.push(pageText);
  }

  const combinedPdfText = pageTexts.join('\n\n--- PAGE BREAK ---\n\n').trim();

  // Render preview pages for the uploaded ticket pane
  onProgress({
    stage: 'rendering-pages',
    message: 'Rendering ticket preview…',
    percent: 42,
  });

  const previewDataUrls: string[] = [];
  const ocrImages: string[] = [];
  const meaningfulChars = combinedPdfText.replace(/[^A-Za-z0-9]/g, '').length;
  const needsOcr = meaningfulChars < 90;

  for (let p = 1; p <= maxPagesToPreview; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: needsOcr ? 2.1 : 1.35 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas } as Parameters<typeof page.render>[0]).promise;
      previewDataUrls.push(canvas.toDataURL('image/jpeg', 0.85));
      if (needsOcr && p <= maxPagesToOcr) {
        ocrImages.push(await preprocessImageForOcr(canvas));
      }
    }
  }

  let finalText = combinedPdfText;
  let method: ExtractionMethod = 'pdf-text';

  if (needsOcr && ocrImages.length > 0) {
    onProgress({
      stage: 'running-ocr',
      message: 'Scanned PDF detected — running local OCR fallback…',
      percent: 50,
    });
    const ocrText = await runTesseractOcr(ocrImages, onProgress, 50, 40);
    if (ocrText.trim().length > meaningfulChars) {
      finalText = combinedPdfText
        ? `${combinedPdfText}\n\n${ocrText}`
        : ocrText;
      method = combinedPdfText.trim().length > 20 ? 'hybrid' : 'ocr';
    }
  }

  onProgress({
    stage: 'parsing',
    message: 'Parsing travel dates, sectors, baggage KG, and PNR…',
    percent: 94,
  });

  return {
    text: finalText,
    method,
    preview: {
      fileName: file.name,
      fileType: 'pdf',
      fileSize: file.size,
      pageDataUrls: previewDataUrls,
      totalPages,
    },
  };
}
