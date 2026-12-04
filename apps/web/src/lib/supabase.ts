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
 * só permitem a pasta do próprio usuário). Caminho e tipo vêm da API.
 */
export async function uploadSourceFile(
  path: string,
  file: File,
  contentType: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase não configurado.');
  // The Storage server reads the type from the Blob, not from options: the
  // bucket accepts only canonical types and browsers may send none.
  const body = new Blob([file], { type: contentType });
  const { error } = await supabase.storage.from('sources').upload(path, body, { upsert: false });
  if (error) throw error;
}

/**
 * Envia um arquivo de capa ao bucket público de capas, na pasta do próprio
 * usuário. Cada envio tem um caminho novo, então o cache pode durar um ano.
 */
export async function uploadCoverFile(
  bucket: string,
  path: string,
  file: Blob,
  contentType: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const body = new Blob([file], { type: contentType });
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, body, { upsert: false, cacheControl: '31536000' });
  if (error) throw error;
}
