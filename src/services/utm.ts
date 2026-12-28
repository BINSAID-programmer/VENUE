/** Remembers where a visitor came from (first visit wins). Stored on this device only, no personal data. */
const KEY = 'venue_utm';
const FIELDS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;

export function captureUtm() {
  try {
    if (localStorage.getItem(KEY)) return;
    const q = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const f of FIELDS) {
      const v = (q.get(f) || '').slice(0, 60).replace(/[^\w.\- ]/g, '');
      if (v) found[f] = v;
    }
    if (Object.keys(found).length) localStorage.setItem(KEY, JSON.stringify({ ...found, at: new Date().toISOString() }));
  } catch {
    /* storage blocked */
  }
}

export function getUtm(): Record<string, string> | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
