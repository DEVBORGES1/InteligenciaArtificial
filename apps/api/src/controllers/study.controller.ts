import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { getAuth } from '../middlewares/require-auth.js';
import { studyService, type StudyContext } from '../services/study/study.service.js';
import { notebookParamsSchema } from '../validators/notebook.validators.js';
import {
  generateFlashcardsSchema,
  generateMaterialSchema,
  idParamsSchema,
  updateFlashcardSchema,
} from '../validators/study.validators.js';

function context(req: Request): StudyContext {
  const { db, user } = getAuth(req);
  return { db, userId: user.id };
}

const reviewSchema = z.strictObject({ rating: z.enum(['easy', 'medium', 'hard']).optional() });

export const listMaterials: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  res.json({ data: await studyService.listMaterials(context(req), id) });
};

export const listAllMaterials: RequestHandler = async (req, res) => {
  res.json({ data: await studyService.listAllMaterials(context(req)) });
};

export const generateMaterial: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = generateMaterialSchema.parse(req.body ?? {});
  res.status(201).json({ data: await studyService.generateMaterial(context(req), id, input) });
};

export const getMaterial: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  res.json({ data: await studyService.getMaterial(context(req), id) });
};

export const deleteMaterial: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  await studyService.removeMaterial(context(req), id);
  res.status(204).end();
};

export const listFlashcards: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  res.json({ data: await studyService.listFlashcards(context(req), id) });
};

export const generateFlashcards: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = generateFlashcardsSchema.parse(req.body ?? {});
  res.status(201).json({ data: await studyService.generateFlashcards(context(req), id, input) });
};

export const updateFlashcard: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const patch = updateFlashcardSchema.parse(req.body ?? {});
  res.json({ data: await studyService.updateFlashcard(context(req), id, patch) });
};

export const reviewFlashcard: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const { rating } = reviewSchema.parse(req.body ?? {});
  res.json({ data: await studyService.reviewFlashcard(context(req), id, rating) });
};

export const deleteFlashcard: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  await studyService.removeFlashcard(context(req), id);
  res.status(204).end();
};
