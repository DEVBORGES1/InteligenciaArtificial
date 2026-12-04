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
    { id: 'n1', title: 'Biologia' },
    { id: 'n2', title: 'História' },
  ],
  sources: [{ id: 's1', notebookId: 'n1', title: 'Mitose.pdf', createdAt: '2026-12-01T10:00:00Z' }],
  materials: [{ id: 'm1', notebookId: 'n1', title: 'Resumo', createdAt: '2026-12-01T11:00:00Z' }],
  conversations: [{ id: 'c1', notebookId: 'n2', createdAt: '2026-12-01T12:00:00Z' }],
  flashcards: [
    {
      id: 'f1',
      notebookId: 'n1',
      reviewCount: 2,
      lastReviewedAt: '2026-12-02T09:00:00Z',
      createdAt: '2026-12-01T13:00:10Z',
    },
    {
      id: 'f2',
      notebookId: 'n1',
      reviewCount: 0,
      lastReviewedAt: null,
      createdAt: '2026-12-01T13:00:40Z',
    },
    {
      id: 'f3',
      notebookId: 'n1',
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
  const data = buildDashboard(RECORDS);

  it('summarises flashcard decks', () => {
    expect(data.flashcardDecks).toEqual([
      {
        notebookId: 'n1',
        notebookTitle: 'Biologia',
        cardCount: 3,
        reviewedCount: 2,
        lastReviewedAt: '2026-12-03T09:00:00Z',
      },
    ]);
  });

  it('groups topic accuracy per notebook ignoring case, blanks and unknown quizzes', () => {
    expect(data.topics).toEqual([
      { topic: 'Mitose', notebookTitle: 'Biologia', answered: 2, correct: 1 },
      { topic: 'Meiose', notebookTitle: 'Biologia', answered: 1, correct: 1 },
    ]);
  });

  it('orders evolution oldest to newest', () => {
    expect(data.evolution.map((p) => p.percentage)).toEqual([25, 75]);
    expect(data.evolution[0]!.quizTitle).toBe('Simulado 1');
  });

  it('builds a recent-first activity feed and batches flashcards', () => {
    expect(data.activities[0]).toMatchObject({
      kind: 'quiz_completed',
      title: 'Simulado concluído: 3/4 (75%)',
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
    expect(empty).toEqual({ flashcardDecks: [], topics: [], evolution: [], activities: [] });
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
      'quizzes',
      'topics',
    ]);
  });
});
