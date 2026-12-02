import { Router } from 'express';
import {
  createNotebook,
  deleteNotebook,
  getNotebook,
  listNotebooks,
  updateNotebook,
} from '../controllers/notebooks.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';

/** Montado em /notebooks. Todas as rotas exigem usuário autenticado. */
export const notebooksRoutes = Router();

notebooksRoutes.use(requireAuth);
notebooksRoutes.get('/', listNotebooks);
notebooksRoutes.post('/', createNotebook);
notebooksRoutes.get('/:id', getNotebook);
notebooksRoutes.patch('/:id', updateNotebook);
notebooksRoutes.delete('/:id', deleteNotebook);
