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
  completeUpload,
  createUpload,
  listNotebookSources,
  uploadSource,
} from '../controllers/sources.controller.js';
import {
  completeCoverUpload,
  createCoverUpload,
  removeCover,
  setCoverPosition,
  setPresetCover,
} from '../controllers/covers.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';
import { generationLimiter, searchLimiter } from '../middlewares/ai-limits.js';
import {
  coverChangeLimiter,
  singleFileUpload,
  sourceCreationLimiter,
} from '../middlewares/upload.js';
import { searchNotebook } from '../controllers/search.controller.js';
import {
  generateFlashcards,
  generateMaterial,
  listFlashcards,
  listMaterials,
} from '../controllers/study.controller.js';
import { generateQuiz } from '../controllers/quizzes.controller.js';
import { createConversation, listConversations } from '../controllers/tutor.controller.js';

/** Montado em /notebooks. Todas as rotas exigem usuário autenticado. */
export const notebooksRoutes = Router();

notebooksRoutes.use(requireAuth);
notebooksRoutes.get('/', listNotebooks);
notebooksRoutes.post('/', createNotebook);
notebooksRoutes.get('/:id', getNotebook);
notebooksRoutes.patch('/:id', updateNotebook);
notebooksRoutes.delete('/:id', deleteNotebook);

// Capa: envio direto ao Storage (como as fontes), capa predefinida, posição e remoção.
notebooksRoutes.post('/:id/cover/uploads', coverChangeLimiter, createCoverUpload);
notebooksRoutes.post(
  '/:id/cover/uploads/:uploadId/complete',
  coverChangeLimiter,
  completeCoverUpload,
);
notebooksRoutes.put('/:id/cover', setPresetCover);
notebooksRoutes.patch('/:id/cover', setCoverPosition);
notebooksRoutes.delete('/:id/cover', removeCover);

// Auth runs before multer, so anonymous uploads are never buffered.
notebooksRoutes.get('/:id/sources', listNotebookSources);
notebooksRoutes.post('/:id/sources', sourceCreationLimiter, singleFileUpload, uploadSource);
notebooksRoutes.post('/:id/sources/url', sourceCreationLimiter, addUrlSource);
// Direct upload to Storage (bodies above ~4.5 MB never reach a Vercel Function).
notebooksRoutes.post('/:id/sources/uploads', sourceCreationLimiter, createUpload);
notebooksRoutes.post(
  '/:id/sources/uploads/:sourceId/complete',
  sourceCreationLimiter,
  completeUpload,
);
notebooksRoutes.post('/:id/search', searchLimiter, searchNotebook);
notebooksRoutes.get('/:id/conversations', listConversations);
notebooksRoutes.post('/:id/conversations', createConversation);
notebooksRoutes.get('/:id/materials', listMaterials);
notebooksRoutes.post('/:id/materials', generationLimiter, generateMaterial);
notebooksRoutes.get('/:id/flashcards', listFlashcards);
notebooksRoutes.post('/:id/flashcards/generate', generationLimiter, generateFlashcards);
notebooksRoutes.post('/:id/quizzes', generationLimiter, generateQuiz);
