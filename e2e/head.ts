import type { Page } from '@playwright/test'

/** The attributes crawlers, browsers, and feed readers pick head tags by. */
type HeadAttribute =
  'as' | 'charset' | 'href' | 'name' | 'property' | 'rel' | 'type'

/** `true` matches the attribute's presence alone. */
type AttributeMatch =
  string | true | { startsWith: string } | { contains: string }

const attributeSelector = ([key, match]: [string, AttributeMatch]) => {
  if (match === true) return `[${key}]`
  if (typeof match === 'string') return `[${key}=${JSON.stringify(match)}]`
  if ('startsWith' in match)
    return `[${key}^=${JSON.stringify(match.startsWith)}]`
  return `[${key}*=${JSON.stringify(match.contains)}]`
}

/**
 * A `<meta>` or `<link>` in `<head>` that a crawler, browser, or feed reader
 * reads by its attributes: the machine-read exception in TESTING.md II.
 * Everything a person reads is found by role, label, or text instead. The
 * selector is built here from a tag and attributes, so no class or structure
 * can be passed in (`e2e/head.type-check.ts` proves it).
 */
export const headTag = (
  page: Page,
  tag: 'link' | 'meta',
  attributes: Partial<Record<HeadAttribute, AttributeMatch>>,
) =>
  // eslint-disable-next-line no-restricted-syntax -- Machine-read output (TESTING.md II), built from a tag and attributes only.
  page.locator(
    `head > ${tag}${Object.entries(attributes).map(attributeSelector).join('')}`,
  )

/** The page's JSON-LD blocks, the structured data search engines read. */
export const jsonLd = (page: Page) =>
  // eslint-disable-next-line playwright/no-raw-locators -- Machine-read output (TESTING.md II).
  page.locator('head > script[type="application/ld+json"]')
