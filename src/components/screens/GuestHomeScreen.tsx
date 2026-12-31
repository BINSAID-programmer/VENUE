import { ScrollShowcase } from '../guest/ScrollShowcase';
import { getMotionPref } from '../../services/motionPref';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUp, User, Compass, Search, Flame, Lightbulb, Crown, BookOpen, Briefcase, Home as HomeIcon, LogIn, Lock, Bot, GraduationCap, FileText, Users, ChevronRight, Loader2 } from 'lucide-react';
import { VenueLogo } from '../common/VenueLogo';
import { ThemeToggle } from '../ThemeToggle';
import { DAILY_TIPS } from '../guest/dailyTips';
import { GuestCareerTab } from '../guest/GuestCareerTab';
import { GuestLegalTab } from '../guest/GuestLegalTab';
import { GuestProfileTab } from '../guest/GuestProfileTab';
import { SponsorBanner } from '../sponsors/SponsorBanner';
import { CountUp } from '../ui/CountUp';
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
  /** Set when a user is already signed in: shows a "Continue as" card. */
  signedInName?: string;
  onContinue?: () => void;
}

type GuestTab = 'home' | 'career' | 'learn' | 'search' | 'profile' | 'opportunities' | 'about' | 'privacy' | 'terms' | 'refund' | 'cookies' | 'faq';

const LOCKED_FEATURES = [
  { icon: Bot, label: 'AI Tutor & Study Mode' },
  { icon: GraduationCap, label: 'My Courses & GPA' },
  { icon: FileText, label: 'Past Papers & Notes' },
  { icon: Users, label: 'Community Chat' },
];

const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Counts consecutive days this phone has opened the free home. Stored locally, never sent anywhere. */
function useGuestStreak(): number {
  const [streak, setStreak] = useState(1);
  useEffect(() => {
    try {
      const now = new Date();
      const today = dayKey(now);
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const raw = localStorage.getItem('venue_guest_streak');
      const prev = raw ? (JSON.parse(raw) as { last: string; count: number }) : null;
      let count = 1;
      if (prev && prev.last === today) count = prev.count;
      else if (prev && prev.last === dayKey(y)) count = prev.count + 1;
      localStorage.setItem('venue_guest_streak', JSON.stringify({ last: today, count }));
      setStreak(count);
    } catch {
      /* storage unavailable: show day 1 */
    }
  }, []);
  return streak;
}

const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`gh-skeleton rounded-2xl ${className}`} aria-hidden="true" />
);

const TOPICS = [
  { label: 'Programming', query: 'python', icon: BookOpen },
  { label: 'Web', query: 'html', icon: Compass },
  { label: 'Internships', query: 'internship', icon: Briefcase },
  { label: 'Scholarships', query: 'scholarship', icon: GraduationCap },
  { label: 'Jobs', query: 'job', icon: Briefcase },
];

const MARQUEE = ['Python', 'Statistics', 'Calculus', 'HTML', 'CSS', 'JavaScript', 'Internships', 'Scholarships', 'Past papers', 'AI tutor', 'GPA tracker'];

const CODE_LINES = ['>>> name = "VENUE"', '>>> print("Hello,", name)'];
const CODE_OUT = 'Hello, VENUE';

/** A small terminal that types a Python line, shows the result, then starts again. */
const TypingCode: React.FC<{ still: boolean }> = ({ still }) => {
  const full = CODE_LINES.join('\n');
  const [n, setN] = useState(still ? full.length : 0);
  const [out, setOut] = useState(still);
  useEffect(() => {
    if (still) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = (i: number) => {
      if (!alive) return;
      if (i <= full.length) {
        setN(i);
        timer = setTimeout(() => tick(i + 1), full[i - 1] === '\n' ? 380 : 55);
      } else {
        setOut(true);
        timer = setTimeout(() => {
          if (!alive) return;
          setOut(false);
          setN(0);
          tick(1);
        }, 3200);
      }
    };
    timer = setTimeout(() => tick(1), 700);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [still, full]);
  const shown = full.slice(0, n).split('\n');
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: '#0b1220', border: '1px solid rgba(255,255,255,0.08)' }}>
      <div className="flex items-center gap-1.5 px-3.5 py-2.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#fb7185' }} />
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#fbbf24' }} />
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#34d399' }} />
        <span className="ml-2 text-[11px] text-slate-400">python</span>
      </div>
      <pre className="px-4 py-3 text-[13px] leading-6 text-emerald-300 font-mono min-h-[96px] whitespace-pre-wrap">
        {shown.map((l, i) => (
          <div key={i}>
            {l}
            {i === shown.length - 1 && !out && <span className="gh-cursor" />}
          </div>
        ))}
        {out && <div className="text-sky-300">{CODE_OUT}<span className="gh-cursor" /></div>}
      </pre>
    </div>
  );
};

/**
 * Free public home: opens before any login so visitors can see sponsors, learn programming and
 * browse opportunities. Everything personal (courses, AI tutor, chat) asks the visitor to log in.
 */
export const GuestHomeScreen: React.FC<GuestHomeScreenProps> = ({ onLogin, onSignup, signedInName, onContinue }) => {
  const [tab, setTab] = useState<GuestTab>('home');
  const [query, setQuery] = useState('');
  const [papers, setPapers] = useState<{ total: number; recent: { title: string; courseCode: string; materialType: string }[] } | null>(null);
  const [opps, setOpps] = useState<PostedOpportunity[] | null>(null);
  const [news, setNews] = useState<AnnouncementRecord[]>([]);
  const [newsLoaded, setNewsLoaded] = useState(false);
  const streak = useGuestStreak();
  const tip = DAILY_TIPS[Math.floor(Date.now() / 86400000) % DAILY_TIPS.length];
  const [openNews, setOpenNews] = useState<string | null>(null);
  const osReduce = useReducedMotion();
  const reduceMotion = !!osReduce && getMotionPref() !== 'on';
  const [prog, setProg] = useState(0);

  // Rotating line in the hero
  const PHRASES = ['Learn Python and web for free', 'Find internships and scholarships', 'Study with your own AI tutor'];
  const [phraseIdx, setPhraseIdx] = useState(0);
  useEffect(() => {
    let alive = true;
    fetch('/api/public/materials-preview')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d?.success && Array.isArray(d.recent)) setPapers({ total: Number(d.total) || 0, recent: d.recent });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => setPhraseIdx((i) => (i + 1) % PHRASES.length), 2800);
    return () => clearInterval(t);
  }, []);

  // Sections below the first screen rise into view as the visitor scrolls to them
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const on = () => {
      setShowTop(el.scrollTop > 700);
      const max = el.scrollHeight - el.clientHeight;
      setProg(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
    };
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    const root = hostRef.current;
    if (!root) return;
    const els: HTMLElement[] = [];
    root.querySelectorAll('.gh-reveal:not(.gh-in)').forEach((n) => els.push(n as HTMLElement));
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((e: HTMLElement) => e.classList.add('gh-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en: IntersectionObserverEntry) => {
          if (en.isIntersecting) {
            en.target.classList.add('gh-in');
            io.unobserve(en.target);
          }
        });
      },
      { root, threshold: 0.12 }
    );
    els.forEach((e: HTMLElement) => io.observe(e));
    return () => io.disconnect();
  }, [tab, news.length, opps]);

  const totalLessons = LEARN_TRACKS.reduce((n, t) => n + t.lessons.length, 0);

  // News carousel: slides on its own every 5s until the visitor touches it
  const newsRef = useRef<HTMLDivElement | null>(null);
  const [newsIdx, setNewsIdx] = useState(0);
  const newsPaused = useRef(false);
  useEffect(() => {
    if (news.length < 2 || reduceMotion) return;
    const t = setInterval(() => {
      const el = newsRef.current;
      if (!el || newsPaused.current) return;
      const next = (Math.round(el.scrollLeft / (el.firstElementChild as HTMLElement).offsetWidth) + 1) % news.length;
      const card = el.children[next] as HTMLElement;
      el.scrollTo({ left: card.offsetLeft - 20, behavior: 'smooth' });
    }, 5000);
    return () => clearInterval(t);
  }, [news.length, reduceMotion]);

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
      .catch(() => {})
      .finally(() => alive && setNewsLoaded(true));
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
    card: 'color-mix(in srgb, var(--venue-bg-card-elevated) 62%, transparent)',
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
        <span className="relative flex items-center justify-center h-7 w-14 rounded-full">
          {on && (
            <motion.span
              layoutId="gh-nav-pill"
              className="absolute inset-0 rounded-full"
              style={{ background: C.accentSoft }}
              transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
            />
          )}
          <Icon className="relative w-[18px] h-[18px]" />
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
          className="gh-press w-full text-left rounded-2xl p-4 cursor-pointer"
          style={cardStyle}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14px] font-bold leading-snug" style={{ color: C.text }}>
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
      <h2 className="text-[15px] font-bold tracking-tight" style={{ color: C.text }}>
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
    <div className="flex-1 min-h-0 h-[100dvh] max-h-[100dvh] flex flex-col" style={{ background: 'transparent', color: C.text }}>
      {/* Top bar */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-5 pt-4 pb-3">
        <div className="flex items-center gap-2.5">
          <VenueLogo size={30} />
          <span className="text-[15px] font-extrabold tracking-tight font-['Bricolage_Grotesque']">VENUE</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle variant="icon" />
          <button type="button" onClick={onLogin} className="px-3.5 py-2 rounded-xl text-[13px] font-bold cursor-pointer" style={{ color: C.text }}>
            Log in
          </button>
          <button
            type="button"
            onClick={onSignup}
            className="px-4 py-2 rounded-xl text-[13px] font-bold gh-white cursor-pointer"
            style={{ background: C.accent }}
          >
            Sign up
          </button>
        </div>
      </header>

      {signedInName && onContinue && (
        <div className="shrink-0 px-5 pb-3">
          <button
            type="button"
            onClick={onContinue}
            className="gh-slide-in gh-pulse-glow gh-sheen gh-press relative overflow-hidden w-full flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left gh-white cursor-pointer"
            style={{ background: C.accent }}
          >
            <span className="min-w-0">
              <span className="block text-[12px] opacity-80">You are signed in</span>
              <span className="block text-[14px] font-bold truncate">Continue as {signedInName}</span>
            </span>
            <span className="gh-nudge text-[22px] font-bold" aria-hidden="true">›</span>
          </button>
        </div>
      )}

      <div aria-hidden="true" className="h-[3px] shrink-0" style={{ background: 'transparent' }}><div className="h-full" style={{ width: `${prog * 100}%`, background: C.accent, transition: 'width .12s linear' }} /></div>
      <main id="main-content" tabIndex={-1} ref={hostRef as any} className="flex-1 min-h-0 overflow-y-auto">
        <motion.div
          key={tab}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
        {tab === 'home' && (
          <div className="pb-8 max-w-2xl mx-auto w-full">
            {/* Hero */}
            <section className="gh-rise px-5 pt-2" style={{ animationDelay: '0ms' }}>
              <div
                className="gh-hero-shift relative overflow-hidden rounded-3xl p-5 gh-white"
                style={{
                  background: `linear-gradient(135deg, ${C.accent}, color-mix(in srgb, ${C.accent} 50%, #020617))`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="gh-drift-a absolute -right-10 -top-10 h-44 w-44 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.10)' }}
                />
                <div
                  aria-hidden="true"
                  className="gh-drift-b absolute -right-2 top-20 h-28 w-28 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.07)' }}
                />
                {[
                  ['π', '80%', '46%', '-10deg', '0s', 26],
                  ['Σ', '70%', '4%', '8deg', '1.2s', 24],
                  ['</>', '72%', '14%', '0deg', '2.1s', 18],
                  ['∫', '89%', '24%', '12deg', '0.7s', 30],
                  ['{ }', '86%', '40%', '-6deg', '3s', 18],
                  ['λ', '91%', '64%', '10deg', '1.8s', 22],
                ].map(([g, left, top, r, delay, size]) => (
                  <span
                    key={String(g)}
                    aria-hidden="true"
                    className="gh-float"
                    style={{ left: left as string, top: top as string, fontSize: size as number, animationDelay: delay as string, ['--r' as any]: r as string }}
                  >
                    {g}
                  </span>
                ))}
                <h1 style={{ color: '#fff' }} className="relative gh-white text-[22px] leading-[1.15] font-extrabold tracking-tight max-w-[15ch]">
                  Learn, study and grow, wherever you are.
                </h1>
                <p key={phraseIdx} style={{ color: '#fff' }} className="gh-phrase relative mt-3 h-6 text-[14px] font-semibold gh-white">
                  {PHRASES[phraseIdx]}
                </p>
                <p className="relative text-sm mt-1.5 gh-w80 max-w-[32ch] leading-relaxed">
                  Free programming lessons, internships and scholarships for everyone. Create an account for your courses, GPA and AI tutor.
                </p>
                <div className="relative flex flex-wrap gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => setTab('learn')}
                    className="gh-sheen gh-press relative overflow-hidden px-4 py-2.5 rounded-xl bg-white text-[13px] font-bold cursor-pointer"
                    style={{ color: '#0b1220' }}
                  >
                    Start learning free
                  </button>
                  <button
                    type="button"
                    onClick={onSignup}
                    className="gh-press px-4 py-2.5 rounded-xl text-[13px] font-bold gh-white cursor-pointer border border-white/40"
                  >
                    Create account
                  </button>
                </div>
              </div>
            </section>

            {/* Numbers */}
            <section className="gh-rise px-5 mt-4" style={{ animationDelay: '60ms' }}>
              <div className="grid grid-cols-3 rounded-2xl py-3.5 text-center" style={cardStyle}>
                {[
                  [<CountUp key="a" value={totalLessons} />, 'free lessons'],
                  [<CountUp key="b" value={LEARN_TRACKS.length} />, 'learning tracks'],
                  [<span key="c">Free</span>, 'to start'],
                ].map(([v, l], i) => (
                  <div key={i} style={i > 0 ? { borderLeft: `1px solid ${C.border}` } : undefined}>
                    <p className="text-lg font-extrabold tracking-tight" style={{ color: C.accentText }}>{v}</p>
                    <p className="text-[11px] mt-0.5" style={{ color: C.muted }}>{l as string}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Search shortcut */}
            <section className="px-5 mt-5">
              <button type="button" onClick={() => setTab('search')} className="gh-press w-full flex items-center gap-2.5 rounded-2xl px-4 py-3 text-left cursor-pointer" style={cardStyle}>
                <Search size={18} style={{ color: C.muted }} aria-hidden="true" />
                <span className="text-[13px]" style={{ color: C.muted }}>Search lessons and opportunities</span>
              </button>
            </section>

            {/* Topics */}
            <section className="mt-6">
              <div className="px-5">{sectionTitle('Topics')}</div>
              <div className="mt-3 flex gap-2.5 overflow-x-auto px-5 pb-1 gh-hide-scroll">
                {TOPICS.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => { setQuery(t.query); setTab('search'); }}
                    className="gh-press shrink-0 inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-[12.5px] font-semibold cursor-pointer"
                    style={cardStyle}
                  >
                    <t.icon size={17} style={{ color: C.accentText }} /> {t.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Premium promo */}
            <section className="px-5 mt-6">
              <button type="button" onClick={() => setTab('profile')} className="gh-press w-full rounded-3xl p-5 text-left cursor-pointer" style={{ background: C.subtle, border: `1.5px solid ${C.accent}` }}>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: C.accentText }}><Crown size={16} /> VENUE Premium</span>
                <span className="mt-1.5 block text-[17px] font-extrabold tracking-tight">Study without limits from TZS 300</span>
                <span className="mt-1 block text-[13px]" style={{ color: C.text2 }}>Pay for a day, a week, a month or a semester.</span>
                <span className="mt-3 inline-block rounded-xl px-4 py-2 text-[13px] font-bold gh-white" style={{ background: C.accent }}>See plans</span>
              </button>
            </section>

            {/* Topics strip */}
            <div className="mt-5 overflow-hidden" aria-hidden="true">
              <div className="gh-marquee-track gap-2.5 pl-2.5">
                {[...MARQUEE, ...MARQUEE].map((m, i) => (
                  <span
                    key={i}
                    className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    style={{ background: C.accentSoft, color: C.accentText }}
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>

            {/* Lessons row */}
            <section className="mt-8">
              <div className="px-5">{sectionTitle('Free lessons', { label: 'See all', onClick: () => setTab('learn') })}</div>
              <div className="mt-3 flex gap-3 overflow-x-auto px-5 pb-1 gh-hide-scroll snap-x">
                {LEARN_TRACKS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab('learn')}
                    className="gh-press snap-start shrink-0 w-[200px] rounded-3xl p-4 text-left cursor-pointer"
                    style={cardStyle}
                  >
                    <span className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${t.color}`}>
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <span className="mt-3 block text-[14px] font-bold" style={{ color: C.text }}>{t.title}</span>
                    <span className="mt-0.5 block text-[12px]" style={{ color: C.muted }}>{t.lessons.length} lessons, free</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Opportunities row */}
            {opps && opps.length > 0 && (
              <section className="mt-8">
                <div className="px-5">{sectionTitle('New opportunities', { label: 'See all', onClick: () => setTab('opportunities') })}</div>
                <div className="mt-3 flex gap-3 overflow-x-auto px-5 pb-1 gh-hide-scroll snap-x">
                  {opps.slice(0, 8).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => openOpp(o)}
                      className="gh-press snap-start shrink-0 w-[240px] rounded-3xl p-4 text-left cursor-pointer"
                      style={cardStyle}
                    >
                      <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: C.accentSoft, color: C.accentText }}>{o.type}</span>
                      <span className="mt-2 block text-[14px] font-bold line-clamp-2" style={{ color: C.text }}>{o.title}</span>
                      <span className="mt-1 block text-[12.5px] truncate" style={{ color: C.muted }}>{o.organization}</span>
                      {o.deadline && <span className="mt-2 block text-[12px]" style={{ color: C.text2 }}>Deadline {o.deadline}</span>}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <ScrollShowcase scrollRoot={hostRef} colors={C} reduce={reduceMotion} />

            {/* Daily tip + streak */}
            <section className="gh-reveal px-5 mt-8">
              <div className="rounded-3xl p-4 flex gap-3.5" style={cardStyle}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: C.accentSoft, color: C.accentText }}>
                  <Lightbulb size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[14px] font-bold tracking-tight">Tip of the day · {tip.tag}</h2>
                    <span className="gh-streak inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold shrink-0" style={{ background: C.accentSoft, color: C.accentText }}>
                      <Flame size={14} /> Day {streak}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed" style={{ color: C.text2 }}>{tip.text}</p>
                  {streak > 1 && (
                    <p className="mt-2 text-[12px]" style={{ color: C.muted }}>
                      You have visited {streak} days in a row. Create an account to keep your streak and progress.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* News */}
            {!newsLoaded && news.length === 0 && (
              <section className="mt-8 px-5 space-y-3">
                {sectionTitle('News')}
                <Skeleton className="h-36 w-full" />
              </section>
            )}
            {news.length > 0 && (
              <section className="gh-rise mt-8 space-y-3" style={{ animationDelay: '90ms' }}>
                <div className="px-5">{sectionTitle('News')}</div>
                <div
                  ref={newsRef}
                  onTouchStart={() => { newsPaused.current = true; }}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth || 1;
                    setNewsIdx(Math.min(news.length - 1, Math.max(0, Math.round(el.scrollLeft / (w + 12)))));
                  }}
                  className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pb-1 no-scrollbar"
                >
                  {news.map((a) => {
                    const open = openNews === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setOpenNews(open ? null : a.id)}
                        className="gh-press snap-start shrink-0 w-[78%] max-w-xs text-left rounded-3xl p-5 gh-white cursor-pointer"
                        style={{ background: 'linear-gradient(160deg, #1e1b4b, #312e81 55%, #1d4ed8)' }}
                      >
                        <span className="inline-block rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">{a.type}</span>
                        <p className="text-[15px] font-bold leading-snug mt-3">{a.title}</p>
                        <p className={`text-[13px] gh-w75 mt-2 leading-relaxed whitespace-pre-line ${open ? '' : 'line-clamp-3'}`}>
                          {open ? a.content : a.summary || a.content}
                        </p>
                        <p className="text-[11px] gh-w60 mt-3">{when(a)}</p>
                      </button>
                    );
                  })}
                </div>
                {news.length > 1 && (
                  <div className="flex justify-center gap-1.5" aria-hidden="true">
                    {news.map((_, i) => (
                      <span
                        key={i}
                        className="h-1.5 rounded-full transition-all duration-300"
                        style={{ width: i === newsIdx ? 18 : 6, background: i === newsIdx ? C.accent : C.border }}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Sponsors / ads */}
            <div className="gh-rise px-5 mt-8 space-y-4" style={{ animationDelay: '150ms' }}>
              <SponsorBanner />
              <AdSlot />
            </div>

            {/* Free Learn */}
            <section className="gh-reveal px-5 mt-8 space-y-3">
              {sectionTitle('Learn programming', { label: 'Open Learn', onClick: () => setTab('learn') })}
              <TypingCode still={!!reduceMotion} />
              <div className="rounded-3xl overflow-hidden" style={cardStyle}>
                {LEARN_TRACKS.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab('learn')}
                    className="gh-row gh-row-in w-full flex items-center gap-3.5 p-4 text-left cursor-pointer"
                    style={i > 0 ? { borderTop: `1px solid ${C.border}` } : undefined}
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${t.color}`}>
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold" style={{ color: C.text }}>
                        {t.title}
                      </span>
                      <span className="block text-xs mt-0.5 line-clamp-1" style={{ color: C.muted }}>
                        {t.lessons.length} lessons. {t.tagline}
                      </span>
                    </span>
                    <ChevronRight className="gh-chev w-4 h-4 shrink-0" style={{ color: C.muted }} />
                  </button>
                ))}
              </div>
            </section>

            {/* Opportunities preview */}
            {opps === null && (
              <section className="px-5 mt-8 space-y-3">
                {sectionTitle('Opportunities')}
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </section>
            )}
            {opps && opps.length > 0 && (
              <section className="gh-reveal px-5 mt-8 space-y-3">
                {sectionTitle('Opportunities', { label: 'See all', onClick: () => setTab('opportunities') })}
                {oppList(opps.slice(0, 3))}
              </section>
            )}

            {/* Past papers and notes teaser */}
            {papers && papers.total > 0 && papers.recent.length > 0 && (
              <section className="gh-reveal px-5 mt-8 space-y-3">
                {sectionTitle('Past papers and notes')}
                <p className="text-[13px]" style={{ color: C.text2 }}>
                  {papers.total} study materials shared by lecturers and students. Log in to open and download them.
                </p>
                <div className="rounded-3xl overflow-hidden" style={cardStyle}>
                  {papers.recent.map((m, i) => (
                    <button
                      key={`${m.title}-${i}`}
                      type="button"
                      onClick={onLogin}
                      className="gh-row w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer"
                      style={i > 0 ? { borderTop: `1px solid ${C.border}` } : undefined}
                    >
                      <FileText className="w-4 h-4 shrink-0" style={{ color: C.accentText }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-semibold truncate" style={{ color: C.text }}>{m.title}</span>
                        <span className="block text-[11.5px] truncate" style={{ color: C.muted }}>
                          {[m.courseCode, m.materialType].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: C.muted }} />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Premium */}
            <section className="gh-reveal px-5 mt-8">
              <div
                className="gh-glow-border rounded-3xl p-[1.5px]"
                style={{ backgroundImage: `linear-gradient(90deg, ${C.accent}, #f59e0b, #ec4899, ${C.accent})` }}
              >
              <div className="rounded-[22px] p-5" style={{ background: C.subtle }}>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: C.accentSoft, color: C.accentText }}>
                    <Crown className="w-[18px] h-[18px]" />
                  </span>
                  <h2 className="text-[15px] font-bold tracking-tight">VENUE Premium</h2>
                </div>
                <p className="text-[13px] mt-3 leading-relaxed" style={{ color: C.text2 }}>
                  More AI Tutor questions each day, more downloads, every career path and no sponsor banners. Pick a day, week, month or semester plan after you sign up.
                </p>
              </div>
              </div>
            </section>

            {/* Account features */}
            <section className="gh-reveal px-5 mt-8 space-y-3">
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
                    <Lock className="gh-wiggle w-3.5 h-3.5" style={{ color: C.muted }} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onSignup}
                className="gh-press w-full py-3.5 rounded-2xl text-sm font-bold gh-white cursor-pointer"
                style={{ background: C.accent }}
              >
                Create a free account
              </button>
            </section>
          </div>
        )}

        {tab === 'search' && (
          <div className="px-5 py-4 max-w-2xl mx-auto w-full space-y-4">
            <h2 className="text-xl font-extrabold tracking-tight">Search</h2>
            
            <section>
              <label className="flex items-center gap-2.5 rounded-2xl px-4 py-3" style={cardStyle}>
                <Search size={18} style={{ color: C.muted }} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search lessons and opportunities"
                  aria-label="Search lessons and opportunities"
                  className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
                  style={{ color: C.text }}
                />
              </label>
              {query.trim().length >= 2 && (() => {
                const q = query.trim().toLowerCase();
                const trackHits = LEARN_TRACKS.filter((t) => `${t.title} ${t.tagline}`.toLowerCase().includes(q)).slice(0, 3);
                const oppHits = (opps || []).filter((o) => `${o.title} ${o.organization} ${o.type}`.toLowerCase().includes(q)).slice(0, 3);
                return (
                  <div className="mt-2 rounded-2xl overflow-hidden" style={cardStyle}>
                    {trackHits.map((t) => (
                      <button key={t.id} type="button" onClick={() => setTab('learn')} className="gh-row w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer">
                        <BookOpen size={16} style={{ color: C.accentText }} />
                        <span className="min-w-0 flex-1 text-[13px] font-semibold truncate" style={{ color: C.text }}>{t.title}</span>
                        <span className="text-[11px]" style={{ color: C.muted }}>Lessons</span>
                      </button>
                    ))}
                    {oppHits.map((o) => (
                      <button key={o.id} type="button" onClick={() => openOpp(o)} className="gh-row w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer" style={{ borderTop: `1px solid ${C.border}` }}>
                        <Briefcase size={16} style={{ color: C.accentText }} />
                        <span className="min-w-0 flex-1 text-[13px] font-semibold truncate" style={{ color: C.text }}>{o.title}</span>
                        <span className="text-[11px]" style={{ color: C.muted }}>{o.type}</span>
                      </button>
                    ))}
                    {trackHits.length + oppHits.length === 0 && (
                      <p className="px-4 py-3 text-[13px]" style={{ color: C.muted }}>No free lessons or opportunities match "{query.trim()}".</p>
                    )}
                    <button type="button" onClick={onLogin} className="gh-row w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer" style={{ borderTop: `1px solid ${C.border}` }}>
                      <Lock size={16} style={{ color: C.muted }} />
                      <span className="min-w-0 flex-1 text-[13px]" style={{ color: C.text2 }}>Log in to search your courses, past papers and notes</span>
                      <ChevronRight size={16} style={{ color: C.muted }} />
                    </button>
                  </div>
                );
              })()}
            </section>

            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => (
                <button key={t.label} type="button" onClick={() => setQuery(t.query)} className="gh-press rounded-full px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer" style={{ background: C.accentSoft, color: C.accentText }}>{t.label}</button>
              ))}
            </div>
          </div>
        )}

        {tab === 'career' && (
          <GuestCareerTab colors={C} onOpenLearn={() => setTab('learn')} onOpenOpportunities={() => setTab('opportunities')} onSignup={onSignup} />
        )}

        {tab === 'profile' && <GuestProfileTab colors={C} onLogin={onLogin} onSignup={onSignup} />}

        {(tab === 'about' || tab === 'privacy' || tab === 'terms' || tab === 'refund' || tab === 'cookies' || tab === 'faq') && (
          <GuestLegalTab page={tab} colors={C} onBack={() => setTab('home')} onSignup={onSignup} />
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
            <h2 className="text-xl font-extrabold tracking-tight">Opportunities</h2>
            {opps === null ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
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
        </motion.div>
        <footer className="px-5 pt-6 pb-8 text-center text-[12px]" style={{ color: C.muted }}>
          <nav aria-label="Site" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {([['about', 'About'], ['privacy', 'Privacy'], ['terms', 'Terms'], ['refund', 'Refunds'], ['cookies', 'Cookies'], ['faq', 'FAQ']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className="font-semibold cursor-pointer underline-offset-2 hover:underline" style={{ color: C.text2 }}>{label}</button>
            ))}
          </nav>
          <p className="mt-3">© {new Date().getFullYear()} VENUE. Study. Practise. Grow.</p>
        </footer>
      </main>
      {showTop && (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => hostRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          className="gh-press absolute right-4 bottom-20 z-30 w-11 h-11 rounded-full flex items-center justify-center shadow-lg cursor-pointer gh-white"
          style={{ background: C.accent }}
        >
          <ArrowUp size={18} />
        </button>
      )}

      {/* Bottom bar */}
      <nav
        className="shrink-0 flex px-2 pb-[env(safe-area-inset-bottom)]"
        style={{ background: 'var(--venue-nav-bg)', borderTop: `1px solid ${C.border}` }}
      >
        {navBtn('home', 'Explore', Compass)}
        {navBtn('career', 'Career', GraduationCap)}
        {navBtn('learn', 'Learn', BookOpen)}
        {navBtn('search', 'Search', Search)}
        {navBtn('profile', 'Profile', User)}
      </nav>
    </div>
  );
};
