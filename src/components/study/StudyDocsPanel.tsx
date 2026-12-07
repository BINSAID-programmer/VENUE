import React, { useRef, useState } from 'react';
import { FileText, Upload, X, Loader2, ShieldCheck } from 'lucide-react';
import { StudyDocument, extractDocText, MAX_STUDY_DOCS } from './extractDocText';

interface StudyDocsPanelProps {
  docs: StudyDocument[];
  onChange: (docs: StudyDocument[]) => void;
  documentsOnly: boolean;
  onDocumentsOnlyChange: (value: boolean) => void;
}

/**
 * Lets the student choose their own lecture notes, slides or references.
 * The text is read in the browser and sent with each Study Mode turn.
 */
export const StudyDocsPanel: React.FC<StudyDocsPanelProps> = ({ docs, onChange, documentsOnly, onDocumentsOnlyChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    setBusy(true);
    let next = [...docs];
    for (const file of Array.from(files)) {
      if (next.length >= MAX_STUDY_DOCS) {
        setError(`You can add up to ${MAX_STUDY_DOCS} documents at a time.`);
        break;
      }
      try {
        next = [...next, await extractDocText(file)];
      } catch (e: any) {
        setError(`${file.name}: ${e?.message || 'could not be read.'}`);
      }
    }
    onChange(next);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
          Your documents (optional)
        </label>
        <button
          type="button"
          disabled={busy || docs.length >= MAX_STUDY_DOCS}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-40 cursor-pointer"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {busy ? 'Reading...' : 'Add file'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,application/pdf,text/plain"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      <p className="text-[11px] text-slate-500">
        Add your lecture notes, slides (as PDF) or references. The tutor will teach and quiz you from what they say.
      </p>

      {docs.length > 0 && (
        <ul className="space-y-1.5">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-white">
              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate">{d.name}</p>
                <p className="text-[11px] text-slate-500">
                  {d.pages} {d.pages === 1 ? 'page' : 'pages'}
                  {d.truncated ? ' - the end of this file was too long and is not read' : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${d.name}`}
                onClick={() => onChange(docs.filter((x) => x.id !== d.id))}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {docs.length > 0 && (
        <label className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
          <input
            type="checkbox"
            checked={documentsOnly}
            onChange={(e) => onDocumentsOnlyChange(e.target.checked)}
            className="mt-0.5"
          />
          <span className="text-xs text-slate-800">
            <span className="font-semibold inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Answer only from my documents
            </span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              If something is not in the documents, the tutor will say so instead of guessing.
            </span>
          </span>
        </label>
      )}

      {error && <p className="text-[11px] text-rose-600">{error}</p>}
    </div>
  );
};
