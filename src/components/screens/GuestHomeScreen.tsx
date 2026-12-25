import React, { Suspense, useEffect, useState } from 'react';
import { Newspaper, Crown, BookOpen, Briefcase, Home as HomeIcon, LogIn, Lock, Bot, GraduationCap, FileText, Users, ChevronRight, Loader2 } from 'lucide-react';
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

  const navBtn = (id: GuestTab, label: string, Icon: React.ElementType) => (
    <button
      key={id}
      type="button"
      onClick={() => setTab(id)}
      className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold cursor-pointer ${
        tab === id ? 'text-blue-400' : 'text-slate-400'
      }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );

  const oppList = (items: PostedOpportunity[]) => (
    <div className="space-y-2.5">
      {items.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => openOpp(o)}
          className="w-full text-left rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 cursor-pointer"
        >
          <p className="text-[11px] font-semibold text-blue-400">{o.type}</p>
          <p className="text-sm font-bold text-white mt-0.5">{o.title}</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {o.organization}
            {o.location ? ` · ${o.location}` : ''}
          </p>
          {o.deadline && <p className="text-[11px] text-amber-400 mt-1">Deadline: {o.deadline}</p>}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex-1 min-h-0 h-[100dvh] max-h-[100dvh] flex flex-col bg-[#070b14] text-white">
      {/* Top bar */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-4 pt-4 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <VenueLogo size={32} />
          <span className="text-lg font-extrabold tracking-wide font-['Space_Grotesk']">VENUE</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLogin}
            className="px-3.5 py-1.5 rounded-xl border border-white/30 text-xs font-bold hover:bg-white/10 cursor-pointer"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={onSignup}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold cursor-pointer"
          >
            Sign up
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto">
        {tab === 'home' && (
          <div className="px-4 py-5 space-y-6 max-w-2xl mx-auto w-full">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Your academic space</h1>
              <p className="text-sm text-slate-400 mt-1">
                Learn programming for free, find internships and scholarships. Log in only when you want your courses and AI tutor.
              </p>
            </div>

            <SponsorBanner />

            {/* News */}
            {news.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Newspaper className="w-4 h-4 text-blue-400" /> News
                </h2>
                <div className="space-y-2.5">
                  {news.map((a) => {
                    const open = openNews === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setOpenNews(open ? null : a.id)}
                        className="w-full text-left rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 cursor-pointer"
                      >
                        <p className="text-[11px] font-semibold text-blue-400">{a.type}</p>
                        <p className="text-sm font-bold mt-0.5">{a.title}</p>
                        <p className={`text-xs text-slate-300 mt-1 whitespace-pre-line ${open ? '' : 'line-clamp-2'}`}>
                          {open ? a.content : a.summary || a.content}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <AdSlot />


            {/* Free Learn */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Learn for free</h2>
                <button type="button" onClick={() => setTab('learn')} className="text-xs font-semibold text-blue-400 cursor-pointer">
                  See all
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1 -mx-4 px-4 no-scrollbar">
                {LEARN_TRACKS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab('learn')}
                    className="shrink-0 w-44 text-left rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 cursor-pointer"
                  >
                    <BookOpen className="w-5 h-5 text-blue-400" />
                    <p className="text-sm font-bold mt-2">{t.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{t.tagline}</p>
                    <p className="text-[11px] text-slate-500 mt-1.5">{t.lessons.length} lessons</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Opportunities preview */}
            {opps && opps.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Opportunities</h2>
                  <button type="button" onClick={() => setTab('opportunities')} className="text-xs font-semibold text-blue-400 cursor-pointer">
                    See all
                  </button>
                </div>
                {oppList(opps.slice(0, 3))}
              </section>
            )}

            {/* Premium */}
            <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5">
              <h2 className="text-base font-bold flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-400" /> VENUE Premium
              </h2>
              <p className="text-xs text-slate-300">
                More AI Tutor questions each day, more downloads, all career paths and no sponsor banners. Choose a day, week, month or semester plan after you sign up.
              </p>
              <button type="button" onClick={onSignup} className="text-xs font-bold text-amber-300 cursor-pointer">
                Create a free account to see plans
              </button>
            </section>

            {/* Locked features */}
            <section className="space-y-2.5">
              <h2 className="text-base font-bold">With a free account</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {LOCKED_FEATURES.map(({ icon: Icon, label }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onLogin}
                    className="relative text-left rounded-2xl border border-slate-800 bg-slate-900/50 p-3.5 cursor-pointer"
                  >
                    <Lock className="absolute top-3 right-3 w-3.5 h-3.5 text-slate-500" />
                    <Icon className="w-5 h-5 text-slate-300" />
                    <p className="text-xs font-semibold mt-2 text-slate-200">{label}</p>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onSignup}
                className="w-full mt-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Create a free account <ChevronRight className="w-4 h-4" />
              </button>
            </section>
          </div>
        )}

        {tab === 'learn' && (
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-20 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            }
          >
            <LearnScreen />
          </Suspense>
        )}

        {tab === 'opportunities' && (
          <div className="px-4 py-5 space-y-4 max-w-2xl mx-auto w-full">
            <h2 className="text-xl font-extrabold">Opportunities</h2>
            {opps === null ? (
              <div className="flex justify-center py-10 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : opps.length === 0 ? (
              <p className="text-sm text-slate-400">No opportunities posted right now. Check back soon.</p>
            ) : (
              oppList(opps)
            )}
          </div>
        )}
      </main>

      {/* Bottom bar */}
      <nav className="shrink-0 flex border-t border-slate-800/80 bg-[#0b1220] pb-[env(safe-area-inset-bottom)]">
        {navBtn('home', 'Home', HomeIcon)}
        {navBtn('learn', 'Learn', BookOpen)}
        {navBtn('opportunities', 'Opportunities', Briefcase)}
        <button
          type="button"
          onClick={onLogin}
          className="flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-slate-400 cursor-pointer"
        >
          <LogIn className="w-5 h-5" />
          Log in
        </button>
      </nav>
    </div>
  );
};
