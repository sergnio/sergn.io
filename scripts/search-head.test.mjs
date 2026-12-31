import { describe, expect, it } from 'vitest'
import {
  assertPreviewImageDescribed,
  assertRobotsMeta,
  assertSearchHead,
  headTags,
} from './search-head.mjs'

const page = 'coffee/x.html'
const url = 'https://sergn.io/coffee/x'
const photo = 'https://cdn.example.com/images/abc-1200x900.jpg'

const head = (overrides = {}) => {
  const values = {
    title: 'Colombia Perky | Coffee | sergn.io',
    description: 'Coffee review, graded A: Avo &amp; Co',
    canonical: url,
    'og:title': 'Colombia Perky',
    'og:description': 'Coffee review, graded A: Avo &amp; Co',
    'og:url': url,
    'og:image': `${photo}?w=1200&amp;fit=max`,
    'og:image:alt': 'A cup of coffee',
    'twitter:card': 'summary_large_image',
    'twitter:title': 'Colombia Perky',
    'twitter:description': 'Coffee review, graded A: Avo &amp; Co',
    'twitter:image': `${photo}?w=1200&amp;fit=max`,
    'twitter:image:alt': 'A cup of coffee',
    ...overrides,
  }
  return Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      if (key === 'title') return `<title>${value}</title>`
      if (key === 'canonical') return `<link rel="canonical" href="${value}"/>`
      const attribute = key.startsWith('og:') ? 'property' : 'name'
      return `<meta ${attribute}="${key}" content="${value}"/>`
    })
    .join('')
}

// A null section is a page outside any collection: the home page or an index.
const check =
  (overrides, section = 'Coffee') =>
  () =>
    assertSearchHead({
      tags: headTags(head(overrides)),
      page,
      url,
      section,
      siteName: 'sergn.io',
    })

describe('headTags', () => {
  it('decodes the entities a prerendered attribute is escaped with', () => {
    const tags = headTags(
      '<title>Kettle &amp; Coal</title><meta property="og:image" content="https://x.test/a?w=1&amp;q=2"/>',
    )

    expect(tags.get('title')).toEqual(['Kettle & Coal'])
    expect(tags.get('og:image')).toEqual(['https://x.test/a?w=1&q=2'])
  })

  it('keeps every copy of a repeated tag', () => {
    const tags = headTags(
      '<meta name="description" content="one"/><meta name="description" content="two"/>',
    )

    expect(tags.get('description')).toEqual(['one', 'two'])
  })
})

describe('a search-facing head', () => {
  it('accepts a detail page that names itself, its collection and the site', () => {
    expect(check({})).not.toThrow()
  })

  it('accepts a collection index titled by itself and the site', () => {
    expect(
      check(
        {
          title: 'Coffee | sergn.io',
          'og:title': 'Coffee',
          'twitter:title': 'Coffee',
        },
        null,
      ),
    ).not.toThrow()
  })

  it('accepts the home page titled by the site name alone', () => {
    expect(
      check(
        {
          title: 'sergn.io',
          'og:title': 'sergn.io',
          'twitter:title': 'sergn.io',
        },
        null,
      ),
    ).not.toThrow()
  })

  it('rejects a missing tag', () => {
    expect(check({ 'og:url': undefined })).toThrow(/0 og:url tags/)
  })

  it('rejects a duplicated tag', () => {
    const tags = headTags(
      `${head()}<meta name="description" content="Another description"/>`,
    )

    expect(() =>
      assertSearchHead({
        tags,
        page,
        url,
        section: 'Coffee',
        siteName: 'sergn.io',
      }),
    ).toThrow(/2 description tags/)
  })

  it.each([
    [
      'a title padded with spaces',
      { title: ' Colombia Perky  | Coffee | sergn.io' },
    ],
    ['a description with a doubled space', { description: 'Coffee  review' }],
  ])('rejects %s', (_, overrides) => {
    expect(check(overrides)).toThrow(/stray spaces/)
  })

  it('rejects an empty description', () => {
    expect(check({ description: '' })).toThrow(/empty description/)
  })

  it('rejects a canonical that is not the URL the page is served at', () => {
    expect(check({ canonical: `${url}/`, 'og:url': `${url}/` })).toThrow(
      /canonical is/,
    )
  })

  it.each([
    ['og:url', { 'og:url': 'https://sergn.io/coffee' }],
    ['og:description', { 'og:description': 'Something else' }],
    ['twitter:title', { 'twitter:title': 'Something else' }],
    ['twitter:image', { 'twitter:image': 'https://sergn.io/og-image.png' }],
    ['twitter:image:alt', { 'twitter:image:alt': 'Something else' }],
  ])('rejects a %s that disagrees with its source', (key, overrides) => {
    expect(check(overrides)).toThrow(new RegExp(`has ${key} "`))
  })

  it('rejects a detail title that leaves out its collection', () => {
    expect(check({ title: 'Colombia Perky | sergn.io' })).toThrow(
      /expected "Colombia Perky \| Coffee \| sergn.io"/,
    )
  })

  it('rejects a description that only repeats the title', () => {
    expect(
      check({
        description: 'Colombia Perky',
        'og:description': 'Colombia Perky',
        'twitter:description': 'Colombia Perky',
      }),
    ).toThrow(/only by repeating its title/)
  })
})

describe('a preview image taken from the page', () => {
  const describedAs = (alt, imageTags) => () =>
    assertPreviewImageDescribed({
      tags: headTags(head({ 'og:image:alt': alt })),
      imageTags,
      page,
      fallbackImage: 'https://sergn.io/og-image.png',
    })

  it('accepts the alt text the page gives the same photo at another width', () => {
    expect(
      describedAs('A cup of coffee', [
        `<img alt="A cup of coffee" src="${photo}?w=800&amp;fit=max"/>`,
      ]),
    ).not.toThrow()
  })

  it('rejects the entry title standing in for the photo description', () => {
    expect(
      describedAs('Colombia Perky', [
        `<img alt="A cup of coffee" src="${photo}?w=800"/>`,
      ]),
    ).toThrow(/describes that photo as "A cup of coffee"/)
  })

  it('rejects a preview photo the page never shows', () => {
    expect(
      describedAs('A cup of coffee', [
        '<img alt="A cup of coffee" src="https://cdn.example.com/images/other.jpg"/>',
      ]),
    ).toThrow(/never shows/)
  })

  it('leaves the site-wide fallback image alone', () => {
    expect(() =>
      assertPreviewImageDescribed({
        tags: headTags(
          head({
            'og:image': 'https://sergn.io/og-image.png',
            'og:image:alt': 'Colombia Perky - sergn.io',
          }),
        ),
        imageTags: [],
        page,
        fallbackImage: 'https://sergn.io/og-image.png',
      }),
    ).not.toThrow()
  })
})

describe('robots meta', () => {
  const robots =
    (content, mayBeNoindex = false) =>
    () =>
      assertRobotsMeta({
        tags: headTags(`<meta name="robots" content="${content}"/>`),
        page,
        mayBeNoindex,
      })

  it('lets the 404 page stay out of the index', () => {
    expect(robots('noindex', true)).not.toThrow()
  })

  it('rejects noindex on any other page', () => {
    expect(robots('noindex')).toThrow(/only the 404 page/)
  })

  it.each(['nosnippet', 'max-snippet:0', 'NONE', 'index, nosnippet'])(
    'rejects %s, which hides the page from snippets',
    (content) => {
      expect(robots(content, true)).toThrow(/opts out of search snippets/)
    },
  )

  it('accepts a page with no robots meta', () => {
    expect(() =>
      assertRobotsMeta({ tags: headTags(''), page, mayBeNoindex: false }),
    ).not.toThrow()
  })
})
