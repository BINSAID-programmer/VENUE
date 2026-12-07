import type { StudyDocument } from './extractDocText';

export interface DocPayload {
  name: string;
  /** Full text of the selected pages, each starting with a [Page n] marker. */
  text: string;
  truncated: boolean;
  totalPages: number;
  /** Page numbers whose full text is included. */
  includedPages: number[];
  /** One short line per page that is NOT included, so the tutor knows what else exists. */
  outline: string;
  /** Scanned pages attached as pictures (their numbers are also in includedPages). */
  images: Array<{ page: number; dataUrl: string }>;
}

/** Whole characters sent per question, across all documents (about 40k tokens). */
export const REQUEST_CHAR_BUDGET = 150000;
/** Most scanned-page pictures sent with one question. */
export const MAX_IMAGES_PER_REQUEST = 6;

const STOP = new Set(
  ('the and for with that this from are was were have has not you your what which when where how why about into ' +
    'explain tell give show page pages slide slides chapter kuhusu nini nani wapi lini jinsi nipe eleza elezea ' +
    'naomba tafadhali kwa na ya wa la za cha vya katika hii huu hiki ule yule sana pia').split(' ')
);

/** Page numbers the student asked for, e.g. "page 50", "pages 10-15", "ukurasa wa 50", "slide 7". */
export function parsePageRefs(text: string, max: number): number[] {
  const out = new Set<number>();
  const re =
    /(?:\bpages?\b|\bpg\.?|\bp\.|\bslides?\b|\bukurasa(?:\s+wa)?\b|\bkurasa(?:\s+za)?\b|\buk\.?)\s*(?:no\.?|number|namba|#)?\s*(\d{1,4})(?:\s*(?:-|–|to|hadi|mpaka|na)\s*(\d{1,4}))?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    const lo = Math.min(a, b);
    const hi = Math.min(Math.max(a, b), lo + 30);
    for (let n = lo; n <= hi; n++) if (n >= 1 && n <= max) out.add(n);
  }
  return [...out];
}

const words = (s: string) =>
  (s.toLowerCase().match(/[a-z0-9À-ɏ]{3,}/g) || []).filter((w) => !STOP.has(w) && !/^\d+$/.test(w));

function selectPages(doc: StudyDocument, query: string, progress: number, charBudget: number, spread = false, focus?: FocusRange[]): number[] {
  const n = doc.pageTexts.length;
  const len = (i: number) => doc.pageTexts[i - 1].length + 14;
  const total = doc.pageTexts.reduce((a, t) => a + t.length + 14, 0);
  if (total <= charBudget) return Array.from({ length: n }, (_, i) => i + 1).filter((p) => doc.pageTexts[p - 1]); // small file: send everything

  const picked: number[] = [];
  const seen = new Set<number>();
  let used = 0;
  const add = (p: number) => {
    if (p < 1 || p > n || seen.has(p) || !doc.pageTexts[p - 1]) return;
    if (used + len(p) > charBudget) return;
    seen.add(p);
    picked.push(p);
    used += len(p);
  };

  // 1) Pages the student named (always first), then their neighbours.
  const refs = parsePageRefs(query, n);
  refs.forEach(add);
  refs.forEach((p) => { add(p - 1); add(p + 1); });

  // 0b) The part of the document the student chose to study: its pages come first, following the lesson's progress when the part is long.
  const mine = (focus || []).filter((f) => f.docName === doc.name);
  for (const f of mine) {
    const pagesIn: number[] = [];
    for (let p = f.startPage; p <= Math.min(n, f.endPage); p++) if (doc.pageTexts[p - 1]) pagesIn.push(p);
    const need = pagesIn.reduce((a, p) => a + len(p), 0);
    if (need <= charBudget) pagesIn.forEach(add);
    else {
      const c = Math.round(f.startPage + progress * (f.endPage - f.startPage));
      pagesIn.sort((a, b) => Math.abs(a - c) - Math.abs(b - c)).forEach(add);
    }
  }

  // 0) Whole-document tasks (flashcards, mock exam, revision sheet): sample pages evenly across the file.
  if (spread && mine.length === 0) {
    const want = Math.max(1, Math.floor(charBudget / 2500));
    for (let k = 0; k < want; k++) add(Math.floor((k * n) / want) + 1);
  }

  // 2) Pages that mention the question's words.
  const qWords = [...new Set(words(query))].slice(0, 12);
  if (qWords.length) {
    const scored: Array<[number, number]> = [];
    for (let i = 1; i <= n; i++) {
      const low = doc.pageTexts[i - 1].toLowerCase();
      let sc = 0;
      for (const w of qWords) {
        let idx = low.indexOf(w), c = 0;
        while (idx !== -1 && c < 5) { c++; idx = low.indexOf(w, idx + w.length); }
        sc += c;
      }
      if (sc > 0) scored.push([i, sc]);
    }
    scored.sort((a, b) => b[1] - a[1]);
    scored.slice(0, 10).forEach(([p]) => add(p));
  }

  // 3) Where the lesson currently is in the file, then the opening pages.
  const centre = Math.max(1, Math.min(n, Math.round(progress * n) || 1));
  for (let d = 0; d <= 4; d++) { add(centre + d); add(centre - d); }
  add(1); add(2);

  // 4) Spend leftover budget on pages next to what we already have.
  for (let d = 1; d <= n && used < charBudget; d++) {
    for (const p of [...picked]) { add(p + d); add(p - d); }
    if (picked.length > 400) break;
  }
  return picked.sort((a, b) => a - b);
}

/**
 * Chooses which pages of each document to send with this question.
 * Nothing is lost: the full file stays in the browser and the right pages are picked every time.
 */
export function buildDocPayload(
  docs: StudyDocument[],
  query: string,
  progress = 0,
  budget = REQUEST_CHAR_BUDGET,
  spread = false,
  focus?: FocusRange[]
): DocPayload[] {
  const sizes = docs.map((d) => d.pageTexts.reduce((a, t) => a + t.length, 0) || 1);
  const sum = sizes.reduce((a, b) => a + b, 0);

  // Scanned pages: pick the few that matter most (named pages first, then the lesson's position).
  const cands: Array<{ d: number; page: number; rank: number }> = [];
  docs.forEach((doc, di) => {
    const imgs = Object.keys(doc.pageImages || {}).map(Number);
    if (!imgs.length) return;
    const refs = new Set(parsePageRefs(query, doc.pages));
    const centre = Math.max(1, Math.round(progress * doc.pages) || 1);
    imgs.forEach((p) => {
      const near = [...refs].some((r) => Math.abs(r - p) === 1) ? 0.5 : 0;
      cands.push({ d: di, page: p, rank: refs.has(p) ? -1000 : near ? -500 : Math.abs(p - centre) });
    });
  });
  cands.sort((a, b) => a.rank - b.rank);
  const chosen = cands.slice(0, MAX_IMAGES_PER_REQUEST);

  return docs.map((d, i) => {
    const share = Math.max(20000, Math.floor((budget * sizes[i]) / sum));
    const textPages = selectPages(d, query, progress, share, spread, focus);
    const mine = chosen.filter((c) => c.d === i).map((c) => c.page);
    const included = [...new Set([...textPages, ...mine])].sort((a, b) => a - b);
    const set = new Set(included);
    const text = included
      .map((p) => `[Page ${p}]\n${mine.includes(p) && !d.pageTexts[p - 1] ? '(scanned page: read the attached picture)' : d.pageTexts[p - 1]}`)
      .join('\n\n');
    const outline = d.pageTexts
      .map((t, k) => {
        if (set.has(k + 1)) return '';
        if (!t) return d.pageImages?.[k + 1] ? `p.${k + 1}: (scanned page, picture not loaded now)` : '';
        return `p.${k + 1}: ${t.replace(/\s+/g, ' ').slice(0, 70)}`;
      })
      .filter(Boolean)
      .slice(0, 400)
      .join('\n');
    const images = mine.map((p) => ({ page: p, dataUrl: d.pageImages![p] }));
    return { name: d.name, text, truncated: d.truncated, totalPages: d.pages, includedPages: included, outline, images };
  });
}

/** A part of a document the student chose to study (pages are 1-based and inclusive). */
export interface FocusRange {
  docName: string;
  startPage: number;
  endPage: number;
}

/**
 * One line per page (its first characters), so the whole file can be scanned cheaply
 * to build a table of contents.
 */
export function buildDigest(doc: StudyDocument, maxChars = 170000): string {
  const n = doc.pageTexts.length;
  const per = Math.max(120, Math.min(600, Math.floor(maxChars / Math.max(1, n)) - 12));
  return doc.pageTexts
    .map((t, i) => {
      const body = t.replace(/\s+/g, ' ').trim();
      return `[${i + 1}] ${body ? body.slice(0, per) : '(scanned page, no text)'}`;
    })
    .join('\n');
}
