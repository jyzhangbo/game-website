import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        raiden: resolve(rootDir, 'raiden.html'),
        unicorn: resolve(rootDir, 'unicorn.html'),
        delta: resolve(rootDir, 'delta.html'),
      },
    },
  },
});
