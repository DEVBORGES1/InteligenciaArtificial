import type { Difficulty } from '@/services/study';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Days to wait after the 1st, 2nd, 3rd… review (Leitner-style boxes). */
const BOX_DAYS = [0, 1, 3, 7, 14, 30];
/** The rating of the last review (stored as the card difficulty) stretches or shrinks the wait. */
const FACTOR: Record<Difficulty, number> = { hard: 0.5, medium: 1, easy: 1.5 };

export interface ReviewState {
  id: string;
  difficulty: Difficulty;
  reviewCount: number;
  lastReviewedAt: string | null;
  createdAt: string;
}

export function intervalDays(card: Pick<ReviewState, 'reviewCount' | 'difficulty'>): number {
  const box = BOX_DAYS[Math.min(card.reviewCount, BOX_DAYS.length - 1)] ?? 0;
  return box * FACTOR[card.difficulty];
}

function dueTime(card: ReviewState): number {
  if (!card.lastReviewedAt) return Number.NEGATIVE_INFINITY;
  return new Date(card.lastReviewedAt).getTime() + intervalDays(card) * DAY_MS;
}

export function isDue(card: ReviewState, now = new Date()): boolean {
  return dueTime(card) <= now.getTime();
}

/** Cards to review now: never-reviewed first (oldest first), then the most overdue. */
export function dueCards<T extends ReviewState>(cards: T[], now = new Date()): T[] {
  return cards
    .filter((card) => isDue(card, now))
    .sort((a, b) => {
      const byDue = dueTime(a) - dueTime(b);
      if (Number.isNaN(byDue) || byDue === 0) return a.createdAt.localeCompare(b.createdAt);
      return byDue;
    });
}
