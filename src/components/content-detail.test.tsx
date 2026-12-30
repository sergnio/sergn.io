// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type {
  CollectionName,
  ContentDocument,
  WingReview,
} from '#/lib/content-types'
import { collectionNames } from '#/lib/content-types'
import { getFixtureCollection, getFixtureDocument } from '#/lib/fixtures'
import { formatDate } from '#/lib/formatters'
import { ContentDetail } from './content-detail'

afterEach(cleanup)

type DetailDocument = Exclude<ContentDocument, WingReview>

/** Wings render on their own page; see wing-detail.test.tsx. */
const detailCollections = collectionNames.filter(
  (collection) => collection !== 'wings',
)

const renderDetail = (document: DetailDocument) =>
  render(<ContentDetail document={document} />)

const requireDocument = (collection: CollectionName, slug: string) => {
  const document = getFixtureDocument(collection, slug)
  if (!document || document._type === 'wingReview') {
    throw new Error(`No ${collection} fixture for ${slug}`)
  }
  return document
}

const detailFixtures = (collection: CollectionName) =>
  getFixtureCollection(collection).filter(
    (document): document is DetailDocument => document._type !== 'wingReview',
  )

/**
 * The facts as a screen reader reads a description list: each term, then its
 * definition. Empty when the page has no Details section.
 */
const facts = () => {
  const details = screen.queryByRole('region', { name: 'Details' })
  if (!details) return []
  const terms = within(details).getAllByRole('term')
  const definitions = within(details).getAllByRole('definition')
  expect(definitions).toHaveLength(terms.length)
  return terms.map((term, index) => [
    term.textContent,
    definitions[index].textContent,
  ])
}

const fact = (term: string) =>
  facts().find(([label]) => label === term)?.[1] ?? null

/** One brew recipe, found by the heading it reads under. */
const recipe = (heading: string) => {
  const recipes = screen.getByRole('region', { name: 'Brew recipes' })
  const match = within(recipes)
    .getAllByRole('article')
    .find((entry) => within(entry).queryByRole('heading', { name: heading }))
  if (!match) throw new Error(`No recipe headed ${heading}`)
  return match
}

/**
 * Field paths a detail page deliberately does not print. Everything else a
 * document carries has to show up in the rendered page, so a field that is
 * authorable in the Studio and fetched by the query cannot be quietly
 * dropped on the way to the screen.
 */
const notRenderedInBody: Array<{
  path: RegExp
  collections?: Array<CollectionName>
  when?: (document: ContentDocument) => boolean
  why: string
}> = [
  {
    path: /^recommendationStatus$/,
    why: 'status uses its explicit callout instead of raw enum text',
  },
  { path: /^_(id|type|createdAt|updatedAt)$/, why: 'Sanity system fields' },
  { path: /^slug$/, why: 'the page is already at its own URL' },
  {
    path: /^orderRank$/,
    why: 'sort key for the collection index, not content',
  },
  { path: /^seo\./, why: 'overrides for the document head, not the body' },
  { path: /\._(key|type)$/, why: 'array and block identity' },
  { path: /\.(style|listItem)$/, why: 'portable text block styling' },
  { path: /\.asset\./, why: 'image identity, carried by src and srcset' },
  { path: /\.(crop|hotspot)\./, why: 'crop geometry, applied by the CDN URL' },
  { path: /currency$/, why: 'rendered as a symbol by formatMoney' },
  { path: /\.grinder\.system$/, why: 'chooses the grinder sentence shape' },
  { path: /\.marks\[\d+\]$/, why: 'mark keys pointing at markDefs' },
  {
    path: /^body\[\d+\]\.(display|tone|language|variant)$/,
    collections: ['blog'] as Array<CollectionName>,
    why: 'how a block is drawn (width, callout colour, code language, rule style), not its content',
  },
  {
    path: /^grade$/,
    when: (document) => 'isCrowned' in document && document.isCrowned === true,
    why: 'the crown stands in for the S+ it is the only grade allowed to hide',
  },
  {
    path: /^excerpt$/,
    collections: ['blog'] as Array<CollectionName>,
    why: 'a summary for cards, feeds and the head; the body says it in full',
  },
  {
    path: /^publishedAt$/,
    collections: ['reubens'] as Array<CollectionName>,
    why: 'a visit shows the date it happened, not the date it was written up',
  },
]

/** Every way a value may legitimately appear once formatted for the page. */
const candidates = (value: string | number) => {
  const raw = String(value)
  const formattedDate = /^\d{4}-\d{2}-\d{2}/.test(raw)
    ? formatDate(raw)
    : undefined
  const cents = typeof value === 'number' ? (value / 100).toFixed(2) : undefined

  return [raw, raw.toLowerCase(), formattedDate, cents].filter(
    (candidate): candidate is string => Boolean(candidate),
  )
}

/**
 * What a reader can get from the page: its text, where its links go, and what
 * its images are described as.
 */
const readable = () => {
  const article = screen.getAllByRole('article')[0]
  return [
    article.textContent,
    ...within(article)
      .queryAllByRole('link')
      .map((link) => link.getAttribute('href')),
    ...within(article)
      .queryAllByRole('img')
      .map((image) => image.getAttribute('alt')),
  ].join('\n')
}

const leafPaths = (
  value: unknown,
  path = '',
): Array<[string, string | number]> => {
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) =>
      leafPaths(entry, `${path}[${index}]`),
    )
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, entry]) =>
      leafPaths(entry, path ? `${path}.${key}` : key),
    )
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return [[path, value]]
  }

  return []
}

describe('detail page field coverage', () => {
  it.each(detailCollections)(
    'renders every authored %s field',
    (collection) => {
      const dropped = detailFixtures(collection).flatMap((document) => {
        renderDetail(document)
        const page = readable()
        cleanup()

        return leafPaths(document)
          .filter(([path]) =>
            notRenderedInBody.every(
              (exclusion) =>
                !exclusion.path.test(path) ||
                !(exclusion.collections ?? [collection]).includes(collection) ||
                !(exclusion.when ?? (() => true))(document),
            ),
          )
          .filter(
            ([, value]) =>
              !candidates(value).some((candidate) => page.includes(candidate)),
          )
          .map(([path, value]) => `${document.slug}: ${path} = ${value}`)
      })

      expect(dropped).toEqual([])
    },
  )
})

// Where these sit on screen is a layout question; e2e/review-layout.spec.ts
// measures it in a real browser.
describe('review layout', () => {
  it.each(detailCollections.filter((collection) => collection !== 'blog'))(
    'gives a %s review its photo, notes, and details',
    (collection) => {
      const document = detailFixtures(collection)[0]
      renderDetail(document)

      expect(screen.getByRole('figure')).toBeTruthy()
      expect(screen.getByRole('region', { name: 'Notes' })).toBeTruthy()
      expect(screen.getByRole('region', { name: 'Details' })).toBeTruthy()
    },
  )

  it('omits the notes section when there are no notes', () => {
    const coffee = requireDocument('coffee', 'colombia-perky')
    if (coffee._type !== 'coffee') throw new Error('expected a coffee fixture')

    for (const notes of [undefined, []]) {
      renderDetail({ ...coffee, notes })

      expect(screen.queryByRole('region', { name: 'Notes' })).toBeNull()
      expect(screen.getByRole('region', { name: 'Details' })).toBeTruthy()
      expect(
        screen.getByRole('heading', { level: 2, name: 'Brew recipes' }),
      ).toBeTruthy()
      cleanup()
    }
  })

  it('gives a blog post its body, with no review notes or details', () => {
    renderDetail(requireDocument('blog', 'small-rituals-better-cups'))

    expect(screen.queryByRole('region', { name: 'Notes' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Details' })).toBeNull()
    expect(
      screen.getByRole('heading', { level: 2, name: 'The grind' }),
    ).toBeTruthy()
  })

  it('leaves the excerpt off a blog post, where the body already says it', () => {
    for (const post of getFixtureCollection('blog')) {
      renderDetail(post)
      expect(screen.queryByText(post.excerpt)).toBeNull()
      cleanup()
    }
  })
})

describe('review facts', () => {
  it('shows the recorded visit count', () => {
    renderDetail(requireDocument('reubens', 'the-rye-house-reuben'))

    expect(fact('Visits')).toBe('3 visits')
  })

  it('lists free-form reuben order details alongside the named ones', () => {
    renderDetail(requireDocument('reubens', 'the-rye-house-reuben'))

    expect(fact('portion')).not.toBeNull()
    expect(fact('Pickle')).toBe('House dill spear')
  })

  it('links a coffee title to its product page', () => {
    renderDetail(requireDocument('coffee', 'colombia-perky'))
    const title = screen.getByRole('heading', { level: 1 })

    expect(
      within(title)
        .getByRole('link', { name: 'Colombia Perky' })
        .getAttribute('href'),
    ).toBe('https://avocoffeeroasters.example.com')
    expect(fact('Bought from')).toBe('Avo Coffee Roasters')
  })

  it('leaves a title without a product page unlinked', () => {
    renderDetail(requireDocument('coffee', 'ethiopia-direct-trade'))
    const title = screen.getByRole('heading', { level: 1 })

    expect(title.textContent).toBe('Ethiopia Direct Trade')
    expect(within(title).queryByRole('link')).toBeNull()
  })

  it('drops a fact row rather than printing an empty term', () => {
    renderDetail(requireDocument('coffee', 'ethiopia-direct-trade'))

    expect(fact('Price')).toBeNull()
    expect(fact('Roaster')).toBeNull()
    expect(fact('Origin')).toBe('Ethiopia')
  })
})

describe('brew recipes', () => {
  it('names a free-text method instead of printing "Other"', () => {
    const coffee = requireDocument('coffee', 'colombia-perky')
    if (coffee._type !== 'coffee') throw new Error('expected a coffee fixture')

    const firstRecipe = coffee.brewRecipes?.[0]
    if (!firstRecipe) throw new Error('expected a brew recipe fixture')

    renderDetail({
      ...coffee,
      brewRecipes: [
        {
          ...firstRecipe,
          label: undefined,
          method: 'Other',
          methodOther: 'Cold brew in a mason jar',
        },
      ],
    })
    const recipes = screen.getByRole('region', { name: 'Brew recipes' })

    expect(
      within(recipes).getAllByText(/Cold brew in a mason jar/),
    ).not.toEqual([])
    expect(within(recipes).queryByText('Other')).toBeNull()
  })

  it('prints a recipe whose grind was not recorded', () => {
    const coffee = requireDocument('coffee', 'colombia-perky')
    if (coffee._type !== 'coffee') throw new Error('expected a coffee fixture')

    renderDetail({
      ...coffee,
      brewRecipes: [
        {
          _key: 'from-memory',
          method: 'V60',
          doseGrams: 18,
          notes: 'Did not write the grind down.',
        },
      ],
    })

    expect(
      within(recipe('V60')).getByText('Did not write the grind down.'),
    ).toBeTruthy()
  })

  it('heads a milk drink with the drink and lists what went in the cup', () => {
    renderDetail(requireDocument('coffee', 'colombia-perky'))

    expect(
      within(recipe('Cappuccino')).getByText(
        '120g whole milk · 5g maple syrup',
      ),
    ).toBeTruthy()
    expect(fact('Roast')).toBe('Medium')
    expect(fact('Process')).toBe('Washed')
  })

  it('heads a straight cup with the drink and names its brew method', () => {
    renderDetail(requireDocument('coffee', 'sumatra-long-night'))

    expect(within(recipe('Straight')).getByText('French Press')).toBeTruthy()
  })

  it('prints an unlabeled method once', () => {
    renderDetail(requireDocument('coffee', 'colombia-perky'))

    expect(within(recipe('Filter')).getAllByText('Filter')).toHaveLength(1)
  })
})

/**
 * A non-recommendation is worth publishing even when Sergio recorded nothing
 * beyond why he would not go back, so the contract asks it only for the
 * fields every document has. The page has to render around whatever is
 * missing rather than throw the prerender.
 */
describe('a non-recommendation', () => {
  const base = {
    _id: 'lightweight',
    _createdAt: '2025-05-01T12:00:00.000Z',
    _updatedAt: '2025-05-01T12:00:00.000Z',
    slug: 'lightweight',
    recommendationStatus: 'notRecommended',
  } as const

  const sparse: DetailDocument[] = [
    { ...base, _type: 'coffee', title: 'Sparse coffee' },
    { ...base, _type: 'naBeer', title: 'Sparse beer' },
    { ...base, _type: 'reubenReview', title: 'Sparse reuben' },
    { ...base, _type: 'syrupReview', title: 'Sparse syrup' },
  ]

  it.each(sparse.map((document) => [document._type, document] as const))(
    'renders a %s carrying nothing but a title and a slug',
    (_type, document) => {
      renderDetail(document)

      expect(
        screen.getByRole('heading', { level: 1, name: document.title }),
      ).toBeTruthy()
      expect(screen.getByText('Sergio does not recommend this.')).toBeTruthy()
      expect(facts().filter(([, value]) => !value)).toEqual([])
      expect(screen.queryByRole('region', { name: 'Brew recipes' })).toBeNull()
    },
  )

  it('says nothing about a place when the entry is a product', () => {
    for (const collection of ['coffee', 'syrup', 'na-beers'] as const) {
      const document = getFixtureCollection(collection).find(
        (entry) => entry.recommendationStatus === 'notRecommended',
      )
      if (!document) throw new Error(`No ${collection} non-recommendation`)

      renderDetail(document)

      expect(screen.getByText('Sergio does not recommend this.')).toBeTruthy()
      expect(screen.queryByText(/this place/)).toBeNull()
      cleanup()
    }
  })

  it('drops the facts table on the sparse fixture rather than printing one empty row', () => {
    renderDetail(requireDocument('syrup', 'airport-gift-shop-syrup'))

    expect(screen.getByText('Sergio does not recommend this.')).toBeTruthy()
    expect(screen.getByText(/Corn syrup first on the label\./)).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Details' })).toBeNull()
    expect(screen.queryByRole('figure')).toBeNull()
  })

  it('leaves a recommendation unlabelled', () => {
    renderDetail(requireDocument('coffee', 'colombia-perky'))

    expect(screen.queryByText('Sergio does not recommend this.')).toBeNull()
  })
})
