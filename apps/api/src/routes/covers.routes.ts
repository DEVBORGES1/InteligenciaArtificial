import { Router } from 'express';
import { importCover } from '../controllers/covers.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';
import { coverChangeLimiter } from '../middlewares/upload.js';

/** Montado em /covers. Ações de capa que não dependem de um caderno. */
export const coversRoutes = Router();

coversRoutes.use(requireAuth);
// Baixa a imagem de uma URL pública e a devolve ao navegador, que segue o fluxo de envio.
coversRoutes.post('/import', coverChangeLimiter, importCover);
