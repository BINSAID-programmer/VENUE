/**
 * Small per-tab cache (sessionStorage) for catalogue data that changes rarely
 * (units, departments). It saves Firestore reads when a student reopens screens or
 * reloads the page. Entries expire, are versioned, and every call is wrapped in
 * try/catch so the app works the same when storage is blocked or full.
 * Never use it for personal, grade, chat or AI data.
 */
const PREFIX = 'venue-cache:v1:';
const DEFAULT_TTL_MS = 30 * 60 * 1000;

export function readCache<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { t: number; ttl: number; v: T };
    if (!entry || Date.now() - entry.t > entry.ttl) {
      sessionStorage.removeItem(PREFIX + key);
      return null;
    }
    return entry.v;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, value: T, ttlMs = DEFAULT_TTL_MS): void {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify({ t: Date.now(), ttl: ttlMs, v: value }));
  } catch {
    // storage full or blocked: ignore
  }
}

/** Call after an admin changes the catalogue so the next read is fresh. */
export function clearPersistentCache(): void {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(PREFIX)) sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
