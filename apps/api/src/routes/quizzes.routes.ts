import { Router } from 'express';
import {
  deleteQuiz,
  getAttempt,
  getQuiz,
  listAttempts,
  listQuizzes,
  submitAttempt,
} from '../controllers/quizzes.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';

/** Montado em /quizzes. Todas as rotas exigem usuário autenticado. */
export const quizzesRoutes = Router();
quizzesRoutes.use(requireAuth);
quizzesRoutes.get('/', listQuizzes);
quizzesRoutes.get('/:id', getQuiz);
quizzesRoutes.delete('/:id', deleteQuiz);
quizzesRoutes.get('/:id/attempts', listAttempts);
quizzesRoutes.post('/:id/attempts', submitAttempt);

/** Montado em /attempts. */
export const attemptsRoutes = Router();
attemptsRoutes.use(requireAuth);
attemptsRoutes.get('/:id', getAttempt);
