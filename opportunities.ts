/**
 * Opportunities posted by the platform owner (internships, attachments, jobs, scholarships...).
 * Shown to students in Scholarships / Opportunities. Stored server-side, mirrored to Firestore.
 */
import fs from 'fs';
import path from 'path';
import { saveStoreFile } from './persistence';
import { getSupabase } from './supabaseClient';

export const OPP_TYPES = ['Internship', 'Attachment', 'Job', 'Scholarship', 'Fellowship', 'Training', 'Competition'] as const;
export const OPP_FUNDING = ['Paid / Stipend', 'Fully Funded', 'Partially Funded', 'Unpaid / Experience', 'Training / Certificate'] as const;
export const OPP_REGIONS = ['Tanzania', 'Africa', 'International'] as const;

export interface PostedOpportunity {
  id: string;
  title: string;
  organization: string;
  type: string;
  location: string;
  regionScope: string;
  fundingType: string;
  benefit: string;
  deadline: string; // YYYY-MM-DD or ''
  description: string;
  eligibility: string;
  applyUrl: string;
  featured: boolean;
  active: boolean;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

let dir = '';
const file = () => path.join(dir, 'opportunities.json');

export function initOpportunities(storageDir: string) {
  dir = storageDir;
}

function readAll(): Record<string, PostedOpportunity> {
  try {
    if (!fs.existsSync(file())) return {};
    return JSON.parse(fs.readFileSync(file(), 'utf-8')) || {};
  } catch {
    return {};
  }
}

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const oneOf = <T extends readonly string[]>(list: T, v: unknown, fallback: T[number]): T[number] =>
  (list as readonly string[]).includes(String(v)) ? String(v) : fallback;

function safeUrl(v: unknown): string {
  try {
    const u = new URL(String(v ?? '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

const isOpen = (o: PostedOpportunity, now = Date.now()) => {
  if (!o.active) return false;
  if (o.deadline && now > Date.parse(o.deadline) + 24 * 3600 * 1000) return false;
  return true;
};

type Row = {
  id: string; title: string; organization: string; type: string; location: string; region_scope: string;
  funding_type: string; benefit: string; deadline: string; description: string; eligibility: string;
  apply_url: string; featured: boolean; active: boolean; clicks: number; created_at: string; updated_at: string;
};
const fromRow = (r: Row): PostedOpportunity => ({
  id: r.id, title: r.title, organization: r.organization, type: r.type, location: r.location,
  regionScope: r.region_scope, fundingType: r.funding_type, benefit: r.benefit, deadline: r.deadline,
  description: r.description, eligibility: r.eligibility, applyUrl: r.apply_url, featured: r.featured,
  active: r.active, clicks: r.clicks || 0, createdAt: r.created_at, updatedAt: r.updated_at,
});
const toRow = (o: PostedOpportunity): Row => ({
  id: o.id, title: o.title, organization: o.organization, type: o.type, location: o.location,
  region_scope: o.regionScope, funding_type: o.fundingType, benefit: o.benefit, deadline: o.deadline,
  description: o.description, eligibility: o.eligibility, apply_url: o.applyUrl, featured: o.featured,
  active: o.active, clicks: o.clicks, created_at: o.createdAt, updated_at: o.updatedAt,
});

async function loadAll(): Promise<Record<string, PostedOpportunity>> {
  const db = getSupabase();
  if (!db) return readAll();
  const { data, error } = await db.from('opportunities').select('*');
  if (error) throw new Error(`Supabase: ${error.message}`);
  const out: Record<string, PostedOpportunity> = {};
  for (const r of (data || []) as Row[]) out[r.id] = fromRow(r);
  return out;
}

export async function listPublic(): Promise<PostedOpportunity[]> {
  return Object.values(await loadAll())
    .filter((o) => isOpen(o))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
}

export async function listAdmin(): Promise<PostedOpportunity[]> {
  return Object.values(await loadAll()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function upsert(input: Record<string, unknown>): Promise<{ ok: true; item: PostedOpportunity } | { ok: false; error: string }> {
  const all = await loadAll();
  const existing = input.id ? all[String(input.id)] : undefined;
  const now = new Date().toISOString();
  const deadline = clean(input.deadline, 10);
  if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return { ok: false, error: 'Deadline must be a date.' };
  const item: PostedOpportunity = {
    id: existing?.id || `opp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: clean(input.title, 140),
    organization: clean(input.organization, 100),
    type: oneOf(OPP_TYPES, input.type, 'Internship'),
    location: clean(input.location, 100) || 'Tanzania',
    regionScope: oneOf(OPP_REGIONS, input.regionScope, 'Tanzania'),
    fundingType: oneOf(OPP_FUNDING, input.fundingType, 'Unpaid / Experience'),
    benefit: clean(input.benefit, 200),
    deadline,
    description: clean(input.description, 800),
    eligibility: clean(input.eligibility, 500),
    applyUrl: safeUrl(input.applyUrl),
    featured: Boolean(input.featured),
    active: input.active === undefined ? existing?.active ?? true : Boolean(input.active),
    clicks: existing?.clicks || 0,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  if (item.title.length < 3) return { ok: false, error: 'Enter a title.' };
  if (item.organization.length < 2) return { ok: false, error: 'Enter the organisation.' };
  if (!item.applyUrl) return { ok: false, error: 'Add an application link starting with https://' };
  const db = getSupabase();
  if (db) {
    const { error } = await db.from('opportunities').upsert(toRow(item));
    if (error) return { ok: false, error: `Could not save to Supabase: ${error.message}` };
  } else {
    all[item.id] = item;
    saveStoreFile(file(), all);
  }
  return { ok: true, item };
}

export async function remove(id: string): Promise<boolean> {
  const db = getSupabase();
  if (db) {
    const { error, count } = await db.from('opportunities').delete({ count: 'exact' }).eq('id', id);
    return !error && (count || 0) > 0;
  }
  const all = readAll();
  if (!all[id]) return false;
  delete all[id];
  saveStoreFile(file(), all);
  return true;
}

export async function recordClick(id: string): Promise<void> {
  const db = getSupabase();
  if (db) {
    const { data } = await db.from('opportunities').select('clicks').eq('id', id).maybeSingle();
    if (data) await db.from('opportunities').update({ clicks: (data.clicks || 0) + 1 }).eq('id', id);
    return;
  }
  const all = readAll();
  if (!all[id]) return;
  all[id].clicks = (all[id].clicks || 0) + 1;
  saveStoreFile(file(), all);
}
