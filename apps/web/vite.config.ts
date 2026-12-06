import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    // Antes que React: genera `routeTree.gen.ts` y parte cada ruta en su propio trozo.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  // El alias `@/` sale de los `paths` de `tsconfig.app.json`: una sola definición para tsc y Vite.
  resolve: { tsconfigPaths: true },
  server: {
    host: true, // 0.0.0.0: el puerto publicado del contenedor llega al servidor
    port: 5173,
    strictPort: true,
    proxy: {
      // Un solo origen para el navegador: sin CORS y con la cookie como en producción.
      '/api': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    // En el contenedor vale `development` (Dockerfile) y Vitest no lo pisa: los devtools
    // se montarían en los tests y fallan en jsdom.
    env: { NODE_ENV: 'test' },
  },
});
