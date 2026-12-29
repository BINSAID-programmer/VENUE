import React, { useEffect, useRef, useState } from 'react';
import { X, Check } from 'lucide-react';

const RATIOS: Array<{ id: string; label: string; r: number | null }> = [
  { id: 'orig', label: 'Original', r: null },
  { id: 'sq', label: '1:1', r: 1 },
  { id: 'por', label: '4:5', r: 4 / 5 },
  { id: 'wide', label: '16:9', r: 16 / 9 },
];

/** Crop a photo before posting: choose a shape, drag to reposition, slide to zoom. */
export const ImageCropper: React.FC<{ file: File; onDone: (cropped: File) => void; onCancel: () => void }> = ({ file, onDone, onCancel }) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [ratioId, setRatioId] = useState('por');
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 }); // image centre offset from frame centre, in frame px
  const [err, setErr] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [fw, setFw] = useState(320);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => setImg(i);
    i.onerror = () => setErr('That photo could not be opened.');
    i.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    const w = box.current?.clientWidth;
    if (w) setFw(w);
  }, [img]);

  const ratio = (() => {
    const r = RATIOS.find((x) => x.id === ratioId)!.r;
    if (r) return r;
    return img ? Math.min(1.91, Math.max(0.75, img.width / img.height)) : 1;
  })();
  const fh = Math.round(fw / ratio);

  // Image drawn to cover the frame at zoom 1; zoom scales it further.
  const geom = (() => {
    if (!img) return null;
    const base = Math.max(fw / img.width, fh / img.height);
    const s = base * zoom;
    const dw = img.width * s;
    const dh = img.height * s;
    const mx = Math.max(0, (dw - fw) / 2);
    const my = Math.max(0, (dh - fh) / 2);
    const ox = Math.min(mx, Math.max(-mx, off.x));
    const oy = Math.min(my, Math.max(-my, off.y));
    return { s, dw, dh, ox, oy };
  })();

  useEffect(() => { setOff({ x: 0, y: 0 }); }, [ratioId]);

  const onDown = (e: React.PointerEvent) => {
    if (!geom) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: geom.ox, oy: geom.oy };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setOff({ x: drag.current.ox + (e.clientX - drag.current.x), y: drag.current.oy + (e.clientY - drag.current.y) });
  };
  const onUp = () => { drag.current = null; };

  const apply = () => {
    if (!img || !geom) return;
    // Source rectangle (in image pixels) that is visible inside the frame.
    const left = (geom.dw - fw) / 2 - geom.ox;
    const top = (geom.dh - fh) / 2 - geom.oy;
    const sx = left / geom.s, sy = top / geom.s, sw = fw / geom.s, sh = fh / geom.s;
    const outW = Math.min(1440, Math.round(sw));
    const outH = Math.round(outW / ratio);
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    c.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    c.toBlob((b) => {
      if (!b) return setErr('Could not crop that photo.');
      onDone(new File([b], 'crop.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.85);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Crop photo" className="fixed inset-0 z-[360] flex flex-col" style={{ background: '#0b0d12', color: '#fff' }}>
      <div className="flex items-center justify-between px-4 py-3">
        <button type="button" onClick={onCancel} aria-label="Cancel crop" className="p-2 rounded-full cursor-pointer" style={{ color: '#fff' }}><X size={20} /></button>
        <p className="text-[15px] font-bold" style={{ color: '#fff' }}>Crop photo</p>
        <button type="button" onClick={apply} disabled={!img} className="flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-bold cursor-pointer disabled:opacity-50" style={{ background: 'var(--venue-accent-primary)', color: '#fff' }}>
          <Check size={15} /> Done
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center px-4">
        <div ref={box} className="w-full max-w-md">
          {err && <p role="alert" className="text-[13px]" style={{ color: '#fda4af' }}>{err}</p>}
          {img && geom && (
            <div
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              className="relative overflow-hidden rounded-lg touch-none cursor-grab"
              style={{ width: fw, height: fh, background: '#000', outline: '2px solid rgba(255,255,255,0.85)' }}
            >
              <img
                src={img.src}
                alt="Photo to crop"
                draggable={false}
                className="absolute max-w-none select-none"
                style={{ width: geom.dw, height: geom.dh, left: (fw - geom.dw) / 2 + geom.ox, top: (fh - geom.dh) / 2 + geom.oy }}
              />
              {/* rule-of-thirds guides */}
              <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'linear-gradient(to right, transparent 33%, rgba(255,255,255,.25) 33%, rgba(255,255,255,.25) calc(33% + 1px), transparent calc(33% + 1px), transparent 66%, rgba(255,255,255,.25) 66%, rgba(255,255,255,.25) calc(66% + 1px), transparent calc(66% + 1px)), linear-gradient(to bottom, transparent 33%, rgba(255,255,255,.25) 33%, rgba(255,255,255,.25) calc(33% + 1px), transparent calc(33% + 1px), transparent 66%, rgba(255,255,255,.25) 66%, rgba(255,255,255,.25) calc(66% + 1px), transparent calc(66% + 1px))' }} />
            </div>
          )}
          <p className="mt-2 text-center text-[11.5px]" style={{ color: 'rgba(255,255,255,0.65)' }}>Drag to move the photo</p>
        </div>
      </div>

      <div className="px-5 pb-6 pt-3 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-[12px]" style={{ color: 'rgba(255,255,255,0.7)' }}>Zoom</span>
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" className="flex-1" />
        </div>
        <div className="flex gap-2 justify-center" role="tablist" aria-label="Shape">
          {RATIOS.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={ratioId === r.id} onClick={() => setRatioId(r.id)} className="px-4 py-2 rounded-full text-[13px] font-bold cursor-pointer"
              style={ratioId === r.id ? { background: '#fff', color: '#0b0d12' } : { background: 'rgba(255,255,255,0.12)', color: '#fff' }}>
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
