/**
 * Simple review schedule (Leitner-style). The student's last self-rating is
 * stored as the card difficulty; a card is due again after an interval that
 * grows with how easy it was to remember. Cards never reviewed are always due.
 */
export type CardRating = 'easy' | 'medium' | 'hard';

export const REVIEW_INTERVAL_DAYS: Record<CardRating, number> = { hard: 1, medium: 3, easy: 7 };

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SchedulableCard {
  reviewCount: number;
  lastReviewedAt: string | null;
  difficulty: string;
}

/** When the card should be reviewed next (ISO), or null when it was never reviewed (due now). */
export function nextReviewAt(card: SchedulableCard): string | null {
  if (card.reviewCount === 0 || !card.lastReviewedAt) return null;
  const days = REVIEW_INTERVAL_DAYS[card.difficulty as CardRating] ?? REVIEW_INTERVAL_DAYS.medium;
  return new Date(new Date(card.lastReviewedAt).getTime() + days * DAY_MS).toISOString();
}

export function isDue(card: SchedulableCard, now: Date = new Date()): boolean {
  const next = nextReviewAt(card);
  return next === null || new Date(next).getTime() <= now.getTime();
}
