// Works out each sitemap <lastmod> from the prerendered pages
// (docs/aeo.md, C8).
import { visiblePage } from './visible-grade.mjs'

export const sitemapNamespace = 'http://www.sitemaps.org/schemas/sitemap/0.9'

/** Every JSON-LD block a page ships, parsed. */
export const jsonLdBlocks = (html) => {
  return [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ].map((match) => JSON.parse(match[1]))
}

/** The calendar day in UTC, the zone the pages format visible dates in. */
export const sitemapDate = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`"${value}" is not a date a sitemap can carry.`)
  }
  return date.toISOString().slice(0, 10)
}

/** The day a page shows as its publication date, if it shows one. */
export const publicationDay = (document) => {
  const published = document.querySelector('time[data-published]')
  return published ? sitemapDate(published.dateTime) : undefined
}

/** A ranking can change without a new entry, so only a page's own date counts. */
export const sitemapLastmods = (pages) => {
  return new Map(
    pages.map(({ path, html }) => {
      const article = jsonLdBlocks(html).find(
        (block) => block['@type'] === 'Article',
      )
      const day = article
        ? sitemapDate(article.dateModified)
        : publicationDay(visiblePage(html))
      return [path, day]
    }),
  )
}

/** Corrects TanStack's sitemap namespace and replaces its build-day stamps. */
export const withLastmods = (sitemap, lastmodByPath, host) => {
  const namespaced = sitemap.replace(
    /(<urlset\b[^>]*\sxmlns=")https:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/,
    `$1${sitemapNamespace}"`,
  )
  return namespaced.replace(/<url>[\s\S]*?<\/url>/g, (entry) => {
    const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1]
    if (!loc) throw new Error(`A sitemap <url> has no <loc>: ${entry}`)
    const path = decodeURIComponent(loc.slice(host.length)) || '/'
    if (!loc.startsWith(host) || !lastmodByPath.has(path)) {
      throw new Error(
        `The sitemap lists ${loc}, which has no prerendered page.`,
      )
    }

    const stripped = entry.replace(/\n?[ \t]*<lastmod>[^<]*<\/lastmod>/g, '')
    const date = lastmodByPath.get(path)
    if (!date) return stripped

    return stripped.replace(
      /^([ \t]*)(<loc>[^<]+<\/loc>)/m,
      (_, indent, locTag) =>
        `${indent}${locTag}\n${indent}<lastmod>${date}</lastmod>`,
    )
  })
}
