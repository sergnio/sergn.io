import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'
import {
  sitemapDate,
  sitemapLastmods,
  withLastmods,
} from './sitemap-lastmod.mjs'

const host = 'https://sergn.io'

const jsonLd = (value) => {
  return `<script type="application/ld+json">${JSON.stringify(value)}</script>`
}

const review = (datePublished, dateModified = datePublished) =>
  jsonLd({ '@type': 'Review', datePublished, dateModified })

const links = (...paths) => paths.map((path) => `<a href="${path}">x</a>`)

const pages = [
  { path: '/', html: links('/coffee', '/blog').join('') },
  {
    path: '/coffee',
    html: links('/', '/coffee/older', '/coffee/newer', '/coffee/ungraded').join(
      '',
    ),
  },
  { path: '/coffee/older', html: review('2025-01-10T12:00:00.000Z') },
  {
    path: '/coffee/newer',
    html: review('2025-02-01T12:00:00.000Z', '2025-03-05T23:30:00.000Z'),
  },
  // A breadcrumb alone carries no date.
  {
    path: '/coffee/ungraded',
    html: jsonLd({ '@type': 'BreadcrumbList' }) + links('/coffee/newer'),
  },
  {
    path: '/blog',
    html: links('/blog/post').join(''),
  },
  {
    path: '/blog/post',
    html: jsonLd({
      '@type': 'Article',
      datePublished: '2025-03-21T12:00:00.000Z',
      dateModified: '2025-03-22T12:00:00.000Z',
    }),
  },
]

describe('sitemap dates', () => {
  const lastmods = sitemapLastmods(pages)

  it('dates a detail page by its own content date, modified first', () => {
    expect(lastmods.get('/coffee/older')).toBe('2025-01-10')
    expect(lastmods.get('/coffee/newer')).toBe('2025-03-05')
    expect(lastmods.get('/blog/post')).toBe('2025-03-22')
  })

  it('dates a listing by the newest entry it links to', () => {
    expect(lastmods.get('/coffee')).toBe('2025-03-05')
    expect(lastmods.get('/blog')).toBe('2025-03-22')
  })

  it('gives no date to a page whose content carries none', () => {
    expect(lastmods.get('/coffee/ungraded')).toBeUndefined()
    // The home page links only to the collections, which are not entries.
    expect(lastmods.get('/')).toBeUndefined()
  })

  it('writes the calendar day in UTC, the zone the pages print dates in', () => {
    expect(sitemapDate('2025-03-03')).toBe('2025-03-03')
    expect(sitemapDate('2025-03-05T23:30:00.000Z')).toBe('2025-03-05')
    expect(() => sitemapDate('soon')).toThrow(/not a date/)
  })
})

describe('rewriting the sitemap', () => {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="https://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://sergn.io/</loc>
    <lastmod>2026-12-29</lastmod>
  </url>
  <url>
    <loc>https://sergn.io/coffee/older</loc>
    <lastmod>2026-12-29</lastmod>
  </url>
</urlset>
`

  it('replaces the build day with the content date, and drops it where there is none', () => {
    const lastmods = new Map([
      ['/', undefined],
      ['/coffee/older', '2025-01-10'],
    ])

    const { document } = new JSDOM(withLastmods(sitemap, lastmods, host), {
      contentType: 'application/xml',
    }).window
    const datesByUrl = [...document.querySelectorAll('url')].map((entry) => [
      entry.querySelector('loc').textContent,
      [...entry.querySelectorAll('lastmod')].map((date) => date.textContent),
    ])

    expect(datesByUrl).toEqual([
      ['https://sergn.io/', []],
      ['https://sergn.io/coffee/older', ['2025-01-10']],
    ])
  })

  it('refuses a sitemap entry the build has no page for', () => {
    expect(() =>
      withLastmods(sitemap, new Map([['/', undefined]]), host),
    ).toThrow(/no prerendered page/)
  })
})
