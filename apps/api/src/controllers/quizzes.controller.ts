import type { Request, RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { quizzesService, type QuizContext } from '../services/quizzes/quizzes.service.js';
import { notebookParamsSchema } from '../validators/notebook.validators.js';
import { generateQuizSchema, submitAttemptSchema } from '../validators/quiz.validators.js';
import { idParamsSchema } from '../validators/study.validators.js';

function context(req: Request): QuizContext {
  const { db, user } = getAuth(req);
  return { db, userId: user.id };
}

export const listQuizzes: RequestHandler = async (req, res) => {
  res.json({ data: await quizzesService.list(context(req)) });
};

export const generateQuiz: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = generateQuizSchema.parse(req.body ?? {});
  res.status(201).json({ data: await quizzesService.generate(context(req), id, input) });
};

export const getQuiz: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  res.json({ data: await quizzesService.get(context(req), id) });
};

export const deleteQuiz: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  await quizzesService.remove(context(req), id);
  res.status(204).end();
};

export const submitAttempt: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { answers } = submitAttemptSchema.parse(req.body ?? {});
  res.status(201).json({ data: await quizzesService.submit(context(req), id, answers) });
};

export const listAttempts: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  res.json({ data: await quizzesService.listAttempts(context(req), id) });
};

export const getAttempt: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  res.json({ data: await quizzesService.getAttempt(context(req), id) });
};
