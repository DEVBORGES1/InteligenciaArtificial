import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const dirname = path.dirname(fileURLToPath(import.meta.url));
// Single `.env` at the monorepo root. Vite only exposes VITE_* variables to the browser.
const envDir = path.resolve(dirname, '../..');

export default defineConfig(({ mode }) => {
  const rootEnv = loadEnv(mode, envDir, '');
  const apiPort = rootEnv.API_PORT || '3333';

  return {
    envDir,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(dirname, 'src') },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: `http://localhost:${apiPort}`,
          changeOrigin: true,
        },
      },
    },
  };
});
