import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CoverageModule from '../src/services/rag/coverage.service.js';
import { createApp } from '../src/create-app.js';
import { notebooksRepository } from '../src/repositories/notebooks.repository.js';
import {
  studyRepository,
  type FlashcardDto,
  type MaterialDto,
} from '../src/repositories/study.repository.js';
import { generateJson } from '../src/services/ai/gemini-chat.js';
import { loadCoverage } from '../src/services/rag/coverage.service.js';
import { retrieveChunks, type RetrievedChunk } from '../src/services/rag/retrieval.service.js';
import {
  groundedLocations,
  numberReferences,
  stripPassageMarkers,
} from '../src/services/study/references.js';
import { sampleEvenly } from '../src/services/rag/coverage.service.js';

vi.mock('../src/services/auth.service.js', () => ({
  verifyAccessToken: vi.fn(async () => ({ id: 'user-1', email: 'ana@example.com' })),
}));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/services/ai/gemini-chat.js', () => ({ generateJson: vi.fn() }));
vi.mock('../src/services/rag/retrieval.service.js', () => ({ retrieveChunks: vi.fn() }));
vi.mock('../src/services/rag/coverage.service.js', async (importOriginal) => ({
  ...(await importOriginal<typeof CoverageModule>()),
  loadCoverage: vi.fn(),
}));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findById: vi.fn() },
}));
vi.mock('../src/repositories/study.repository.js', () => ({
  studyRepository: {
    listMaterials: vi.fn(),
    listAllMaterials: vi.fn(),
    findMaterial: vi.fn(),
    createMaterial: vi.fn(),
    removeMaterial: vi.fn(),
    listFlashcards: vi.fn(),
    findFlashcard: vi.fn(),
    createFlashcards: vi.fn(),
    updateFlashcard: vi.fn(),
    removeFlashcard: vi.fn(),
  },
}));

const NB = '22222222-2222-4222-8222-222222222222';
const ID = '66666666-6666-4666-8666-666666666666';
const SRC = '33333333-3333-4333-8333-333333333333';
const auth = { Authorization: 'Bearer token' };
const repo = vi.mocked(studyRepository);

const chunk = (n: number): RetrievedChunk => ({
  chunkId: `chunk-${n}`,
  sourceId: SRC,
  sourceTitle: 'Mitose.pdf',
  sourceType: 'pdf',
  chunkIndex: n,
  content: `Conteúdo do trecho ${n}.`,
  pageNumber: n,
  slideNumber: null,
  similarity: 1,
});
const CHUNKS = [chunk(1), chunk(2), chunk(3)];

const CARD: FlashcardDto = {
  id: ID,
  notebookId: NB,
  front: 'Frente',
  back: 'Verso',
  difficulty: 'medium',
  references: [],
  reviewCount: 0,
  lastReviewedAt: null,
  nextReviewAt: null,
  createdAt: '2026-12-03T12:00:00.000Z',
};

const modelReply = (value: unknown) => ({
  json: JSON.stringify(value),
  model: 'm',
  usage: { promptTokens: 1, outputTokens: 1 },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(notebooksRepository.findById).mockResolvedValue({ id: NB } as never);
  vi.mocked(loadCoverage).mockResolvedValue(CHUNKS);
  repo.createMaterial.mockImplementation(
    async (_db, row) =>
      ({
        ...row,
        id: ID,
        notebookId: NB,
        sourceIds: row.source_ids,
        createdAt: 'x',
      }) as unknown as MaterialDto,
  );
  repo.createFlashcards.mockImplementation(async (_db, rows) =>
    rows.map((row, i) => ({
      ...CARD,
      id: `c${i}`,
      front: row.front,
      references: row.source_references,
    })),
  );
});

describe('numberReferences / sampleEvenly', () => {
  it('renumbers markers in order and drops unknown ones', () => {
    const result = numberReferences(['A [T3] e [T9].', 'B [T1][T3].'], [['T3'], []], CHUNKS);
    expect(result.texts).toEqual(['A [1] e.', 'B [2][1].']);
    expect(result.references.map((r) => r.pageNumber)).toEqual([3, 1]);
    expect(result.perText).toEqual([[1], [1, 2]]);
  });

  it('spreads a sample across the whole list', () => {
    expect(sampleEvenly([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4)).toEqual([1, 3, 6, 8]);
    expect(sampleEvenly([1, 2], 5)).toEqual([1, 2]);
  });
});

describe('groundedLocations', () => {
  it('keeps only real, distinct locations up to the limit', () => {
    const result = groundedLocations(['T1', '[T1]', 'T9', ' T2 ', 'T3'], CHUNKS, 2);
    expect(result.map((r) => r.pageNumber)).toEqual([1, 2]);
    expect(groundedLocations(['T9'], CHUNKS)).toEqual([]);
  });
});

describe('POST /notebooks/:id/materials', () => {
  const url = `/api/v1/notebooks/${NB}/materials`;

  it('requires authentication', async () => {
    expect((await request(createApp()).post(url).send({ type: 'summary' })).status).toBe(401);
  });

  it('generates a summary with verified references', async () => {
    vi.mocked(generateJson).mockResolvedValue(
      modelReply({
        title: 'Resumo',
        sections: [
          { heading: 'Fases', text: 'Há quatro fases [T2].', citations: ['T2'] },
          { heading: 'Fantasma', text: 'Texto [T99].', citations: [] },
        ],
      }),
    );
    const response = await request(createApp()).post(url).set(auth).send({ type: 'summary' });
    expect(response.status).toBe(201);
    const content = repo.createMaterial.mock.calls[0]![1].content;
    expect(content.sections[0]).toMatchObject({ text: 'Há quatro fases [1].', references: [1] });
    expect(content.sections[1]).toMatchObject({ text: 'Texto.', references: [] });
    expect(content.references).toHaveLength(1);
    expect(repo.createMaterial.mock.calls[0]![1].source_ids).toEqual([SRC]);
  });

  it('does not store a material with no verifiable reference', async () => {
    vi.mocked(generateJson).mockResolvedValue(
      modelReply({
        title: 'X',
        sections: [{ heading: 'A', text: 'Sem fonte [T99].', citations: [] }],
      }),
    );
    const response = await request(createApp()).post(url).set(auth).send({ type: 'summary' });
    expect(response.status).toBe(503);
    expect(repo.createMaterial).not.toHaveBeenCalled();
  });

  it('rejects malformed model output with a generic error', async () => {
    vi.mocked(generateJson).mockResolvedValue({ ...modelReply({}), json: 'not json' });
    const response = await request(createApp()).post(url).set(auth).send({ type: 'glossary' });
    expect(response.status).toBe(503);
    expect(JSON.stringify(response.body)).not.toContain('not json');
  });

  it('requires a topic for topic summaries and uses search for them', async () => {
    expect(
      (await request(createApp()).post(url).set(auth).send({ type: 'topic_summary' })).status,
    ).toBe(400);
    vi.mocked(retrieveChunks).mockResolvedValue(CHUNKS);
    vi.mocked(generateJson).mockResolvedValue(
      modelReply({ title: 'T', sections: [{ heading: 'A', text: 'Ok [T1].', citations: [] }] }),
    );
    const response = await request(createApp())
      .post(url)
      .set(auth)
      .send({ type: 'topic_summary', topic: 'anáfase' });
    expect(response.status).toBe(201);
    expect(retrieveChunks).toHaveBeenCalled();
    expect(loadCoverage).not.toHaveBeenCalled();
  });

  it('does not store a topic summary when the model says the topic is not covered', async () => {
    vi.mocked(retrieveChunks).mockResolvedValue(CHUNKS);
    vi.mocked(generateJson).mockResolvedValue(
      modelReply({
        title: 'T',
        topicCovered: false,
        sections: [
          { heading: 'Ausência', text: 'Não há nada sobre isso [T1].', citations: ['T1'] },
        ],
      }),
    );
    const response = await request(createApp())
      .post(url)
      .set(auth)
      .send({ type: 'topic_summary', topic: 'física quântica' });
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/conteúdo sobre esse tópico/);
    expect(repo.createMaterial).not.toHaveBeenCalled();
  });

  it('rejects unknown types and extra fields', async () => {
    expect((await request(createApp()).post(url).set(auth).send({ type: 'x' })).status).toBe(400);
    expect(
      (await request(createApp()).post(url).set(auth).send({ type: 'summary', userId: 'x' }))
        .status,
    ).toBe(400);
  });

  it('returns 404 for a notebook that is not the user’s', async () => {
    vi.mocked(notebooksRepository.findById).mockResolvedValue(null);
    expect((await request(createApp()).post(url).set(auth).send({ type: 'summary' })).status).toBe(
      404,
    );
  });
});

describe('flashcards', () => {
  const generate = `/api/v1/notebooks/${NB}/flashcards/generate`;

  it('keeps only grounded, non-duplicated cards up to the requested count', async () => {
    vi.mocked(generateJson).mockResolvedValue(
      modelReply({
        cards: [
          { front: 'O que é X?', back: 'Y', difficulty: 'easy', citations: ['T1'] },
          { front: 'o que é x?', back: 'repetido', difficulty: 'easy', citations: ['T1'] },
          { front: 'Sem fonte', back: 'Z', difficulty: 'hard', citations: ['T9'] },
          { front: 'Outra', back: 'W', difficulty: 'estranha', citations: ['T2', 'T2'] },
        ],
      }),
    );
    const response = await request(createApp()).post(generate).set(auth).send({ count: 5 });
    expect(response.status).toBe(201);
    const rows = repo.createFlashcards.mock.calls[0]![1];
    expect(rows.map((r) => r.front)).toEqual(['O que é X?', 'Outra']);
    expect(rows[1]).toMatchObject({ difficulty: 'medium', user_id: 'user-1' });
    expect(rows[1]!.source_references).toHaveLength(1);
  });

  it('fails when no card is grounded', async () => {
    vi.mocked(generateJson).mockResolvedValue(
      modelReply({ cards: [{ front: 'a', back: 'b', difficulty: 'easy', citations: [] }] }),
    );
    expect((await request(createApp()).post(generate).set(auth).send({})).status).toBe(503);
    expect(repo.createFlashcards).not.toHaveBeenCalled();
  });

  it('limits the count', async () => {
    expect((await request(createApp()).post(generate).set(auth).send({ count: 500 })).status).toBe(
      400,
    );
  });

  it('edits only front, back and difficulty', async () => {
    repo.updateFlashcard.mockResolvedValue({ ...CARD, front: 'Novo' });
    const url = `/api/v1/flashcards/${ID}`;
    expect((await request(createApp()).patch(url).set(auth).send({ front: 'Novo' })).status).toBe(
      200,
    );
    expect(repo.updateFlashcard).toHaveBeenCalledWith(expect.anything(), ID, { front: 'Novo' });
    expect((await request(createApp()).patch(url).set(auth).send({ user_id: 'x' })).status).toBe(
      400,
    );
    expect((await request(createApp()).patch(url).set(auth).send({})).status).toBe(400);
  });

  it('counts reviews and applies the self-rating', async () => {
    repo.findFlashcard.mockResolvedValue({ ...CARD, reviewCount: 2 });
    repo.updateFlashcard.mockResolvedValue({ ...CARD, reviewCount: 3, difficulty: 'hard' });
    const response = await request(createApp())
      .post(`/api/v1/flashcards/${ID}/review`)
      .set(auth)
      .send({ rating: 'hard' });
    expect(response.status).toBe(200);
    expect(repo.updateFlashcard.mock.calls[0]![2]).toMatchObject({
      review_count: 3,
      difficulty: 'hard',
    });
  });

  it('returns 404 for cards of other users and deletes own cards', async () => {
    repo.findFlashcard.mockResolvedValue(null);
    expect(
      (await request(createApp()).post(`/api/v1/flashcards/${ID}/review`).set(auth).send({}))
        .status,
    ).toBe(404);
    repo.removeFlashcard.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect((await request(createApp()).delete(`/api/v1/flashcards/${ID}`).set(auth)).status).toBe(
      404,
    );
    expect((await request(createApp()).delete(`/api/v1/flashcards/${ID}`).set(auth)).status).toBe(
      204,
    );
  });
});

describe('materials read/delete', () => {
  it('lists, reads and deletes', async () => {
    repo.listMaterials.mockResolvedValue([]);
    expect(
      (await request(createApp()).get(`/api/v1/notebooks/${NB}/materials`).set(auth)).body,
    ).toEqual({ data: [] });
    repo.findMaterial.mockResolvedValue(null);
    expect((await request(createApp()).get(`/api/v1/materials/${ID}`).set(auth)).status).toBe(404);
    repo.removeMaterial.mockResolvedValue(true);
    expect((await request(createApp()).delete(`/api/v1/materials/${ID}`).set(auth)).status).toBe(
      204,
    );
    expect((await request(createApp()).get('/api/v1/materials/not-a-uuid').set(auth)).status).toBe(
      400,
    );
  });
});

describe('stripPassageMarkers', () => {
  it('removes [T#] markers and the space before them', () => {
    expect(stripPassageMarkers('Ocorre nos cloroplastos. [T1]')).toBe('Ocorre nos cloroplastos.');
    expect(stripPassageMarkers('Fixa CO2 [T2][T3] no estroma')).toBe('Fixa CO2 no estroma');
  });
});

describe('GET /materials', () => {
  it('lists materials of every notebook without their content', async () => {
    repo.listAllMaterials.mockResolvedValue([
      {
        id: ID,
        notebookId: NB,
        type: 'summary',
        title: 'Resumo geral',
        content: { sections: [{ heading: 'A', text: 'B [1]', references: [1] }], references: [] },
        sourceIds: [SRC],
        createdAt: '2026-12-03T12:00:00.000Z',
      },
    ]);
    const response = await request(createApp()).get('/api/v1/materials').set(auth);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      {
        id: ID,
        notebookId: NB,
        type: 'summary',
        title: 'Resumo geral',
        sourceIds: [SRC],
        createdAt: '2026-12-03T12:00:00.000Z',
        sectionCount: 1,
      },
    ]);
    expect(repo.listAllMaterials).toHaveBeenCalledWith({ fake: 'db' }, 'user-1');
  });
});

describe('review schedule', () => {
  it('is due when never reviewed and after the interval of the last rating', async () => {
    const { isDue, nextReviewAt } = await import('../src/services/flashcards/schedule.js');
    const now = new Date('2026-12-10T00:00:00Z');
    expect(isDue({ reviewCount: 0, lastReviewedAt: null, difficulty: 'easy' }, now)).toBe(true);
    const easy = { reviewCount: 1, lastReviewedAt: '2026-12-05T00:00:00Z', difficulty: 'easy' };
    expect(nextReviewAt(easy)).toBe('2026-12-12T00:00:00.000Z');
    expect(isDue(easy, now)).toBe(false);
    expect(isDue({ ...easy, difficulty: 'hard' }, now)).toBe(true);
  });
});
