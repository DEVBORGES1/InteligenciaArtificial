import type {
  ActivityItem,
  EvolutionPoint,
  FlashcardDeckSummary,
  NotebookPerformance,
  RecentStudy,
  TopicPerformance,
} from '@/types/domain';
import { apiRequest } from './api';
import type { QuizSummaryDto } from './quizzes';

/** `GET /dashboard`: everything aggregated from the user's study records. */
export interface DashboardDto {
  flashcardDecks: FlashcardDeckSummary[];
  topics: TopicPerformance[];
  notebookPerformance: NotebookPerformance[];
  evolution: EvolutionPoint[];
  activities: ActivityItem[];
  recent: RecentStudy;
  quizzes: QuizSummaryDto[];
}

export const dashboardApi = {
  get: () => apiRequest<DashboardDto>('/dashboard'),
};
