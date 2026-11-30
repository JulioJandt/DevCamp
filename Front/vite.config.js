import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// A API não tem CORS habilitado, então o Vite faz proxy:
// tudo que o front chamar em /api/... é repassado para http://localhost:3000/...
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
});
