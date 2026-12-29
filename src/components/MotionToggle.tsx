import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { getMotionPref, setMotionPref, type MotionPref } from '../services/motionPref';

/** Lets the person keep animations on even if the phone has "remove animations" switched on. */
export const MotionToggle: React.FC = () => {
  const [pref, setPref] = useState<MotionPref>(getMotionPref());
  const choose = (p: MotionPref) => { setMotionPref(p); setPref(p); };
  const on = pref === 'on';
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl p-3" style={{ background: 'var(--venue-bg-subtle)', border: '1px solid var(--venue-border-subtle)' }}>
      <div className="flex items-center gap-2.5 min-w-0">
        <Sparkles size={18} style={{ color: 'var(--venue-accent-text)' }} />
        <div className="min-w-0">
          <p className="text-[13px] font-bold" style={{ color: 'var(--venue-text-primary)' }}>Animations</p>
          <p className="text-[11.5px]" style={{ color: 'var(--venue-text-muted)' }}>{on ? 'Always on' : 'Follows your phone setting'}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Always play animations"
        onClick={() => choose(on ? 'auto' : 'on')}
        className="relative w-11 h-6 rounded-full shrink-0 cursor-pointer transition-colors"
        style={{ background: on ? 'var(--venue-accent-primary)' : 'var(--venue-border-strong, #94a3b8)' }}
      >
        <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform" style={{ transform: on ? 'translateX(20px)' : 'none' }} />
      </button>
    </div>
  );
};
