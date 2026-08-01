import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

/**
 * 配信パス。
 *
 * GitHub Pages のプロジェクトサイトは `https://<user>.github.io/<repo>/` に置かれ、
 * ルート直下ではない。リポジトリ名は環境によって変わるので CI から `BASE_PATH` で渡す
 * （.github/workflows/deploy.yml を参照）。
 * ローカルの `npm run dev` / `npm run preview` はルート直下で動く。
 */
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      /**
       * 更新は自動で当てず、ルミに知らせてもらってから差し替える。
       * 学習の途中で勝手に再読み込みされると、回答中のレッスンが消えるため。
       */
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'LingoPal — ルミと育てることばの旅',
        short_name: 'LingoPal',
        description:
          'ことだまの精霊ルミと一緒に、毎日ことばを育てる語学学習アプリ。英語と中国語に対応。',
        lang: 'ja',
        dir: 'ltr',
        // base が変わっても壊れないよう相対で持つ。
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fff5fa',
        theme_color: '#f4599f',
        categories: ['education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // 外部通信を一切しないアプリなので、成果物を丸ごと先読みすれば完全にオフラインで動く。
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
        // 初回訪問でもすぐ制御下に置き、その場でオフライン対応にする。
        // skipWaiting は入れない（更新の適用はユーザーの操作に委ねる）。
        clientsClaim: true,
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts'],
    },
  },
});
