import { Router } from 'express';
import {
  deleteFlashcard,
  deleteMaterial,
  getMaterial,
  listAllMaterials,
  reviewFlashcard,
  updateFlashcard,
} from '../controllers/study.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';

/** Montado em /materials e /flashcards (itens individuais). */
export const materialsRoutes = Router();
materialsRoutes.use(requireAuth);
materialsRoutes.get('/', listAllMaterials);
materialsRoutes.get('/:id', getMaterial);
materialsRoutes.delete('/:id', deleteMaterial);

export const flashcardsRoutes = Router();
flashcardsRoutes.use(requireAuth);
flashcardsRoutes.patch('/:id', updateFlashcard);
flashcardsRoutes.post('/:id/review', reviewFlashcard);
flashcardsRoutes.delete('/:id', deleteFlashcard);
