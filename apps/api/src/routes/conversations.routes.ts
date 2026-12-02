import { Router } from 'express';
import {
  askTutor,
  deleteConversation,
  listMessages,
  renameConversation,
} from '../controllers/tutor.controller.js';
import { requireAuth } from '../middlewares/require-auth.js';
import { tutorLimiter } from '../middlewares/ai-limits.js';

/** Montado em /conversations. Todas as rotas exigem usuário autenticado. */
export const conversationsRoutes = Router();

conversationsRoutes.use(requireAuth);
conversationsRoutes.get('/:id/messages', listMessages);
conversationsRoutes.post('/:id/messages', tutorLimiter, askTutor);
conversationsRoutes.patch('/:id', renameConversation);
conversationsRoutes.delete('/:id', deleteConversation);
