// What a deployed site must answer for the URL layout vite.config.ts and
// netlify.toml set up: every canonical URL serves its page with no redirect,
// its trailing-slash form 301s to it, a renamed slug 301s to the new one, and
// an unknown URL is a 404. Netlify's redirect rules cannot add or remove a
// trailing slash (its docs show such a rule looping), so this is checked
// against a real deploy rather than written as rules.

export const collections = [
  'coffee',
  'wings',
  'na-beers',
  'reubens',
  'syrup',
  'blog',
]

const request = async (base, path) => {
  const response = await fetch(new URL(path, base), { redirect: 'manual' })
  const location = response.headers.get('location')
  return {
    status: response.status,
    location: location ? new URL(location, base).pathname : undefined,
    body: response.status === 200 ? await response.text() : undefined,
  }
}

const describe = ({ status, location }) =>
  location ? `${status} to ${location}` : String(status)

/** Answers `path` with the page itself: 200 and no Location. */
const servesPage = async (base, path) => {
  const response = await request(base, path)
  return {
    path,
    expected: '200',
    actual: describe(response),
    ok: response.status === 200 && !response.location,
    body: response.body,
  }
}

/** Answers `path` with a permanent redirect to `target`. */
const movesTo = async (base, path, target) => {
  const response = await request(base, path)
  return {
    path,
    expected: `301 to ${target}`,
    actual: describe(response),
    ok: response.status === 301 && response.location === target,
    body: response.body,
  }
}

const firstDetailPath = (collection, html = '') =>
  html.match(new RegExp(`href="(/${collection}/[^"/?#]+)"`))?.[1]

/**
 * Requests every URL shape the site depends on from `base` and reports each
 * one. `moved` pairs an old URL with the one it was renamed to, as
 * `previousSlugs` records it.
 */
export const checkDeployedUrls = async ({ base, moved = [] }) => {
  const results = []

  for (const collection of collections) {
    const index = await servesPage(base, `/${collection}`)
    const slashed = await movesTo(base, `/${collection}/`, `/${collection}`)
    results.push(index, slashed)

    // Whichever form served the index, so a wrong layout still gets its
    // detail pages checked.
    const detail = firstDetailPath(collection, index.body ?? slashed.body)
    if (!detail) {
      // A collection with nothing published yet has no detail URL to check.
      results.push({
        path: `/${collection}/<slug>`,
        expected: 'a detail page',
        actual: 'none linked from the index, skipped',
        ok: true,
        skipped: true,
      })
      continue
    }
    results.push(await servesPage(base, detail))
    results.push(await movesTo(base, `${detail}/`, detail))
  }

  for (const [from, to] of moved) {
    results.push(await movesTo(base, from, to))
  }

  const missing = '/this-url-does-not-exist'
  const notFound = await request(base, missing)
  results.push({
    path: missing,
    expected: '404',
    actual: describe(notFound),
    ok: notFound.status === 404,
  })

  return results.map(({ body: _body, ...result }) => result)
}
