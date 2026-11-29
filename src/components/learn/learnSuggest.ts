import { loadLearnStats } from './learnStats';

export interface LearnSuggestion {
  trackId: string;
  index: number;
  title: string;
  track: string;
  why: string;
}

/** Which Learn track fits a programme, judged from words in the programme and course names. */
const INTERESTS: Array<{ re: RegExp; track: string; prefer: string[]; why: string }> = [
  { re: /statistic|actuar|mathemat|econom|data|quantit/i, track: 'python', prefer: ['py-psdescribe', 'py-psprob', 'py-psnormal', 'py-psinference', 'py-psregression'], why: 'Fits your programme: statistics with Python' },
  { re: /computer|software|informatic|information|ict|telecom|electronic|electrical|engineering|science/i, track: 'python', prefer: ['py-intro', 'py-fdef', 'py-sqlselect'], why: 'Fits your programme: programming' },
];

export async function suggestLearn(programmeText: string): Promise<LearnSuggestion[]> {
  const { LEARN_TRACKS } = await import('../../data/learnLessons');
  const done = new Set(loadLearnStats().done);
  const out: LearnSuggestion[] = [];
  const seen = new Set<string>();
  const add = (trackId: string, index: number, why: string) => {
    const t = LEARN_TRACKS.find((x) => x.id === trackId);
    const l = t?.lessons[index];
    if (!t || !l || seen.has(l.id) || done.has(l.id)) return;
    seen.add(l.id);
    out.push({ trackId, index, title: l.title, track: t.title, why });
  };

  // 1. Where the student stopped last time
  try {
    const pos = JSON.parse(localStorage.getItem('venue_learn_pos_v1') || 'null');
    if (pos && typeof pos.t === 'string' && typeof pos.l === 'number') add(pos.t, pos.l, 'Continue where you stopped');
  } catch {
    /* ignore */
  }

  // 2. A lesson that matches the programme
  for (const rule of INTERESTS) {
    if (!rule.re.test(programmeText)) continue;
    const t = LEARN_TRACKS.find((x) => x.id === rule.track);
    if (!t) continue;
    for (const id of rule.prefer) {
      const i = t.lessons.findIndex((l) => l.id === id);
      if (i >= 0 && !done.has(id)) {
        add(rule.track, i, rule.why);
        break;
      }
    }
  }

  // 3. Start with the basics when nothing has been finished there yet
  const basics = LEARN_TRACKS.find((t) => t.id === 'basics');
  if (basics) {
    const i = basics.lessons.findIndex((l) => !done.has(l.id));
    if (i >= 0) add('basics', i, i === 0 ? 'Start here: computer skills for university' : 'Next in Computer Basics');
  }
  return out.slice(0, 3);
}

export function openSuggestion(s: LearnSuggestion) {
  try {
    localStorage.setItem('venue_learn_pos_v1', JSON.stringify({ t: s.trackId, l: s.index }));
  } catch {
    /* ignore */
  }
}
