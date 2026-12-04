import { describe, expect, it } from 'vitest';
import { dueCards, intervalDays, isDue } from './spaced-repetition';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-10T12:00:00Z');
const card = (over: Partial<Parameters<typeof isDue>[0]> = {}) => ({
  id: 'c',
  difficulty: 'medium' as const,
  reviewCount: 0,
  lastReviewedAt: null as string | null,
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});
const ago = (days: number) => new Date(now.getTime() - days * DAY).toISOString();

describe('spaced repetition', () => {
  it('treats a never-reviewed card as due', () => {
    expect(isDue(card(), now)).toBe(true);
  });

  it('grows the interval with each review and scales it by difficulty', () => {
    expect(intervalDays(card({ reviewCount: 1 }))).toBe(1);
    expect(intervalDays(card({ reviewCount: 3 }))).toBe(7);
    expect(intervalDays(card({ reviewCount: 3, difficulty: 'hard' }))).toBe(3.5);
    expect(intervalDays(card({ reviewCount: 3, difficulty: 'easy' }))).toBe(10.5);
    expect(intervalDays(card({ reviewCount: 99 }))).toBe(30);
  });

  it('is due only after the interval has passed', () => {
    expect(isDue(card({ reviewCount: 3, lastReviewedAt: ago(6) }), now)).toBe(false);
    expect(isDue(card({ reviewCount: 3, lastReviewedAt: ago(7) }), now)).toBe(true);
  });

  it('puts never-reviewed cards first, then the most overdue, and drops the rest', () => {
    const fresh = card({ id: 'fresh' });
    const late = card({ id: 'late', reviewCount: 2, lastReviewedAt: ago(10) });
    const slightly = card({ id: 'slightly', reviewCount: 2, lastReviewedAt: ago(3) });
    const notYet = card({ id: 'notYet', reviewCount: 4, lastReviewedAt: ago(1) });
    expect(dueCards([notYet, slightly, late, fresh], now).map((c) => c.id)).toEqual([
      'fresh',
      'late',
      'slightly',
    ]);
  });
});
