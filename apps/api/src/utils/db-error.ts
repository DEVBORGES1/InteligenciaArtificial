import type { PostgrestError } from '@supabase/supabase-js';
import { logger } from '../config/logger.js';
import { AppError } from './app-error.js';

/** Converte erros do PostgREST/Postgres em erros seguros para o cliente. */
export function toDbAppError(error: PostgrestError): AppError {
  switch (error.code) {
    case 'PGRST301':
    case 'PGRST303':
      return AppError.unauthorized('Sessão inválida ou expirada. Entre novamente.');
    case '42501':
      return AppError.forbidden();
    case '23505':
      return new AppError(409, 'CONFLICT', 'Registro duplicado.');
    case '22001':
    case '23502':
    case '23514':
      return AppError.badRequest('Dados fora dos limites permitidos.');
    default:
      break;
  }

  // Sem código: falha de rede até o Supabase.
  if (!error.code) {
    logger.error({ message: error.message }, 'Database unreachable');
    return new AppError(503, 'SERVICE_UNAVAILABLE', 'Banco de dados indisponível no momento.');
  }

  logger.error({ code: error.code, message: error.message }, 'Database error');
  return new AppError(500, 'INTERNAL_ERROR', 'Erro interno do servidor.');
}
