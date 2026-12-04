import { apiRequest } from './api';

export type QuizDifficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export const QUIZ_DIFFICULTY_LABEL: Record<QuizDifficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
  mixed: 'Misto',
};

export interface QuizSummaryDto {
  id: string;
  notebookId: string;
  notebookTitle: string;
  title: string;
  difficulty: QuizDifficulty;
  questionCount: number;
  createdAt: string;
  attemptCount: number;
  /** Best percentage (0–100), or null. */
  bestScore: number | null;
}

export interface Reference {
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
}

export interface QuestionDto {
  id: string;
  position: number;
  statement: string;
  options: string[];
  topic: string | null;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  references: Reference[];
}

export interface AttemptDto {
  id: string;
  quizId: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
}

export interface AnswerDetail {
  questionId: string;
  position: number;
  statement: string;
  options: string[];
  selectedOption: number | null;
  correctOption: number;
  isCorrect: boolean;
  explanation: string | null;
  topic: string | null;
  references: Reference[];
}

export interface AttemptResult extends AttemptDto {
  answers: AnswerDetail[];
}

export interface GenerateQuizInput {
  count: number;
  difficulty: QuizDifficulty;
  topic?: string;
  /** Limits the questions to these sources (default: every ready source). */
  sourceIds?: string[];
}

export const quizzesApi = {
  list: () => apiRequest<QuizSummaryDto[]>('/quizzes'),
  generate: (notebookId: string, input: GenerateQuizInput) =>
    apiRequest<QuizSummaryDto>(`/notebooks/${notebookId}/quizzes`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  get: (id: string) =>
    apiRequest<{ quiz: QuizSummaryDto; questions: QuestionDto[] }>(`/quizzes/${id}`),
  remove: (id: string) => apiRequest<void>(`/quizzes/${id}`, { method: 'DELETE' }),
  submit: (id: string, answers: { questionId: string; selectedOption: number | null }[]) =>
    apiRequest<AttemptResult>(`/quizzes/${id}/attempts`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  attempts: (id: string) => apiRequest<AttemptDto[]>(`/quizzes/${id}/attempts`),
  attempt: (attemptId: string) => apiRequest<AttemptResult>(`/attempts/${attemptId}`),
};
