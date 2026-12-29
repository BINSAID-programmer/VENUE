import React, { useEffect, useState } from 'react';
import { Users, GraduationCap, Play } from 'lucide-react';
import { SocialPost, listPosts, timeAgo } from '../../services/socialFeedService';
import { openCommunityTab } from '../screens/CommunityHubScreen';
import { Avatar } from './SocialFeed';

/** Home card: latest Campus Feed posts and shortcuts to both communities. */
export const CampusPreviewCard: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const [posts, setPosts] = useState<SocialPost[] | null>(null);

  useEffect(() => {
    let alive = true;
    listPosts(4).then((r) => alive && setPosts(r.posts)).catch(() => alive && setPosts([]));
    return () => { alive = false; };
  }, []);

  const go = (tab: 'feed' | 'study') => { openCommunityTab(tab); onOpen(); };

  return (
    <section aria-label="Community" className="rounded-2xl p-4" style={{ background: 'var(--venue-bg-card-elevated)', border: '1px solid var(--venue-border-subtle)' }}>
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-extrabold" style={{ color: 'var(--venue-text-primary)' }}>Campus Feed</h3>
        <button type="button" onClick={() => go('feed')} className="text-[12px] font-bold cursor-pointer" style={{ color: 'var(--venue-accent-text)' }}>See all</button>
      </div>

      {posts === null && <div className="gh-skeleton h-20 rounded-xl mt-3" />}

      {posts && posts.length === 0 && (
        <p className="mt-2 text-[13px]" style={{ color: 'var(--venue-text-muted)' }}>Share the first photo or video from your campus.</p>
      )}

      {posts && posts.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {posts.slice(0, 3).map((p) => (
            <button key={p.id} type="button" onClick={() => go('feed')} className="w-full flex items-center gap-2.5 text-left cursor-pointer">
              <Avatar name={p.authorName} src={p.authorAvatar} size={34} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold truncate" style={{ color: 'var(--venue-text-primary)' }}>
                  {p.authorName} <span className="font-normal" style={{ color: 'var(--venue-text-muted)' }}>· {p.authorUniversity || 'Student'} · {timeAgo(p.createdAtMs)}</span>
                </p>
                <p className="text-[12.5px] truncate" style={{ color: 'var(--venue-text-secondary)' }}>{p.caption || (p.mediaType === 'video' ? 'Shared a video' : 'Shared a photo')}</p>
              </div>
              {p.mediaType === 'image' && p.mediaUrl && <img src={p.mediaUrl} alt="" loading="lazy" className="w-11 h-11 rounded-lg object-cover shrink-0" />}
              {p.mediaType === 'video' && <span className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center" style={{ background: 'var(--venue-bg-subtle)', color: 'var(--venue-accent-text)' }}><Play size={16} /></span>}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => go('feed')} className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-bold gh-white cursor-pointer" style={{ background: 'var(--venue-accent-primary)' }}>
          <Users size={15} /> Open Feed
        </button>
        <button type="button" onClick={() => go('study')} className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-bold cursor-pointer" style={{ background: 'var(--venue-accent-subtle)', color: 'var(--venue-accent-text)' }}>
          <GraduationCap size={15} /> Study Groups
        </button>
      </div>
    </section>
  );
};
