import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { logger } from '../../config/logger.js';
import type { DbClient } from '../../config/supabase.js';
import { QUIZ_SCHEMA, QUIZ_SYSTEM, quizUserTurn, type QuizDifficulty } from '../../prompts/quiz.js';
import { chunkLabel } from '../../prompts/tutor.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import {
  quizzesRepository,
  type AttemptDto,
  type NewQuestion,
  type QuestionDto,
  type QuizReference,
  type QuizSummaryDto,
} from '../../repositories/quizzes.repository.js';
import { AppError } from '../../utils/app-error.js';
import { generateJson } from '../ai/gemini-chat.js';
import { loadCoverage } from '../rag/coverage.service.js';
import { retrieveChunks } from '../rag/retrieval.service.js';
import { gradeAttempt } from './grading.js';

export interface QuizContext {
  db: DbClient;
  userId: string;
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
  references: QuizReference[];
}

export interface AttemptResult extends AttemptDto {
  answers: AnswerDetail[];
}

const questionSchema = z.object({
  statement: z.string().trim().min(5).max(2000),
  options: z.array(z.string().trim().min(1).max(1000)).length(4),
  correctOption: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(3000).nullish(),
  topic: z.string().trim().max(200).nullish(),
  difficulty: z.enum(['easy', 'medium', 'hard']).catch('medium'),
  citations: z.array(z.string()).max(20).default([]),
});

// Questions are validated one by one: a malformed item is dropped, not the whole quiz.
const quizAnswerSchema = z.object({
  title: z.string().trim().min(1).max(300).catch('Simulado'),
  questions: z.array(z.unknown()).max(60),
});

/** Fisher–Yates with a CSPRNG, so the correct option is not biased to one position. */
function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

const invalidAnswer = () =>
  new AppError(503, 'SERVICE_UNAVAILABLE', 'A IA não conseguiu gerar o simulado. Tente novamente.');

async function requireQuiz(db: DbClient, id: string): Promise<QuizSummaryDto> {
  const quiz = await quizzesRepository.findById(db, id);
  if (!quiz) throw AppError.notFound('Simulado não encontrado.');
  return quiz;
}

export const quizzesService = {
  list: (ctx: QuizContext) => quizzesRepository.list(ctx.db),

  async get(
    ctx: QuizContext,
    id: string,
  ): Promise<{ quiz: QuizSummaryDto; questions: QuestionDto[] }> {
    const quiz = await requireQuiz(ctx.db, id);
    return { quiz, questions: await quizzesRepository.listQuestions(ctx.db, id) };
  },

  async remove(ctx: QuizContext, id: string) {
    if (!(await quizzesRepository.remove(ctx.db, id))) {
      throw AppError.notFound('Simulado não encontrado.');
    }
  },

  /** Generates a quiz from the notebook's sources; ungrounded or malformed questions are dropped. */
  async generate(
    ctx: QuizContext,
    notebookId: string,
    input: {
      count: number;
      difficulty: QuizDifficulty;
      topic?: string | undefined;
      sourceIds?: string[] | undefined;
    },
  ): Promise<QuizSummaryDto> {
    const notebook = await notebooksRepository.findById(ctx.db, notebookId);
    if (!notebook) throw AppError.notFound('Caderno não encontrado.');

    const chunks = input.topic
      ? await retrieveChunks(ctx.db, notebookId, input.topic, {
          sourceIds: input.sourceIds,
          limit: 20,
          minSimilarity: 0.5,
        })
      : await loadCoverage(ctx.db, notebookId, { sourceIds: input.sourceIds });
    if (chunks.length === 0) {
      throw AppError.badRequest(
        'Não encontrei nos materiais deste caderno conteúdo sobre esse tópico.',
      );
    }

    const result = await generateJson({
      system: QUIZ_SYSTEM,
      turns: [
        { role: 'user', text: quizUserTurn(chunks, input.count, input.difficulty, input.topic) },
      ],
      schema: QUIZ_SCHEMA,
      maxOutputTokens: 8192,
    });

    let parsed: z.infer<typeof quizAnswerSchema>;
    try {
      parsed = quizAnswerSchema.parse(JSON.parse(result.json));
    } catch {
      logger.warn('Quiz generation failed validation');
      throw invalidAnswer();
    }

    const byLabel = new Map(chunks.map((chunk, index) => [chunkLabel(index), chunk]));
    const seen = new Set<string>();
    const drafts: Omit<NewQuestion, 'user_id' | 'quiz_id' | 'position'>[] = [];
    for (const raw of parsed.questions) {
      const checked = questionSchema.safeParse(raw);
      if (!checked.success) continue;
      const question = checked.data;
      const key = question.statement.toLowerCase();
      const distinct = new Set(question.options.map((option) => option.toLowerCase()));
      if (seen.has(key) || distinct.size !== 4) continue;

      const references: QuizReference[] = [];
      for (const label of question.citations) {
        const chunk = byLabel.get(label.replace(/[[\]\s]/g, ''));
        if (!chunk) continue;
        const duplicate = references.some(
          (ref) =>
            ref.sourceId === chunk.sourceId &&
            ref.pageNumber === chunk.pageNumber &&
            ref.slideNumber === chunk.slideNumber,
        );
        if (duplicate) continue;
        references.push({
          sourceId: chunk.sourceId,
          sourceTitle: chunk.sourceTitle,
          pageNumber: chunk.pageNumber,
          slideNumber: chunk.slideNumber,
        });
      }
      if (references.length === 0) continue;

      const correctText = question.options[question.correctOption]!;
      const options = shuffled(question.options);
      seen.add(key);
      drafts.push({
        statement: question.statement,
        options,
        correct_option: options.indexOf(correctText),
        explanation: question.explanation ?? null,
        topic: question.topic ?? null,
        difficulty: question.difficulty,
        source_references: references.slice(0, 3),
      });
      if (drafts.length >= input.count) break;
    }
    if (drafts.length === 0) throw invalidAnswer();

    const title = `${parsed.title}`.slice(0, 300);
    const quizId = await quizzesRepository.create(ctx.db, {
      user_id: ctx.userId,
      notebook_id: notebookId,
      title,
      difficulty: input.difficulty,
      question_count: drafts.length,
    });
    try {
      await quizzesRepository.createQuestions(
        ctx.db,
        drafts.map((draft, index) => ({
          ...draft,
          user_id: ctx.userId,
          quiz_id: quizId,
          position: index + 1,
        })),
      );
    } catch (error) {
      await quizzesRepository.remove(ctx.db, quizId).catch(() => undefined);
      throw error;
    }
    return requireQuiz(ctx.db, quizId);
  },

  /** Grades on the server against the stored key and returns the full result. */
  async submit(
    ctx: QuizContext,
    quizId: string,
    answers: { questionId: string; selectedOption: number | null }[],
  ): Promise<AttemptResult> {
    await requireQuiz(ctx.db, quizId);
    const key = await quizzesRepository.loadAnswerKey(ctx.userId, quizId);
    if (key.length === 0) throw AppError.notFound('Simulado não encontrado.');

    const grade = gradeAttempt(
      key.map((entry) => ({ id: entry.id, correctOption: entry.correctOption })),
      answers,
    );
    const attempt = await quizzesRepository.saveAttempt(ctx.userId, quizId, grade);
    return buildResult(ctx, attempt, key, grade.answers);
  },

  async listAttempts(ctx: QuizContext, quizId: string) {
    await requireQuiz(ctx.db, quizId);
    return quizzesRepository.listAttempts(ctx.db, quizId);
  },

  /** Result of a past attempt, with the answer key (only after submission). */
  async getAttempt(ctx: QuizContext, attemptId: string): Promise<AttemptResult> {
    const attempt = await quizzesRepository.findAttempt(ctx.db, attemptId);
    if (!attempt) throw AppError.notFound('Tentativa não encontrada.');
    const [key, answers] = await Promise.all([
      quizzesRepository.loadAnswerKey(ctx.userId, attempt.quizId),
      quizzesRepository.listAnswers(ctx.db, attemptId),
    ]);
    return buildResult(ctx, attempt, key, answers);
  },
};

async function buildResult(
  ctx: QuizContext,
  attempt: AttemptDto,
  key: { id: string; correctOption: number; explanation: string | null }[],
  answers: { questionId: string; selectedOption: number | null; isCorrect: boolean }[],
): Promise<AttemptResult> {
  const questions = await quizzesRepository.listQuestions(ctx.db, attempt.quizId);
  const keyById = new Map(key.map((entry) => [entry.id, entry]));
  const answerById = new Map(answers.map((answer) => [answer.questionId, answer]));
  return {
    ...attempt,
    answers: questions.map((question): AnswerDetail => {
      const entry = keyById.get(question.id);
      const answer = answerById.get(question.id);
      return {
        questionId: question.id,
        position: question.position,
        statement: question.statement,
        options: question.options,
        selectedOption: answer?.selectedOption ?? null,
        correctOption: entry?.correctOption ?? -1,
        isCorrect: answer?.isCorrect ?? false,
        explanation: entry?.explanation ?? null,
        topic: question.topic,
        references: question.references,
      };
    }),
  };
}
