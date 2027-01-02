/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { textParts } from './textParts.ts';
import { seoPages } from './seoPages.ts';

export default defineConfig({
  // Vite's own list with a Firefox that knows :has(). For older ones the build wraps rules in :is(), which makes some old rules win over newer ones.
  build: { cssTarget: ['chrome111', 'edge111', 'firefox121', 'safari16.4', 'ios16.4'] },
  plugins: [
    textParts(),
    react(),
    seoPages(),
    VitePWA({
      // A new version takes over at once but never reloads the page by itself, so a game or lesson in progress is not lost; a toast offers the reload.
      registerType: 'prompt',
      includeAssets: ['icons/logo.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Shatranj',
        short_name: 'Shatranj',
        description: 'Learn chess step by step, in English and Hindi.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#F5F6F8',
        background_color: '#F5F6F8',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        // The app, the engine, the openings and the fonts work offline from the first visit. The 22 MB of puzzles do not:
        // each theme is saved the first time you open it (below).
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,wasm,json}'],
        globIgnores: ['puzzles/!(index).json', 'library/**', 'og.png', 'free/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/free(\/|$)/, /^\/sitemap\.xml$/, /^\/robots\.txt$/],
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.startsWith('/puzzles/'), handler: 'StaleWhileRevalidate', options: { cacheName: 'puzzles-v2', cacheableResponse: { statuses: [200] }, expiration: {maxEntries:250,maxAgeSeconds:30*86400,purgeOnQuotaError:true} } },
          { urlPattern: ({ url }) => url.pathname.startsWith('/library/'), handler: 'StaleWhileRevalidate', options: { cacheName: 'library-v2', cacheableResponse: { statuses: [200] }, expiration: {maxEntries:30,maxAgeSeconds:30*86400,purgeOnQuotaError:true} } },
          // the human-like bot networks (about 1.3 MB each) are saved the first time a bot uses one
          { urlPattern: ({ url }) => /^\/engine\/maia-\d+\.pb\.gz$/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'maia', cacheableResponse: { statuses: [200] } } },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    testTimeout: 60000, // slow machines run other work beside the tests
    include: ['tests/unit/**/*.test.{ts,tsx}'],
  },
});
