import { defineConfig } from 'vite'
import netlify from '@netlify/vite-plugin-tanstack-start'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Pin the preview server (used by the prerender crawler) to IPv4 loopback:
  // some environments resolve "localhost" to 127.0.0.1 for outbound requests
  // while Vite's default preview host binds IPv6 loopback only, causing
  // ECONNREFUSED during static prerendering.
  preview: { host: '127.0.0.1' },
  plugins: [
    netlify(),
    tanstackStart({
      pages: [
        { path: '/not-found', sitemap: { exclude: true } },
        // Route discovery also finds the trailing-slash form of every
        // collection index. Those are not the canonical URLs the pages
        // declare, so they are neither prerendered nor listed.
        ...['blog', 'coffee', 'na-beers', 'reubens', 'syrup', 'wings'].map(
          (collection) => ({
            path: `/${collection}/`,
            prerender: { enabled: false },
            sitemap: { exclude: true },
          }),
        ),
      ],
      prerender: {
        enabled: true,
        // Writes /coffee as coffee.html rather than coffee/index.html. Netlify
        // serves a directory index only at its trailing-slash URL and
        // 301-redirects /coffee to /coffee/, which is the opposite of the
        // canonical URL every page declares. A flat file is served at /coffee
        // itself (docs/aeo.md, round 3).
        autoSubfolderIndex: false,
        crawlLinks: true,
        failOnError: true,
      },
      sitemap: {
        enabled: true,
        host: 'https://sergn.io',
      },
    }),
    viteReact(),
  ],
})
