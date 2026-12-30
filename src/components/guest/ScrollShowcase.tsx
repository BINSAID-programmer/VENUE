import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Calculator, Bot, GraduationCap } from 'lucide-react';

type Colors = { text: string; text2: string; accent: string; accentSoft: string; accentText: string; card: string; border: string };

const LINES = ['Your courses.', 'Your notes and past papers.', 'Your GPA and your plan.', 'One place, built for UDSM students.'];
const CARDS = [
  { Icon: BookOpen, label: 'Courses' },
  { Icon: Calculator, label: 'GPA' },
  { Icon: Bot, label: 'AI Tutor' },
  { Icon: GraduationCap, label: 'Papers' },
];
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));

/**
 * Scroll-driven showcase: a headline that stays put, copy that lights up line by line,
 * feature cards that fan out, a two-speed background and a blur that sharpens.
 */
export const ScrollShowcase: React.FC<{ scrollRoot: React.RefObject<HTMLElement | null>; colors: Colors; reduce: boolean }> = ({ scrollRoot, colors: C, reduce }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) { setP(1); return; }
    const root = scrollRoot.current;
    const el = wrap.current;
    if (!root || !el) return;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = root.clientHeight || window.innerHeight;
      setP(clamp(-r.top / Math.max(1, r.height - vh)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    root.addEventListener('scroll', on, { passive: true });
    calc();
    return () => { root.removeEventListener('scroll', on); if (raf) cancelAnimationFrame(raf); };
  }, [scrollRoot, reduce]);

  const linesP = clamp(p / 0.4);
  const fan = clamp((p - 0.3) / 0.3);
  const sharp = clamp((p - 0.6) / 0.35);

  return (
    <section ref={wrap} aria-label="What VENUE gives you" className="relative mt-8" style={{ height: reduce ? 'auto' : '230vh' }}>
      <div className={reduce ? 'relative px-5 py-6' : 'sticky top-0 h-[100dvh] overflow-hidden px-5 pt-10'}>
        {/* two-speed background */}
        <div aria-hidden="true" className="absolute -left-10 top-10 h-56 w-56 rounded-full blur-3xl" style={{ background: C.accentSoft, transform: `translateY(${p * -120}px)` }} />
        <div aria-hidden="true" className="absolute -right-12 top-40 h-44 w-44 rounded-full blur-3xl opacity-70" style={{ background: C.accent, opacity: 0.25, transform: `translateY(${p * -40}px)` }} />

        <h2 className="relative text-[22px] font-extrabold leading-tight tracking-tight max-w-[16ch]" style={{ color: C.text }}>
          Everything you need to study, in one app.
        </h2>

        <ul className="relative mt-4 space-y-1.5">
          {LINES.map((l, i) => {
            const on = clamp(linesP * LINES.length - i);
            return (
              <li key={l} className="text-[15px] font-semibold" style={{ color: C.text2, opacity: 0.22 + on * 0.78, transform: `translateX(${(1 - on) * 14}px)` }}>{l}</li>
            );
          })}
        </ul>

        {/* cards fan out from a single stack */}
        <div className="relative mt-8 h-28">
          {CARDS.map(({ Icon, label }, i) => {
            const mid = (CARDS.length - 1) / 2;
            const off = i - mid;
            return (
              <div
                key={label}
                className="absolute left-1/2 top-0 flex h-24 w-[22%] flex-col items-center justify-center gap-1.5 rounded-2xl"
                style={{
                  marginLeft: '-11%',
                  background: C.card,
                  border: `1px solid ${C.border}`,
                  transform: `translateX(${off * 108 * fan}%) rotate(${off * 7 * fan}deg) translateY(${Math.abs(off) * 6 * fan}px)`,
                  zIndex: 10 - Math.abs(Math.round(off)),
                }}
              >
                <Icon size={20} style={{ color: C.accentText }} />
                <span className="text-[11px] font-bold" style={{ color: C.text }}>{label}</span>
              </div>
            );
          })}
        </div>

        {/* blur that sharpens as you scroll */}
        <div className="relative mt-8 rounded-2xl p-4" style={{ background: C.card, border: `1px solid ${C.border}` }}>
          <p className="text-[11px] font-bold" style={{ color: C.text2 }}>{sharp > 0.95 ? 'Now it makes sense' : 'Confusing at first…'}</p>
          <p className="mt-1.5 text-[15px] font-extrabold leading-snug" style={{ color: C.text, filter: `blur(${(1 - sharp) * 7}px)` }}>
            Eigenvalues, integrals and probability, explained step by step.
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: C.accentSoft }}>
            <div className="h-full rounded-full" style={{ width: `${sharp * 100}%`, background: C.accent }} />
          </div>
        </div>
      </div>
    </section>
  );
};
