// Works out each sitemap <lastmod> from the prerendered pages
// (docs/aeo.md, C8).

const detailPath = /^\/[^/]+\/[^/]+$/
const datedTypes = new Set(['Review', 'Article'])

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

/** The date a detail page claims for itself in its Review or Article. */
export const ownContentDate = (html) => {
  const block = jsonLdBlocks(html).find((candidate) =>
    datedTypes.has(candidate['@type']),
  )
  const value = block?.dateModified ?? block?.datePublished
  return value ? sitemapDate(value) : undefined
}

const linkedPaths = (html) => {
  return [...html.matchAll(/\shref="(\/[^"?#]*)"/g)].map((match) =>
    decodeURIComponent(match[1]),
  )
}

/** A detail page has its own date; a listing has its newest linked entry's. */
export const sitemapLastmods = (pages) => {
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

/** Replaces every <lastmod>, omitting it where a page has no content date. */
export const withLastmods = (sitemap, lastmodByPath, host) => {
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
