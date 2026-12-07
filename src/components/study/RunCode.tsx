import React, { useState } from 'react';
import { Play, Loader2, X } from 'lucide-react';
import { wrapHtml, wrapJs } from '../learn/wrap';

export type RunKind = 'python' | 'js' | 'html';

export const runKindOf = (language?: string): RunKind | null => {
  const l = String(language || '').toLowerCase().trim();
  if (l === 'python' || l === 'py' || l === 'python3') return 'python';
  if (l === 'javascript' || l === 'js') return 'js';
  if (l === 'html') return 'html';
  return null;
};

export interface RunState {
  busy: boolean;
  text: string | null;
  isError: boolean;
  frameHtml: string | null;
  images: string[];
  run: () => Promise<void>;
  close: () => void;
}

/**
 * Runs code from a tutor answer. Python runs in the browser (Pyodide); JavaScript and
 * HTML run in a sandboxed frame. Nothing is sent to a server.
 */
export function useRunCode(kind: RunKind | null, code: string): RunState {
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [frameHtml, setFrameHtml] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);

  const close = () => {
    setText(null);
    setFrameHtml(null);
    setImages([]);
    setIsError(false);
  };

  const run = async () => {
    if (busy || !kind) return;
    setIsError(false);
    if (kind === 'python') {
      setBusy(true);
      setFrameHtml(null);
      setImages([]);
      setText('Loading Python... the first run takes a few seconds.');
      try {
        const { runPython } = await import('../learn/pyRunner');
        const res = await runPython(code);
        const out = (res.out || '').trimEnd();
        const err = (res.err || '').trimEnd();
        setIsError(Boolean(err));
        setImages(res.images || []);
        setText([out, err].filter(Boolean).join('\n') || (res.images?.length ? '' : '(The code ran and printed nothing.)'));
      } catch (e: any) {
        setIsError(true);
        setText(`Could not run the code: ${e?.message || e}`);
      } finally {
        setBusy(false);
      }
      return;
    }
    setText(null);
    setFrameHtml(kind === 'html' ? wrapHtml(code) : wrapJs(code));
  };

  return { busy, text, isError, frameHtml, images, run, close };
}

export const RunButton: React.FC<{ state: RunState }> = ({ state }) => (
  <button
    type="button"
    onClick={state.run}
    disabled={state.busy}
    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600/90 hover:bg-emerald-500 text-white font-sans transition-colors cursor-pointer disabled:opacity-60"
    title="Run this code"
  >
    {state.busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
    <span>Run</span>
  </button>
);

export const RunResult: React.FC<{ state: RunState }> = ({ state }) => {
  if (state.text === null && state.frameHtml === null && state.images.length === 0) return null;
  return (
    <div className="border-t border-slate-700/80 bg-slate-950">
      <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-sans text-slate-400">
        <span>{state.frameHtml !== null ? 'Preview' : 'Output'}</span>
        <button
          type="button"
          onClick={state.close}
          className="p-0.5 rounded hover:bg-slate-800 cursor-pointer"
          aria-label="Close output"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {state.text !== null && state.text !== '' && (
        <pre
          className={`px-3.5 pb-3 m-0 font-mono text-[12px] whitespace-pre-wrap break-words max-h-64 overflow-auto ${
            state.isError ? 'text-rose-300' : 'text-slate-100'
          }`}
        >
          {state.text}
        </pre>
      )}
      {state.images.length > 0 && (
        <div className="px-3.5 pb-3 space-y-2">
          {state.images.map((b64, i) => (
            <img
              key={i}
              src={`data:image/png;base64,${b64}`}
              alt={`Plot ${i + 1}`}
              className="w-full max-w-full rounded-lg bg-white"
            />
          ))}
        </div>
      )}
      {state.frameHtml !== null && (
        <iframe
          title="Code preview"
          sandbox="allow-scripts"
          srcDoc={state.frameHtml}
          className="w-full h-48 bg-white border-0"
        />
      )}
    </div>
  );
};
