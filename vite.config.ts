import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // registered in UpdateBanner via useRegisterSW
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Transfusion Master',
        short_name: 'Transfusion',
        description: 'Transfusion medicine from the donor to the bedside: blood groups and antibodies, pretransfusion testing and antibody panels, products and modifications, thresholds from the trials, massive transfusion, reactions, newborns and children, pregnancy, special patients, apheresis, and donor and quality systems. Interactive and checked against primary sources.',
        theme_color: '#9f1239',
        background_color: '#1c0a10',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
});
