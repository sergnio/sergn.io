import { evaluate, parse } from 'groq-js'
import { describe, expect, it } from 'vitest'
import { collectionNames, rankedCollections } from '../content-types'
import { collectionQuery, documentQuery, sanityTypes } from './queries'

type Row = Record<string, unknown> & { _id: string }

/**
 * Runs a query the way the dataset does, so what it fetches and how it sorts
 * is read from the result, never from the query text (TESTING.md III).
 */
const run = async (query: string, dataset: unknown[], params: object) => {
  const result = await evaluate(parse(query), { dataset, params })
  return (await result.get()) as unknown
}

const runCollection = async (
  collection: (typeof collectionNames)[number],
  dataset: unknown[],
) =>
  (await run(collectionQuery(collection), dataset, {
    type: sanityTypes[collection],
  })) as Row[]

const runDocument = async (
  collection: (typeof collectionNames)[number],
  dataset: unknown[],
  slug: string,
) =>
  (await run(documentQuery(collection), dataset, {
    type: sanityTypes[collection],
    slug,
  })) as Row | null

const ids = (rows: Row[]) => rows.map((row) => row._id)

const entry = (
  _id: string,
  type: string,
  fields: Record<string, unknown> = {},
) => ({ _id, _type: type, slug: { current: _id }, ...fields })

describe('published content queries', () => {
  // Every collection renders one top-level image, and imageWithAlt nests the
  // upload under `image`. Projecting `asset->` from the top level returns null
  // for all of them, which renders a figure with no img inside it.
  const crop = { top: 0.1, bottom: 0, left: 0, right: 0 }
  const hotspot = { x: 0.5, y: 0.5, height: 1, width: 1 }
  const dimensions = { width: 1200, height: 900, aspectRatio: 1.333 }
  const lqip = 'data:image/jpeg;base64,/9j/'
  const imageAsset = {
    _id: 'image-1',
    _type: 'sanity.imageAsset',
    url: 'https://cdn.sanity.io/images/x/y/image-1.jpg',
    metadata: {
      dimensions,
      lqip,
      palette: { dominant: { background: '#724113', foreground: '#fff' } },
    },
  }
  const projectedImage = {
    alt: 'A photo',
    caption: null,
    credit: null,
    crop,
    hotspot,
    asset: {
      _id: 'image-1',
      url: 'https://cdn.sanity.io/images/x/y/image-1.jpg',
      metadata: { dimensions, lqip, dominantColor: '#724113' },
    },
  }

  for (const collection of collectionNames) {
    const field = collection === 'blog' ? 'coverImage' : 'heroImage'

    it(`projects the ${collection} ${field} with its alt text, crop, and asset`, async () => {
      const dataset = [
        entry('with-photo', sanityTypes[collection], {
          [field]: {
            alt: 'A photo',
            image: { asset: { _ref: 'image-1' }, crop, hotspot },
          },
        }),
        imageAsset,
      ]

      const [listed] = await runCollection(collection, dataset)
      const page = await runDocument(collection, dataset, 'with-photo')

      expect(listed[field]).toEqual(projectedImage)
      expect(page?.[field]).toEqual(projectedImage)
    })
  }

  it('finds a document by its stored slug and document type', async () => {
    const dataset = [
      entry('a-table-for-two', 'post', { excerpt: 'Lunch, slowly.' }),
      entry('small-rituals', 'post', { excerpt: 'Coffee, slowly.' }),
      entry('a-table-for-two-coffee', 'coffee', {
        slug: { current: 'a-table-for-two' },
      }),
      entry('only-a-coffee', 'coffee'),
    ]

    const post = await runDocument('blog', dataset, 'a-table-for-two')

    expect(post).toMatchObject({
      _id: 'a-table-for-two',
      slug: 'a-table-for-two',
      excerpt: 'Lunch, slowly.',
    })
    expect(await runDocument('blog', dataset, 'no-such-post')).toBeNull()
    expect(await runDocument('blog', dataset, 'only-a-coffee')).toBeNull()
  })

  it('lists only documents with a defined public slug', async () => {
    const dataset = [
      entry('published', 'wingReview'),
      { _id: 'no-slug', _type: 'wingReview' },
      { _id: 'empty-slug', _type: 'wingReview', slug: {} },
    ]

    expect(ids(await runCollection('wings', dataset))).toEqual(['published'])
  })

  // The rank is what "best to worst" means on these pages. Sorting by date
  // instead would still render a full, plausible-looking list - just in the
  // wrong order - so the query is run against a dataset rather than eyeballed.
  it.each(rankedCollections)(
    'puts the %s ranking first, in rank order, and dates the rest',
    async (collection) => {
      const type = sanityTypes[collection]
      const dataset = [
        entry('older-reject', type, {
          publishedAt: '2025-01-01',
          recommendationStatus: 'notRecommended',
        }),
        entry('second', type, { orderRank: '0|200000:' }),
        entry('newer-reject', type, {
          publishedAt: '2025-06-01',
          recommendationStatus: 'notRecommended',
        }),
        entry('first', type, {
          orderRank: '0|100000:',
          recommendationStatus: 'recommended',
        }),
      ]

      expect(ids(await runCollection(collection, dataset))).toEqual([
        'first',
        'second',
        'newer-reject',
        'older-reject',
      ])
    },
  )

  // A place's card prints the date it was visited, so the section it sits in
  // has to read in that order rather than by when the write was published.
  it.each(['wings', 'reubens'] as const)(
    'orders %s non-recommendations by the visit their cards print',
    async (collection) => {
      const type = sanityTypes[collection]
      const dataset = [
        entry('earlier-visit', type, {
          publishedAt: '2025-09-01',
          recommendationStatus: 'notRecommended',
          visitedAt: '2025-01-01',
        }),
        entry('later-visit', type, {
          publishedAt: '2025-08-01',
          recommendationStatus: 'notRecommended',
          visitedAt: '2025-06-01',
        }),
      ]

      expect(ids(await runCollection(collection, dataset))).toEqual([
        'later-visit',
        'earlier-visit',
      ])
    },
  )

  it.each(rankedCollections)(
    'fetches the rank, grade, crown, and status a %s page prints',
    async (collection) => {
      const printed = {
        orderRank: '0|100000:',
        grade: 'S',
        isCrowned: true,
        recommendationStatus: 'recommended',
      }
      const dataset = [entry('ranked', sanityTypes[collection], printed)]

      const [listed] = await runCollection(collection, dataset)
      const page = await runDocument(collection, dataset, 'ranked')

      expect(listed).toMatchObject(printed)
      expect(page).toMatchObject(printed)
    },
  )

  it('leaves the blog newest first, because a post is not ranked', async () => {
    const dataset = [
      // A rank left over on a post must not reorder the blog.
      entry('oldest', 'post', {
        publishedAt: '2024-01-01',
        orderRank: '0|100000:',
      }),
      entry('newest', 'post', { publishedAt: '2025-06-01' }),
      // An unpublished date falls back to when the post was created.
      entry('undated', 'post', { _createdAt: '2025-03-01T12:00:00Z' }),
    ]

    const posts = await runCollection('blog', dataset)

    expect(ids(posts)).toEqual(['newest', 'undated', 'oldest'])
    expect(posts.map((post) => 'orderRank' in post)).toEqual([
      false,
      false,
      false,
    ])
  })
})
