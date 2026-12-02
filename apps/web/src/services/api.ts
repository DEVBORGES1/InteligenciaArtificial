import { publicEnv } from '@/lib/env';
import { getAccessToken, supabase } from '@/lib/supabase';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

/**
 * Thin fetch wrapper for the DOCSENSE REST API (`{ data }` / `{ error }` envelope).
 * Sends the Supabase access token of the signed-in user, when there is one.
 */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${publicEnv.apiUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar à API.');
  }

  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (body as ApiErrorBody | null)?.error;
    // Token recusado pela API: encerra a sessão local e o app volta ao login.
    if (response.status === 401 && token) void supabase?.auth.signOut({ scope: 'local' });
    throw new ApiError(
      response.status,
      error?.code ?? 'UNKNOWN_ERROR',
      error?.message ?? `Erro inesperado (${response.status}).`,
    );
  }

  return (body as { data: T }).data;
}

export interface HealthStatus {
  status: 'ok';
  service: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
  integrations: { supabase: boolean; gemini: boolean };
}

export const getHealth = () => apiRequest<HealthStatus>('/health');
