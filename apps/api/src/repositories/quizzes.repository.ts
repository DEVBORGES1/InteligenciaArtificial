import { getServiceClient, type DbClient } from '../config/supabase.js';
import type { Json } from '../types/database.js';
import { toDbAppError } from '../utils/db-error.js';
import type { QuizDifficulty } from '../prompts/quiz.js';

export interface QuizReference {
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
}

export interface QuizSummaryDto {
  id: string;
  notebookId: string;
  notebookTitle: string;
  title: string;
  difficulty: QuizDifficulty;
  questionCount: number;
  createdAt: string;
  attemptCount: number;
  /** Best percentage (0–100) among submitted attempts, or null. */
  bestScore: number | null;
}

/** A question as the student sees it: never includes the answer key. */
export interface QuestionDto {
  id: string;
  position: number;
  statement: string;
  options: string[];
  topic: string | null;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  references: QuizReference[];
}

export interface AttemptDto {
  id: string;
  quizId: string;
  score: number;
  totalQuestions: number;
  /** 0–100. */
  percentage: number;
  submittedAt: string;
}

export interface AnswerKey {
  id: string;
  correctOption: number;
  explanation: string | null;
}

export interface NewQuestion {
  user_id: string;
  quiz_id: string;
  position: number;
  statement: string;
  options: string[];
  correct_option: number;
  explanation: string | null;
  topic: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  source_references: QuizReference[];
}

const QUIZ_COLUMNS =
  'id, notebook_id, title, difficulty, question_count, created_at, notebooks(title), quiz_attempts(status, percentage)';
// Explicit list: correct_option and explanation are not readable by the user's role.
const QUESTION_COLUMNS = 'id, position, statement, options, topic, difficulty, source_references';
const ATTEMPT_COLUMNS = 'id, quiz_id, score, total_questions, percentage, submitted_at';

interface QuizRecord {
  id: string;
  notebook_id: string;
  title: string;
  difficulty: string;
  question_count: number;
  created_at: string;
  notebooks: { title: string } | null;
  quiz_attempts: { status: string; percentage: number | null }[];
}

const toSummary = (row: QuizRecord): QuizSummaryDto => {
  const scores = row.quiz_attempts
    .filter((attempt) => attempt.status === 'submitted' && attempt.percentage !== null)
    .map((attempt) => attempt.percentage as number);
  return {
    id: row.id,
    notebookId: row.notebook_id,
    notebookTitle: row.notebooks?.title ?? '',
    title: row.title,
    difficulty: row.difficulty as QuizDifficulty,
    questionCount: row.question_count,
    createdAt: row.created_at,
    attemptCount: scores.length,
    bestScore: scores.length > 0 ? Math.max(...scores) : null,
  };
};

interface QuestionRecord {
  id: string;
  position: number;
  statement: string;
  options: Json;
  topic: string | null;
  difficulty: string | null;
  source_references: Json;
}

const toQuestion = (row: QuestionRecord): QuestionDto => ({
  id: row.id,
  position: row.position,
  statement: row.statement,
  options: row.options as string[],
  topic: row.topic,
  difficulty: row.difficulty as QuestionDto['difficulty'],
  references: row.source_references as unknown as QuizReference[],
});

interface AttemptRecord {
  id: string;
  quiz_id: string;
  score: number | null;
  total_questions: number;
  percentage: number | null;
  submitted_at: string | null;
}

const toAttempt = (row: AttemptRecord): AttemptDto => ({
  id: row.id,
  quizId: row.quiz_id,
  score: row.score ?? 0,
  totalQuestions: row.total_questions,
  percentage: row.percentage ?? 0,
  submittedAt: row.submitted_at ?? '',
});

// Leituras e criação do simulado: cliente do usuário (RLS). Gabarito e tentativas:
// cliente privilegiado, SEMPRE filtrando por user_id (ver getServiceClient).
export const quizzesRepository = {
  async list(db: DbClient): Promise<QuizSummaryDto[]> {
    const { data, error } = await db
      .from('quizzes')
      .select(QUIZ_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw toDbAppError(error);
    return (data as unknown as QuizRecord[]).map(toSummary);
  },

  async findById(db: DbClient, id: string): Promise<QuizSummaryDto | null> {
    const { data, error } = await db
      .from('quizzes')
      .select(QUIZ_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toSummary(data as unknown as QuizRecord) : null;
  },

  async create(
    db: DbClient,
    row: {
      user_id: string;
      notebook_id: string;
      title: string;
      difficulty: QuizDifficulty;
      question_count: number;
    },
  ): Promise<string> {
    const { data, error } = await db.from('quizzes').insert(row).select('id').single();
    if (error) throw toDbAppError(error);
    return data.id;
  },

  async createQuestions(db: DbClient, rows: NewQuestion[]): Promise<void> {
    const { error } = await db.from('quiz_questions').insert(
      rows.map((row) => ({
        ...row,
        options: row.options as unknown as NonNullable<Json>,
        source_references: row.source_references as unknown as NonNullable<Json>,
      })),
    );
    if (error) throw toDbAppError(error);
  },

  async remove(db: DbClient, id: string): Promise<boolean> {
    const { data, error } = await db.from('quizzes').delete().eq('id', id).select('id');
    if (error) throw toDbAppError(error);
    return data.length > 0;
  },

  async listQuestions(db: DbClient, quizId: string): Promise<QuestionDto[]> {
    const { data, error } = await db
      .from('quiz_questions')
      .select(QUESTION_COLUMNS)
      .eq('quiz_id', quizId)
      .order('position', { ascending: true });
    if (error) throw toDbAppError(error);
    return (data as unknown as QuestionRecord[]).map(toQuestion);
  },

  async listAttempts(db: DbClient, quizId: string): Promise<AttemptDto[]> {
    const { data, error } = await db
      .from('quiz_attempts')
      .select(ATTEMPT_COLUMNS)
      .eq('quiz_id', quizId)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .limit(100);
    if (error) throw toDbAppError(error);
    return (data as unknown as AttemptRecord[]).map(toAttempt);
  },

  async findAttempt(db: DbClient, id: string): Promise<AttemptDto | null> {
    const { data, error } = await db
      .from('quiz_attempts')
      .select(ATTEMPT_COLUMNS)
      .eq('id', id)
      .eq('status', 'submitted')
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toAttempt(data as unknown as AttemptRecord) : null;
  },

  /** Answers of an attempt (the user may read their own rows). */
  async listAnswers(db: DbClient, attemptId: string) {
    const { data, error } = await db
      .from('quiz_answers')
      .select('question_id, selected_option, is_correct')
      .eq('attempt_id', attemptId);
    if (error) throw toDbAppError(error);
    return data.map((row) => ({
      questionId: row.question_id,
      selectedOption: row.selected_option,
      isCorrect: row.is_correct,
    }));
  },

  /** Answer key of a quiz. Privileged read, restricted to the user's own quiz. */
  async loadAnswerKey(userId: string, quizId: string): Promise<AnswerKey[]> {
    const { data, error } = await getServiceClient()
      .from('quiz_questions')
      .select('id, correct_option, explanation')
      .eq('user_id', userId)
      .eq('quiz_id', quizId)
      .order('position', { ascending: true });
    if (error) throw toDbAppError(error);
    return data.map((row) => ({
      id: row.id,
      correctOption: row.correct_option,
      explanation: row.explanation,
    }));
  },

  /** Stores a graded attempt (privileged write; users cannot write attempts). */
  async saveAttempt(
    userId: string,
    quizId: string,
    grade: {
      score: number;
      total: number;
      percentage: number;
      answers: { questionId: string; selectedOption: number | null; isCorrect: boolean }[];
    },
  ): Promise<AttemptDto> {
    const service = getServiceClient();
    const { data, error } = await service
      .from('quiz_attempts')
      .insert({
        user_id: userId,
        quiz_id: quizId,
        status: 'submitted',
        score: grade.score,
        total_questions: grade.total,
        percentage: grade.percentage,
        submitted_at: new Date().toISOString(),
      })
      .select(ATTEMPT_COLUMNS)
      .single();
    if (error) throw toDbAppError(error);

    const insert = await service.from('quiz_answers').insert(
      grade.answers.map((answer) => ({
        user_id: userId,
        attempt_id: data.id,
        question_id: answer.questionId,
        selected_option: answer.selectedOption,
        is_correct: answer.isCorrect,
      })),
    );
    if (insert.error) {
      // No half-saved attempt: remove it (answers cascade).
      await service.from('quiz_attempts').delete().eq('id', data.id).eq('user_id', userId);
      throw toDbAppError(insert.error);
    }
    return toAttempt(data as unknown as AttemptRecord);
  },
};
