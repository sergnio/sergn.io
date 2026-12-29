// Replaces the build-day <lastmod> TanStack Start writes into
// dist/client/sitemap.xml with each page's content date (see
// sitemap-lastmod.mjs). Like the feed, it reads the prerendered pages rather
// than Sanity, so it can only describe what the site actually serves.
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { sitemapLastmods, withLastmods } from './sitemap-lastmod.mjs'

const outputDirectory = path.join(process.cwd(), 'dist', 'client')
const host = 'https://sergn.io'
const sitemapPath = path.join(outputDirectory, 'sitemap.xml')

const sitemap = await readFile(sitemapPath, 'utf8')
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => decodeURIComponent(match[1].slice(host.length)) || '/',
)

const pages = await Promise.all(
  paths.map(async (pagePath) => ({
    path: pagePath,
    html: await readFile(
      path.join(outputDirectory, pagePath, 'index.html'),
      'utf8',
    ),
  })),
)

const lastmods = sitemapLastmods(pages)
await writeFile(sitemapPath, withLastmods(sitemap, lastmods, host), 'utf8')

const dated = [...lastmods.values()].filter(Boolean).length
console.log(
  `[sitemap] Dated ${dated} of ${paths.length} URL(s) from their content.`,
)
