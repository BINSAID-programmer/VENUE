/**
 * Sponsor banners shown on the Home screen. Managed by the platform owner from Admin.
 * Stored server-side (mirrored to Firestore by persistence.ts); images are small data URLs.
 */
import fs from 'fs';
import path from 'path';
import { saveStoreFile } from './persistence';
import { getSupabase } from './supabaseClient';

export interface Sponsor {
  id: string;
  name: string;
  title: string;
  text: string;
  imageData: string;
  linkUrl: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

let dir = '';
const file = () => path.join(dir, 'sponsors.json');

export function initSponsors(storageDir: string) {
  dir = storageDir;
}

function readAll(): Record<string, Sponsor> {
  try {
    if (!fs.existsSync(file())) return {};
    return JSON.parse(fs.readFileSync(file(), 'utf-8')) || {};
  } catch {
    return {};
  }
}

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const MAX_IMAGE_CHARS = 220_000; // ~160KB image

function safeUrl(v: unknown): string {
  const s = String(v ?? '').trim();
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

export function isLive(s: Sponsor, now = Date.now()): boolean {
  if (!s.active) return false;
  if (s.startsAt && now < Date.parse(s.startsAt)) return false;
  if (s.endsAt && now > Date.parse(s.endsAt) + 24 * 3600 * 1000) return false;
  return true;
}

type Row = {
  id: string; name: string; title: string; text: string; image_data: string; link_url: string;
  active: boolean; starts_at: string; ends_at: string; clicks: number; created_at: string; updated_at: string;
};
const fromRow = (r: Row): Sponsor => ({
  id: r.id, name: r.name, title: r.title, text: r.text, imageData: r.image_data, linkUrl: r.link_url,
  active: r.active, startsAt: r.starts_at, endsAt: r.ends_at, clicks: r.clicks || 0,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const toRow = (s: Sponsor): Row => ({
  id: s.id, name: s.name, title: s.title, text: s.text, image_data: s.imageData, link_url: s.linkUrl,
  active: s.active, starts_at: s.startsAt, ends_at: s.endsAt, clicks: s.clicks,
  created_at: s.createdAt, updated_at: s.updatedAt,
});

async function loadAll(): Promise<Record<string, Sponsor>> {
  const db = getSupabase();
  if (!db) return readAll();
  const { data, error } = await db.from('sponsors').select('*');
  if (error) throw new Error(`Supabase: ${error.message}`);
  const out: Record<string, Sponsor> = {};
  for (const r of (data || []) as Row[]) out[r.id] = fromRow(r);
  return out;
}

export async function listPublic() {
  return Object.values(await loadAll())
    .filter((s) => isLive(s))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)
    .map(({ id, name, title, text, imageData, linkUrl }) => ({ id, name, title, text, imageData, linkUrl }));
}

export async function listAdmin(): Promise<Sponsor[]> {
  return Object.values(await loadAll()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function upsert(input: Record<string, unknown>): Promise<{ ok: true; sponsor: Sponsor } | { ok: false; error: string }> {
  const all = await loadAll();
  const existing = input.id ? all[String(input.id)] : undefined;
  const now = new Date().toISOString();
  const image = String(input.imageData ?? existing?.imageData ?? '');
  if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > MAX_IMAGE_CHARS)) {
    return { ok: false, error: 'Image must be a small JPEG, PNG or WebP.' };
  }
  const s: Sponsor = {
    id: existing?.id || `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: clean(input.name, 80),
    title: clean(input.title, 80),
    text: clean(input.text, 160),
    imageData: image,
    linkUrl: safeUrl(input.linkUrl),
    active: input.active === undefined ? existing?.active ?? true : Boolean(input.active),
    startsAt: clean(input.startsAt, 10),
    endsAt: clean(input.endsAt, 10),
    clicks: existing?.clicks || 0,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  if (s.name.length < 2) return { ok: false, error: 'Enter the sponsor name.' };
  if (!s.title && !s.imageData) return { ok: false, error: 'Add a title or an image.' };
  if (String(input.linkUrl || '').trim() && !s.linkUrl) return { ok: false, error: 'The link must start with https://' };
  const db = getSupabase();
  if (db) {
    const { error } = await db.from('sponsors').upsert(toRow(s));
    if (error) return { ok: false, error: `Could not save to Supabase: ${error.message}` };
  } else {
    all[s.id] = s;
    saveStoreFile(file(), all);
  }
  return { ok: true, sponsor: s };
}

export async function remove(id: string): Promise<boolean> {
  const db = getSupabase();
  if (db) {
    const { error, count } = await db.from('sponsors').delete({ count: 'exact' }).eq('id', id);
    return !error && (count || 0) > 0;
  }
  const all = readAll();
  if (!all[id]) return false;
  delete all[id];
  saveStoreFile(file(), all);
  return true;
}

export async function recordClick(id: string): Promise<string | null> {
  const all = await loadAll();
  const s = all[id];
  if (!s || !isLive(s)) return null;
  s.clicks = (s.clicks || 0) + 1;
  const db = getSupabase();
  if (db) await db.from('sponsors').update({ clicks: s.clicks }).eq('id', id);
  else saveStoreFile(file(), all);
  return s.linkUrl || null;
}
