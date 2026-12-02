import type { Request, RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { tutorService, type TutorContext } from '../services/tutor/tutor.service.js';
import { notebookParamsSchema } from '../validators/notebook.validators.js';
import {
  askSchema,
  conversationParamsSchema,
  createConversationSchema,
  renameConversationSchema,
} from '../validators/tutor.validators.js';

function context(req: Request): TutorContext {
  const { db, user } = getAuth(req);
  return { db, userId: user.id };
}

export const listConversations: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  res.json({ data: await tutorService.list(context(req), id) });
};

export const createConversation: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = createConversationSchema.parse(req.body ?? {});
  res.status(201).json({ data: await tutorService.create(context(req), id, input) });
};

export const listMessages: RequestHandler = async (req, res) => {
  const { id } = conversationParamsSchema.parse(req.params);
  res.json({ data: await tutorService.messages(context(req), id) });
};

export const askTutor: RequestHandler = async (req, res) => {
  const { id } = conversationParamsSchema.parse(req.params);
  const input = askSchema.parse(req.body ?? {});
  res.status(201).json({ data: await tutorService.ask(context(req), id, input) });
};

export const renameConversation: RequestHandler = async (req, res) => {
  const { id } = conversationParamsSchema.parse(req.params);
  const { title } = renameConversationSchema.parse(req.body ?? {});
  res.json({ data: await tutorService.rename(context(req), id, title) });
};

export const deleteConversation: RequestHandler = async (req, res) => {
  const { id } = conversationParamsSchema.parse(req.params);
  await tutorService.remove(context(req), id);
  res.status(204).end();
};
