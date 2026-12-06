import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - Vite resolves ?url imports to the static asset path
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export interface StudyDocument {
  id: string;
  name: string;
  /** Plain text. PDFs carry [Page n] markers so the tutor can cite pages. */
  text: string;
  pages: number;
  /** True when the file was longer than we send to the tutor. */
  truncated: boolean;
}

export const MAX_STUDY_DOCS = 3;
export const MAX_DOC_CHARS = 45000;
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
    return { id, name: file.name, text: raw.slice(0, MAX_DOC_CHARS), pages: 1, truncated: raw.length > MAX_DOC_CHARS };
  }

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    ensureWorker();
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    let out = '';
    let truncated = false;
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const line = tidy(
        content.items
          .map((it: any) => (typeof it?.str === 'string' ? it.str : ''))
          .join(' ')
      );
      if (!line) continue;
      const chunk = `[Page ${p}]\n${line}\n\n`;
      if (out.length + chunk.length > MAX_DOC_CHARS) {
        truncated = true;
        break;
      }
      out += chunk;
    }
    if (out.trim().length < 20) {
      throw new Error('No readable text found. This PDF may be scanned pictures. Try a PDF with selectable text.');
    }
    return { id, name: file.name, text: out.trim(), pages: pdf.numPages, truncated };
  }

  throw new Error('Please choose a PDF, TXT or MD file. For Word or PowerPoint, save it as PDF first.');
}
