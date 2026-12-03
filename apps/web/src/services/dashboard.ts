import { apiRequest } from './api';
import type { QuizSummaryDto } from './quizzes';

export interface EvolutionPoint {
  attemptId: string;
  quizTitle: string;
  percentage: number;
  submittedAt: string;
}

export interface DashboardDto {
  flashcardDecks: {
    notebookId: string;
    notebookTitle: string;
    cardCount: number;
    reviewedCount: number;
    lastReviewedAt: string | null;
  }[];
  topics: { topic: string; notebookTitle: string; answered: number; correct: number }[];
  evolution: EvolutionPoint[];
  activities: {
    id: string;
    kind: 'source_added' | 'chat' | 'summary_generated' | 'flashcards_generated' | 'quiz_completed';
    title: string;
    notebookTitle: string;
    occurredAt: string;
  }[];
  quizzes: QuizSummaryDto[];
}

export const dashboardApi = {
  get: () => apiRequest<DashboardDto>('/dashboard'),
};
