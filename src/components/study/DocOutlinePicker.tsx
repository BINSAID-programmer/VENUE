import React, { useState } from 'react';
import { ScanSearch, Loader2, BookOpen, Check } from 'lucide-react';
import { StudyDocument } from './extractDocText';
import { buildDigest, FocusRange } from './selectDocPages';

interface OutlineSection {
  title: string;
  startPage: number;
  endPage: number;
  summary: string;
}
interface OutlineDoc {
  name: string;
  totalPages: number;
  sections: OutlineSection[];
}

interface DocOutlinePickerProps {
  docs: StudyDocument[];
  /** Called when the student confirms the parts they want to study. */
  onStudy: (topic: string, focus: FocusRange[]) => void;
  disabled?: boolean;
}

const cacheKey = (docs: StudyDocument[]) => `venue_doc_outline_${docs.map((d) => `${d.id}:${d.pages}`).join('|')}`;

/**
 * Scans the whole document and lists every topic with its pages, so the student
 * can choose which part to learn first instead of being taught in random pieces.
 */
export const DocOutlinePicker: React.FC<DocOutlinePickerProps> = ({ docs, onStudy, disabled }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [outline, setOutline] = useState<OutlineDoc[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  if (docs.length === 0) return null;
  const key = (d: string, s: OutlineSection) => `${d}|${s.startPage}-${s.endPage}|${s.title}`;

  const scan = async () => {
    setError('');
    try {
      const cached = localStorage.getItem(cacheKey(docs));
      if (cached) {
        setOutline(JSON.parse(cached));
        return;
      }
    } catch {
      /* no cache */
    }
    setLoading(true);
    try {
      const res = await fetch('/api/tutor/doc-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documents: docs.map((d) => ({ name: d.name, totalPages: d.pages, digest: buildDigest(d) })),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not scan the documents.');
      setOutline(json.documents);
      try {
        localStorage.setItem(cacheKey(docs), JSON.stringify(json.documents));
      } catch {
        /* cache is optional */
      }
    } catch (e: any) {
      setError(e?.message || 'Could not scan the documents. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggle = (k: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(k) ? next.delete(k) : next.add(k);
      return next;
    });

  const start = () => {
    if (!outline) return;
    const focus: FocusRange[] = [];
    const titles: string[] = [];
    outline.forEach((d) =>
      d.sections.forEach((s) => {
        if (picked.has(key(d.name, s))) {
          focus.push({ docName: d.name, startPage: s.startPage, endPage: s.endPage });
          titles.push(s.title);
        }
      })
    );
    if (!focus.length) return;
    onStudy(titles.join(' + ').slice(0, 140), focus);
  };

  return (
    <div className="space-y-2.5 p-3 rounded-2xl border border-blue-200 bg-blue-50/60">
      <div className="flex items-start gap-2">
        <ScanSearch className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-900">Scan my documents first</p>
          <p className="text-[11px] text-slate-600">
            The tutor reads every page, lists all the topics with their page numbers, and you choose which part to learn.
          </p>
        </div>
      </div>

      {!outline && (
        <button
          type="button"
          onClick={scan}
          disabled={loading || disabled}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanSearch className="w-3.5 h-3.5" />}
          {loading ? 'Scanning all pages...' : 'Scan and list topics'}
        </button>
      )}

      {error && <p className="text-[11px] text-rose-600">{error}</p>}

      {outline && (
        <div className="space-y-3">
          {outline.map((d) => (
            <div key={d.name} className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider truncate">
                {d.name} - {d.totalPages} pages
              </p>
              <ul className="space-y-1.5">
                {d.sections.map((s) => {
                  const k = key(d.name, s);
                  const on = picked.has(k);
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        onClick={() => toggle(k)}
                        className={`w-full text-left flex items-start gap-2 p-2.5 rounded-xl border transition cursor-pointer ${
                          on ? 'border-blue-500 bg-white ring-1 ring-blue-500/40' : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                            on ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300'
                          }`}
                        >
                          {on && <Check className="w-3 h-3" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold text-slate-900">{s.title}</span>
                          <span className="block text-[11px] text-slate-500">
                            {s.startPage === s.endPage ? `Page ${s.startPage}` : `Pages ${s.startPage}-${s.endPage}`}
                            {s.summary ? ` - ${s.summary}` : ''}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={start}
              disabled={picked.size === 0 || disabled}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {picked.size === 0 ? 'Choose a part to study' : `Teach me ${picked.size === 1 ? 'this part' : `these ${picked.size} parts`}`}
            </button>
            <button
              type="button"
              onClick={() => {
                try { localStorage.removeItem(cacheKey(docs)); } catch { /* ignore */ }
                setOutline(null);
                setPicked(new Set());
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Rescan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
