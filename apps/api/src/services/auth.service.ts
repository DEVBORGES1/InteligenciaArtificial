import { getAuthClient } from '../config/supabase.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/app-error.js';

export interface AuthUser {
  id: string;
  email: string | null;
}

const INVALID_SESSION = 'Sessão inválida ou expirada. Entre novamente.';

/**
 * Valida o access token do Supabase. Com chaves assimétricas (ES256) a
 * assinatura é conferida localmente com a JWKS do projeto, sem ida ao Auth.
 */
export async function verifyAccessToken(token: string): Promise<AuthUser> {
  const { data, error } = await getAuthClient().auth.getClaims(token);

  if (error) {
    // Falha de rede até o Supabase não é sessão inválida: não deslogar o usuário.
    if (error.name === 'AuthRetryableFetchError') {
      logger.error({ errorName: error.name }, 'Supabase Auth unreachable');
      throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Autenticação indisponível no momento.');
    }
    throw AppError.unauthorized(INVALID_SESSION);
  }
  if (!data) throw AppError.unauthorized(INVALID_SESSION);

  const { sub, email, role, exp } = data.claims;
  const expired = typeof exp === 'number' && exp * 1000 <= Date.now();
  if (!sub || role !== 'authenticated' || expired) {
    throw AppError.unauthorized(INVALID_SESSION);
  }

  return { id: sub, email: typeof email === 'string' ? email : null };
}
