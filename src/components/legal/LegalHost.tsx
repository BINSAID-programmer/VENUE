import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GuestLegalTab, LegalPage } from '../guest/GuestLegalTab';
import type { ConfirmRequest } from './confirmDialog';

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

/** Mounted once in App: legal popup. */
export const LegalHost: React.FC = () => {
  const [page, setPage] = useState<LegalPage | null>(null);
  const [ask, setAsk] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const req = (e as CustomEvent<ConfirmRequest>).detail;
      setAsk((prev) => {
        prev?.resolve(false);
        return req;
      });
    };
    window.addEventListener('venue:confirm', on);
    return () => window.removeEventListener('venue:confirm', on);
  }, []);

  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    setAsk(null);
  };

  useEffect(() => {
    const open = (e: Event) => setPage((e as CustomEvent<LegalPage>).detail);
    window.addEventListener('venue:open-legal', open);
    return () => {
      window.removeEventListener('venue:open-legal', open);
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
      <a
        href="#main-content"
        onClick={(e) => {
          const t = document.getElementById('main-content') || document.getElementById('screen-content');
          if (t) { e.preventDefault(); t.focus(); t.scrollIntoView(); }
        }}
        className="skip-link"
      >
        Skip to content
      </a>
      {ask && (() => {
        const danger = ask.danger ?? /delete|remove|unlink|hide|reset/i.test(ask.message);
        return (
          <div role="alertdialog" aria-modal="true" aria-label={ask.title || 'Please confirm'} className="fixed inset-0 z-[400] flex items-center justify-center venue-scrim p-5" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => answer(false)}>
            <div className="w-full max-w-sm rounded-2xl p-5 shadow-2xl" style={{ background: C.card, color: C.text, border: `1px solid ${C.border}` }} onClick={(e) => e.stopPropagation()}>
              <h2 className="text-base font-extrabold">{ask.title || 'Are you sure?'}</h2>
              <p className="mt-2 text-[13px] leading-relaxed whitespace-pre-wrap max-h-[45vh] overflow-y-auto" style={{ color: C.text2 }}>{ask.message}</p>
              <div className="mt-4 flex gap-2">
                <button type="button" autoFocus onClick={() => answer(false)} className="flex-1 rounded-xl py-2.5 text-[13px] font-bold cursor-pointer" style={{ background: C.subtle, color: C.text }}>{ask.cancelLabel || 'Cancel'}</button>
                <button type="button" onClick={() => answer(true)} className="flex-1 rounded-xl py-2.5 text-[13px] font-bold cursor-pointer" style={{ background: danger ? '#dc2626' : C.accent, color: '#fff' }}>{ask.confirmLabel || (danger ? 'Yes, continue' : 'Confirm')}</button>
              </div>
            </div>
          </div>
        );
      })()}
      {page && (
        <div role="dialog" aria-modal="true" aria-label="Legal information" className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center venue-scrim" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setPage(null)}>
          <div className="relative w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl" style={{ background: C.page, color: C.text, border: `1px solid ${C.border}` }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setPage(null)} aria-label="Close" className="absolute top-3 right-3 p-2 rounded-full cursor-pointer" style={{ color: C.muted }}>
              <X size={18} />
            </button>
            <GuestLegalTab page={page} colors={C} onBack={() => setPage(null)} onSignup={() => setPage(null)} hideSignup />
          </div>
        </div>
      )}

    </>
  );
};
