import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import { analyticsRepository } from '../src/repositories/analytics.repository.js';
import { quizzesRepository } from '../src/repositories/quizzes.repository.js';
import { buildDashboard, type Records } from '../src/services/analytics/dashboard.js';

vi.mock('../src/services/auth.service.js', () => ({
  verifyAccessToken: vi.fn(async () => ({ id: 'user-1', email: 'ana@example.com' })),
}));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/repositories/analytics.repository.js', () => ({
  analyticsRepository: { loadRecords: vi.fn() },
}));
vi.mock('../src/repositories/quizzes.repository.js', () => ({
  quizzesRepository: { list: vi.fn() },
}));

const RECORDS: Records = {
  notebooks: [
    { id: 'n1', title: 'Biologia', createdAt: '2026-11-30T10:00:00Z' },
    { id: 'n2', title: 'História', createdAt: '2026-11-30T11:00:00Z' },
  ],
  sources: [
    {
      id: 's1',
      notebookId: 'n1',
      title: 'Mitose.pdf',
      type: 'pdf',
      createdAt: '2026-12-01T10:00:00Z',
    },
  ],
  materials: [
    {
      id: 'm1',
      notebookId: 'n1',
      title: 'Resumo',
      type: 'summary',
      createdAt: '2026-12-01T11:00:00Z',
    },
  ],
  conversations: [
    {
      id: 'c1',
      notebookId: 'n2',
      title: 'Revolução Francesa',
      mode: 'teacher',
      createdAt: '2026-12-01T12:00:00Z',
      updatedAt: '2026-12-02T12:00:00Z',
    },
  ],
  flashcards: [
    {
      id: 'f1',
      notebookId: 'n1',
      difficulty: 'easy',
      reviewCount: 2,
      lastReviewedAt: '2026-12-02T09:00:00Z',
      createdAt: '2026-12-01T13:00:10Z',
    },
    {
      id: 'f2',
      notebookId: 'n1',
      difficulty: 'medium',
      reviewCount: 0,
      lastReviewedAt: null,
      createdAt: '2026-12-01T13:00:40Z',
    },
    {
      id: 'f3',
      notebookId: 'n1',
      difficulty: 'hard',
      reviewCount: 1,
      lastReviewedAt: '2026-12-03T09:00:00Z',
      createdAt: '2026-12-02T08:00:00Z',
    },
  ],
  quizzes: [{ id: 'q1', notebookId: 'n1', title: 'Simulado 1' }],
  attempts: [
    {
      id: 'a2',
      quizId: 'q1',
      score: 3,
      totalQuestions: 4,
      percentage: 75,
      submittedAt: '2026-12-03T10:00:00Z',
    },
    {
      id: 'a1',
      quizId: 'q1',
      score: 1,
      totalQuestions: 4,
      percentage: 25,
      submittedAt: '2026-12-02T10:00:00Z',
    },
  ],
  answers: [
    { quizId: 'q1', topic: 'Mitose', isCorrect: true },
    { quizId: 'q1', topic: 'mitose', isCorrect: false },
    { quizId: 'q1', topic: 'Meiose', isCorrect: true },
    { quizId: 'q1', topic: null, isCorrect: true },
    { quizId: 'unknown', topic: 'X', isCorrect: true },
  ],
};

describe('buildDashboard', () => {
  const NOW = new Date('2026-12-04T12:00:00Z');
  const data = buildDashboard(RECORDS, NOW);

  it('summarises flashcard decks', () => {
    expect(data.flashcardDecks).toEqual([
      {
        notebookId: 'n1',
        notebookTitle: 'Biologia',
        cardCount: 3,
        reviewedCount: 2,
        // f2 was never reviewed; f3 (hard, 1 day) is past due; f1 (easy, 7 days) is not.
        dueCount: 2,
        lastReviewedAt: '2026-12-03T09:00:00Z',
      },
    ]);
  });

  it('groups topic accuracy per notebook ignoring case, blanks and unknown quizzes', () => {
    expect(data.topics).toEqual([
      { topic: 'Mitose', notebookId: 'n1', notebookTitle: 'Biologia', answered: 2, correct: 1 },
      { topic: 'Meiose', notebookId: 'n1', notebookTitle: 'Biologia', answered: 1, correct: 1 },
    ]);
  });

  it('measures accuracy per notebook with every answer, including those without topic', () => {
    expect(data.notebookPerformance).toEqual([
      { notebookId: 'n1', notebookTitle: 'Biologia', answered: 4, correct: 3, attempts: 2 },
    ]);
  });

  it('points each activity to what it opens', () => {
    const byId = new Map(data.activities.map((a) => [a.id, a]));
    expect(byId.get('notebook-n2')?.target).toEqual({ type: 'notebook', id: 'n2' });
    expect(byId.get('chat-c1')).toMatchObject({
      title: 'Conversa com o tutor: Revolução Francesa',
      notebookId: 'n2',
      target: { type: 'conversation', id: 'c1' },
    });
    expect(byId.get('material-m1')?.target).toEqual({ type: 'material', id: 'm1' });
    expect(byId.get('source-s1')?.title).toBe('PDF adicionado: Mitose.pdf');
    expect(byId.get('attempt-a2')).toMatchObject({
      result: '3/4 · 75%',
      target: { type: 'attempt', id: 'a2', quizId: 'q1' },
    });
  });

  it('exposes the latest conversation and material to resume', () => {
    expect(data.recent.conversation).toMatchObject({ id: 'c1', mode: 'teacher' });
    expect(data.recent.material).toMatchObject({ id: 'm1', type: 'summary' });
  });

  it('orders evolution oldest to newest', () => {
    expect(data.evolution.map((p) => p.percentage)).toEqual([25, 75]);
    expect(data.evolution[0]!.quizTitle).toBe('Simulado 1');
  });

  it('builds a recent-first activity feed and batches flashcards', () => {
    expect(data.activities[0]).toMatchObject({
      kind: 'quiz_completed',
      title: 'Simulado concluído: Simulado 1',
    });
    const cards = data.activities.filter((a) => a.kind === 'flashcards_generated');
    expect(cards.map((a) => a.title)).toEqual(['1 flashcard gerado', '2 flashcards gerados']);
    expect(data.activities.map((a) => a.occurredAt)).toEqual(
      [...data.activities.map((a) => a.occurredAt)].sort().reverse(),
    );
  });

  it('is empty for a new user', () => {
    const empty = buildDashboard({
      notebooks: [],
      sources: [],
      materials: [],
      conversations: [],
      flashcards: [],
      quizzes: [],
      attempts: [],
      answers: [],
    });
    expect(empty).toEqual({
      flashcardDecks: [],
      topics: [],
      notebookPerformance: [],
      evolution: [],
      activities: [],
      recent: { conversation: null, material: null },
    });
  });
});

describe('GET /dashboard', () => {
  it('requires authentication', async () => {
    expect((await request(createApp()).get('/api/v1/dashboard')).status).toBe(401);
  });

  it('returns the aggregated data with the quiz list', async () => {
    vi.mocked(analyticsRepository.loadRecords).mockResolvedValue(RECORDS);
    vi.mocked(quizzesRepository.list).mockResolvedValue([]);
    const response = await request(createApp())
      .get('/api/v1/dashboard')
      .set({ Authorization: 'Bearer token' });
    expect(response.status).toBe(200);
    expect(Object.keys(response.body.data).sort()).toEqual([
      'activities',
      'evolution',
      'flashcardDecks',
      'notebookPerformance',
      'quizzes',
      'recent',
      'topics',
    ]);
  });
});
