/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: { host: true, port: 5180, strictPort: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Mudança',
        short_name: 'Mudança',
        description: 'Tràmits, compres, dates i despeses de la mudança',
        lang: 'ca',
        start_url: '/',
        display: 'standalone',
        background_color: '#f7f4ee',
        theme_color: '#2f6b4f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Les rutes /__/auth/* les serveix Firebase Hosting per a l'inici de sessió.
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
  test: { environment: 'node' },
})
