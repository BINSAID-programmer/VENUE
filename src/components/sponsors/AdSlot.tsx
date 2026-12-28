import React, { useEffect, useRef, useState } from 'react';
import { hasAdConsent, onConsentChange } from '../../services/consent';

/**
 * Google AdSense slot. Renders nothing until VITE_ADSENSE_CLIENT (ca-pub-...) and VITE_ADSENSE_SLOT
 * are set at build time (needs an approved site/domain). Safe to leave in place before that.
 */
const CLIENT = (import.meta as any).env?.VITE_ADSENSE_CLIENT as string | undefined;
const SLOT = (import.meta as any).env?.VITE_ADSENSE_SLOT as string | undefined;

let scriptAdded = false;
function ensureScript(client: string) {
  if (scriptAdded || typeof document === 'undefined') return;
  scriptAdded = true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(s);
}

export const AdSlot: React.FC<{ className?: string }> = ({ className }) => {
  const pushed = useRef(false);
  const [ok, setOk] = useState(hasAdConsent());
  useEffect(() => onConsentChange(() => setOk(hasAdConsent())), []);
  useEffect(() => {
    if (!ok || !CLIENT || !SLOT || pushed.current) return;
    ensureScript(CLIENT);
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      /* ad blocked or not ready: ignore */
    }
  }, [ok]);

  if (!CLIENT || !SLOT || !ok) return null;
  return (
    <div className={className} aria-label="Advertisement">
      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Ad</p>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={CLIENT}
        data-ad-slot={SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
