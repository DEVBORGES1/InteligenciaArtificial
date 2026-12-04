import { Router } from 'express';
import { healthRoutes } from './health.routes.js';
import { conversationsRoutes } from './conversations.routes.js';
import { coversRoutes } from './covers.routes.js';
import { notebooksRoutes } from './notebooks.routes.js';
import { dashboardRoutes } from './dashboard.routes.js';
import { flashcardsRoutes, materialsRoutes } from './study.routes.js';
import { attemptsRoutes, quizzesRoutes } from './quizzes.routes.js';
import { sourcesRoutes } from './sources.routes.js';

/** Root router mounted at /api/v1. Feature routers are added per sprint. */
export const apiRouter = Router();

apiRouter.use(healthRoutes);
apiRouter.use('/notebooks', notebooksRoutes);
apiRouter.use('/sources', sourcesRoutes);
apiRouter.use('/covers', coversRoutes);
apiRouter.use('/conversations', conversationsRoutes);
apiRouter.use('/materials', materialsRoutes);
apiRouter.use('/flashcards', flashcardsRoutes);
apiRouter.use('/quizzes', quizzesRoutes);
apiRouter.use('/attempts', attemptsRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
