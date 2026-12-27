import { authenticatedFetch } from './apiClient';

const PENDING_KEY = 'venue_pending_ref';

export interface ReferralInfo {
  code: string;
  invited: number;
  rewarded: number;
  daysEarned: number;
  refereeDays: number;
  referrerDays: number;
  maxRewarded: number;
  claimed: boolean;
}

/** Remembers ?ref=CODE from an invite link until the new user has an account. */
export function captureReferralFromUrl(): void {
  try {
    const code = new URLSearchParams(window.location.search).get('ref');
    if (code && /^[A-Za-z0-9]{4,12}$/.test(code)) localStorage.setItem(PENDING_KEY, code.toUpperCase());
  } catch {
    /* storage unavailable */
  }
}

export const getPendingReferral = (): string | null => {
  try {
    return localStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
};
export const clearPendingReferral = () => {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
};

export const referralService = {
  async me(): Promise<ReferralInfo | null> {
    try {
      const res = await authenticatedFetch('/api/referral/me', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      return res.ok && data?.success ? (data as ReferralInfo) : null;
    } catch {
      return null;
    }
  },

  async claim(code: string): Promise<{ ok: boolean; message: string; final: boolean }> {
    try {
      const res = await authenticatedFetch('/api/referral/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) return { ok: true, message: `You got ${data.days} free Premium days.`, final: true };
      // Errors about the code itself are final; network/server errors can be retried later
      const final = res.status === 400;
      return { ok: false, message: data?.message || 'Could not use this code. Try again later.', final };
    } catch {
      return { ok: false, message: 'Could not reach the server. Try again later.', final: false };
    }
  },

  link(code: string): string {
    return `${window.location.origin}/?ref=${code}`;
  },
};
