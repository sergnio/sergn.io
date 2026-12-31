// What robots.txt promises every crawler, read the way RFC 9309 groups it.
// The per-bot policy is still open (docs/aeo.md, Q1 to Q3); these checks hold
// whatever it becomes.

/** The file's groups, each with its lower-cased user agents and rules, and its sitemaps. */
export const parseRobotsTxt = (text) => {
  const groups = []
  const sitemaps = []
  let current
  let readingAgents = false

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim()
    const match = line.match(/^([^:]+):\s*(.*)$/)
    if (!match) continue
    const field = match[1].trim().toLowerCase()
    const value = match[2].trim()

    if (field === 'user-agent') {
      if (!readingAgents) {
        current = { agents: [], rules: [] }
        groups.push(current)
      }
      current.agents.push(value.toLowerCase())
      readingAgents = true
      continue
    }
    readingAgents = false
    if (field === 'sitemap') sitemaps.push(value)
    else if ((field === 'allow' || field === 'disallow') && current) {
      current.rules.push({ field, path: value })
    }
  }

  return { groups, sitemaps }
}

/**
 * Fails unless robots.txt advertises the sitemap the build wrote and still
 * lets a crawler it does not name read the site. A bare `Disallow: /` under
 * `*` would drop every page from every search engine and answer engine.
 */
export const assertRobotsTxt = ({ text, sitemapUrl }) => {
  const { groups, sitemaps } = parseRobotsTxt(text)

  if (!sitemaps.includes(sitemapUrl)) {
    throw new Error(
      `robots.txt does not advertise ${sitemapUrl} in a Sitemap line.`,
    )
  }

  const everyone = groups.filter((group) => group.agents.includes('*'))
  if (everyone.length === 0) {
    throw new Error('robots.txt has no group for User-agent: *.')
  }
  for (const group of everyone) {
    const blocked = group.rules.some(
      (rule) => rule.field === 'disallow' && rule.path === '/',
    )
    const reopened = group.rules.some(
      (rule) => rule.field === 'allow' && rule.path === '/',
    )
    if (blocked && !reopened) {
      throw new Error(
        'robots.txt disallows the whole site for User-agent: *, which removes every page from search.',
      )
    }
  }
}
