import React, { useEffect, useState } from 'react';
import { Crown, ChevronRight } from 'lucide-react';
import { premiumService, PremiumStatus } from '../../services/premiumService';

/** Home banner: invites free students to get Premium, shows status for Premium students. */
export default function PremiumBanner() {
  const [status, setStatus] = useState<PremiumStatus | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    premiumService.getStatus().then((s) => {
      if (!alive) return;
      setStatus(s);
      setChecked(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!checked) return null;

  // Server could not be reached (or is still updating): still show the offer.
  if (!status) {
    return (
      <button
        type="button"
        onClick={() => premiumService.openPremium()}
        className="w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer" style={{ background: "var(--venue-accent-subtle)", borderColor: "var(--venue-border-subtle)" }}
      >
        <Crown className="w-6 h-6 shrink-0" style={{ color: "var(--venue-accent-text)" }} />
        <span className="flex-1 text-xs leading-relaxed" style={{ color: "var(--venue-text-secondary)" }}>
          <b className="text-sm" style={{ color: "var(--venue-text-primary)" }}>Get VENUE Premium · from TZS 300</b>
          <br />
          Unlimited AI Tutor, file downloads and all career paths.
        </span>
        <ChevronRight className="w-4 h-4" style={{ color: "var(--venue-accent-text)" }} />
      </button>
    );
  }

  if (status.isPremium) {
    const until = status.premiumUntil ? new Date(status.premiumUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    return (
      <button
        type="button"
        onClick={() => premiumService.openPremium()}
        className="w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer" style={{ background: "var(--venue-accent-subtle)", borderColor: "var(--venue-border-subtle)" }}
      >
        <Crown className="w-5 h-5 shrink-0" style={{ color: "var(--venue-accent-text)" }} />
        <span className="flex-1 text-xs" style={{ color: "var(--venue-text-secondary)" }}>
          <b style={{ color: "var(--venue-text-primary)" }}>Premium active{until ? ` until ${until}` : ''}</b>
          <br />
          {status.downloadsLeft} download{status.downloadsLeft === 1 ? '' : 's'} left this month
        </span>
        <ChevronRight className="w-4 h-4" style={{ color: "var(--venue-accent-text)" }} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => premiumService.openPremium()}
      className="w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer" style={{ background: "var(--venue-accent-subtle)", borderColor: "var(--venue-border-subtle)" }}
    >
      <Crown className="w-6 h-6 shrink-0" style={{ color: "var(--venue-accent-text)" }} />
      <span className="flex-1 text-xs leading-relaxed" style={{ color: "var(--venue-text-secondary)" }}>
        <b className="text-sm" style={{ color: "var(--venue-text-primary)" }}>Get VENUE Premium · from TZS 300</b>
        <br />
        Unlimited AI Tutor, file downloads and all career paths.
        {status.aiRemainingToday !== null && ` Free AI left today: ${status.aiRemainingToday}.`}
      </span>
      <ChevronRight className="w-4 h-4" style={{ color: "var(--venue-accent-text)" }} />
    </button>
  );
}
