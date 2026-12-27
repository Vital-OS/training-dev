import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import tailwind from '@tailwindcss/postcss';
import { resolveSixpack } from './scripts/resolve-sixpack.mjs';

export default defineConfig({
  base: './',
  publicDir: false,
  define: { 'import.meta.env.VITE_SOLO_TAB': JSON.stringify('session') },
  resolve: { alias: {
    '@db': resolve('src/lib/db/index.firestore.js'),
    '@utils': resolve('src/lib/utils.js'),
    '@cloud/firebase.js': resolve('src/firebase.js'),
    '@vos-6pack': resolveSixpack(),
  }},
  css: { postcss: { plugins: [tailwind()] } },
  build: {
    outDir: 'dist-training',
    emptyOutDir: false,
    rollupOptions: { input: { session: resolve('session.html'), v2: resolve('v2/index.html') } },
  },
});
