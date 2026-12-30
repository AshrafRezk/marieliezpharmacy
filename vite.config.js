import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: {
    port: 5173,
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.ico',
        'favicon-32.png',
        'apple-touch-icon.png',
        'logo.png',
        'logo-trimmed.png',
        'favicon-512.png',
        'images/dr-magdy.jpg',
      ],
      manifest: {
        name: 'Marieliez Pharmacy',
        short_name: 'Marieliez',
        description:
          'Neighbourhood pharmacy branches and delivery in Nasr City, New Cairo (Tagamoa), and El Katameya from Marieliez Pharmacy.',
        theme_color: '#0a0a0a',
        background_color: '#0a0a0a',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['health', 'medical'],
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff2,json,webmanifest}'],
        navigateFallback: 'index.html',
        // Static landing pages (scripts/build-pages.mjs) and plain files must come from the network.
        navigateFallbackDenylist: [/^\/(p|c|shop|trending)\//, /\.[a-z]+$/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.hostname === 'talabat.dhmedia.io' ||
              url.hostname.endsWith('.dhmedia.io'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'product-images',
              // CDN has no ACAO; no-cors opaque responses still work for <img>.
              fetchOptions: { mode: 'no-cors' },
              cacheableResponse: { statuses: [0, 200] },
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 14,
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
})
