import type { RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { analyticsRepository } from '../repositories/analytics.repository.js';
import { quizzesRepository } from '../repositories/quizzes.repository.js';
import { buildDashboard } from '../services/analytics/dashboard.js';

/** Aggregated study data of the signed-in user (dashboard, performance, history). */
export const getDashboard: RequestHandler = async (req, res) => {
  const { db } = getAuth(req);
  const [records, quizzes] = await Promise.all([
    analyticsRepository.loadRecords(db),
    quizzesRepository.list(db),
  ]);
  res.json({ data: { ...buildDashboard(records), quizzes } });
};
