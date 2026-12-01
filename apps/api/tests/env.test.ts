import { describe, expect, it } from 'vitest';
import { integrationStatus, parseEnv } from '../src/config/env.js';

describe('parseEnv', () => {
  it('applies defaults when variables are absent', () => {
    const env = parseEnv({});

    expect(env.API_PORT).toBe(3333);
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:5173']);
    expect(env.GEMINI_EMBEDDING_DIMENSIONS).toBe(768);
    expect(env.SUPABASE_URL).toBeUndefined();
  });

  it('treats empty strings as unset for optional integrations', () => {
    const env = parseEnv({ SUPABASE_URL: '', GEMINI_API_KEY: '   ' });

    expect(env.SUPABASE_URL).toBeUndefined();
    expect(env.GEMINI_API_KEY).toBeUndefined();
    expect(integrationStatus(env)).toEqual({ supabase: false, gemini: false });
  });

  it('splits CORS origins', () => {
    const env = parseEnv({ CORS_ORIGINS: 'http://a.test, http://b.test' });

    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('rejects invalid values without echoing them', () => {
    expect(() => parseEnv({ API_PORT: 'abc', SUPABASE_URL: 'not-a-url' })).toThrow(
      /API_PORT[\s\S]*SUPABASE_URL/,
    );
    expect(() => parseEnv({ SUPABASE_URL: 'not-a-url' })).not.toThrow(/not-a-url/);
  });

  it('caps embedding dimensions to what a pgvector HNSW index supports', () => {
    expect(() => parseEnv({ GEMINI_EMBEDDING_DIMENSIONS: '3072' })).toThrow(
      /GEMINI_EMBEDDING_DIMENSIONS/,
    );
  });
});
