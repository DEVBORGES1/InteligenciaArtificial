import type { RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { retrieveChunks } from '../services/rag/retrieval.service.js';
import { notebookParamsSchema } from '../validators/notebook.validators.js';
import { searchSchema } from '../validators/search.validators.js';

export const searchNotebook: RequestHandler = async (req, res) => {
  const { db } = getAuth(req);
  const { id } = notebookParamsSchema.parse(req.params);
  const { query, sourceIds, limit } = searchSchema.parse(req.body ?? {});
  const results = await retrieveChunks(db, id, query, { sourceIds, limit });
  res.json({ data: { query, results } });
};
