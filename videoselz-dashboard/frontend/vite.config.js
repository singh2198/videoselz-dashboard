import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the React app runs on :5173 and the API on :4000.
// This proxy forwards any request starting with /api to the backend so the
// browser never makes a cross-origin call — the frontend just uses relative
// paths like fetch('/api/analytics/videos').
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
