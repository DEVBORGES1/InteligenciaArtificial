import type { RequestHandler } from 'express';
import { env, integrationStatus } from '../config/env.js';

const startedAt = Date.now();

export const getHealth: RequestHandler = (_req, res) => {
  res.status(200).json({
    data: {
      status: 'ok',
      service: 'docsense-api',
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
      integrations: integrationStatus(),
    },
  });
};
