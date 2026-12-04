import type { NotebookCoverDto } from '@/services/notebooks';

/**
 * Frontend view models, produced from the REST API (or from the demo records
 * when "Modo demonstração" is on).
 */

export type SourceType = 'pdf' | 'docx' | 'pptx' | 'txt' | 'md' | 'url';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'mixed';

/** Capa como a interface a mostra; `pending` enquanto uma troca está sendo salva. */
export type NotebookCover = NotebookCoverDto & { pending?: boolean };

export interface NotebookSummary {
  id: string;
  title: string;
  description: string | null;
  sourceCount: number;
  sourceTypes: SourceType[];
  cover: NotebookCover | null;
  createdAt: string;
  updatedAt: string;
}

export type ActivityKind =
  | 'notebook_created'
  | 'source_added'
  | 'chat'
  | 'summary_generated'
  | 'flashcards_generated'
  | 'quiz_completed';

/** What an activity opens when clicked. */
export type ActivityTarget =
  | { type: 'notebook'; id: string }
  | { type: 'conversation'; id: string }
  | { type: 'material'; id: string }
  | { type: 'flashcards'; id: string }
  | { type: 'attempt'; id: string; quizId: string };

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  notebookId: string | null;
  notebookTitle: string;
  occurredAt: string;
  target: ActivityTarget | null;
  /** Short result shown next to the activity (e.g. "4/5 · 80%"). */
  result: string | null;
}

export interface FlashcardDeckSummary {
  notebookId: string;
  notebookTitle: string;
  cardCount: number;
  reviewedCount: number;
  /** Cards due for review now (never reviewed or past their interval). */
  dueCount: number;
  lastReviewedAt: string | null;
}

export interface QuizSummary {
  id: string;
  title: string;
  notebookId: string;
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
  quizId: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  /** 0–100. */
  percentage: number;
  submittedAt: string;
}

export interface TopicPerformance {
  topic: string;
  notebookId: string;
  notebookTitle: string;
  answered: number;
  correct: number;
}

export interface NotebookPerformance {
  notebookId: string;
  notebookTitle: string;
  answered: number;
  correct: number;
  attempts: number;
}

export interface RecentStudy {
  conversation: {
    id: string;
    notebookId: string;
    title: string | null;
    mode: 'chat' | 'teacher';
    updatedAt: string;
  } | null;
  material: {
    id: string;
    notebookId: string;
    title: string;
    type: string;
    createdAt: string;
  } | null;
}

export interface StudyStats {
  notebooks: number;
  sources: number;
  flashcards: number;
  /** Flashcards due for review now. */
  dueFlashcards: number;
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
  /** False until the aggregates (flashcards, quizzes, activity) arrived. */
  aggregatesLoaded: boolean;
  notebooks: NotebookSummary[];
  activities: ActivityItem[];
  flashcardDecks: FlashcardDeckSummary[];
  quizzes: QuizSummary[];
  topics: TopicPerformance[];
  notebookPerformance: NotebookPerformance[];
  evolution: EvolutionPoint[];
  recent: RecentStudy;
  stats: StudyStats;
}
