import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

// Single `.env` at the monorepo root, shared by api and web (web only reads VITE_*).
const rootEnvPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../.env');
dotenv.config({ path: rootEnvPath, quiet: true });

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),

  // Integrations are optional during Sprint 0 and become required by the
  // features that depend on them (validated where they are used).
  SUPABASE_URL: optionalUrl,
  // Chave pública (anon/publishable). Se ausente, reaproveita VITE_SUPABASE_ANON_KEY
  // do mesmo .env. É usada com o token do usuário para que o RLS seja aplicado.
  SUPABASE_ANON_KEY: optionalString,
  VITE_SUPABASE_ANON_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  SUPABASE_STORAGE_BUCKET: z.string().min(1).default('sources'),

  GEMINI_API_KEY: optionalString,
  GEMINI_CHAT_MODEL: z.string().min(1).default('gemini-3.8-flash'),
  // Usado quando o principal está sobrecarregado (503) ou sem cota (429). Vazio desativa.
  GEMINI_CHAT_FALLBACK_MODEL: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().min(1).optional().default('gemini-3.6-flash'),
  ),
  GEMINI_EMBEDDING_MODEL: z.string().min(1).default('gemini-embedding-2'),
  GEMINI_EMBEDDING_DIMENSIONS: z.coerce.number().int().min(128).max(2000).default(768),

  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().max(100).default(20),

  // Capas de cadernos: bucket público (imagens decorativas) e tamanho máximo do original.
  COVER_STORAGE_BUCKET: z.string().min(1).default('notebook-covers'),
  COVER_MAX_UPLOAD_MB: z.coerce.number().positive().max(20).default(5),

  // Busca semântica (RAG): trechos devolvidos e similaridade mínima (cosseno, 0–1).
  RAG_MATCH_COUNT: z.coerce.number().int().min(1).max(50).default(8),
  RAG_MIN_SIMILARITY: z.coerce.number().min(0).max(1).default(0.6),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    // Only variable names and messages are printed — never values.
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  const data = result.data;
  return { ...data, SUPABASE_ANON_KEY: data.SUPABASE_ANON_KEY ?? data.VITE_SUPABASE_ANON_KEY };
}

export const env = parseEnv(process.env);

/** Reports which external integrations are configured, without exposing values. */
export function integrationStatus(config: Env = env) {
  return {
    supabase: Boolean(config.SUPABASE_URL && config.SUPABASE_ANON_KEY),
    gemini: Boolean(config.GEMINI_API_KEY),
  };
}
