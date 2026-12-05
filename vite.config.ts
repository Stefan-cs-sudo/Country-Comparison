import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [babel({ presets: [reactCompilerPreset()] }), react()],
    server: {
      proxy: {
        '/api/countries': {
          target: 'https://api.restcountries.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/countries/, '/countries/v5'),
          configure: (proxy) => {
            if (env.REST_COUNTRIES_API_KEY) {
              proxy.on('proxyReq', (request) => {
                request.setHeader('Authorization', `Bearer ${env.REST_COUNTRIES_API_KEY}`);
              });
            }
          },
        },
      },
    },
    build: {
      sourcemap: true,
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/__tests__/setup.ts',
    },
  };
});