import { Router } from 'express';
import {
  createNotebook,
  deleteNotebook,
  getNotebook,
  listNotebooks,
  updateNotebook,
} from '../controllers/notebooks.controller.js';
import {
  addUrlSource,
  listNotebookSources,
  uploadSource,
} from '../controllers/sources.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';
import { singleFileUpload, sourceCreationLimiter } from '../middlewares/upload.js';

/** Montado em /notebooks. Todas as rotas exigem usuário autenticado. */
export const notebooksRoutes = Router();

notebooksRoutes.use(requireAuth);
notebooksRoutes.get('/', listNotebooks);
notebooksRoutes.post('/', createNotebook);
notebooksRoutes.get('/:id', getNotebook);
notebooksRoutes.patch('/:id', updateNotebook);
notebooksRoutes.delete('/:id', deleteNotebook);

// Auth runs before multer, so anonymous uploads are never buffered.
notebooksRoutes.get('/:id/sources', listNotebookSources);
notebooksRoutes.post('/:id/sources', sourceCreationLimiter, singleFileUpload, uploadSource);
notebooksRoutes.post('/:id/sources/url', sourceCreationLimiter, addUrlSource);
