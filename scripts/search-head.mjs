// The <head> a search result or a link preview is built from. Each check
// here is one a crawler applies silently: a duplicate or disagreeing tag is
// resolved by guessing, and a padded or empty one is shown as is
// (docs/aeo.md, round 3).

const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }

const decode = (text) =>
  text.replace(
    /&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi,
    (match, hex, dec, name) => {
      if (hex) return String.fromCodePoint(parseInt(hex, 16))
      if (dec) return String.fromCodePoint(Number(dec))
      return entities[name] ?? match
    },
  )

const attribute = (tag, name) =>
  tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

/**
 * Every value each search-facing head tag carries: `title`, each meta by its
 * name or property, and `canonical`. A key maps to a list so a duplicate tag
 * stays visible.
 */
export const headTags = (head) => {
  const tags = new Map()
  const add = (key, value) => tags.set(key, [...(tags.get(key) ?? []), value])

  for (const [, title] of head.matchAll(/<title>([^<]*)<\/title>/g)) {
    add('title', decode(title))
  }
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/g)) {
    const key = attribute(tag, 'name') ?? attribute(tag, 'property')
    if (key) add(key, decode(attribute(tag, 'content') ?? ''))
  }
  for (const [tag] of head.matchAll(/<link\b[^>]*>/g)) {
    if (attribute(tag, 'rel') === 'canonical') {
      add('canonical', decode(attribute(tag, 'href') ?? ''))
    }
  }
  return tags
}

/** Tags an indexable page must carry exactly once. */
const singleTags = [
  'title',
  'description',
  'canonical',
  'og:title',
  'og:description',
  'og:url',
  'og:image',
  'og:image:alt',
  'twitter:card',
  'twitter:title',
  'twitter:description',
  'twitter:image',
  'twitter:image:alt',
]

/** Tags whose text a search result or preview prints as written. */
const printedTags = [
  'title',
  'description',
  'og:title',
  'og:description',
  'og:image:alt',
  'twitter:title',
  'twitter:description',
  'twitter:image:alt',
]

/** Pairs a crawler may read either half of, so they must say the same. */
const mirroredTags = [
  ['og:url', 'canonical'],
  ['og:description', 'description'],
  ['twitter:title', 'og:title'],
  ['twitter:description', 'og:description'],
  ['twitter:image', 'og:image'],
  ['twitter:image:alt', 'og:image:alt'],
]

/**
 * Fails unless an indexable page's head is one unambiguous answer to "what is
 * this page": each tag once, social and search copies in agreement, text
 * without stray spaces, and a document title that names the page, then its
 * collection (`section`) on a detail page, then the site.
 */
export const assertSearchHead = ({ tags, page, url, section, siteName }) => {
  for (const key of singleTags) {
    const count = tags.get(key)?.length ?? 0
    if (count !== 1) {
      throw new Error(
        `Prerendered ${page} has ${count} ${key} tags; an indexable page needs exactly one.`,
      )
    }
  }
  const value = (key) => tags.get(key)[0]

  for (const key of printedTags) {
    const text = value(key)
    if (!text) {
      throw new Error(`Prerendered ${page} has an empty ${key}.`)
    }
    if (text !== text.replace(/\s+/g, ' ').trim()) {
      throw new Error(
        `Prerendered ${page} has a ${key} with stray spaces: "${text}".`,
      )
    }
  }

  if (value('canonical') !== url) {
    throw new Error(
      `Prerendered ${page} is served at ${url} but its canonical is ${value('canonical')}.`,
    )
  }
  for (const [copy, source] of mirroredTags) {
    if (value(copy) !== value(source)) {
      throw new Error(
        `Prerendered ${page} has ${copy} "${value(copy)}", but ${source} is "${value(source)}".`,
      )
    }
  }

  const name = value('og:title')
  const expectedTitle =
    name === siteName
      ? siteName
      : [name, section, siteName].filter(Boolean).join(' | ')
  if (value('title') !== expectedTitle) {
    throw new Error(
      `Prerendered ${page} is titled "${value('title')}", expected "${expectedTitle}".`,
    )
  }

  if (value('description') === name) {
    throw new Error(
      `Prerendered ${page} describes itself only by repeating its title, "${name}".`,
    )
  }
}

const imagePath = (url) => {
  try {
    const { origin, pathname } = new URL(url)
    return `${origin}${pathname}`
  } catch {
    return url
  }
}

/**
 * Fails unless a preview image taken from the page is described by the same
 * alt text the page gives it. The site-wide fallback image is not on the
 * page, so it is exempt.
 */
export const assertPreviewImageDescribed = ({
  tags,
  imageTags,
  page,
  fallbackImage,
}) => {
  const preview = tags.get('og:image')?.[0]
  if (!preview || preview === fallbackImage) return

  const shown = imageTags.filter(
    (tag) =>
      imagePath(decode(attribute(tag, 'src') ?? '')) === imagePath(preview),
  )
  if (shown.length === 0) {
    throw new Error(
      `Prerendered ${page} previews ${preview}, which the page itself never shows.`,
    )
  }
  const alt = tags.get('og:image:alt')?.[0]
  if (!shown.some((tag) => decode(attribute(tag, 'alt') ?? '') === alt)) {
    throw new Error(
      `Prerendered ${page} describes its preview image as "${alt}", but the page describes that photo as "${decode(attribute(shown[0], 'alt') ?? '')}".`,
    )
  }
}

/**
 * Fails if a page's robots meta keeps it out of search or its text out of
 * snippets. Only the 404 page may be noindex, and nothing may opt out of
 * snippets, which is what an answer engine quotes (docs/aeo.md, C1).
 */
export const assertRobotsMeta = ({ tags, page, mayBeNoindex }) => {
  for (const directives of tags.get('robots') ?? []) {
    const list = directives
      .toLowerCase()
      .split(',')
      .map((directive) => directive.trim())
    if (
      list.some(
        (directive) =>
          directive === 'nosnippet' ||
          directive === 'none' ||
          /^max-snippet:\s*0$/.test(directive),
      )
    ) {
      throw new Error(
        `Prerendered ${page} opts out of search snippets with robots "${directives}".`,
      )
    }
    if (list.includes('noindex') && !mayBeNoindex) {
      throw new Error(
        `Prerendered ${page} is marked noindex, which only the 404 page may be.`,
      )
    }
  }
}
