import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// SATU_FILE=1: build untuk satu berkas HTML offline (lihat scripts/buat_satu_file.mjs).
// Font & gambar disisipkan sebagai data URI, dan semua JS digabung menjadi satu bundel.
const SATU_FILE = process.env.SATU_FILE === '1';

export default defineConfig({
  // Jalur relatif: aplikasi bisa di-hosting di root domain maupun subfolder.
  base: './',
  build: SATU_FILE
    ? {
        assetsInlineLimit: 100_000_000,
        cssCodeSplit: false,
        modulePreload: false,
        rollupOptions: { output: { inlineDynamicImports: true } },
      }
    : {},
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Bilabul — Belajar Operasi Bilangan Bulat',
        short_name: 'Bilabul',
        description: 'Belajar operasi bilangan bulat dan literasi matematika untuk siswa SMP.',
        lang: 'id',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F6F4FF',
        theme_color: '#6D28D9',
        categories: ['education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff,woff2}'],
        navigateFallbackDenylist: [/^\/api/, /^\/docs/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    host: true,
    proxy: { '/api': 'http://localhost:8000' },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
