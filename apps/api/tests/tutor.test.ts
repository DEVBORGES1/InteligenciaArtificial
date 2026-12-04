import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import {
  conversationsRepository,
  type ConversationDto,
  type MessageDto,
} from '../src/repositories/conversations.repository.js';
import { notebooksRepository } from '../src/repositories/notebooks.repository.js';
import { generateJson } from '../src/services/ai/gemini-chat.js';
import { retrieveChunks, type RetrievedChunk } from '../src/services/rag/retrieval.service.js';
import { AppError } from '../src/utils/app-error.js';

vi.mock('../src/services/auth.service.js', () => ({
  verifyAccessToken: vi.fn(async () => ({ id: 'user-1', email: 'ana@example.com' })),
}));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/services/rag/retrieval.service.js', () => ({ retrieveChunks: vi.fn() }));
vi.mock('../src/services/ai/gemini-chat.js', () => ({ generateJson: vi.fn() }));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findById: vi.fn(), update: vi.fn() },
}));
vi.mock('../src/repositories/conversations.repository.js', () => ({
  conversationsRepository: {
    listByNotebook: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    listMessages: vi.fn(),
    addMessage: vi.fn(),
    removeMessage: vi.fn(),
  },
}));

const NB = '22222222-2222-4222-8222-222222222222';
const CONV = '55555555-5555-4555-8555-555555555555';
const SRC = '33333333-3333-4333-8333-333333333333';
const auth = { Authorization: 'Bearer token' };
const repo = vi.mocked(conversationsRepository);

const CONVERSATION: ConversationDto = {
  id: CONV,
  notebookId: NB,
  title: null,
  mode: 'teacher',
  createdAt: '2026-12-02T12:00:00.000Z',
  updatedAt: '2026-12-02T12:00:00.000Z',
};

const CHUNK: RetrievedChunk = {
  chunkId: 'chunk-1',
  sourceId: SRC,
  sourceTitle: 'Mitose.pdf',
  sourceType: 'pdf',
  chunkIndex: 0,
  content: 'A mitose tem quatro fases: prófase, metáfase, anáfase e telófase.',
  pageNumber: 2,
  slideNumber: null,
  similarity: 0.81,
};

const message = (role: 'user' | 'assistant', content: string): MessageDto => ({
  id: `${role}-1`,
  role,
  content,
  selectedSourceIds: [],
  answeredFromSources: role === 'assistant' ? true : null,
  citations: [],
  createdAt: '2026-12-02T12:00:00.000Z',
});

describe('tutor API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(notebooksRepository.findById).mockResolvedValue({ id: NB } as never);
    repo.findById.mockResolvedValue(CONVERSATION);
    repo.listMessages.mockResolvedValue([]);
    repo.addMessage.mockImplementation(async (_db, row) => message(row.role, row.content));
    repo.update.mockImplementation(async (_db, _id, patch) => ({ ...CONVERSATION, ...patch }));
    vi.mocked(retrieveChunks).mockResolvedValue([CHUNK]);
    vi.mocked(generateJson).mockResolvedValue({
      json: JSON.stringify({
        answer: 'São quatro fases [T1], e uma inventada [T5].',
        citations: ['T1', 'T5'],
        answeredFromSources: true,
      }),
      model: 'gemini-3.8-flash',
      usage: { promptTokens: 100, outputTokens: 20 },
    });
  });

  it('creates a conversation in a notebook of the user', async () => {
    repo.create.mockResolvedValue(CONVERSATION);

    const res = await request(app)
      .post(`/api/v1/notebooks/${NB}/conversations`)
      .set(auth)
      .send({ mode: 'teacher' });

    expect(res.status).toBe(201);
    expect(repo.create).toHaveBeenCalledWith(expect.anything(), {
      user_id: 'user-1',
      notebook_id: NB,
      mode: 'teacher',
      title: null,
    });
  });

  it('rejects an unknown mode', async () => {
    const res = await request(app)
      .post(`/api/v1/notebooks/${NB}/conversations`)
      .set(auth)
      .send({ mode: 'pirate' });
    expect(res.status).toBe(400);
  });

  it('answers with validated citations and stores both messages', async () => {
    const res = await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send({ content: ' Quais são as fases da mitose? ', sourceIds: [SRC] });

    expect(res.status).toBe(201);
    expect(retrieveChunks).toHaveBeenCalledWith(
      expect.anything(),
      NB,
      'Quais são as fases da mitose?',
      {
        sourceIds: [SRC],
      },
    );

    const prompt = vi.mocked(generateJson).mock.calls[0]![0];
    expect(prompt.system).toContain('Modo professor');
    expect(prompt.turns.at(-1)!.text).toContain('<trecho id="T1" fonte="Mitose.pdf" pagina="2">');

    const [, , citations] = repo.addMessage.mock.calls[1]!;
    const assistantRow = repo.addMessage.mock.calls[1]![1];
    expect(assistantRow.content).toBe('São quatro fases [1], e uma inventada.');
    expect(assistantRow.metadata).toMatchObject({
      model: 'gemini-3.8-flash',
      answeredFromSources: true,
      retrievedChunks: 1,
    });
    expect(citations).toEqual([
      {
        citation_index: 1,
        chunk_id: 'chunk-1',
        source_id: SRC,
        quote: CHUNK.content,
        page_number: 2,
        slide_number: null,
        similarity: 0.81,
      },
    ]);
    expect(repo.addMessage.mock.calls[0]![1]).toMatchObject({
      role: 'user',
      content: 'Quais são as fases da mitose?',
      selected_source_ids: [SRC],
    });
    // First question becomes the conversation title.
    expect(repo.update).toHaveBeenCalledWith(expect.anything(), CONV, {
      title: 'Quais são as fases da mitose?',
    });
  });

  it('sends the previous turns as history', async () => {
    repo.listMessages.mockResolvedValue([
      message('user', 'O que é mitose?'),
      message('assistant', 'É uma divisão [1].'),
    ]);

    await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send({ content: 'E a meiose?' });

    const turns = vi.mocked(generateJson).mock.calls[0]![0].turns;
    expect(turns.map((turn) => turn.role)).toEqual(['user', 'model', 'user']);
    expect(turns[0]!.text).toBe('O que é mitose?');
  });

  it('says the materials do not cover the question without calling the model', async () => {
    vi.mocked(retrieveChunks).mockResolvedValue([]);

    const res = await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send({ content: 'Receita de bolo?' });

    expect(res.status).toBe(201);
    expect(generateJson).not.toHaveBeenCalled();
    expect(repo.addMessage.mock.calls[1]![1].content).toMatch(/^Não encontrei nos seus materiais/);
    expect(repo.addMessage.mock.calls[1]![2]).toEqual([]);
  });

  it('stores nothing when the AI fails', async () => {
    vi.mocked(generateJson).mockRejectedValue(
      new AppError(503, 'SERVICE_UNAVAILABLE', 'O tutor está indisponível no momento.'),
    );

    const res = await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send({ content: 'Fases da mitose?' });

    expect(res.status).toBe(503);
    expect(repo.addMessage).not.toHaveBeenCalled();
  });

  it('rejects an answer that does not match the schema', async () => {
    vi.mocked(generateJson).mockResolvedValue({
      json: '{"text":"formato errado"}',
      model: 'm',
      usage: { promptTokens: null, outputTokens: null },
    });

    const res = await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send({ content: 'Fases da mitose?' });

    expect(res.status).toBe(503);
    expect(repo.addMessage).not.toHaveBeenCalled();
  });

  it('answers 404 for a conversation of someone else', async () => {
    repo.findById.mockResolvedValue(null);

    const res = await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send({ content: 'Fases da mitose?' });

    expect(res.status).toBe(404);
    expect(retrieveChunks).not.toHaveBeenCalled();
  });

  it.each([
    [{ content: '' }],
    [{ content: 'x'.repeat(2001) }],
    [{ content: 'ok?', role: 'system' }],
  ])('validates the question %j', async (body) => {
    const res = await request(app)
      .post(`/api/v1/conversations/${CONV}/messages`)
      .set(auth)
      .send(body);
    expect(res.status).toBe(400);
  });

  it('lists, renames and deletes conversations', async () => {
    repo.listByNotebook.mockResolvedValue([CONVERSATION]);
    expect(
      (await request(app).get(`/api/v1/notebooks/${NB}/conversations`).set(auth)).body.data,
    ).toHaveLength(1);

    const renamed = await request(app)
      .patch(`/api/v1/conversations/${CONV}`)
      .set(auth)
      .send({ title: 'Mitose' });
    expect(renamed.body.data.title).toBe('Mitose');

    repo.remove.mockResolvedValue(true);
    expect((await request(app).delete(`/api/v1/conversations/${CONV}`).set(auth)).status).toBe(204);
  });
});
