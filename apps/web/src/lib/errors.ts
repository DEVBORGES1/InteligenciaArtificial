import { ApiError } from '@/services/api';

/** User-facing text of a failed request: the API's own message, or the fallback. */
export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback;
