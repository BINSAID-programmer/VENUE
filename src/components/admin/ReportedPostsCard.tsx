import React, { useCallback, useEffect, useState } from 'react';
import { Flag, Trash2, Undo2, CheckCircle2 } from 'lucide-react';
import { confirmDialog } from '../legal/confirmDialog';
import { ReportedPost, deletePost, listReportedPosts, setPostStatus, timeAgo } from '../../services/socialFeedService';

/** Admin: review Campus Feed posts that people reported. */
export function ReportedPostsCard() {
  const [items, setItems] = useState<ReportedPost[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setItems(await listReportedPosts()); }
    catch (e: any) { setError(e?.code ? `Could not load reports (${e.code}).` : 'Could not load reports.'); setItems([]); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusy(id); setError('');
    try { await fn(); await load(); }
    catch (e: any) { setError(e?.code ? `Action failed (${e.code}).` : 'Action failed.'); }
    finally { setBusy(''); }
  };

  return (
    <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Flag className="w-4 h-4 text-rose-400" />
        <h3 className="text-sm font-bold text-white">Reported Campus Feed posts</h3>
        <button type="button" onClick={load} className="ml-auto text-xs text-sky-400 cursor-pointer">Refresh</button>
      </div>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      {items === null && <p className="text-xs text-slate-400">Loading…</p>}
      {items && items.length === 0 && !error && (
        <p className="flex items-center gap-1.5 text-xs text-slate-400"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> No reported posts.</p>
      )}
      {items?.map(({ post, reasons }) => (
        <div key={post.id} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="truncate">{post.authorName} · {post.authorUniversity} · {timeAgo(post.createdAtMs)}</span>
            <span className="shrink-0 font-bold text-rose-300">{post.reportCount} {post.reportCount === 1 ? 'report' : 'reports'}</span>
          </div>
          {post.status === 'removed' && <p className="text-[11px] font-bold text-amber-300">Removed from the feed</p>}
          {post.caption && <p className="text-xs text-slate-200 whitespace-pre-wrap break-words">{post.caption}</p>}
          {post.mediaType === 'image' && post.mediaUrl && <img src={post.mediaUrl} alt="Reported post" loading="lazy" className="max-h-40 rounded-lg" />}
          {post.mediaType === 'video' && post.mediaUrl && <video src={post.mediaUrl} controls preload="none" className="max-h-40 rounded-lg" />}
          {reasons.length > 0 && <p className="text-[11px] text-slate-400">Reasons: {Array.from(new Set(reasons)).join(', ')}</p>}
          <div className="flex flex-wrap gap-2 pt-1">
            {post.status === 'removed' ? (
              <button type="button" disabled={busy === post.id} onClick={() => run(post.id, () => setPostStatus(post.id, 'active'))} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-slate-100 cursor-pointer disabled:opacity-50"><Undo2 className="w-3.5 h-3.5" /> Restore</button>
            ) : (
              <button type="button" disabled={busy === post.id} onClick={() => run(post.id, () => setPostStatus(post.id, 'removed'))} className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-xs font-semibold text-amber-200 cursor-pointer disabled:opacity-50">Hide post</button>
            )}
            {post.status !== 'removed' && (
              <button type="button" disabled={busy === post.id} onClick={() => run(post.id, () => setPostStatus(post.id, 'active'))} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-xs font-semibold text-emerald-200 cursor-pointer disabled:opacity-50"><CheckCircle2 className="w-3.5 h-3.5" /> Keep (clear reports)</button>
            )}
            <button type="button" disabled={busy === post.id} onClick={async () => { if (await confirmDialog('Delete this post for good?', { title: 'Delete post', confirmLabel: 'Delete', danger: true })) await run(post.id, () => deletePost(post)); }} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/20 text-xs font-semibold text-rose-200 cursor-pointer disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}
