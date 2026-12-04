import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import { parseEnv } from '../src/config/env.js';

describe('authentication', () => {
  const app = createApp();

  it('rejects protected routes without a bearer token', async () => {
    const res = await request(app).get('/api/v1/notebooks');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects other authorization schemes', async () => {
    const res = await request(app).get('/api/v1/notebooks').set('Authorization', 'Basic abc');

    expect(res.status).toBe(401);
  });

  it('answers 503 when Supabase is not configured', async () => {
    const res = await request(app).get('/api/v1/notebooks').set('Authorization', 'Bearer token');

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('keeps 404 for unknown routes (auth is scoped to feature routers)', async () => {
    const res = await request(app).get('/api/v1/unknown');

    expect(res.status).toBe(404);
  });
});

describe('Supabase env', () => {
  it('reuses the public frontend key when SUPABASE_ANON_KEY is absent', () => {
    const env = parseEnv({
      SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'sb_publishable_x',
    });

    expect(env.SUPABASE_ANON_KEY).toBe('sb_publishable_x');
  });
});

describe('verifyAccessToken', () => {
  it('maps an unreachable Supabase to 503 instead of logging the user out', async () => {
    vi.resetModules();
    vi.doMock('../src/config/supabase.js', () => ({
      getAuthClient: () => ({
        auth: {
          getClaims: async () => ({
            data: null,
            error: Object.assign(new Error('fetch failed'), { name: 'AuthRetryableFetchError' }),
          }),
        },
      }),
    }));
    const { verifyAccessToken } = await import('../src/services/auth.service.js');

    await expect(verifyAccessToken('token')).rejects.toMatchObject({ statusCode: 503 });
    vi.doUnmock('../src/config/supabase.js');
  });

  it('rejects tokens that are not from an authenticated user', async () => {
    vi.resetModules();
    vi.doMock('../src/config/supabase.js', () => ({
      getAuthClient: () => ({
        auth: {
          getClaims: async () => ({
            data: { claims: { sub: 'x', role: 'anon', exp: Date.now() / 1000 + 60 } },
            error: null,
          }),
        },
      }),
    }));
    const { verifyAccessToken } = await import('../src/services/auth.service.js');

    await expect(verifyAccessToken('token')).rejects.toMatchObject({ statusCode: 401 });
    vi.doUnmock('../src/config/supabase.js');
  });
});
