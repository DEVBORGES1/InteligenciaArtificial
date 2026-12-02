import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from './env';

/**
 * Cliente Supabase do navegador (somente Auth). Os dados passam pela API.
 * `null` quando VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY não estão definidas.
 */
export const supabase: SupabaseClient | null =
  publicEnv.supabaseUrl && publicEnv.supabaseAnonKey
    ? createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
        auth: {
          flowType: 'pkce',
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

/** Access token da sessão atual (renovado automaticamente pelo supabase-js). */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
