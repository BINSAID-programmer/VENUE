import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, UserPlus, UserCheck, Plus, Search, ThumbsUp, MessageCircle, Share2, Globe, Crop, Image as ImageIcon, Video, X, MoreHorizontal, Flag, Trash2, Pencil, Send, Loader2 } from 'lucide-react';
import { ImageCropper } from './ImageCropper';
import type { DocumentSnapshot } from 'firebase/firestore';
import {
  SOCIAL_LIMITS, SOCIAL_REPORT_REASONS, SocialAuthor, SocialComment, SocialPost,
  SocialNotification, addComment, createPost, deletePost, editPostCaption, listFollowing, listNotifications, markNotificationsRead, setFollowing, likedByMe, listComments, listPosts, reportPost, timeAgo, toggleLike,
} from '../../services/socialFeedService';
import { confirmDialog } from '../legal/confirmDialog';
import { openLegal } from '../legal/legalEvents';

const T = {
  card: 'var(--venue-bg-card-elevated)',
  subtle: 'var(--venue-bg-subtle)',
  border: 'var(--venue-border-subtle)',
  text: 'var(--venue-text-primary)',
  text2: 'var(--venue-text-secondary)',
  muted: 'var(--venue-text-muted)',
  accent: 'var(--venue-accent-primary)',
  accentSoft: 'var(--venue-accent-subtle)',
  accentText: 'var(--venue-accent-text)',
  danger: 'var(--venue-status-error)',
};

export function authorFromProfile(profile: any): SocialAuthor {
  return {
    uid: profile?.uid || '',
    name: (profile?.fullName || profile?.name || 'Student').toString(),
    avatar: profile?.photoURL || profile?.profilePhoto || (typeof profile?.avatar === 'string' && profile.avatar.startsWith('http') ? profile.avatar : ''),
    university: (profile?.universityShort || profile?.universityName || profile?.university || '').toString(),
    programme: (profile?.programmeShort || profile?.programmeName || profile?.programme || '').toString(),
  };
}

export const Avatar: React.FC<{ name: string; src?: string; size?: number }> = ({ name, src, size = 40 }) => {
  const [bad, setBad] = useState(false);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'S';
  if (src && !bad) {
    return <img src={src} alt="" onError={() => setBad(true)} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />;
  }
  return (
    <div className="rounded-full shrink-0 flex items-center justify-center font-bold gh-white" style={{ width: size, height: size, background: T.accent, fontSize: size * 0.38 }}>
      {initials}
    </div>
  );
};

/* ---------------- Composer ---------------- */
export const Composer: React.FC<{ author: SocialAuthor; onClose: () => void; onPosted: () => void }> = ({ author, onClose, onPosted }) => {
  const [caption, setCaption] = useState('');
  type Item = { orig: File; file: File };
  const [items, setItems] = useState<Item[]>([]);
  const [queue, setQueue] = useState<File[]>([]);
  const [recrop, setRecrop] = useState<number | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [pct, setPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = useRef<HTMLInputElement>(null);
  const cropping = queue[0] || null;
  const files = items.map((i) => i.file);
  const isVideo = files[0]?.type.startsWith('video/');

  useEffect(() => {
    const urls = items.map((i) => URL.createObjectURL(i.file));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [items]);

  const onPick = (list: FileList | null) => {
    setErr('');
    const picked = Array.from(list || []);
    if (!picked.length) return;
    const vid = picked.find((f) => f.type.startsWith('video/'));
    if (vid) { setItems([{ orig: vid, file: vid }]); setQueue([]); return; }
    const room = SOCIAL_LIMITS.maxPhotos - (isVideo ? 0 : items.length);
    if (isVideo) setItems([]);
    if (picked.length > room) setErr(`You can add up to ${SOCIAL_LIMITS.maxPhotos} photos.`);
    setRecrop(null);
    setQueue(picked.slice(0, Math.max(0, room)));
  };

  const submit = async () => {
    if (busy) return;
    setErr('');
    setBusy(true);
    try {
      await createPost(author, caption, files, setPct);
      onPosted();
      onClose();
    } catch (e: any) {
      setErr(e?.message?.includes('permission') ? 'You do not have permission to post. Complete your profile and try again.' : e?.message || 'Could not post. Check your connection and try again.');
      setBusy(false);
    }
  };

  if (cropping) {
    return (
      <ImageCropper
        file={cropping}
        onCancel={() => { setQueue((q) => q.slice(1)); setRecrop(null); }}
        onDone={(f) => {
          setItems((it) => recrop !== null ? it.map((x, i) => (i === recrop ? { ...x, file: f } : x)) : [...it, { orig: cropping, file: f }]);
          setQueue((q) => q.slice(1));
          setRecrop(null);
        }}
      />
    );
  }
  return (
    <div role="dialog" aria-modal="true" aria-label="New post" className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center venue-scrim" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => !busy && onClose()}>
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-4" style={{ background: 'var(--venue-bg-page)', color: T.text, border: `1px solid ${T.border}` }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">New post</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="p-2 rounded-full cursor-pointer" style={{ color: T.muted }}><X size={18} /></button>
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <Avatar name={author.name} src={author.avatar} size={36} />
          <div className="min-w-0">
            <p className="text-[13px] font-bold truncate">{author.name}</p>
            <p className="text-[11px] truncate" style={{ color: T.muted }}>{[author.university, author.programme].filter(Boolean).join(' · ') || 'Add your university in Edit Profile'}</p>
          </div>
        </div>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value.slice(0, SOCIAL_LIMITS.captionMax))}
          rows={4}
          placeholder="What is happening on campus?"
          className="mt-3 w-full rounded-xl p-3 text-[14px] outline-none resize-none"
          style={{ background: T.subtle, color: T.text, border: `1px solid ${T.border}` }}
        />
        <p className="text-right text-[11px]" style={{ color: T.muted }}>{caption.length}/{SOCIAL_LIMITS.captionMax}</p>

        {items.length > 0 && (
          isVideo ? (
            <div className="relative mt-1 rounded-xl overflow-hidden" style={{ background: '#000' }}>
              <video src={previews[0]} controls playsInline className="w-full max-h-72" />
              {!busy && <button type="button" onClick={() => setItems([])} aria-label="Remove video" className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white cursor-pointer"><X size={14} /></button>}
            </div>
          ) : (
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {previews.map((u, i) => (
                <div key={u} className="relative rounded-xl overflow-hidden" style={{ background: '#000' }}>
                  <img src={u} alt={`Photo ${i + 1}`} className="w-full h-32 object-cover" />
                  {!busy && <button type="button" onClick={() => { setRecrop(i); setQueue([items[i].orig]); }} className="absolute bottom-1.5 left-1.5 flex items-center gap-1 px-2 py-1 rounded-full bg-black/70 text-white text-[11px] font-bold cursor-pointer"><Crop size={11} /> Crop</button>}
                  {!busy && <button type="button" onClick={() => setItems((it) => it.filter((_, k) => k !== i))} aria-label={`Remove photo ${i + 1}`} className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-white cursor-pointer"><X size={12} /></button>}
                </div>
              ))}
            </div>
          )
        )}

        <input ref={pick} type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => { onPick(e.target.files); e.currentTarget.value = ''; }} />
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={() => pick.current?.click()} disabled={busy} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold cursor-pointer" style={{ background: T.accentSoft, color: T.accentText }}>
            <ImageIcon size={15} /> Photo <span style={{ color: T.muted }}>/</span> <Video size={15} /> Video
          </button>
          <p className="text-[11px] flex-1" style={{ color: T.muted }}>Up to 4 photos, or one video (60 s, 40 MB).</p>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed" style={{ color: T.muted }}>
          Post only what you own and are happy to share. No nudity, bullying, hate or scams. Posts can be reported and removed. See the{' '}
          <button type="button" onClick={() => openLegal('terms')} className="underline cursor-pointer">Terms</button>.
        </p>

        {err && <p role="alert" className="mt-2 text-[12px] font-semibold" style={{ color: T.danger }}>{err}</p>}
        {busy && files.length > 0 && (
          <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ background: T.subtle }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(6, pct)}%`, background: T.accent }} />
          </div>
        )}
        <button type="button" onClick={submit} disabled={busy || (!caption.trim() && files.length === 0)} className="mt-4 w-full rounded-xl py-3 text-[14px] font-bold gh-white cursor-pointer disabled:opacity-50" style={{ background: T.accent }}>
          {busy ? (files.length ? `Uploading ${pct}%` : 'Posting…') : 'Post'}
        </button>
      </div>
    </div>
  );
};

/* ---------------- Media helpers ---------------- */
/** Plays muted while at least 60% visible, pauses when scrolled away (like short-video apps). */
const AutoVideo: React.FC<{ src: string }> = ({ src }) => {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.6) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: [0, 0.6, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <video ref={v} src={src} controls muted loop playsInline preload="metadata" className="w-full max-h-[300px] bg-black" />;
};

const Lightbox: React.FC<{ src: string; alt: string; onClose: () => void }> = ({ src, alt, onClose }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Photo" className="fixed inset-0 z-[350] flex items-center justify-center p-3" style={{ background: 'rgba(0,0,0,0.92)' }} onClick={onClose}>
      <button type="button" onClick={onClose} aria-label="Close photo" className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white cursor-pointer"><X size={20} /></button>
      <img src={src} alt={alt} className="max-w-full max-h-full object-contain" />
    </div>
  );
};

/* ---------------- One post ---------------- */
export const PostCard: React.FC<{
  post: SocialPost; me: SocialAuthor; liked: boolean; onLiked: (id: string, v: boolean) => void; onGone: (id: string) => void;
  following?: boolean; onFollow?: (uid: string, v: boolean) => void;
}> = ({ post, me, liked, onLiked, onGone, following = false, onFollow }) => {
  const [likes, setLikes] = useState(post.likeCount);
  const [isLiked, setIsLiked] = useState(liked);
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<SocialComment[] | null>(null);
  const [count, setCount] = useState(post.commentCount);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  const [zoomSrc, setZoomSrc] = useState('');
  const mine = post.authorUid === me.uid;

  useEffect(() => setIsLiked(liked), [liked]);

  const like = async () => {
    const next = !isLiked;
    setIsLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    try {
      const v = await toggleLike(post.id, me.uid, mine ? undefined : { post, from: me });
      onLiked(post.id, v);
    } catch {
      setIsLiked(!next);
      setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
      setNote('Could not update your like. Try again.');
    }
  };

  const openComments = async () => {
    const o = !open;
    setOpen(o);
    if (o && comments === null) {
      try { setComments(await listComments(post.id)); } catch { setComments([]); setNote('Could not load comments.'); }
    }
  };

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const t = text;
      await addComment(post.id, me, t, mine ? undefined : post.authorUid);
      setComments((c) => [...(c || []), { id: String(Date.now()), authorUid: me.uid, authorName: me.name, authorUniversity: me.university, text: t.trim(), createdAtMs: Date.now() }]);
      setCount((n) => n + 1);
      setText('');
    } catch {
      setNote('Could not send your comment. Try again.');
    } finally {
      setSending(false);
    }
  };

  const remove = async () => {
    setMenu(false);
    if (!(await confirmDialog('Delete this post? This cannot be undone.', { title: 'Delete post', confirmLabel: 'Delete', danger: true }))) return;
    try { await deletePost(post); onGone(post.id); } catch { setNote('Could not delete the post. Try again.'); }
  };

  const report = async () => {
    setMenu(false);
    setNote('');
    setReportOpen(true);
  };
  const [reportOpen, setReportOpen] = useState(false);
  const sendReport = async (reason: string) => {
    setReportOpen(false);
    try {
      await reportPost(post.id, me.uid, reason);
      setNote('Thanks. We will review this post.');
    } catch {
      setNote('You have already reported this post.');
    }
  };

  const [cap, setCap] = useState(post.caption);
  const [edited, setEdited] = useState(!!post.edited);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const startEdit = () => { setMenu(false); setDraft(cap); setEditing(true); };
  const saveEdit = async () => {
    setSaving(true);
    try { setCap(await editPostCaption(post.id, draft)); setEdited(true); setEditing(false); }
    catch { setNote('Could not save your changes. Try again.'); }
    finally { setSaving(false); }
  };
  const long = cap.length > 140 || cap.split('\n').length > 3;
  const [expanded, setExpanded] = useState(false);
  const [pop, setPop] = useState(false);
  const tapT = useRef<number | undefined>(undefined);
  const tapAt = useRef(0);
  const tapPhoto = () => {
    const now = Date.now();
    if (now - tapAt.current < 300) {
      window.clearTimeout(tapT.current);
      tapAt.current = 0;
      if (!isLiked) like();
      setPop(true);
      window.setTimeout(() => setPop(false), 700);
      return;
    }
    tapAt.current = now;
    tapT.current = window.setTimeout(() => setZoomSrc(post.mediaUrl), 300);
  };
  const meta = [post.authorProgramme, post.authorUniversity].filter(Boolean).join(' · ');

  const share = async () => {
    const url = `${window.location.origin}/`;
    try {
      if (navigator.share) await navigator.share({ title: `${post.authorName} on VENUE`, text: post.caption.slice(0, 100), url });
      else { await navigator.clipboard.writeText(url); setNote('Link copied.'); }
    } catch { /* cancelled */ }
  };

  const act = (on: boolean): React.CSSProperties => ({ color: on ? T.accent : T.text2 });

  return (
    <article style={{ background: T.card, borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
      <header className="flex items-start gap-2.5 px-3 pt-2.5">
        <Avatar name={post.authorName} src={post.authorAvatar} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold leading-tight truncate" style={{ color: T.text }}>{post.authorName}</p>
          {meta && <p className="text-[11px] leading-snug truncate" style={{ color: T.muted }}>{meta}</p>}
          <p className="flex items-center gap-1 text-[11px]" style={{ color: T.muted }}>{timeAgo(post.createdAtMs)}{edited && ' · Edited'} <span aria-hidden>·</span> <Globe size={11} aria-label="Visible to everyone" /></p>
        </div>
        {!mine && onFollow && (
          <button type="button" onClick={() => onFollow(post.authorUid, !following)} aria-pressed={following} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-bold cursor-pointer" style={following ? { color: T.muted } : { color: T.accent }}>
            {following ? <><UserCheck size={14} /> Following</> : <><UserPlus size={14} /> Follow</>}
          </button>
        )}
        <div className="relative">
          <button type="button" aria-label="Post options" onClick={() => setMenu((m) => !m)} className="p-2 -mr-2 rounded-full cursor-pointer" style={{ color: T.muted }}><MoreHorizontal size={17} /></button>
          {menu && (
            <div className="absolute right-0 top-9 z-20 w-40 rounded-xl overflow-hidden shadow-xl" style={{ background: T.card, border: `1px solid ${T.border}` }}>
              {mine ? (
                <>
                  <button type="button" onClick={startEdit} className="w-full flex items-center gap-2 px-3 py-2.5 text-[13px] font-semibold text-left cursor-pointer" style={{ color: T.text }}><Pencil size={14} /> Edit</button>
                  <button type="button" onClick={remove} className="w-full flex items-center gap-2 px-3 py-2.5 text-[13px] font-semibold text-left cursor-pointer" style={{ color: T.danger }}><Trash2 size={14} /> Delete</button>
                </>
              ) : (
                <button type="button" onClick={report} className="w-full flex items-center gap-2 px-3 py-2.5 text-[13px] font-semibold text-left cursor-pointer" style={{ color: T.text }}><Flag size={14} /> Report</button>
              )}
            </div>
          )}
        </div>
      </header>

      {editing && (
        <div className="px-3 pt-2 pb-1.5">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value.slice(0, SOCIAL_LIMITS.captionMax))} rows={4} aria-label="Edit post" className="w-full rounded-xl p-2.5 text-[13px] outline-none resize-none" style={{ background: T.subtle, color: T.text, border: `1px solid ${T.border}` }} />
          <div className="mt-1.5 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="px-3 py-1.5 rounded-full text-[12px] font-bold cursor-pointer" style={{ color: T.text2 }}>Cancel</button>
            <button type="button" onClick={saveEdit} disabled={saving || (!draft.trim() && post.mediaType === 'text')} className="px-3.5 py-1.5 rounded-full text-[12px] font-bold cursor-pointer disabled:opacity-50 gh-white" style={{ background: T.accent }}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      )}
      {!editing && cap && (
        <div className="px-3 pt-2 pb-1.5 text-[13px] leading-[1.4] break-words" style={{ color: T.text }}>
          <p className="whitespace-pre-wrap" style={expanded || !long ? undefined : { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{cap}</p>
          {long && !expanded && <button type="button" onClick={() => setExpanded(true)} className="text-[12.5px] cursor-pointer" style={{ color: T.muted }}>…more</button>}
        </div>
      )}

      {post.mediaType === 'image' && post.mediaUrl && post.extraMedia.length === 0 && (
        <button type="button" onClick={tapPhoto} aria-label="View photo (double tap to like)" className="relative block w-full mt-1 cursor-zoom-in">
          <img src={post.mediaUrl} alt={cap ? cap.slice(0, 80) : `Photo by ${post.authorName}`} loading="lazy" className="w-full max-h-[300px] object-cover" style={{ background: T.subtle }} />
          {pop && <span aria-hidden="true" className="venue-like-pop absolute inset-0 flex items-center justify-center pointer-events-none"><ThumbsUp size={64} fill="currentColor" className="gh-white" style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,.4))' }} /></span>}
        </button>
      )}
      {post.mediaType === 'image' && post.extraMedia.length > 0 && (
        <div className="mt-1 grid grid-cols-2 gap-0.5">
          {[post.mediaUrl, ...post.extraMedia].map((u, i, all) => (
            <button key={i} type="button" onClick={() => setZoomSrc(u)} aria-label={`View photo ${i + 1} of ${all.length}`} className={`relative cursor-zoom-in ${all.length === 3 && i === 0 ? 'col-span-2' : ''}`}>
              <img src={u} alt={`Photo ${i + 1} by ${post.authorName}`} loading="lazy" className={`w-full object-cover ${all.length === 3 && i === 0 ? 'h-40' : 'h-28'}`} style={{ background: T.subtle }} />
            </button>
          ))}
        </div>
      )}
      {zoomSrc && <Lightbox src={zoomSrc} alt={cap || `Photo by ${post.authorName}`} onClose={() => setZoomSrc('')} />}
      {post.mediaType === 'video' && post.mediaUrl && (
        <div className="mt-1"><AutoVideo src={post.mediaUrl} /></div>
      )}

      {(likes > 0 || count > 0) && (
        <div className="flex items-center justify-between px-3 pt-2 text-[11px]" style={{ color: T.muted }}>
          <span className="flex items-center gap-1.5">
            {likes > 0 && <span className="inline-flex items-center justify-center w-4 h-4 rounded-full gh-white" style={{ background: T.accent }}><ThumbsUp size={9} fill="currentColor" /></span>}
            {likes > 0 && likes}
          </span>
          {count > 0 && <button type="button" onClick={openComments} className="cursor-pointer hover:underline">{count} {count === 1 ? 'comment' : 'comments'}</button>}
        </div>
      )}

      <div className="flex items-center justify-around px-1 mt-1.5" style={{ borderTop: `1px solid ${T.border}` }}>
        <button type="button" onClick={like} aria-pressed={isLiked} aria-label={isLiked ? 'Unlike' : 'Like'} className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold cursor-pointer" style={act(isLiked)}>
          <ThumbsUp size={16} fill={isLiked ? 'currentColor' : 'none'} /> Like
        </button>
        <button type="button" onClick={openComments} aria-expanded={open} className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold cursor-pointer" style={act(open)}>
          <MessageCircle size={16} /> Comment
        </button>
        <button type="button" onClick={share} className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold cursor-pointer" style={act(false)}>
          <Share2 size={16} /> Share
        </button>
      </div>

      {note && <p role="status" className="px-4 pb-2 text-[12px]" style={{ color: T.muted }}>{note}</p>}

      {reportOpen && (
        <div className="mx-3 mb-3 rounded-xl p-2" style={{ background: T.subtle }}>
          <p className="px-2 py-1 text-[12px] font-bold" style={{ color: T.text }}>Why are you reporting this?</p>
          {SOCIAL_REPORT_REASONS.map((r) => (
            <button key={r} type="button" onClick={() => sendReport(r)} className="w-full text-left px-2 py-2 text-[13px] rounded-lg cursor-pointer" style={{ color: T.text2 }}>{r}</button>
          ))}
          <button type="button" onClick={() => setReportOpen(false)} className="w-full text-left px-2 py-2 text-[13px] font-semibold cursor-pointer" style={{ color: T.muted }}>Cancel</button>
        </div>
      )}

      {open && (
        <div className="px-3 pb-3" style={{ borderTop: `1px solid ${T.border}` }}>
          <div className="pt-3 space-y-3">
            {comments === null && <Loader2 size={16} className="animate-spin" style={{ color: T.muted }} />}
            {comments?.length === 0 && <p className="text-[12px]" style={{ color: T.muted }}>No comments yet. Be the first.</p>}
            {comments?.map((c) => (
              <div key={c.id} className="text-[13px]" style={{ color: T.text }}>
                <span className="font-bold">{c.authorName}</span>
                {c.authorUniversity && <span className="text-[11px]" style={{ color: T.muted }}> · {c.authorUniversity}</span>}
                <p className="mt-0.5 break-words" style={{ color: T.text2 }}>{c.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, SOCIAL_LIMITS.commentMax))}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Add a comment"
              className="flex-1 min-w-0 rounded-full px-3.5 py-2 text-[13px] outline-none"
              style={{ background: T.subtle, color: T.text, border: `1px solid ${T.border}` }}
            />
            <button type="button" onClick={send} disabled={!text.trim() || sending} aria-label="Send comment" className="p-2.5 rounded-full gh-white cursor-pointer disabled:opacity-50" style={{ background: T.accent }}><Send size={15} /></button>
          </div>
        </div>
      )}
    </article>
  );
};

/* ---------------- Feed ---------------- */
const NotificationsPanel: React.FC<{ notes: SocialNotification[]; onClose: () => void }> = ({ notes, onClose }) => {
  const text = (n: SocialNotification) => n.type === 'like' ? 'liked your post' : n.type === 'comment' ? 'commented on your post' : 'started following you';
  return (
    <div role="dialog" aria-modal="true" aria-label="Notifications" className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center venue-scrim" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose}>
      <div className="w-full sm:max-w-md max-h-[75vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-4" style={{ background: 'var(--venue-bg-page)', color: T.text, border: `1px solid ${T.border}` }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">Notifications</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-full cursor-pointer" style={{ color: T.muted }}><X size={18} /></button>
        </div>
        {notes.length === 0 ? (
          <p className="py-8 text-center text-[13px]" style={{ color: T.muted }}>Nothing yet. Likes, comments and new followers will show up here.</p>
        ) : (
          <ul className="mt-2">
            {notes.map((n) => (
              <li key={n.id} className="flex items-center gap-2.5 py-2.5" style={{ borderTop: `1px solid ${T.border}` }}>
                <Avatar name={n.fromName} src="" size={32} />
                <p className="flex-1 min-w-0 text-[13px]"><span className="font-bold">{n.fromName}</span> {text(n)}</p>
                <span className="text-[11px] shrink-0" style={{ color: T.muted }}>{timeAgo(n.createdAtMs)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export const SocialFeed: React.FC<{ profile: any; onNavigateToProfile?: () => void }> = ({ profile, onNavigateToProfile }) => {
  const me = authorFromProfile(profile);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState<DocumentSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [composer, setComposer] = useState(false);
  const [scope, setScope] = useState<'all' | 'following' | 'mine'>('all');
  const [following, setFollowingSet] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<SocialNotification[]>([]);
  const [notesOpen, setNotesOpen] = useState(false);
  const [q, setQ] = useState('');
  const sentinel = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await listPosts(12);
      setPosts(r.posts);
      setCursor(r.cursor);
      if (me.uid) setLiked(await likedByMe(r.posts.map((p) => p.id), me.uid));
    } catch (e: any) {
      setError(e?.code === 'permission-denied'
        ? 'The feed is not switched on yet. The app owner must publish the new Firestore rules.'
        : `Could not load the feed (${e?.code || 'error'}). Check your connection and try again.`);
    } finally {
      setLoading(false);
    }
  }, [me.uid]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!me.uid) return;
    listFollowing(me.uid).then(setFollowingSet).catch(() => undefined);
    listNotifications(me.uid).then(setNotes).catch(() => undefined);
  }, [me.uid]);

  const follow = async (uid: string, v: boolean) => {
    setFollowingSet((s) => { const n = new Set(s); if (v) n.add(uid); else n.delete(uid); return n; });
    try { await setFollowing(me, uid, v); }
    catch { setFollowingSet((s) => { const n = new Set(s); if (v) n.delete(uid); else n.add(uid); return n; }); }
  };

  const unread = notes.filter((n) => !n.read).length;
  const openNotes = () => {
    setNotesOpen(true);
    const ids = notes.filter((n) => !n.read).map((n) => n.id);
    if (ids.length) { void markNotificationsRead(ids); setNotes((l) => l.map((n) => ({ ...n, read: true }))); }
  };

  const loadMore = async () => {
    if (!cursor || more) return;
    setMore(true);
    try {
      const r = await listPosts(12, cursor);
      setPosts((p) => [...p, ...r.posts.filter((x) => !p.some((y) => y.id === x.id))]);
      setCursor(r.cursor);
      if (me.uid) {
        const l = await likedByMe(r.posts.map((p) => p.id), me.uid);
        setLiked((s) => new Set([...s, ...l]));
      }
    } catch {
      setError('Could not load more posts.');
    } finally {
      setMore(false);
    }
  };

  const needsProfile = !me.university;
  const byScope = scope === 'mine' && me.university ? posts.filter((p) => p.authorUniversity === me.university)
    : scope === 'following' ? posts.filter((p) => following.has(p.authorUid) || p.authorUid === me.uid)
    : posts;
  const needle = q.trim().toLowerCase();
  const shown = needle ? byScope.filter((p) => `${p.caption} ${p.authorName} ${p.authorUniversity} ${p.authorProgramme}`.toLowerCase().includes(needle)) : byScope;

  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) loadMoreRef.current(); }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, loading]);

  const openComposer = () => (needsProfile ? onNavigateToProfile?.() : setComposer(true));
  return (
    <div className="pb-24">
      <div className="px-3 py-2" style={{ background: T.card, borderBottom: `1px solid ${T.border}` }}>
        <div className="flex items-center gap-3">
          <Avatar name={me.name} src={me.avatar} size={34} />
          <button type="button" onClick={openNotes} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} className="relative order-last p-2 rounded-full cursor-pointer" style={{ color: T.text2 }}>
            <Bell size={19} />
            {unread > 0 && <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold leading-4 text-center gh-white" style={{ background: T.danger }}>{unread > 9 ? '9+' : unread}</span>}
          </button>
          <button type="button" onClick={openComposer} className="flex-1 text-left rounded-full px-3.5 py-2 text-[12.5px] font-semibold cursor-pointer" style={{ border: `1px solid ${T.border}`, color: T.muted }}>
            {needsProfile ? 'Add your university to start posting' : 'Start a post'}
          </button>
        </div>
        <div className="mt-1 flex items-center justify-around">
          <button type="button" onClick={openComposer} className="flex items-center gap-2 px-3 py-1 text-[12px] font-bold cursor-pointer" style={{ color: T.text2 }}><ImageIcon size={17} style={{ color: '#378fe9' }} /> Photo</button>
          <button type="button" onClick={openComposer} className="flex items-center gap-2 px-3 py-1 text-[12px] font-bold cursor-pointer" style={{ color: T.text2 }}><Video size={17} style={{ color: '#5f9b41' }} /> Video</button>
        </div>
      </div>

      <div role="tablist" aria-label="Feed filter" className="flex" style={{ background: T.card, borderBottom: `1px solid ${T.border}` }}>
        {([['all', 'For you'], ['following', 'Following'], ['mine', 'My campus']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={scope === id} onClick={() => setScope(id)} className="flex-1 py-2 text-[13px] font-bold cursor-pointer"
            style={{ color: scope === id ? T.accent : T.muted, borderBottom: `2px solid ${scope === id ? T.accent : 'transparent'}` }}>
            {label}
          </button>
        ))}
      </div>

      <div className="px-3 py-2" style={{ background: T.card, borderBottom: `1px solid ${T.border}` }}>
        <label className="flex items-center gap-2 rounded-full px-3 py-1.5" style={{ background: T.subtle }}>
          <Search size={14} style={{ color: T.muted }} />
          <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 60))} placeholder="Search posts, people, universities" aria-label="Search posts" className="flex-1 min-w-0 bg-transparent outline-none text-[12.5px]" style={{ color: T.text }} />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="cursor-pointer" style={{ color: T.muted }}><X size={14} /></button>}
        </label>
      </div>

      {loading && [0, 1].map((i) => <div key={i} className="gh-skeleton h-44 mt-2" />)}

      {!loading && error && (
        <div role="alert" className="m-4 rounded-2xl p-4 text-[13px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text2 }}>
          {error}
          <button type="button" onClick={load} className="block mt-2 font-bold underline cursor-pointer" style={{ color: T.accentText }}>Try again</button>
        </div>
      )}

      {!loading && !error && shown.length === 0 && (
        <div className="m-4 rounded-2xl p-6 text-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
          <p className="text-[15px] font-bold" style={{ color: T.text }}>{needle ? 'No posts match your search' : scope === 'following' && posts.length > 0 ? 'Follow people to see their posts here' : scope === 'mine' && posts.length > 0 ? 'No posts from your campus yet' : 'No posts yet'}</p>
          <p className="mt-1 text-[13px]" style={{ color: T.muted }}>Be the first to share something from your campus.</p>
        </div>
      )}

      {shown.map((p) => (
        <div key={p.id} style={{ marginTop: 8 }}>
        <PostCard
          post={p}
          me={me}
          liked={liked.has(p.id)}
          onLiked={(id, v) => setLiked((s) => { const n = new Set(s); v ? n.add(id) : n.delete(id); return n; })}
          onGone={(id) => setPosts((a) => a.filter((x) => x.id !== id))}
          following={following.has(p.authorUid)}
          onFollow={follow}
        />
        </div>
      ))}

      {cursor && !loading && <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} />}
      {cursor && !loading && (
        <button type="button" onClick={loadMore} disabled={more} className="block w-[calc(100%-2rem)] mx-auto mt-3 rounded-xl py-3 text-[13px] font-bold cursor-pointer" style={{ background: T.accentSoft, color: T.accentText }}>
          {more ? 'Loading…' : 'Load more'}
        </button>
      )}

      {notesOpen && <NotificationsPanel notes={notes} onClose={() => setNotesOpen(false)} />}
      {composer && <Composer author={me} onClose={() => setComposer(false)} onPosted={load} />}
    </div>
  );
};
