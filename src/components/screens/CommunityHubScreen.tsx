import React, { Suspense, useState } from 'react';
import { Users, GraduationCap } from 'lucide-react';
import { SocialFeed } from '../social/SocialFeed';

const CommunityScreen = React.lazy(() => import('./CommunityScreen').then((m) => ({ default: m.CommunityScreen })));

const TAB_KEY = 'venue_community_tab';
type HubTab = 'feed' | 'study';

export function openCommunityTab(tab: HubTab) {
  try { sessionStorage.setItem(TAB_KEY, tab); } catch { /* ignore */ }
}

/** Community hub: Campus Feed (social) and Study Groups (university, programme, course communities). */
export const CommunityHubScreen: React.FC<any> = (props) => {
  const [tab, setTab] = useState<HubTab>(() => {
    try { return sessionStorage.getItem(TAB_KEY) === 'study' ? 'study' : 'feed'; } catch { return 'feed'; }
  });
  const choose = (t: HubTab) => { setTab(t); openCommunityTab(t); };

  const Tab = ({ id, label, Icon }: { id: HubTab; label: string; Icon: React.ElementType }) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => choose(id)}
      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold cursor-pointer"
      style={tab === id
        ? { background: 'var(--venue-accent-primary)', color: '#fff' }
        : { background: 'transparent', color: 'var(--venue-text-secondary)' }}
    >
      <Icon size={15} /> {label}
    </button>
  );

  return (
    <div className="flex flex-col min-h-0">
      <div className="sticky top-0 z-30 px-4 pt-3 pb-2" style={{ background: 'color-mix(in srgb, var(--venue-bg-page) 80%, transparent)', backdropFilter: 'blur(14px)' }}>
        <div role="tablist" aria-label="Community" className="flex gap-1 p-1 rounded-2xl" style={{ background: 'var(--venue-bg-subtle)', border: '1px solid var(--venue-border-subtle)' }}>
          <Tab id="feed" label="Campus Feed" Icon={Users} />
          <Tab id="study" label="Study Groups" Icon={GraduationCap} />
        </div>
      </div>
      {tab === 'feed' ? (
        <div className="px-4 pt-2">
          <SocialFeed profile={props.profile} onNavigateToProfile={props.onNavigateToProfile} />
        </div>
      ) : (
        <Suspense fallback={<div className="p-6 text-center text-sm" style={{ color: 'var(--venue-text-muted)' }}>Loading…</div>}>
          <CommunityScreen {...props} />
        </Suspense>
      )}
    </div>
  );
};
