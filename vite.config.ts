import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'CP Coaching — Charles Pennone',
        short_name: 'CP Coaching',
        description: "Suivi d'entraînement du sportif",
        theme_color: '#0d1a33',
        background_color: '#0d1a33',
        display: 'standalone',
        start_url: '/entrainement',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Deux polices seulement, en alphabet latin : elles doivent s'afficher sans réseau.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}', '**/{archivo-latin-standard,instrument-sans-latin-wght}-*.woff2'],
        navigateFallbackDenylist: [/^\/admin/],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: { port: 5173 },
})
