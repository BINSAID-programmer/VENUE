import { MotionToggle } from '../MotionToggle';
import React, { useState } from 'react';
import { Check, Crown } from 'lucide-react';

interface Props {
  colors: Record<string, string>;
  onLogin: () => void;
  onSignup: () => void;
}

// Same plan prices as the Premium screen.
const PLANS = [
  { id: 'day', label: 'Day', days: 1, price: 300, downloads: 2 },
  { id: 'week', label: 'Week', days: 7, price: 800, downloads: 3 },
  { id: 'month', label: 'Month', days: 30, price: 1500, downloads: 5 },
  { id: 'semester', label: 'Semester', days: 120, price: 4500, downloads: 20 },
];

const FREE = ['Free programming lessons', 'Opportunities and news', 'Daily tip and streak'];
const ACCOUNT = ['AI Tutor and Study Mode', 'My courses, GPA and results', 'Past papers and notes', 'Community chat'];
const PREMIUM = ['More AI Tutor questions each day', 'More downloads', 'Every career path', 'No sponsor banners'];

export const GuestProfileTab: React.FC<Props> = ({ colors: C, onLogin, onSignup }) => {
  const [planId, setPlanId] = useState('month');
  const plan = PLANS.find((p) => p.id === planId) || PLANS[2];
  const card: React.CSSProperties = { background: C.card, border: `1px solid ${C.border}` };
  const list = (items: string[]) => (
    <ul className="mt-3 space-y-2">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-2.5 text-[12.5px]" style={{ color: C.text2 }}>
          <Check size={16} className="mt-0.5 shrink-0" style={{ color: C.accentText }} /> {f}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="px-5 py-4 max-w-2xl mx-auto w-full space-y-5">
      <header>
        <h2 className="text-xl font-extrabold tracking-tight">Your VENUE</h2>
        <p className="mt-1.5 text-sm" style={{ color: C.text2 }}>Start free. Pay only for the days you need.</p>
      </header>

      <MotionToggle />

      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onSignup} className="gh-press rounded-2xl py-3.5 text-sm font-bold gh-white cursor-pointer" style={{ background: C.accent }}>Create account</button>
        <button type="button" onClick={onLogin} className="gh-press rounded-2xl py-3.5 text-sm font-bold cursor-pointer" style={{ ...card, color: C.text }}>Log in</button>
      </div>

      <section className="rounded-3xl p-5" style={card}>
        <h3 className="text-[16px] font-bold">Free, no account</h3>
        {list(FREE)}
      </section>

      <section className="rounded-3xl p-5" style={card}>
        <h3 className="text-[16px] font-bold">Free account</h3>
        {list(ACCOUNT)}
      </section>

      <section className="rounded-3xl overflow-hidden" style={{ border: `2px solid ${C.accent}`, background: C.card }}>
        <div className="px-5 py-2 text-[12px] font-bold gh-white text-center" style={{ background: C.accent }}>Best value for exams</div>
        <div className="p-5">
          <div className="flex items-center gap-2">
            <Crown size={20} style={{ color: C.accentText }} />
            <h3 className="text-[15px] font-bold">VENUE Premium</h3>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Plan length">
            {PLANS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === planId}
                onClick={() => setPlanId(p.id)}
                className="rounded-xl py-2 text-[12.5px] font-bold cursor-pointer"
                style={p.id === planId ? { background: C.accent, color: '#fff' } : { background: C.accentSoft, color: C.accentText }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-4 text-2xl font-extrabold tracking-tight">
            TZS {plan.price.toLocaleString()}
            <span className="ml-1.5 text-[13px] font-medium" style={{ color: C.muted }}>
              for {plan.days === 1 ? '24 hours' : `${plan.days} days`}
            </span>
          </p>
          <p className="mt-1 text-[12.5px]" style={{ color: C.muted }}>{plan.downloads} downloads included. One-time payment: no automatic renewal, nothing to cancel. You choose and pay after you sign up.</p>
          {list(PREMIUM)}
          <button type="button" onClick={onSignup} className="gh-press mt-5 w-full rounded-2xl py-3.5 text-sm font-bold gh-white cursor-pointer" style={{ background: C.accent }}>
            Create an account to get Premium
          </button>
        </div>
      </section>
    </div>
  );
};
