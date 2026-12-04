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
    build: {
      // The react vendor chunk (react-dom + router) is ~520 kB by itself; app code is split per page.
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          // Vendor code changes rarely: separate chunks stay cached across app releases
          // and download in parallel.
          codeSplitting: {
            groups: [
              { name: 'supabase', test: /node_modules[/\\]@supabase/, priority: 30 },
              {
                name: 'react',
                test: /node_modules[/\\](react|react-dom|react-router|scheduler)[/\\]/,
                priority: 20,
              },
            ],
          },
        },
      },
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
