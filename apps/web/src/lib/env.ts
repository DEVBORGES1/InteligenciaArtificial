/** Public (browser-safe) configuration. Never place secrets in VITE_* variables. */
export const publicEnv = {
  apiUrl: import.meta.env.VITE_API_URL || '/api/v1',
} as const;
