import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      // Testes não dependem do .env local: integrações começam desligadas.
      SUPABASE_URL: '',
      SUPABASE_ANON_KEY: '',
      VITE_SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      GEMINI_API_KEY: '',
    },
  },
});
