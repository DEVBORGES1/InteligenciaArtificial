import type { RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { notebooksRepository } from '../repositories/notebooks.repository.js';
import { sourcesRepository } from '../repositories/sources.repository.js';
import { coverService } from '../services/notebooks/cover.service.js';
import { sourceStorage } from '../services/sources/storage.js';
import { AppError } from '../utils/app-error.js';
import {
  createNotebookSchema,
  notebookParamsSchema,
  updateNotebookSchema,
} from '../validators/notebook.validators.js';

const NOT_FOUND = 'Caderno não encontrado.';

export const listNotebooks: RequestHandler = async (req, res) => {
  const { db } = getAuth(req);
  res.json({ data: await notebooksRepository.list(db) });
};

export const getNotebook: RequestHandler = async (req, res) => {
  const { db } = getAuth(req);
  const { id } = notebookParamsSchema.parse(req.params);
  const notebook = await notebooksRepository.findById(db, id);
  if (!notebook) throw AppError.notFound(NOT_FOUND);
  res.json({ data: notebook });
};

export const createNotebook: RequestHandler = async (req, res) => {
  const { db, user } = getAuth(req);
  const input = createNotebookSchema.parse(req.body ?? {});
  const notebook = await notebooksRepository.create(db, user.id, input);
  res.status(201).json({ data: notebook });
};

export const updateNotebook: RequestHandler = async (req, res) => {
  const { db } = getAuth(req);
  const { id } = notebookParamsSchema.parse(req.params);
  const input = updateNotebookSchema.parse(req.body ?? {});
  const notebook = await notebooksRepository.update(db, id, input);
  if (!notebook) throw AppError.notFound(NOT_FOUND);
  res.json({ data: notebook });
};

export const deleteNotebook: RequestHandler = async (req, res) => {
  const { db, user } = getAuth(req);
  const { id } = notebookParamsSchema.parse(req.params);
  // Paths first: after the delete cascade, the rows that point to the files are gone.
  const storagePaths = await sourcesRepository.storagePathsOfNotebook(db, id);
  const removed = await notebooksRepository.remove(db, id);
  if (!removed) throw AppError.notFound(NOT_FOUND);
  await sourceStorage.removeQuietly(db, storagePaths);
  await coverService.removeAllFiles({ db, userId: user.id }, id);
  res.status(204).end();
};
