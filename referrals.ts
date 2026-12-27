/**
 * Invite-a-friend rewards. Each user has a short code. A new, verified user who enters a friend's
 * code gets free Premium days, and so does the friend (capped, to limit abuse).
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { saveStoreFile } from './persistence';
import { grantPremiumDays } from './subscriptions';

export const REFEREE_DAYS = 2;
export const REFERRER_DAYS = 3;
export const MAX_REWARDED_PER_REFERRER = 10;

interface Claim { code: string; referrerUid: string; at: string; rewarded: boolean }
// Flat map so the Firestore mirror can shard it: `c_<code>` -> referrer uid, `r_<refereeUid>` -> claim.
type ReferralStore = Record<string, any>;
const claimsOf = (store: ReferralStore): (Claim & { referee: string })[] =>
  Object.keys(store).filter((k) => k.startsWith('r_')).map((k) => ({ ...store[k], referee: k.slice(2) }));

let dir = '';
const file = () => path.join(dir, 'referrals.json');

export function initReferrals(storageDir: string) {
  dir = storageDir;
}

function read(): ReferralStore {
  try {
    if (fs.existsSync(file())) {
      return JSON.parse(fs.readFileSync(file(), 'utf-8')) || {};
    }
  } catch {
    /* start empty */
  }
  return {};
}

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O/1/I

function codeFor(uid: string): string {
  const h = crypto.createHash('sha256').update(`venue-ref:${uid}`).digest();
  let out = '';
  for (let i = 0; i < 7; i++) out += ALPHABET[h[i] % ALPHABET.length];
  return out;
}

export function getMine(uid: string) {
  const store = read();
  const code = codeFor(uid);
  if (store[`c_${code}`] !== uid) {
    store[`c_${code}`] = uid;
    saveStoreFile(file(), store);
  }
  const mine = claimsOf(store).filter((c) => c.referrerUid === uid);
  const rewarded = mine.filter((c) => c.rewarded).length;
  return {
    code,
    invited: mine.length,
    rewarded,
    daysEarned: rewarded * REFERRER_DAYS,
    refereeDays: REFEREE_DAYS,
    referrerDays: REFERRER_DAYS,
    maxRewarded: MAX_REWARDED_PER_REFERRER,
    claimed: Boolean(store[`r_${uid}`]),
  };
}

export function claim(
  user: { uid: string; email: string; emailVerified: boolean },
  rawCode: unknown
): { ok: true; days: number } | { ok: false; error: string; message: string } {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (!code) return { ok: false, error: 'INVALID_CODE', message: 'Enter a code.' };
  if (!user.emailVerified) return { ok: false, error: 'EMAIL_NOT_VERIFIED', message: 'Verify your email first.' };
  const store = read();
  if (store[`r_${user.uid}`]) return { ok: false, error: 'ALREADY_CLAIMED', message: 'You already used an invite code.' };
  const referrerUid = store[`c_${code}`] as string | undefined;
  if (!referrerUid) return { ok: false, error: 'UNKNOWN_CODE', message: 'That code was not found.' };
  if (referrerUid === user.uid) return { ok: false, error: 'OWN_CODE', message: 'You cannot use your own code.' };

  const rewardedSoFar = claimsOf(store).filter((c) => c.referrerUid === referrerUid && c.rewarded).length;
  const rewardReferrer = rewardedSoFar < MAX_REWARDED_PER_REFERRER;
  store[`r_${user.uid}`] = { code, referrerUid, at: new Date().toISOString(), rewarded: rewardReferrer };
  saveStoreFile(file(), store);

  grantPremiumDays(user.uid, user.email, REFEREE_DAYS);
  if (rewardReferrer) grantPremiumDays(referrerUid, undefined, REFERRER_DAYS);
  return { ok: true, days: REFEREE_DAYS };
}
