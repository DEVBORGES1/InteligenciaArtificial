/**
 * Frontend view models. They mirror the planned data model (docs/ERD.md) and
 * will be produced by the REST API from Sprint 2 onwards.
 */

export type SourceType = 'pdf' | 'docx' | 'pptx' | 'txt' | 'md' | 'url';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export interface NotebookSummary {
  id: string;
  title: string;
  description: string | null;
  sourceCount: number;
  sourceTypes: SourceType[];
  updatedAt: string;
}

export type ActivityKind =
  | 'notebook_created'
  | 'source_added'
  | 'chat'
  | 'summary_generated'
  | 'flashcards_generated'
  | 'quiz_completed';

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  notebookTitle: string;
  occurredAt: string;
}

export interface FlashcardDeckSummary {
  notebookId: string;
  notebookTitle: string;
  cardCount: number;
  reviewedCount: number;
  lastReviewedAt: string | null;
}

export interface QuizSummary {
  id: string;
  title: string;
  notebookTitle: string;
  questionCount: number;
  difficulty: Difficulty;
  attemptCount: number;
  /** Best score as a ratio (0–1); null when never attempted. */
  bestScore: number | null;
  createdAt: string;
}

export interface EvolutionPoint {
  attemptId: string;
  quizTitle: string;
  /** 0–100. */
  percentage: number;
  submittedAt: string;
}

export interface TopicPerformance {
  topic: string;
  notebookTitle: string;
  answered: number;
  correct: number;
}

export interface StudyStats {
  notebooks: number;
  sources: number;
  flashcards: number;
  quizzesTaken: number;
  questionsAnswered: number;
  /** Ratio of correct answers (0–1); null when nothing was answered yet. */
  accuracy: number | null;
}

export interface WorkspaceView extends WorkspaceData {
  /** Loading state of the real data (always 'ready' in demo mode). */
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  reload: () => void;
}

export interface WorkspaceData {
  /** True when the data shown is fictitious demonstration data. */
  isDemo: boolean;
  notebooks: NotebookSummary[];
  activities: ActivityItem[];
  flashcardDecks: FlashcardDeckSummary[];
  quizzes: QuizSummary[];
  topics: TopicPerformance[];
  evolution: EvolutionPoint[];
  stats: StudyStats;
}
