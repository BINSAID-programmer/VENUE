import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - Vite resolves ?url imports to the static asset path
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export interface StudyDocument {
  id: string;
  name: string;
  /** Text of every page (index 0 = page 1). The whole file is kept; only the pages that matter are sent per question. */
  pageTexts: string[];
  pages: number;
  /** True only when the file was so long that the end was dropped. */
  truncated: boolean;
}

export const MAX_STUDY_DOCS = 3;
/** Safety limit for one file kept in the browser (about 750 pages of text). */
export const MAX_DOC_CHARS = 3000000;
/** Plain-text files are split into pseudo-pages of this size. */
const TEXT_PAGE_CHARS = 3000;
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
export async function extractDocText(file: File): Promise<StudyDocument> {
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
    for (let p = 1; p <= pdf.numPages; p++) {
      if (truncated) break;
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const line = tidy(
        content.items
          .map((it: any) => (typeof it?.str === 'string' ? it.str : ''))
          .join(' ')
      );
      total += line.length;
      if (total > MAX_DOC_CHARS) truncated = true;
      pageTexts.push(truncated ? '' : line);
    }
    if (pageTexts.join('').trim().length < 20) {
      throw new Error('No readable text found. This PDF may be scanned pictures. Try a PDF with selectable text.');
    }
    return { id, name: file.name, pageTexts, pages: pdf.numPages, truncated };
  }

  throw new Error('Please choose a PDF, TXT or MD file. For Word or PowerPoint, save it as PDF first.');
}
