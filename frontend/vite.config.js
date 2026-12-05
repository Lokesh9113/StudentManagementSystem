import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development every /api request is proxied to the Spring Boot backend,
// so the browser sees a single origin and no CORS configuration is needed.
const backend = process.env.VITE_BACKEND_URL || 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: backend, changeOrigin: true } },
  },
  preview: {
    port: 4173,
    proxy: { '/api': { target: backend, changeOrigin: true } },
  },
});
