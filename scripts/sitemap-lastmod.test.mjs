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

const publication = (date) =>
  `<time datetime="${date}" data-published="">A publication date</time>`

const links = (...paths) => paths.map((path) => `<a href="${path}">x</a>`)

const pages = [
  { path: '/', html: links('/coffee', '/blog').join('') },
  {
    path: '/coffee',
    html: links('/', '/coffee/older', '/coffee/newer', '/coffee/ungraded').join(
      '',
    ),
  },
  { path: '/coffee/older', html: publication('2025-01-10T12:00:00.000Z') },
  {
    path: '/coffee/newer',
    html: publication('2025-02-01T12:00:00.000Z'),
  },
  {
    path: '/coffee/ungraded',
    html:
      jsonLd({ '@type': 'BreadcrumbList' }) +
      publication('2025-02-10T12:00:00.000Z'),
  },
  {
    path: '/wings/visit-only',
    html:
      '<time datetime="2025-03-05">A visit date</time>' +
      links('/coffee/newer'),
  },
  {
    path: '/blog',
    html: links('/blog/post').join(''),
  },
  {
    path: '/blog/post',
    html:
      publication('2025-03-21T12:00:00.000Z') +
      jsonLd({
        '@type': 'Article',
        datePublished: '2025-03-21T12:00:00.000Z',
        dateModified: '2025-03-22T12:00:00.000Z',
      }),
  },
]

describe('sitemap dates', () => {
  const lastmods = sitemapLastmods(pages)

  it('dates a review by its visible publication date even without a grade', () => {
    expect(lastmods.get('/coffee/older')).toBe('2025-01-10')
    expect(lastmods.get('/coffee/ungraded')).toBe('2025-02-10')
  })

  it('uses an article edit date ahead of its publication date', () => {
    expect(lastmods.get('/blog/post')).toBe('2025-03-22')
  })

  it('leaves listing dates out even when they link to dated entries', () => {
    expect(lastmods.get('/coffee')).toBeUndefined()
    expect(lastmods.get('/blog')).toBeUndefined()
    expect(lastmods.get('/')).toBeUndefined()
  })

  it('does not use a visit as the date an entry changed', () => {
    expect(lastmods.get('/wings/visit-only')).toBeUndefined()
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

    const xml = withLastmods(sitemap, lastmods, host)
    const { document } = new JSDOM(xml, { contentType: 'application/xml' })
      .window
    const namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9'

    expect(document.documentElement.namespaceURI).toBe(namespace)
    const entries = Array.from(
      document.getElementsByTagNameNS(namespace, 'url'),
    )
    expect(
      entries.map((entry) => entry.querySelector('loc')?.textContent),
    ).toEqual(['https://sergn.io/', 'https://sergn.io/coffee/older'])
    expect(entries[0].querySelector('lastmod')).toBeNull()
    expect(entries[1].querySelector('lastmod')?.textContent).toBe('2025-01-10')
  })

  it('refuses a sitemap entry the build has no page for', () => {
    expect(() =>
      withLastmods(sitemap, new Map([['/', undefined]]), host),
    ).toThrow(/no prerendered page/)
  })
})
