/** Public (browser-safe) configuration. Never place secrets in VITE_* variables. */
export const publicEnv = {
  apiUrl: import.meta.env.VITE_API_URL || '/api/v1',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  // Chave pública (anon/publishable): os dados são protegidos pelo RLS do banco.
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
} as const;
