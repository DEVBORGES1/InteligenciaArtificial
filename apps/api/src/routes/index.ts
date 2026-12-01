import { Router } from 'express';
import { healthRoutes } from './health.routes.js';

/** Root router mounted at /api/v1. Feature routers are added per sprint. */
export const apiRouter = Router();

apiRouter.use(healthRoutes);
