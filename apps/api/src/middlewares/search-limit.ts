import { rateLimit } from 'express-rate-limit';

/** Per-user limit on semantic searches (each one calls the embeddings API). */
export const searchLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.user.id ?? 'anonymous',
  handler: (_req, res) => {
    res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Muitas buscas seguidas. Aguarde alguns minutos.' },
    });
  },
});
