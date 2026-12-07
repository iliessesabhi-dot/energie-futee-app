import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'img/*.webp'],
      manifest: {
        name: 'Énergie Futée',
        short_name: 'Énergie Futée',
        description: 'Votre kit pour économiser l’énergie chez vous, pas à pas.',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#fbfaf8',
        theme_color: '#123c5a',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Fiches, images et polices lisibles hors connexion ; le back-office et l'API restent en ligne
        globPatterns: ['**/*.{js,css,html,webp,png,svg,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'content/**/*.test.ts', 'locales/**/*.test.ts'],
  },
})
