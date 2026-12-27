import React, { useEffect, useState } from 'react';
import { Gift, Copy, Share2, Check } from 'lucide-react';
import { referralService, getPendingReferral, clearPendingReferral, type ReferralInfo } from '../../services/referralService';

export const InviteFriendsCard: React.FC = () => {
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () => referralService.me().then(setInfo);

  useEffect(() => {
    let alive = true;
    (async () => {
      const pending = getPendingReferral();
      if (pending) {
        const r = await referralService.claim(pending);
        if (!alive) return;
        if (r.final) clearPendingReferral();
        setNote(r.message);
      }
      const me = await referralService.me();
      if (alive) setInfo(me);
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!info) return null;
  const link = referralService.link(info.code);
  const text = `Join me on VENUE: free programming lessons, an AI study tutor and past papers. Use my code ${info.code} and we both get free Premium days. ${link}`;

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'VENUE', text, url: link });
        return;
      }
    } catch {
      /* user cancelled */
    }
    copy();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote('Could not copy. Share the code: ' + info.code);
    }
  };
  const useCode = async () => {
    if (!codeInput.trim()) return;
    setBusy(true);
    const r = await referralService.claim(codeInput.trim());
    setNote(r.message);
    if (r.ok) setCodeInput('');
    setBusy(false);
    load();
  };

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4" aria-label="Invite friends">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <Gift className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-[14px] font-bold text-white">Invite friends, get free Premium</h3>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-300">
            Each friend who joins with your code gets {info.refereeDays} days and you get {info.referrerDays} days, up to {info.maxRewarded} friends.
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
        <span className="text-[12px] text-slate-400">Your code</span>
        <span className="font-mono text-[16px] font-bold tracking-widest text-white">{info.code}</span>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button type="button" onClick={share} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-[13px] font-bold text-white active:scale-[0.98] cursor-pointer">
          <Share2 className="w-4 h-4" /> Share
        </button>
        <button type="button" onClick={copy} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 py-2.5 text-[13px] font-bold text-slate-100 active:scale-[0.98] cursor-pointer">
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <p className="mt-2.5 text-[12px] text-slate-400">
        Invited {info.invited}. Rewarded {info.rewarded}. Premium days earned {info.daysEarned}.
      </p>

      {!info.claimed && (
        <div className="mt-3 flex gap-2">
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Have a friend's code?"
            maxLength={12}
            aria-label="Friend's invite code"
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-[13px] text-white outline-none focus:border-emerald-500"
          />
          <button type="button" onClick={useCode} disabled={busy || !codeInput.trim()} className="rounded-xl bg-slate-800 px-4 text-[13px] font-bold text-white disabled:opacity-50 cursor-pointer">
            Use
          </button>
        </div>
      )}
      {note && <p role="status" className="mt-2 text-[12.5px] text-emerald-300">{note}</p>}
    </section>
  );
};
