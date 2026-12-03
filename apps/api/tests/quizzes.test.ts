import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import { notebooksRepository } from '../src/repositories/notebooks.repository.js';
import { quizzesRepository } from '../src/repositories/quizzes.repository.js';
import { generateJson } from '../src/services/ai/gemini-chat.js';
import { loadCoverage } from '../src/services/rag/coverage.service.js';
import type { RetrievedChunk } from '../src/services/rag/retrieval.service.js';
import { gradeAttempt } from '../src/services/quizzes/grading.js';

vi.mock('../src/services/auth.service.js', () => ({
  verifyAccessToken: vi.fn(async () => ({ id: 'user-1', email: 'ana@example.com' })),
}));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/services/ai/gemini-chat.js', () => ({ generateJson: vi.fn() }));
vi.mock('../src/services/rag/coverage.service.js', () => ({ loadCoverage: vi.fn() }));
vi.mock('../src/services/rag/retrieval.service.js', () => ({ retrieveChunks: vi.fn() }));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findById: vi.fn() },
}));
vi.mock('../src/repositories/quizzes.repository.js', () => ({
  quizzesRepository: {
    list: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    createQuestions: vi.fn(),
    remove: vi.fn(),
    listQuestions: vi.fn(),
    listAttempts: vi.fn(),
    findAttempt: vi.fn(),
    listAnswers: vi.fn(),
    loadAnswerKey: vi.fn(),
    saveAttempt: vi.fn(),
  },
}));

const NB = '22222222-2222-4222-8222-222222222222';
const QZ = '77777777-7777-4777-8777-777777777777';
const Q1 = '88888888-8888-4888-8888-888888888881';
const Q2 = '88888888-8888-4888-8888-888888888882';
const SRC = '33333333-3333-4333-8333-333333333333';
const auth = { Authorization: 'Bearer token' };
const repo = vi.mocked(quizzesRepository);

const chunk = (n: number): RetrievedChunk => ({
  chunkId: `chunk-${n}`,
  sourceId: SRC,
  sourceTitle: 'Mitose.pdf',
  sourceType: 'pdf',
  chunkIndex: n,
  content: `Trecho ${n}`,
  pageNumber: n,
  slideNumber: null,
  similarity: 1,
});

const SUMMARY = {
  id: QZ,
  notebookId: NB,
  notebookTitle: 'Citologia',
  title: 'Simulado',
  difficulty: 'mixed' as const,
  questionCount: 2,
  createdAt: 'x',
  attemptCount: 0,
  bestScore: null,
};

const question = (over: Record<string, unknown> = {}) => ({
  statement: 'Qual fase vem depois da prófase?',
  options: ['Metáfase', 'Anáfase', 'Telófase', 'Interfase'],
  correctOption: 0,
  explanation: 'A metáfase segue a prófase.',
  topic: 'Mitose',
  difficulty: 'easy',
  citations: ['T1'],
  ...over,
});

const modelReply = (questions: unknown[]) => ({
  json: JSON.stringify({ title: 'Mitose', questions }),
  model: 'm',
  usage: { promptTokens: 1, outputTokens: 1 },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(notebooksRepository.findById).mockResolvedValue({ id: NB } as never);
  vi.mocked(loadCoverage).mockResolvedValue([chunk(1), chunk(2)]);
  repo.create.mockResolvedValue(QZ);
  repo.findById.mockResolvedValue(SUMMARY);
});

describe('gradeAttempt', () => {
  const key = [
    { id: 'a', correctOption: 2 },
    { id: 'b', correctOption: 0 },
    { id: 'c', correctOption: 3 },
  ];

  it('scores correct answers and counts blanks as wrong', () => {
    const grade = gradeAttempt(key, [
      { questionId: 'a', selectedOption: 2 },
      { questionId: 'b', selectedOption: 1 },
    ]);
    expect(grade.score).toBe(1);
    expect(grade.total).toBe(3);
    expect(grade.percentage).toBe(33.3);
    expect(grade.answers.find((a) => a.questionId === 'c')).toEqual({
      questionId: 'c',
      selectedOption: null,
      isCorrect: false,
    });
  });

  it('rejects foreign and duplicated questions', () => {
    expect(() => gradeAttempt(key, [{ questionId: 'zzz', selectedOption: 0 }])).toThrow();
    expect(() =>
      gradeAttempt(key, [
        { questionId: 'a', selectedOption: 0 },
        { questionId: 'a', selectedOption: 1 },
      ]),
    ).toThrow();
  });
});

describe('POST /notebooks/:id/quizzes', () => {
  const url = `/api/v1/notebooks/${NB}/quizzes`;

  it('requires authentication', async () => {
    expect((await request(createApp()).post(url).send({})).status).toBe(401);
  });

  it('stores only valid, grounded questions with a remapped correct option', async () => {
    vi.mocked(generateJson).mockResolvedValue(
      modelReply([
        question(),
        question({ statement: 'qual fase vem depois da prófase?' }),
        question({ statement: 'Sem fonte nenhuma aqui?', citations: ['T9'] }),
        question({ statement: 'Alternativas repetidas?', options: ['a', 'A', 'b', 'c'] }),
        question({ statement: 'Só três alternativas?', options: ['a', 'b', 'c'] }),
        question({ statement: 'Gabarito fora do intervalo?', correctOption: 7 }),
      ]),
    );
    const response = await request(createApp()).post(url).set(auth).send({ count: 5 });
    expect(response.status).toBe(201);

    const rows = repo.createQuestions.mock.calls[0]![1];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ user_id: 'user-1', quiz_id: QZ, position: 1 });
    // The option marked correct is still the "Metáfase" text after shuffling.
    expect(rows[0]!.options[rows[0]!.correct_option]).toBe('Metáfase');
    expect([...rows[0]!.options].sort()).toEqual(['Anáfase', 'Interfase', 'Metáfase', 'Telófase']);
    expect(repo.create.mock.calls[0]![1]).toMatchObject({ question_count: 1, user_id: 'user-1' });
    // The response never carries the answer key.
    expect(JSON.stringify(response.body)).not.toMatch(/correct/i);
  });

  it('fails without storing when nothing is usable', async () => {
    vi.mocked(generateJson).mockResolvedValue(modelReply([question({ citations: [] })]));
    expect((await request(createApp()).post(url).set(auth).send({})).status).toBe(503);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('removes the quiz when its questions cannot be saved', async () => {
    vi.mocked(generateJson).mockResolvedValue(modelReply([question()]));
    repo.createQuestions.mockRejectedValue(new Error('db'));
    repo.remove.mockResolvedValue(true);
    expect((await request(createApp()).post(url).set(auth).send({})).status).toBe(500);
    expect(repo.remove).toHaveBeenCalledWith(expect.anything(), QZ);
  });

  it('validates the body', async () => {
    expect((await request(createApp()).post(url).set(auth).send({ count: 1 })).status).toBe(400);
    expect(
      (await request(createApp()).post(url).set(auth).send({ difficulty: 'impossible' })).status,
    ).toBe(400);
    expect((await request(createApp()).post(url).set(auth).send({ userId: 'x' })).status).toBe(400);
  });
});

describe('attempts', () => {
  const submit = `/api/v1/quizzes/${QZ}/attempts`;
  const key = [
    { id: Q1, correctOption: 1, explanation: 'Porque sim.' },
    { id: Q2, correctOption: 3, explanation: null },
  ];
  const visible = (id: string, position: number) => ({
    id,
    position,
    statement: `Questão ${position}`,
    options: ['a', 'b', 'c', 'd'],
    topic: 'Mitose',
    difficulty: 'easy' as const,
    references: [],
  });

  it('grades on the server and returns the key only after submission', async () => {
    repo.loadAnswerKey.mockResolvedValue(key);
    repo.saveAttempt.mockImplementation(async (_user, _quiz, grade) => ({
      id: 'att-1',
      quizId: QZ,
      score: grade.score,
      totalQuestions: grade.total,
      percentage: grade.percentage,
      submittedAt: 'x',
    }));
    repo.listQuestions.mockResolvedValue([visible(Q1, 1), visible(Q2, 2)]);

    const response = await request(createApp())
      .post(submit)
      .set(auth)
      .send({ answers: [{ questionId: Q1, selectedOption: 1 }] });

    expect(response.status).toBe(201);
    expect(repo.loadAnswerKey).toHaveBeenCalledWith('user-1', QZ);
    expect(repo.saveAttempt.mock.calls[0]![2]).toMatchObject({
      score: 1,
      total: 2,
      percentage: 50,
    });
    expect(response.body.data).toMatchObject({ score: 1, percentage: 50 });
    expect(response.body.data.answers).toEqual([
      expect.objectContaining({
        questionId: Q1,
        isCorrect: true,
        correctOption: 1,
        explanation: 'Porque sim.',
      }),
      expect.objectContaining({
        questionId: Q2,
        isCorrect: false,
        selectedOption: null,
        correctOption: 3,
      }),
    ]);
  });

  it('ignores any client-sent score', async () => {
    expect(
      (
        await request(createApp())
          .post(submit)
          .set(auth)
          .send({ score: 100, answers: [{ questionId: Q1, selectedOption: 0 }] })
      ).status,
    ).toBe(400);
    expect(repo.saveAttempt).not.toHaveBeenCalled();
  });

  it('rejects answers for foreign questions and invalid options', async () => {
    repo.loadAnswerKey.mockResolvedValue(key);
    const foreign = '88888888-8888-4888-8888-888888888899';
    expect(
      (
        await request(createApp())
          .post(submit)
          .set(auth)
          .send({ answers: [{ questionId: foreign, selectedOption: 0 }] })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(createApp())
          .post(submit)
          .set(auth)
          .send({ answers: [{ questionId: Q1, selectedOption: 4 }] })
      ).status,
    ).toBe(400);
    expect(repo.saveAttempt).not.toHaveBeenCalled();
  });

  it('returns 404 for quizzes of other users', async () => {
    repo.findById.mockResolvedValue(null);
    expect(
      (
        await request(createApp())
          .post(submit)
          .set(auth)
          .send({ answers: [{ questionId: Q1, selectedOption: 0 }] })
      ).status,
    ).toBe(404);
    expect(repo.loadAnswerKey).not.toHaveBeenCalled();
  });

  it('shows a past attempt with its key, and 404 for others’', async () => {
    repo.findAttempt.mockResolvedValueOnce(null);
    expect(
      (
        await request(createApp())
          .get('/api/v1/attempts/' + Q1)
          .set(auth)
      ).status,
    ).toBe(404);

    repo.findAttempt.mockResolvedValue({
      id: Q1,
      quizId: QZ,
      score: 1,
      totalQuestions: 2,
      percentage: 50,
      submittedAt: 'x',
    });
    repo.loadAnswerKey.mockResolvedValue(key);
    repo.listAnswers.mockResolvedValue([{ questionId: Q1, selectedOption: 1, isCorrect: true }]);
    repo.listQuestions.mockResolvedValue([visible(Q1, 1), visible(Q2, 2)]);
    const response = await request(createApp())
      .get('/api/v1/attempts/' + Q1)
      .set(auth);
    expect(response.status).toBe(200);
    expect(response.body.data.answers[0]).toMatchObject({ correctOption: 1, isCorrect: true });
  });
});

describe('reading quizzes', () => {
  it('serves questions without the answer key', async () => {
    repo.listQuestions.mockResolvedValue([
      {
        id: Q1,
        position: 1,
        statement: 'Q',
        options: ['a', 'b', 'c', 'd'],
        topic: null,
        difficulty: null,
        references: [],
      },
    ]);
    const response = await request(createApp()).get(`/api/v1/quizzes/${QZ}`).set(auth);
    expect(response.status).toBe(200);
    expect(JSON.stringify(response.body)).not.toMatch(/correct|explanation/i);
  });

  it('lists, and deletes with 404 for unknown', async () => {
    repo.list.mockResolvedValue([SUMMARY]);
    expect((await request(createApp()).get('/api/v1/quizzes').set(auth)).body.data).toHaveLength(1);
    repo.remove.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect((await request(createApp()).delete(`/api/v1/quizzes/${QZ}`).set(auth)).status).toBe(404);
    expect((await request(createApp()).delete(`/api/v1/quizzes/${QZ}`).set(auth)).status).toBe(204);
  });
});
