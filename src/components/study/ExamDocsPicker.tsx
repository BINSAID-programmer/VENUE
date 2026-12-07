import React, { useEffect, useState } from 'react';
import { FileText, Check } from 'lucide-react';
import { SavedDoc, listSavedDocs } from './docStore';

interface ExamDocsPickerProps {
  disabled?: boolean;
  onChange: (docs: SavedDoc[]) => void;
}

/** Lets the student base the exam plan on documents they already saved in Study Mode (kept on this device). */
export const ExamDocsPicker: React.FC<ExamDocsPickerProps> = ({ disabled, onChange }) => {
  const [docs, setDocs] = useState<SavedDoc[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  useEffect(() => {
    listSavedDocs().then(setDocs);
  }, []);

  const toggle = (id: string) => {
    const next = new Set(picked);
    next.has(id) ? next.delete(id) : next.add(id);
    setPicked(next);
    onChange(docs.filter((d) => next.has(d.id)));
  };

  return (
    <div>
      <p className="block text-xs font-semibold text-slate-700 mb-1.5">
        My documents (optional) - the plan will say which pages to read each day
      </p>
      {docs.length === 0 ? (
        <p className="text-[11px] text-slate-500">
          No saved documents yet. Add your notes or slides in Study Mode and they will appear here.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {docs.map((d) => {
            const on = picked.has(d.id);
            return (
              <li key={d.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => toggle(d.id)}
                  className={`w-full flex items-center gap-2 p-2.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-60 ${
                    on ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                      on ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300'
                    }`}
                  >
                    {on && <Check className="w-3 h-3" />}
                  </span>
                  <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-900 truncate">{d.name}</span>
                    <span className="block text-[11px] text-slate-500">{d.pages} pages</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
