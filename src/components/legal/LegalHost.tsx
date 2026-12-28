import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GuestLegalTab, LegalPage } from '../guest/GuestLegalTab';
import { getConsent, setConsent, ConsentValue } from '../../services/consent';
import { openLegal } from './legalEvents';

const C = {
  page: 'var(--venue-bg-page)',
  card: 'var(--venue-bg-card-elevated)',
  subtle: 'var(--venue-bg-subtle)',
  border: 'var(--venue-border-subtle)',
  text: 'var(--venue-text-primary)',
  text2: 'var(--venue-text-secondary)',
  muted: 'var(--venue-text-muted)',
  accent: 'var(--venue-accent-primary)',
  accentSoft: 'var(--venue-accent-subtle)',
  accentText: 'var(--venue-accent-text)',
};

/** Mounted once in App: legal popup + cookie consent banner. */
export const LegalHost: React.FC = () => {
  const [page, setPage] = useState<LegalPage | null>(null);
  const [consent, setLocal] = useState<ConsentValue>(() => getConsent());

  useEffect(() => {
    const open = (e: Event) => setPage((e as CustomEvent<LegalPage>).detail);
    const sync = () => setLocal(getConsent());
    window.addEventListener('venue:open-legal', open);
    window.addEventListener('venue:consent', sync);
    return () => {
      window.removeEventListener('venue:open-legal', open);
      window.removeEventListener('venue:consent', sync);
    };
  }, []);

  useEffect(() => {
    if (!page) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setPage(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [page]);

  return (
    <>
      {page && (
        <div role="dialog" aria-modal="true" aria-label="Legal information" className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-black/60" onClick={() => setPage(null)}>
          <div className="relative w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl" style={{ background: C.page, color: C.text, border: `1px solid ${C.border}` }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setPage(null)} aria-label="Close" className="absolute top-3 right-3 p-2 rounded-full cursor-pointer" style={{ color: C.muted }}>
              <X size={18} />
            </button>
            <GuestLegalTab page={page} colors={C} onBack={() => setPage(null)} onSignup={() => setPage(null)} hideSignup />
          </div>
        </div>
      )}

      {consent === null && (
        <div role="region" aria-label="Cookie consent" className="fixed left-3 right-3 bottom-3 z-[250] mx-auto max-w-md rounded-2xl p-4 shadow-2xl" style={{ background: C.card, color: C.text, border: `1px solid ${C.border}` }}>
          <p className="text-[13px] leading-relaxed" style={{ color: C.text2 }}>
            VENUE uses cookies and similar technologies for ads and to measure use. Nothing for ads is loaded until you accept.{' '}
            <button type="button" onClick={() => openLegal('cookies')} className="font-semibold underline cursor-pointer" style={{ color: C.accentText }}>Cookie policy</button>
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setConsent('declined')} className="flex-1 rounded-xl py-2.5 text-[13px] font-bold cursor-pointer" style={{ background: C.subtle, color: C.text }}>Decline</button>
            <button type="button" onClick={() => setConsent('accepted')} className="flex-1 rounded-xl py-2.5 text-[13px] font-bold gh-white cursor-pointer" style={{ background: C.accent }}>Accept</button>
          </div>
        </div>
      )}
    </>
  );
};
