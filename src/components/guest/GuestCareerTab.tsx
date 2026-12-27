import React, { useEffect, useState } from 'react';
import { ChevronRight, BookOpen, Briefcase } from 'lucide-react';
import { LEARN_TRACKS } from '../../data/learnLessons';
import { GUEST_ROLES, type GuestRole } from './guestCareers';

interface Props {
  colors: Record<string, string>;
  onOpenLearn: () => void;
  onOpenOpportunities: () => void;
  onSignup: () => void;
}

const KEY = 'venue_guest_role';

export const GuestCareerTab: React.FC<Props> = ({ colors: C, onOpenLearn, onOpenOpportunities, onSignup }) => {
  const [roleId, setRoleId] = useState<string | null>(null);
  useEffect(() => {
    try {
      setRoleId(localStorage.getItem(KEY));
    } catch {
      /* storage unavailable */
    }
  }, []);
  const pick = (r: GuestRole) => {
    setRoleId(r.id);
    try {
      localStorage.setItem(KEY, r.id);
    } catch {
      /* ignore */
    }
  };
  const role = GUEST_ROLES.find((r) => r.id === roleId) || null;
  const groups = Array.from(new Set(GUEST_ROLES.map((r) => r.group)));
  const card: React.CSSProperties = { background: C.card, border: `1px solid ${C.border}` };

  return (
    <div className="px-5 py-4 max-w-2xl mx-auto w-full space-y-6">
      <header>
        <h2 className="text-2xl font-extrabold tracking-tight">Which career interests you?</h2>
        <p className="mt-1.5 text-sm leading-relaxed" style={{ color: C.text2 }}>
          Pick one and we suggest where to start. You can change it at any time.
        </p>
      </header>

      {role && (
        <section className="rounded-3xl p-5 gh-slide-in" style={{ background: C.accent }} aria-live="polite">
          <h3 className="text-xl font-extrabold gh-white">{role.title}</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed gh-w80">{role.summary}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {role.skills.map((s) => (
              <span key={s} className="rounded-full px-2.5 py-1 text-[12px] font-semibold gh-white" style={{ background: 'rgba(255,255,255,.18)' }}>{s}</span>
            ))}
          </div>
          <p className="mt-4 text-[12px] font-bold gh-w75">Your free learning path</p>
          <ol className="mt-1.5 space-y-1.5">
            {role.path.map((id, i) => {
              const t = LEARN_TRACKS.find((x) => x.id === id);
              return t ? (
                <li key={id} className="flex items-center gap-2.5 text-[14px] font-semibold gh-white">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full text-[12px]" style={{ background: 'rgba(255,255,255,.2)' }}>{i + 1}</span>
                  {t.title}
                  <span className="text-[12px] font-normal gh-w75">{t.lessons.length} lessons</span>
                </li>
              ) : null;
            })}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={onOpenLearn} className="gh-press inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-[13px] font-bold cursor-pointer" style={{ color: '#3730a3' }}>
              <BookOpen size={16} /> Start learning
            </button>
            <button type="button" onClick={onOpenOpportunities} className="gh-press inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-bold gh-white cursor-pointer" style={{ border: '1px solid rgba(255,255,255,.5)' }}>
              <Briefcase size={16} /> See {role.opportunityType.toLowerCase()} openings
            </button>
          </div>
          <p className="mt-3 text-[12px] gh-w75">
            Create a free account to save your path and see lessons for your degree.
            <button type="button" onClick={onSignup} className="ml-1 font-bold underline gh-white cursor-pointer">Sign up</button>
          </p>
        </section>
      )}

      {groups.map((g) => (
        <section key={g} className="space-y-2.5">
          <h3 className="text-[15px] font-bold">{g} <span style={{ color: C.muted }}>({GUEST_ROLES.filter((r) => r.group === g).length})</span></h3>
          <div className="flex flex-wrap gap-2">
            {GUEST_ROLES.filter((r) => r.group === g).map((r) => {
              const on = r.id === roleId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => pick(r)}
                  aria-pressed={on}
                  className="gh-press rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold cursor-pointer"
                  style={on ? { background: C.accent, color: '#fff', border: `1px solid ${C.accent}` } : { ...card, color: C.text }}
                >
                  {r.title}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {!role && (
        <p className="flex items-center gap-1 text-[13px]" style={{ color: C.muted }}>
          Tap a role to see its path <ChevronRight size={14} />
        </p>
      )}
    </div>
  );
};
