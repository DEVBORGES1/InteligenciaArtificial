import type { Request, RequestHandler } from 'express';
import { createUserClient, type DbClient } from '../config/supabase.js';
import { verifyAccessToken, type AuthUser } from '../services/auth.service.js';
import { AppError } from '../utils/app-error.js';

export interface AuthContext {
  user: AuthUser;
  /** Access token do usuário (usado pela fila de processamento). */
  token: string;
  /** Cliente Supabase com o token do usuário (RLS aplicado). */
  db: DbClient;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

const BEARER = /^Bearer\s+(\S+)$/i;

/** Exige `Authorization: Bearer <access token do Supabase>`. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = BEARER.exec(req.get('authorization') ?? '')?.[1];
  if (!token) throw AppError.unauthorized();

  const user = await verifyAccessToken(token);
  req.auth = { user, token, db: createUserClient(token) };
  next();
};

/** Contexto de autenticação de uma rota protegida por `requireAuth`. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth;
}
