import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL || '';
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const isSupabaseConfigured = url === 'https://fivmcffyshwgnzxctqqe.supabase.co' && Boolean(key);
export const supabase = isSupabaseConfigured ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null;
// Separate anonymous client: parent lookup must never inherit an administrator JWT.
export const parentLookupClient = isSupabaseConfigured ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'parent-identification-no-session' } }) : null;
export function requireCloud() {
  if (!supabase) throw new Error('Konfigurasi cloud belum lengkap. Hubungi pengelola; mode lokal tidak tersedia.');
  return supabase;
}
export function result(response) {
  if (response.error) throw new Error(response.error.message || 'Permintaan cloud gagal.');
  return response.data;
}
export async function readAll(table, order) {
  const rows = [];
  for (let start = 0; ; start += 500) {
    const page = result(await requireCloud().from(table).select('*').order(order).range(start, start + 499));
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

