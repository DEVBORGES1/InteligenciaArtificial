import { readFileSync } from 'node:fs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app.js';

describe('API app', () => {
  const app = createApp();

  it('imports express in src/index.ts, as Vercel requires to detect the entrypoint', () => {
    const source = readFileSync(new URL('../src/index.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/^import [^;]*'express';$/m);
  });

  it('exports the app as the default export of src/index.ts', async () => {
    const { default: entry } = await import('../src/index.js');
    const res = await request(entry).get('/api/v1/health');
    expect(res.status).toBe(200);
  });

  it('GET /api/v1/health returns ok with integration flags', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('docsense-api');
    expect(res.body.data.integrations).toEqual({
      supabase: expect.any(Boolean),
      gemini: expect.any(Boolean),
    });
  });

  it('does not leak secrets in the health payload', async () => {
    const res = await request(app).get('/api/v1/health');
    const payload = JSON.stringify(res.body);

    expect(payload).not.toMatch(/service_role|SERVICE_ROLE|API_KEY/i);
  });

  it('returns a consistent 404 body for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('sets security headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
