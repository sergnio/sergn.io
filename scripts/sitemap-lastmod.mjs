// What each sitemap <lastmod> should say, worked out from the prerendered
// pages. TanStack Start stamps every URL with the build day, which changes on
// every deploy whether or not the page did, and Google uses <lastmod> only
// when it is consistently accurate. So the date comes from the content
// instead: a detail page's own Review or Article date, and a listing page's
// newest entry. A page with no content date gets no <lastmod> at all, which is
// honest, rather than a build day, which is not.

const detailPath = /^\/[^/]+\/[^/]+$/
const datedTypes = new Set(['Review', 'Article'])

/** Every JSON-LD block a page ships, parsed. */
export function jsonLdBlocks(html) {
  return [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ].map((match) => JSON.parse(match[1]))
}

/**
 * A date as the sitemap writes it: the calendar day, in UTC, which is the
 * zone the pages format their visible dates in.
 */
export function sitemapDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`"${value}" is not a date a sitemap can carry.`)
  }
  return date.toISOString().slice(0, 10)
}

/** The date a detail page claims for itself in its Review or Article. */
export function ownContentDate(html) {
  const block = jsonLdBlocks(html).find((candidate) =>
    datedTypes.has(candidate['@type']),
  )
  const value = block?.dateModified ?? block?.datePublished
  return value ? sitemapDate(value) : undefined
}

function linkedPaths(html) {
  return [...html.matchAll(/\shref="(\/[^"?#]*)"/g)].map((match) =>
    decodeURIComponent(match[1]),
  )
}

/**
 * Maps each page path to the day it last changed, or to undefined when the
 * content does not say. A detail page answers for itself. Any other page is a
 * listing, so it changed when the newest detail page it links to did; the home
 * page links only to the collections, so it carries no date of its own.
 */
export function sitemapLastmods(pages) {
  const ownDates = new Map(
    pages
      .filter(({ path }) => detailPath.test(path))
      .map(({ path, html }) => [path, ownContentDate(html)]),
  )

  return new Map(
    pages.map(({ path, html }) => {
      if (ownDates.has(path)) return [path, ownDates.get(path)]
      const listed = linkedPaths(html)
        .map((linked) => ownDates.get(linked))
        .filter(Boolean)
        .sort()
      return [path, listed.at(-1)]
    }),
  )
}

/**
 * Rewrites a sitemap's <lastmod> lines from the map above, leaving every other
 * byte alone. Each <url> loses whatever <lastmod> it had and gains one only if
 * its page has a content date.
 */
export function withLastmods(sitemap, lastmodByPath, host) {
  return sitemap.replace(/<url>[\s\S]*?<\/url>/g, (entry) => {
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
