import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { fileTooLarge } from '../utils/file-type.js';

const maxBytes = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxBytes, files: 1, fields: 5, parts: 6 },
}).single('file');

/** Parses one multipart file in the `file` field, with size limits. */
export const singleFileUpload: RequestHandler = (req, res, next) => {
  parser(req, res, (error: unknown) => {
    if (!error) {
      if (!req.file) return next(AppError.badRequest('Envie um arquivo no campo "file".'));
      // Browsers send UTF-8 names; multer decodes them as latin1.
      req.file.originalname = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
      return next();
    }
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') return next(fileTooLarge());
      return next(AppError.badRequest('Envio inválido. Envie um arquivo no campo "file".'));
    }
    next(error);
  });
};

/** Per-user limit on new sources (uploads and URLs). */
export const sourceCreationLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.user.id ?? 'anonymous',
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Muitas fontes adicionadas em pouco tempo. Aguarde alguns minutos.',
      },
    });
  },
});

/** Per-user limit on cover uploads and URL imports (each one moves up to a few MB). */
export const coverChangeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.user.id ?? 'anonymous',
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Muitas trocas de capa em pouco tempo. Aguarde alguns minutos.',
      },
    });
  },
});
