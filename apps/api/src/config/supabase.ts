import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.js';
import { AppError } from '../utils/app-error.js';
import { env } from './env.js';

export type DbClient = SupabaseClient<Database>;

// Servidor: nada de sessão persistida nem renovação automática de token.
const serverAuth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

function supabaseConfig() {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Banco de dados não configurado.');
  }
  return { url: env.SUPABASE_URL, key: env.SUPABASE_ANON_KEY };
}

let authClient: DbClient | undefined;

/** Cliente sem usuário, usado apenas para validar tokens (JWKS em cache). */
export function getAuthClient(): DbClient {
  if (!authClient) {
    const { url, key } = supabaseConfig();
    authClient = createClient<Database>(url, key, { auth: serverAuth });
  }
  return authClient;
}

/**
 * Cliente que age COMO o usuário: todas as consultas levam o token dele, então
 * as políticas RLS do banco limitam o acesso aos dados do próprio usuário.
 */
export function createUserClient(accessToken: string): DbClient {
  const { url, key } = supabaseConfig();
  return createClient<Database>(url, key, {
    auth: serverAuth,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

let serviceClient: DbClient | undefined;

/**
 * Cliente privilegiado (service_role): ignora o RLS. Uso EXCLUSIVO na correção
 * de simulados, que precisa ler o gabarito e gravar tentativas. Toda consulta
 * feita com ele deve filtrar explicitamente por `user_id`.
 */
export function getServiceClient(): DbClient {
  if (!serviceClient) {
    const { url } = supabaseConfig();
    if (!env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Correção de simulados não configurada.');
    }
    serviceClient = createClient<Database>(url, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: serverAuth,
    });
  }
  return serviceClient;
}
