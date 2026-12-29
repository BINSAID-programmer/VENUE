/** "Auto" follows the phone's animation setting. "On" always plays the app's animations. */
export type MotionPref = 'auto' | 'on';
const KEY = 'venue_motion';

export function getMotionPref(): MotionPref {
  try { return localStorage.getItem(KEY) === 'on' ? 'on' : 'auto'; } catch { return 'auto'; }
}
export function applyMotionPref(p: MotionPref = getMotionPref()) {
  if (p === 'on') document.documentElement.setAttribute('data-motion', 'on');
  else document.documentElement.removeAttribute('data-motion');
}
export function setMotionPref(p: MotionPref) {
  try { localStorage.setItem(KEY, p); } catch { /* ignore */ }
  applyMotionPref(p);
  window.dispatchEvent(new Event('venue-motion'));
}
