import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const SERVER_DIR = fileURLToPath(new URL('../server', import.meta.url));

export default defineConfig(({ mode }) => {
  // Reads only PORT, so changing it in server/.env is enough.
  const { PORT = '5000' } = loadEnv(mode, SERVER_DIR, 'PORT');

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // Keeps the browser on one origin, so the login cookie works without CORS.
      proxy: { '/api': `http://localhost:${PORT}` },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.jsx'],
      setupFiles: './src/test/setup.js',
    },
  };
});
