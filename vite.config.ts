import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  base: './',
  server: {
    port: 8080,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
  },
});
