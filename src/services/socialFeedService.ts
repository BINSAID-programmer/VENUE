/**
 * Campus Feed: a social feed where students post photos and short videos.
 * Firestore: social_posts/{id}, social_posts/{id}/likes/{uid}, social_posts/{id}/comments/{id}, social_reports/{id}
 * Storage: social/{uid}/{file}
 */
import {
  addDoc, collection, deleteDoc, where, doc, getDoc, getDocs, increment, limit, orderBy, query,
  runTransaction, serverTimestamp, setDoc, startAfter, updateDoc, DocumentSnapshot,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from './firebase';

export const SOCIAL_LIMITS = {
  captionMax: 500,
  commentMax: 300,
  imageMaxBytes: 8 * 1024 * 1024,
  videoMaxBytes: 40 * 1024 * 1024,
  videoMaxSeconds: 60,
  hideAfterReports: 3,
} as const;

export const SOCIAL_REPORT_REASONS = [
  'Nudity or sexual content',
  'Bullying or harassment',
  'Hate or violence',
  'Spam or scam',
  'Something else',
] as const;

export interface SocialPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorAvatar: string;
  authorUniversity: string;
  authorProgramme: string;
  caption: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  createdAtMs: number;
  likeCount: number;
  commentCount: number;
  reportCount: number;
  edited?: boolean;
  status: 'active' | 'removed';
}

export interface SocialComment {
  id: string;
  authorUid: string;
  authorName: string;
  authorUniversity: string;
  text: string;
  createdAtMs: number;
}

export interface SocialAuthor {
  uid: string;
  name: string;
  avatar: string;
  university: string;
  programme: string;
}

const POSTS = 'social_posts';

const toMs = (v: any): number => (v?.toMillis ? v.toMillis() : typeof v === 'number' ? v : Date.now());

function mapPost(d: DocumentSnapshot): SocialPost {
  const x: any = d.data() || {};
  return {
    id: d.id,
    authorUid: x.authorUid || '',
    authorName: x.authorName || 'Student',
    authorAvatar: x.authorAvatar || '',
    authorUniversity: x.authorUniversity || '',
    authorProgramme: x.authorProgramme || '',
    caption: x.caption || '',
    mediaType: x.mediaType || 'text',
    mediaUrl: x.mediaUrl || '',
    createdAtMs: toMs(x.createdAt),
    likeCount: Math.max(0, x.likeCount || 0),
    commentCount: Math.max(0, x.commentCount || 0),
    reportCount: x.reportCount || 0,
    edited: x.edited === true,
    status: x.status === 'removed' ? 'removed' : 'active',
  };
}

/** Shrink a photo to at most 1440px and re-encode as JPEG so uploads are fast on mobile data. */
async function compressImage(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Use a JPG, PNG or WebP photo.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error('That photo could not be read.'));
      i.src = url;
    });
    const scale = Math.min(1, 1440 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    if (!blob) throw new Error('That photo could not be prepared.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function videoDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<number>((ok) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => ok(v.duration || 0);
      v.onerror = () => ok(0);
      v.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareMedia(file: File): Promise<{ blob: Blob; type: 'image' | 'video'; ext: string; contentType: string }> {
  if (file.type.startsWith('image/')) {
    const blob = await compressImage(file);
    if (blob.size > SOCIAL_LIMITS.imageMaxBytes) throw new Error('That photo is too large.');
    return { blob, type: 'image', ext: 'jpg', contentType: 'image/jpeg' };
  }
  if (/^video\/(mp4|webm|quicktime)$/.test(file.type)) {
    if (file.size > SOCIAL_LIMITS.videoMaxBytes) throw new Error('Video is too large. Keep it under 40 MB.');
    const secs = await videoDuration(file);
    if (secs > SOCIAL_LIMITS.videoMaxSeconds + 1) throw new Error('Video is too long. Keep it under 60 seconds.');
    const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
    return { blob: file, type: 'video', ext, contentType: file.type };
  }
  throw new Error('Choose a photo (JPG, PNG, WebP) or a video (MP4, WebM, MOV).');
}

/** Small JPEG as a data URL (about 100-200 KB). Used when Firebase Storage is not available. */
async function inlineImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error('That photo could not be read.'));
      i.src = url;
    });
    for (const [maxSide, quality] of [[1000, 0.68], [900, 0.6], [800, 0.55], [640, 0.5]] as const) {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', quality);
      if (data.length <= 230_000) return data;
    }
    throw new Error('That photo is too detailed. Try a smaller one.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function createPost(
  author: SocialAuthor,
  caption: string,
  file: File | null,
  onProgress?: (pct: number) => void
): Promise<string> {
  const text = caption.trim().slice(0, SOCIAL_LIMITS.captionMax);
  if (!text && !file) throw new Error('Write something or add a photo or video.');
  let mediaUrl = '';
  let mediaType: 'image' | 'video' | 'text' = 'text';
  if (file) {
    const m = await prepareMedia(file);
    mediaType = m.type;
    try {
      const path = `social/${author.uid}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${m.ext}`;
      const task = uploadBytesResumable(ref(storage, path), m.blob, { contentType: m.contentType });
      await new Promise<void>((ok, bad) =>
        task.on('state_changed', (s) => onProgress?.(Math.round((s.bytesTransferred / s.totalBytes) * 100)), bad, () => ok())
      );
      mediaUrl = await getDownloadURL(task.snapshot.ref);
    } catch (e) {
      console.warn('[social] Storage upload failed', e);
      if (m.type === 'video') {
        throw new Error('Video upload is not available yet. You can post photos and text now.');
      }
      // Photos still work without Firebase Storage: a small copy is saved inside the post itself.
      onProgress?.(60);
      mediaUrl = await inlineImage(file);
      onProgress?.(100);
    }
  }
  const d = await addDoc(collection(db, POSTS), {
    authorUid: author.uid,
    authorName: author.name.slice(0, 80),
    authorAvatar: author.avatar || '',
    authorUniversity: author.university.slice(0, 80),
    authorProgramme: author.programme.slice(0, 120),
    caption: text,
    mediaType,
    mediaUrl,
    likeCount: 0,
    commentCount: 0,
    reportCount: 0,
    status: 'active',
    createdAt: serverTimestamp(),
  });
  return d.id;
}

export async function listPosts(pageSize = 12, after?: DocumentSnapshot | null) {
  // Only one ordered field, so no composite index is needed. Removed posts are filtered here.
  const q = after
    ? query(collection(db, POSTS), orderBy('createdAt', 'desc'), startAfter(after), limit(pageSize))
    : query(collection(db, POSTS), orderBy('createdAt', 'desc'), limit(pageSize));
  const snap = await getDocs(q);
  const posts = snap.docs
    .map(mapPost)
    .filter((p) => p.status === 'active' && p.reportCount < SOCIAL_LIMITS.hideAfterReports);
  return { posts, cursor: snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null };
}

export async function likedByMe(postIds: string[], uid: string): Promise<Set<string>> {
  const out = new Set<string>();
  await Promise.all(
    postIds.map(async (id) => {
      try {
        const s = await getDoc(doc(db, POSTS, id, 'likes', uid));
        if (s.exists()) out.add(id);
      } catch {
        /* ignore single failures */
      }
    })
  );
  return out;
}

/** Returns the new liked state. */
export async function toggleLike(postId: string, uid: string): Promise<boolean> {
  const likeRef = doc(db, POSTS, postId, 'likes', uid);
  const postRef = doc(db, POSTS, postId);
  return runTransaction(db, async (tx) => {
    const l = await tx.get(likeRef);
    if (l.exists()) {
      tx.delete(likeRef);
      tx.update(postRef, { likeCount: increment(-1) });
      return false;
    }
    tx.set(likeRef, { uid, createdAt: serverTimestamp() });
    tx.update(postRef, { likeCount: increment(1) });
    return true;
  });
}

export async function listComments(postId: string): Promise<SocialComment[]> {
  const snap = await getDocs(query(collection(db, POSTS, postId, 'comments'), orderBy('createdAt', 'asc'), limit(100)));
  return snap.docs.map((d) => {
    const x: any = d.data();
    return { id: d.id, authorUid: x.authorUid, authorName: x.authorName || 'Student', authorUniversity: x.authorUniversity || '', text: x.text || '', createdAtMs: toMs(x.createdAt) };
  });
}

export async function addComment(postId: string, author: SocialAuthor, text: string) {
  const t = text.trim().slice(0, SOCIAL_LIMITS.commentMax);
  if (!t) return;
  await addDoc(collection(db, POSTS, postId, 'comments'), {
    authorUid: author.uid,
    authorName: author.name.slice(0, 80),
    authorUniversity: author.university.slice(0, 80),
    text: t,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, POSTS, postId), { commentCount: increment(1) });
}

export async function deletePost(post: SocialPost) {
  await deleteDoc(doc(db, POSTS, post.id));
  if (post.mediaUrl) {
    try {
      await deleteObject(ref(storage, post.mediaUrl)); // free the storage space too
    } catch {
      /* the post is already gone; a leftover file is harmless */
    }
  }
}

export async function editPostCaption(postId: string, caption: string) {
  const clean = caption.trim().slice(0, SOCIAL_LIMITS.captionMax);
  await updateDoc(doc(db, POSTS, postId), { caption: clean, edited: true });
  return clean;
}

export async function reportPost(postId: string, reporterUid: string, reason: string) {
  // One report per person per post: the document id is fixed, so a repeat report fails the "create" rule.
  await setDoc(doc(db, 'social_reports', `${postId}_${reporterUid}`), {
    postId, reporterUid, reason: reason.slice(0, 80), createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, POSTS, postId), { reportCount: increment(1) });
}

export function timeAgo(ms: number): string {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}


// ---- Admin moderation (Firestore rules allow these only for active admins) ----
export interface ReportedPost { post: SocialPost; reasons: string[] }

export async function listReportedPosts(): Promise<ReportedPost[]> {
  const snap = await getDocs(query(collection(db, POSTS), where('reportCount', '>', 0), orderBy('reportCount', 'desc'), limit(50)));
  const posts = snap.docs.map(mapPost);
  return Promise.all(posts.map(async (post) => {
    let reasons: string[] = [];
    try {
      const r = await getDocs(query(collection(db, 'social_reports'), where('postId', '==', post.id), limit(20)));
      reasons = r.docs.map((d) => String((d.data() as any).reason || 'Other'));
    } catch { /* reasons are optional */ }
    return { post, reasons };
  }));
}

export async function setPostStatus(postId: string, status: 'active' | 'removed') {
  await updateDoc(doc(db, POSTS, postId), status === 'active' ? { status, reportCount: 0 } : { status });
}
