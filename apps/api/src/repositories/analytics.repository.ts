import type { DbClient } from '../config/supabase.js';
import type { Records } from '../services/analytics/dashboard.js';
import { toDbAppError } from '../utils/db-error.js';

const LIMITS = { recent: 50, flashcards: 2000, attempts: 200, answers: 5000 } as const;

const unwrap = <T>(result: {
  data: T | null;
  error: Parameters<typeof toDbAppError>[0] | null;
}): T => {
  if (result.error) throw toDbAppError(result.error);
  return result.data as T;
};

/** All reads use the user's client: RLS limits every table to the user's own rows. */
export const analyticsRepository = {
  async loadRecords(db: DbClient): Promise<Records> {
    const [notebooks, sources, materials, conversations, flashcards, quizzes, attempts, answers] =
      await Promise.all([
        db.from('notebooks').select('id, title, created_at'),
        db
          .from('sources')
          .select('id, notebook_id, title, type, created_at')
          .order('created_at', { ascending: false })
          .limit(LIMITS.recent),
        db
          .from('study_materials')
          .select('id, notebook_id, title, type, created_at')
          .order('created_at', { ascending: false })
          .limit(LIMITS.recent),
        db
          .from('conversations')
          .select('id, notebook_id, title, mode, created_at, updated_at')
          .order('updated_at', { ascending: false })
          .limit(LIMITS.recent),
        db
          .from('flashcards')
          .select('id, notebook_id, difficulty, review_count, last_reviewed_at, created_at')
          .order('created_at', { ascending: false })
          .limit(LIMITS.flashcards),
        db.from('quizzes').select('id, notebook_id, title'),
        db
          .from('quiz_attempts')
          .select('id, quiz_id, score, total_questions, percentage, submitted_at')
          .eq('status', 'submitted')
          .order('submitted_at', { ascending: false })
          .limit(LIMITS.attempts),
        db
          .from('quiz_answers')
          .select('is_correct, quiz_questions(topic, quiz_id)')
          .limit(LIMITS.answers),
      ]);

    const answerRows = unwrap(answers) as unknown as {
      is_correct: boolean;
      quiz_questions: { topic: string | null; quiz_id: string } | null;
    }[];

    return {
      notebooks: unwrap(notebooks).map((row) => ({
        id: row.id,
        title: row.title,
        createdAt: row.created_at,
      })),
      sources: unwrap(sources).map((row) => ({
        id: row.id,
        notebookId: row.notebook_id,
        title: row.title,
        type: row.type,
        createdAt: row.created_at,
      })),
      materials: unwrap(materials).map((row) => ({
        id: row.id,
        notebookId: row.notebook_id,
        title: row.title,
        type: row.type,
        createdAt: row.created_at,
      })),
      conversations: unwrap(conversations).map((row) => ({
        id: row.id,
        notebookId: row.notebook_id,
        title: row.title,
        mode: row.mode === 'teacher' ? ('teacher' as const) : ('chat' as const),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
      flashcards: unwrap(flashcards).map((row) => ({
        id: row.id,
        notebookId: row.notebook_id,
        difficulty: row.difficulty,
        reviewCount: row.review_count,
        lastReviewedAt: row.last_reviewed_at,
        createdAt: row.created_at,
      })),
      quizzes: unwrap(quizzes).map((row) => ({
        id: row.id,
        notebookId: row.notebook_id,
        title: row.title,
      })),
      attempts: unwrap(attempts).map((row) => ({
        id: row.id,
        quizId: row.quiz_id,
        score: row.score ?? 0,
        totalQuestions: row.total_questions,
        percentage: row.percentage ?? 0,
        submittedAt: row.submitted_at ?? '',
      })),
      answers: answerRows
        .filter((row) => row.quiz_questions)
        .map((row) => ({
          quizId: row.quiz_questions!.quiz_id,
          topic: row.quiz_questions!.topic,
          isCorrect: row.is_correct,
        })),
    };
  },
};
