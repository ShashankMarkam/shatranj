import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { textParts } from '../textParts.ts';

// The owner's dashboard: its own site, sharing components and styles with ../src.
const here = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root: here,
  cacheDir: '../node_modules/.vite-admin',
  plugins: [textParts(), react()],
  // the shared styles name the fonts by the main site's address; bundle them here
  resolve: { alias: { '/fonts': fileURLToPath(new URL('../public/fonts', import.meta.url)) } },
  build: { outDir: 'dist', emptyOutDir: true },
  server: { port: 5174, strictPort: true, fs: { allow: ['..'] } },
});
