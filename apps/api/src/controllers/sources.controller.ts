import type { Request, RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { sourcesService, type SourceContext } from '../services/sources/sources.service.js';
import { AppError } from '../utils/app-error.js';
import { notebookParamsSchema } from '../validators/notebook.validators.js';
import {
  addUrlSourceSchema,
  completeUploadSchema,
  createUploadSchema,
  renameSourceSchema,
  sourceParamsSchema,
  uploadParamsSchema,
} from '../validators/source.validators.js';

function context(req: Request): SourceContext {
  const { db, user, token } = getAuth(req);
  return { db, userId: user.id, accessToken: token };
}

export const listNotebookSources: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  res.json({ data: await sourcesService.list(context(req), id) });
};

export const listAllSources: RequestHandler = async (req, res) => {
  res.json({ data: await sourcesService.listAll(context(req)) });
};

export const uploadSource: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  if (!req.file) throw AppError.badRequest('Envie um arquivo no campo "file".');
  const source = await sourcesService.addFile(context(req), id, req.file);
  res.status(201).json({ data: source });
};

export const createUpload: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = createUploadSchema.parse(req.body ?? {});
  res.status(201).json({ data: await sourcesService.createUpload(context(req), id, input) });
};

export const completeUpload: RequestHandler = async (req, res) => {
  const { id, sourceId } = uploadParamsSchema.parse(req.params);
  const input = completeUploadSchema.parse(req.body ?? {});
  const source = await sourcesService.completeUpload(context(req), id, sourceId, input);
  res.status(201).json({ data: source });
};

export const addUrlSource: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = addUrlSourceSchema.parse(req.body ?? {});
  const source = await sourcesService.addUrl(context(req), id, input);
  res.status(201).json({ data: source });
};

export const getSource: RequestHandler = async (req, res) => {
  const { id } = sourceParamsSchema.parse(req.params);
  res.json({ data: await sourcesService.get(context(req), id) });
};

export const renameSource: RequestHandler = async (req, res) => {
  const { id } = sourceParamsSchema.parse(req.params);
  const { title } = renameSourceSchema.parse(req.body ?? {});
  res.json({ data: await sourcesService.rename(context(req), id, title) });
};

export const deleteSource: RequestHandler = async (req, res) => {
  const { id } = sourceParamsSchema.parse(req.params);
  await sourcesService.remove(context(req), id);
  res.status(204).end();
};

export const reprocessSource: RequestHandler = async (req, res) => {
  const { id } = sourceParamsSchema.parse(req.params);
  res.status(202).json({ data: await sourcesService.reprocess(context(req), id) });
};
