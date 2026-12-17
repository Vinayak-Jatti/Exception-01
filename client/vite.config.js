import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export default defineConfig(({ mode }) => {
  // Reads the root .env inside the Node dev/preview server only. INGEST_API_KEY
  // is injected by the proxy and never shipped in the browser bundle.
  const serverEnv = loadEnv(mode, rootDir, '');
  const apiTarget = `http://localhost:${serverEnv.PORT || 5000}`;

  const proxy = {
    '/sim-api': {
      target: apiTarget,
      changeOrigin: true,
      rewrite: (requestPath) => requestPath.replace(/^\/sim-api/, '/api/v1/simulation'),
      headers: { 'x-api-key': serverEnv.INGEST_API_KEY || '' },
    },
  };

  return {
    envDir: rootDir,
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy,
    },
    preview: {
      port: 4173,
      proxy,
    },
  };
});
