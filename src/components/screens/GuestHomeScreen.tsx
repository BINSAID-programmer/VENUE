import React, { Suspense, useEffect, useState } from 'react';
import { Crown, BookOpen, Briefcase, Home as HomeIcon, LogIn, Lock, Bot, GraduationCap, FileText, Users, ChevronRight, Loader2 } from 'lucide-react';
import { VenueLogo } from '../common/VenueLogo';
import { SponsorBanner } from '../sponsors/SponsorBanner';
import { AdSlot } from '../sponsors/AdSlot';
import { announcementsService } from '../../services/announcementsService';
import type { AnnouncementRecord } from '../../types';
import { LEARN_TRACKS } from '../../data/learnLessons';
import { opportunitiesService, PostedOpportunity } from '../../services/opportunitiesService';

const LearnScreen = React.lazy(() =>
  import('./LearnScreen').then((m) => ({ default: m.LearnScreen }))
);

interface GuestHomeScreenProps {
  onLogin: () => void;
  onSignup: () => void;
}

type GuestTab = 'home' | 'learn' | 'opportunities';

const LOCKED_FEATURES = [
  { icon: Bot, label: 'AI Tutor & Study Mode' },
  { icon: GraduationCap, label: 'My Courses & GPA' },
  { icon: FileText, label: 'Past Papers & Notes' },
  { icon: Users, label: 'Community Chat' },
];

/**
 * Free public home: opens before any login so visitors can see sponsors, learn programming and
 * browse opportunities. Everything personal (courses, AI tutor, chat) asks the visitor to log in.
 */
export const GuestHomeScreen: React.FC<GuestHomeScreenProps> = ({ onLogin, onSignup }) => {
  const [tab, setTab] = useState<GuestTab>('home');
  const [opps, setOpps] = useState<PostedOpportunity[] | null>(null);
  const [news, setNews] = useState<AnnouncementRecord[]>([]);
  const [openNews, setOpenNews] = useState<string | null>(null);

  // Public news = published announcements meant for everyone (not targeted at one programme) and not expired.
  useEffect(() => {
    let alive = true;
    announcementsService
      .getPublishedAnnouncements(10, 'ALL')
      .then((list) => {
        if (!alive) return;
        const now = Date.now();
        setNews(
          (list || [])
            .filter(
              (a) =>
                (!a.audienceType || a.audienceType === 'everyone') &&
                (!a.expiresAt || new Date(a.expiresAt).getTime() > now)
            )
            .slice(0, 5)
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    opportunitiesService
      .list()
      .then((l) => alive && setOpps(l))
      .catch(() => alive && setOpps([]));
    return () => {
      alive = false;
    };
  }, []);

  const openOpp = (o: PostedOpportunity) => {
    if (!o.applyUrl) return;
    opportunitiesService.trackClick(o.id);
    window.open(o.applyUrl, '_blank', 'noopener,noreferrer');
  };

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
  const cardStyle: React.CSSProperties = { background: C.card, border: `1px solid ${C.border}` };
  const when = (a: AnnouncementRecord) => {
    const d = new Date((a.publishedAt || a.createdAt) as string);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const navBtn = (id: GuestTab, label: string, Icon: React.ElementType) => {
    const on = tab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setTab(id)}
        aria-current={on ? 'page' : undefined}
        className="flex-1 flex flex-col items-center gap-1 pt-2 pb-1.5 text-[11px] font-semibold cursor-pointer focus-visible:outline-2"
        style={{ color: on ? C.accentText : C.muted }}
      >
        <span
          className="flex items-center justify-center h-7 w-14 rounded-full transition-colors"
          style={{ background: on ? C.accentSoft : 'transparent' }}
        >
          <Icon className="w-[18px] h-[18px]" />
        </span>
        {label}
      </button>
    );
  };

  const oppList = (items: PostedOpportunity[]) => (
    <div className="space-y-2.5">
      {items.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => openOpp(o)}
          className="w-full text-left rounded-2xl p-4 cursor-pointer"
          style={cardStyle}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-bold leading-snug" style={{ color: C.text }}>
                {o.title}
              </p>
              <p className="text-xs mt-1" style={{ color: C.muted }}>
                {o.organization}
                {o.location ? `, ${o.location}` : ''}
              </p>
            </div>
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: C.accentSoft, color: C.accentText }}
            >
              {o.type}
            </span>
          </div>
          {o.deadline && (
            <p className="text-xs mt-2.5 font-medium" style={{ color: 'var(--venue-status-warning)' }}>
              Apply by {o.deadline}
            </p>
          )}
        </button>
      ))}
    </div>
  );

  const sectionTitle = (title: string, action?: { label: string; onClick: () => void }) => (
    <div className="flex items-baseline justify-between">
      <h2 className="text-[17px] font-bold tracking-tight" style={{ color: C.text }}>
        {title}
      </h2>
      {action && (
        <button type="button" onClick={action.onClick} className="text-[13px] font-semibold cursor-pointer" style={{ color: C.accentText }}>
          {action.label}
        </button>
      )}
    </div>
  );

  return (
    <div className="flex-1 min-h-0 h-[100dvh] max-h-[100dvh] flex flex-col" style={{ background: C.page, color: C.text }}>
      {/* Top bar */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-5 pt-4 pb-3">
        <div className="flex items-center gap-2.5">
          <VenueLogo size={30} />
          <span className="text-[17px] font-extrabold tracking-tight font-['Space_Grotesk']">VENUE</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onLogin} className="px-3.5 py-2 rounded-xl text-[13px] font-bold cursor-pointer" style={{ color: C.text }}>
            Log in
          </button>
          <button
            type="button"
            onClick={onSignup}
            className="px-4 py-2 rounded-xl text-[13px] font-bold text-white cursor-pointer"
            style={{ background: C.accent }}
          >
            Sign up
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto">
        {tab === 'home' && (
          <div className="pb-8 max-w-2xl mx-auto w-full">
            {/* Hero */}
            <section className="px-5 pt-2">
              <div
                className="relative overflow-hidden rounded-3xl p-6 text-white"
                style={{
                  background: `linear-gradient(135deg, ${C.accent}, color-mix(in srgb, ${C.accent} 50%, #020617))`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="absolute -right-10 -top-10 h-44 w-44 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.10)' }}
                />
                <div
                  aria-hidden="true"
                  className="absolute -right-2 top-20 h-28 w-28 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.07)' }}
                />
                <h1 className="relative text-[26px] leading-[1.15] font-extrabold tracking-tight max-w-[15ch]">
                  Study smarter at university.
                </h1>
                <p className="relative text-sm mt-2.5 text-white/80 max-w-[32ch] leading-relaxed">
                  Free lessons in programming, plus internships and scholarships. Sign in when you want your courses and AI tutor.
                </p>
                <div className="relative flex flex-wrap gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => setTab('learn')}
                    className="px-4 py-2.5 rounded-xl bg-white text-[13px] font-bold cursor-pointer"
                    style={{ color: '#0b1220' }}
                  >
                    Start learning free
                  </button>
                  <button
                    type="button"
                    onClick={onSignup}
                    className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-white cursor-pointer border border-white/40"
                  >
                    Create account
                  </button>
                </div>
              </div>
            </section>

            {/* News */}
            {news.length > 0 && (
              <section className="mt-8 space-y-3">
                <div className="px-5">{sectionTitle('News')}</div>
                <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pb-1 no-scrollbar">
                  {news.map((a) => {
                    const open = openNews === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setOpenNews(open ? null : a.id)}
                        className="snap-start shrink-0 w-[78%] max-w-xs text-left rounded-3xl p-5 text-white cursor-pointer"
                        style={{ background: 'linear-gradient(160deg, #1e1b4b, #312e81 55%, #1d4ed8)' }}
                      >
                        <span className="inline-block rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">{a.type}</span>
                        <p className="text-[17px] font-bold leading-snug mt-3">{a.title}</p>
                        <p className={`text-[13px] text-white/75 mt-2 leading-relaxed whitespace-pre-line ${open ? '' : 'line-clamp-3'}`}>
                          {open ? a.content : a.summary || a.content}
                        </p>
                        <p className="text-[11px] text-white/60 mt-3">{when(a)}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Sponsors / ads */}
            <div className="px-5 mt-8 space-y-4">
              <SponsorBanner />
              <AdSlot />
            </div>

            {/* Free Learn */}
            <section className="px-5 mt-8 space-y-3">
              {sectionTitle('Learn programming', { label: 'Open Learn', onClick: () => setTab('learn') })}
              <div className="rounded-3xl overflow-hidden" style={cardStyle}>
                {LEARN_TRACKS.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab('learn')}
                    className="w-full flex items-center gap-3.5 p-4 text-left cursor-pointer"
                    style={i > 0 ? { borderTop: `1px solid ${C.border}` } : undefined}
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${t.color}`}>
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold" style={{ color: C.text }}>
                        {t.title}
                      </span>
                      <span className="block text-xs mt-0.5 line-clamp-1" style={{ color: C.muted }}>
                        {t.lessons.length} lessons. {t.tagline}
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0" style={{ color: C.muted }} />
                  </button>
                ))}
              </div>
            </section>

            {/* Opportunities preview */}
            {opps && opps.length > 0 && (
              <section className="px-5 mt-8 space-y-3">
                {sectionTitle('Opportunities', { label: 'See all', onClick: () => setTab('opportunities') })}
                {oppList(opps.slice(0, 3))}
              </section>
            )}

            {/* Premium */}
            <section className="px-5 mt-8">
              <div className="rounded-3xl p-5" style={{ background: C.subtle, border: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: C.accentSoft, color: C.accentText }}>
                    <Crown className="w-[18px] h-[18px]" />
                  </span>
                  <h2 className="text-[17px] font-bold tracking-tight">VENUE Premium</h2>
                </div>
                <p className="text-[13px] mt-3 leading-relaxed" style={{ color: C.text2 }}>
                  More AI Tutor questions each day, more downloads, every career path and no sponsor banners. Pick a day, week, month or semester plan after you sign up.
                </p>
              </div>
            </section>

            {/* Account features */}
            <section className="px-5 mt-8 space-y-3">
              {sectionTitle('Included with a free account')}
              <div className="rounded-3xl overflow-hidden" style={cardStyle}>
                {LOCKED_FEATURES.map(({ icon: Icon, label }, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onLogin}
                    className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left cursor-pointer"
                    style={i > 0 ? { borderTop: `1px solid ${C.border}` } : undefined}
                  >
                    <Icon className="w-5 h-5 shrink-0" style={{ color: C.accentText }} />
                    <span className="flex-1 text-sm font-semibold">{label}</span>
                    <Lock className="w-3.5 h-3.5" style={{ color: C.muted }} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onSignup}
                className="w-full py-3.5 rounded-2xl text-sm font-bold text-white cursor-pointer"
                style={{ background: C.accent }}
              >
                Create a free account
              </button>
            </section>
          </div>
        )}

        {tab === 'learn' && (
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-20" style={{ color: C.muted }}>
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            }
          >
            <LearnScreen />
          </Suspense>
        )}

        {tab === 'opportunities' && (
          <div className="px-5 py-4 space-y-4 max-w-2xl mx-auto w-full">
            <h2 className="text-2xl font-extrabold tracking-tight">Opportunities</h2>
            {opps === null ? (
              <div className="flex justify-center py-10" style={{ color: C.muted }}>
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : opps.length === 0 ? (
              <p className="text-sm" style={{ color: C.muted }}>
                No opportunities are posted right now. Check back soon.
              </p>
            ) : (
              oppList(opps)
            )}
          </div>
        )}
      </main>

      {/* Bottom bar */}
      <nav
        className="shrink-0 flex px-2 pb-[env(safe-area-inset-bottom)]"
        style={{ background: 'var(--venue-nav-bg)', borderTop: `1px solid ${C.border}` }}
      >
        {navBtn('home', 'Home', HomeIcon)}
        {navBtn('learn', 'Learn', BookOpen)}
        {navBtn('opportunities', 'Opportunities', Briefcase)}
        <button
          type="button"
          onClick={onLogin}
          className="flex-1 flex flex-col items-center gap-1 pt-2 pb-1.5 text-[11px] font-semibold cursor-pointer"
          style={{ color: C.muted }}
        >
          <span className="flex items-center justify-center h-7 w-14 rounded-full">
            <LogIn className="w-[18px] h-[18px]" />
          </span>
          Log in
        </button>
      </nav>
    </div>
  );
};
