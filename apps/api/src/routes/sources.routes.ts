import { Router } from 'express';
import {
  deleteSource,
  getSource,
  listAllSources,
  renameSource,
  reprocessSource,
} from '../controllers/sources.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';

/** Montado em /sources. Todas as rotas exigem usuário autenticado. */
export const sourcesRoutes = Router();

sourcesRoutes.use(requireAuth);
sourcesRoutes.get('/', listAllSources);
sourcesRoutes.get('/:id', getSource);
sourcesRoutes.patch('/:id', renameSource);
sourcesRoutes.delete('/:id', deleteSource);
sourcesRoutes.post('/:id/reprocess', reprocessSource);
