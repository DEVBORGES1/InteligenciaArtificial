import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import { notebooksRepository } from '../src/repositories/notebooks.repository.js';
import { embedTexts } from '../src/services/ai/gemini-embeddings.js';
import { createUserClient } from '../src/config/supabase.js';

const NB = '22222222-2222-4222-8222-222222222222';
const SRC = '33333333-3333-4333-8333-333333333333';
const OTHER = '44444444-4444-4444-8444-444444444444';
const auth = { Authorization: 'Bearer token' };

const rpc = vi.fn();
const sourcesQuery = { select: vi.fn(), eq: vi.fn() };

vi.mock('../src/services/auth.service.js', () => ({
  verifyAccessToken: vi.fn(async () => ({ id: 'user-1', email: 'ana@example.com' })),
}));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn() }));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findById: vi.fn() },
}));
vi.mock('../src/services/ai/gemini-embeddings.js', () => ({
  embedTexts: vi.fn(async () => [[0.25, 0.5]]),
  toPgVector: (vector: number[]) => `[${vector.join(',')}]`,
}));

describe('POST /notebooks/:id/search', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(notebooksRepository.findById).mockResolvedValue({ id: NB } as never);
    sourcesQuery.select.mockReturnValue(sourcesQuery);
    sourcesQuery.eq.mockResolvedValue({
      data: [{ id: SRC, title: 'Mitose.pdf', type: 'pdf' }],
      error: null,
    });
    rpc.mockResolvedValue({
      data: [
        {
          id: 'chunk-1',
          source_id: SRC,
          chunk_index: 0,
          content: 'A mitose divide a célula.',
          page_number: 2,
          slide_number: null,
          metadata: {},
          similarity: 0.73123,
        },
      ],
      error: null,
    });
    vi.mocked(createUserClient).mockReturnValue({
      from: vi.fn(() => sourcesQuery),
      rpc,
    } as never);
  });

  it('embeds the question and returns cited chunks', async () => {
    const res = await request(app)
      .post(`/api/v1/notebooks/${NB}/search`)
      .set(auth)
      .send({ query: '  como a célula se divide? ' });

    expect(res.status).toBe(200);
    expect(vi.mocked(embedTexts)).toHaveBeenCalledWith(
      ['como a célula se divide?'],
      'RETRIEVAL_QUERY',
    );
    expect(rpc).toHaveBeenCalledWith('match_document_chunks', {
      query_embedding: '[0.25,0.5]',
      p_notebook_id: NB,
      match_count: 8,
      min_similarity: 0.6,
    });
    expect(res.body.data).toEqual({
      query: 'como a célula se divide?',
      results: [
        {
          chunkId: 'chunk-1',
          sourceId: SRC,
          sourceTitle: 'Mitose.pdf',
          sourceType: 'pdf',
          chunkIndex: 0,
          content: 'A mitose divide a célula.',
          pageNumber: 2,
          slideNumber: null,
          similarity: 0.731,
        },
      ],
    });
  });

  it('filters by the selected sources', async () => {
    const res = await request(app)
      .post(`/api/v1/notebooks/${NB}/search`)
      .set(auth)
      .send({ query: 'mitose', sourceIds: [SRC], limit: 3 });

    expect(res.status).toBe(200);
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_source_ids: [SRC], match_count: 3 });
  });

  it('refuses sources from another notebook before calling the AI', async () => {
    const res = await request(app)
      .post(`/api/v1/notebooks/${NB}/search`)
      .set(auth)
      .send({ query: 'mitose', sourceIds: [OTHER] });

    expect(res.status).toBe(400);
    expect(embedTexts).not.toHaveBeenCalled();
  });

  it('answers 404 for a notebook of someone else', async () => {
    vi.mocked(notebooksRepository.findById).mockResolvedValue(null);

    const res = await request(app)
      .post(`/api/v1/notebooks/${NB}/search`)
      .set(auth)
      .send({ query: 'mitose' });

    expect(res.status).toBe(404);
    expect(embedTexts).not.toHaveBeenCalled();
  });

  it.each([
    [{ query: 'a' }],
    [{ query: 'x'.repeat(1001) }],
    [{ query: 'mitose', limit: 100 }],
    [{ query: 'mitose', sourceIds: ['not-a-uuid'] }],
    [{ query: 'mitose', extra: true }],
  ])('validates the request %j', async (body) => {
    const res = await request(app).post(`/api/v1/notebooks/${NB}/search`).set(auth).send(body);
    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const res = await request(app).post(`/api/v1/notebooks/${NB}/search`).send({ query: 'x' });
    expect(res.status).toBe(401);
  });
});
