import type { Request, RequestHandler } from 'express';
import { getAuth } from '../middlewares/require-auth.js';
import { coverService, type CoverContext } from '../services/notebooks/cover.service.js';
import {
  completeCoverUploadSchema,
  coverPositionSchema,
  coverUploadParamsSchema,
  coverUploadSchema,
  importCoverSchema,
  notebookParamsSchema,
  presetCoverSchema,
} from '../validators/notebook.validators.js';

function context(req: Request): CoverContext {
  const { db, user } = getAuth(req);
  return { db, userId: user.id };
}

export const createCoverUpload: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = coverUploadSchema.parse(req.body ?? {});
  res.status(201).json({ data: await coverService.createUpload(context(req), id, input) });
};

export const completeCoverUpload: RequestHandler = async (req, res) => {
  const { id, uploadId } = coverUploadParamsSchema.parse(req.params);
  const input = completeCoverUploadSchema.parse(req.body ?? {});
  res.json({ data: await coverService.completeUpload(context(req), id, uploadId, input) });
};

export const setPresetCover: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = presetCoverSchema.parse(req.body ?? {});
  res.json({ data: await coverService.setPreset(context(req), id, input) });
};

export const setCoverPosition: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  const input = coverPositionSchema.parse(req.body ?? {});
  res.json({ data: await coverService.setPosition(context(req), id, input) });
};

export const removeCover: RequestHandler = async (req, res) => {
  const { id } = notebookParamsSchema.parse(req.params);
  res.json({ data: await coverService.remove(context(req), id) });
};

/** Answers with the image itself (not JSON): the browser continues the upload flow with it. */
export const importCover: RequestHandler = async (req, res) => {
  const { url } = importCoverSchema.parse(req.body ?? {});
  const image = await coverService.importFromUrl(url);
  res
    .status(200)
    .set({
      'Content-Type': image.contentType,
      'Cache-Control': 'no-store',
      'Content-Disposition': 'attachment',
      'X-Content-Type-Options': 'nosniff',
    })
    .send(image.body);
};
