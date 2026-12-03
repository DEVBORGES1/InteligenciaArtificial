import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from './env';

/**
 * Cliente Supabase do navegador: Auth e o envio direto de arquivos ao Storage.
 * Os dados passam pela API.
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

/**
 * Envia um arquivo de fonte direto ao bucket privado (as políticas do Storage
 * só permitem a pasta do próprio usuário). O caminho vem da API.
 */
export async function uploadSourceFile(path: string, file: File): Promise<void> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const { error } = await supabase.storage
    .from('sources')
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
}
