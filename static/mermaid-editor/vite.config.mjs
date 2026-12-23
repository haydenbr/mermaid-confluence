import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react({ jsxRuntime: 'classic' })],
  build: {
    outDir: 'build',
    target: 'es2020',
  },
});
