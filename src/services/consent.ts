/** Cookie / ad-tracking consent, stored on this device only. */
const KEY = 'venue_cookie_consent';
export type ConsentValue = 'accepted' | 'declined' | null;

export function getConsent(): ConsentValue {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'accepted' || v === 'declined' ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(v: 'accepted' | 'declined') {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* storage blocked: consent just lasts for this visit */
  }
  window.dispatchEvent(new CustomEvent('venue:consent', { detail: v }));
}

export function hasAdConsent() {
  return getConsent() === 'accepted';
}

export function onConsentChange(cb: (v: ConsentValue) => void) {
  const h = () => cb(getConsent());
  window.addEventListener('venue:consent', h);
  return () => window.removeEventListener('venue:consent', h);
}
