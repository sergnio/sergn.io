import { evaluate, parse } from 'groq-js'
import { describe, expect, it } from 'vitest'
import type { CollectionName } from '../content-types'
import { rankedCollections } from '../content-types'
import { collectionQuery, documentQuery } from './queries'

/** Runs a query the way the dataset does, so a sort key is read, not matched. */
const run = async (query: string, dataset: unknown[], type: string) => {
  const result = await evaluate(parse(query), { dataset, params: { type } })
  return ((await result.get()) as Array<{ _id: string }>).map(
    (document) => document._id,
  )
}

describe('published content queries', () => {
  it('projects all public image accessibility and responsive fields', async () => {
    const crop = { top: 0.1, bottom: 0, left: 0, right: 0 }
    const hotspot = { x: 0.5, y: 0.5, height: 1, width: 1 }
    const dimensions = { width: 1200, height: 900, aspectRatio: 1.333 }
    const lqip = 'data:image/jpeg;base64,/9j/'
    const dataset = [
      {
        _id: 'coffee-1',
        _type: 'coffee',
        slug: { current: 'coffee-1' },
        heroImage: {
          alt: 'A bag of coffee',
          image: { asset: { _ref: 'image-1' }, crop, hotspot },
        },
      },
      {
        _id: 'image-1',
        _type: 'sanity.imageAsset',
        url: 'https://cdn.sanity.io/images/x/y/image-1.jpg',
        metadata: {
          dimensions,
          lqip,
          palette: { dominant: { background: '#724113', foreground: '#fff' } },
        },
      },
    ]

    const result = await evaluate(parse(collectionQuery('coffee')), {
      dataset,
      params: { type: 'coffee' },
    })
    const [coffee] = (await result.get()) as Array<{ heroImage: unknown }>

    expect(coffee.heroImage).toEqual({
      alt: 'A bag of coffee',
      caption: null,
      credit: null,
      crop,
      hotspot,
      asset: {
        _id: 'image-1',
        url: 'https://cdn.sanity.io/images/x/y/image-1.jpg',
        metadata: { dimensions, lqip, dominantColor: '#724113' },
      },
    })
  })

  // Every collection renders one top-level image, and imageWithAlt nests the
  // upload under `image`. Projecting `asset->` from the top level returns null
  // for all of them, which renders a figure with no img inside it. These
  // assertions name the field so richTextProjection, which already
  // dereferences correctly, cannot satisfy them on the top level's behalf.
  const topLevelImageField = {
    coffee: 'heroImage',
    wings: 'heroImage',
    'na-beers': 'heroImage',
    blog: 'coverImage',
  } as const

  for (const [collection, field] of Object.entries(topLevelImageField)) {
    it(`dereferences the ${collection} ${field} asset from image.asset`, () => {
      for (const query of [
        collectionQuery(collection as CollectionName),
        documentQuery(collection as CollectionName),
      ]) {
        const projection = query.match(
          new RegExp(`\\b${field} \\{[^}]*\\}`, 's'),
        )?.[0]

        expect(projection).toBeDefined()
        expect(projection).toContain('"crop": image.crop')
        expect(projection).toContain('"hotspot": image.hotspot')
        expect(projection).toContain('"asset": image.asset->')
        expect(projection).not.toMatch(/(?<!image\.)\basset->/)
      }
    })
  }

  it('queries documents by their stored slug and document type', () => {
    const query = documentQuery('blog')

    expect(query).toContain('_type == $type')
    expect(query).toContain('slug.current == $slug')
    expect(query).toContain('excerpt')
    expect(query).toContain('coverImage')
  })

  it('sorts only documents with a defined public slug', () => {
    expect(collectionQuery('wings')).toContain('defined(slug.current)')
  })

  // The rank is what "best to worst" means on these pages. Sorting by date
  // instead would still render a full, plausible-looking list - just in the
  // wrong order - so the query is run against a dataset rather than eyeballed.
  const sanityTypes: Record<string, string> = {
    coffee: 'coffee',
    wings: 'wingReview',
    'na-beers': 'naBeer',
    reubens: 'reubenReview',
    syrup: 'syrupReview',
  }

  const entry = (
    _id: string,
    fields: {
      orderRank?: string
      publishedAt?: string
      recommendationStatus?: string
      visitedAt?: string
    },
    type: string,
  ) => ({ _id, _type: type, slug: { current: _id }, ...fields })

  it.each(rankedCollections)(
    'puts the %s ranking first, in rank order, and dates the rest',
    async (collection) => {
      const type = sanityTypes[collection]
      const dataset = [
        entry(
          'older-reject',
          {
            publishedAt: '2025-01-01',
            recommendationStatus: 'notRecommended',
          },
          type,
        ),
        entry('second', { orderRank: '0|200000:' }, type),
        entry(
          'newer-reject',
          {
            publishedAt: '2025-06-01',
            recommendationStatus: 'notRecommended',
          },
          type,
        ),
        entry(
          'first',
          {
            orderRank: '0|100000:',
            recommendationStatus: 'recommended',
          },
          type,
        ),
      ]

      expect(await run(collectionQuery(collection), dataset, type)).toEqual([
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
        entry(
          'earlier-visit',
          {
            publishedAt: '2025-09-01',
            recommendationStatus: 'notRecommended',
            visitedAt: '2025-01-01',
          },
          type,
        ),
        entry(
          'later-visit',
          {
            publishedAt: '2025-08-01',
            recommendationStatus: 'notRecommended',
            visitedAt: '2025-06-01',
          },
          type,
        ),
      ]

      expect(await run(collectionQuery(collection), dataset, type)).toEqual([
        'later-visit',
        'earlier-visit',
      ])
    },
  )

  it('fetches the rank and grade each ranked page prints', () => {
    for (const collection of rankedCollections) {
      for (const shape of [
        collectionQuery(collection),
        documentQuery(collection),
      ]) {
        expect(shape).toMatch(/\borderRank\b/)
        expect(shape).toMatch(/\bgrade\b/)
        expect(shape).toMatch(/\bisCrowned\b/)
        expect(shape).toMatch(/\brecommendationStatus\b/)
      }
    }
  })

  it('leaves the blog newest first, because a post is not ranked', () => {
    const query = collectionQuery('blog')

    expect(query).toContain('order(coalesce(publishedAt, _createdAt) desc)')
    expect(query).not.toContain('orderRank')
  })
})
