import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - Vite resolves ?url imports to the static asset path
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export interface StudyDocument {
  id: string;
  name: string;
  /** Text of every page (index 0 = page 1). The whole file is kept; only the pages that matter are sent per question. */
  pageTexts: string[];
  /** Scanned pages (no selectable text) kept as small JPEG pictures, by page number, so the tutor can read them by sight. */
  pageImages?: Record<number, string>;
  pages: number;
  /** True only when the file was so long that the end was dropped. */
  truncated: boolean;
}

export const MAX_STUDY_DOCS = 3;
/** Safety limit for one file kept in the browser (about 750 pages of text). */
export const MAX_DOC_CHARS = 3000000;
/** Plain-text files are split into pseudo-pages of this size. */
const TEXT_PAGE_CHARS = 3000;
/** At most this many scanned pages are kept as pictures per file. */
export const MAX_SCAN_PAGES = 120;
const SCAN_WIDTH = 1200;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

let workerReady = false;
const ensureWorker = () => {
  if (!workerReady) {
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    } catch {
      /* worker is configured elsewhere */
    }
    workerReady = true;
  }
};

const tidy = (s: string) => s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

/**
 * Reads a PDF, TXT or MD file in the browser and returns its text.
 * Throws an Error with a short, student-friendly message when it cannot be read.
 */
async function renderPageJpeg(page: any): Promise<string | null> {
  try {
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2.5, SCAN_WIDTH / base.width) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    await page.render({ canvasContext: ctx, viewport }).promise;
    const url = canvas.toDataURL('image/jpeg', 0.65);
    canvas.width = canvas.height = 0;
    return url;
  } catch {
    return null;
  }
}

export async function extractDocText(file: File, onProgress?: (done: number, total: number) => void): Promise<StudyDocument> {
  if (file.size > MAX_FILE_BYTES) throw new Error('This file is larger than 20 MB. Please choose a smaller file.');
  const lower = file.name.toLowerCase();
  const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (lower.endsWith('.txt') || lower.endsWith('.md') || file.type.startsWith('text/')) {
    const raw = tidy(await file.text());
    if (raw.length < 20) throw new Error('This file has no readable text.');
    const clipped = raw.slice(0, MAX_DOC_CHARS);
    const pageTexts: string[] = [];
    for (let i = 0; i < clipped.length; i += TEXT_PAGE_CHARS) pageTexts.push(clipped.slice(i, i + TEXT_PAGE_CHARS));
    return { id, name: file.name, pageTexts, pages: pageTexts.length, truncated: raw.length > MAX_DOC_CHARS };
  }

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    ensureWorker();
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    const pageTexts: string[] = [];
    let total = 0;
    let truncated = false;
    const pageImages: Record<number, string> = {};
    let imageCount = 0;
    for (let p = 1; p <= pdf.numPages; p++) {
      if (truncated) break;
      onProgress?.(p, pdf.numPages);
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const line = tidy(
        content.items
          .map((it: any) => (typeof it?.str === 'string' ? it.str : ''))
          .join(' ')
      );
      if (line.length < 20 && imageCount < MAX_SCAN_PAGES) {
        const img = await renderPageJpeg(page);
        if (img) { pageImages[p] = img; imageCount++; }
      }
      total += line.length;
      if (total > MAX_DOC_CHARS) truncated = true;
      pageTexts.push(truncated ? '' : line);
    }
    if (pageTexts.join('').trim().length < 20 && imageCount === 0) {
      throw new Error('This PDF has no readable pages.');
    }
    return { id, name: file.name, pageTexts, pageImages: imageCount ? pageImages : undefined, pages: pdf.numPages, truncated: truncated || (imageCount >= MAX_SCAN_PAGES && Object.keys(pageImages).length >= MAX_SCAN_PAGES && pageTexts.some((t, i) => t.length < 20 && !pageImages[i + 1])) };
  }

  throw new Error('Please choose a PDF, TXT or MD file. For Word or PowerPoint, save it as PDF first.');
}
