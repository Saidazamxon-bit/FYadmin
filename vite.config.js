import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Dev rejimida /api so'rovlari PHP backendga proksi qilinadi (cookie bir origin ichida qoladi).
// Productionda esa /api/index.js (Vercel funksiyasi) shu vazifani bajaradi.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api/index': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/index/, '/api/index.php'),
      },
    },
  },
});
