/**
 * Optional Supabase connection for the server. Used only when both env vars are set on Render:
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   (the service-role key is a secret: server only)
 * When they are missing, the server keeps using its local/Firestore-mirrored files.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  client = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}

export const isSupabaseReady = () => getSupabase() !== null;
