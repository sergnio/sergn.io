import { describe, expect, it } from 'vitest'
import type { ContentDocument } from './content-types'
import { grades } from './content-types'
import { getFixtureCollection } from './fixtures'
import { contentDescription, reviewJsonLd } from './metadata'

const wing = getFixtureCollection('wings')[0]

const ratingFor = (grade?: string) => {
  const json = reviewJsonLd({ ...wing, grade } as typeof wing, '/wings/x')
  return json ? JSON.parse(json).reviewRating : undefined
}

/**
 * Search engines only read stars, so a grade is converted at the edge. The
 * number is never stored and never shown, and the order has to survive the
 * trip or the structured data would contradict the ranking on the page.
 */
describe('grades as search-engine stars', () => {
  it('gives every grade a star value inside the advertised range', () => {
    for (const grade of grades) {
      const rating = ratingFor(grade)
      expect(rating.ratingValue).toBeGreaterThanOrEqual(rating.worstRating)
      expect(rating.ratingValue).toBeLessThanOrEqual(rating.bestRating)
    }
  })

  it('never rates a worse grade above a better one', () => {
    const values = grades.map((grade) => ratingFor(grade).ratingValue)
    expect(values).toEqual([...values].sort((a, b) => b - a))
  })

  it('reserves a perfect five for the top grade', () => {
    expect(ratingFor('S+').ratingValue).toBe(5)
  })

  it('puts the bottom grade at the bottom of the advertised range', () => {
    const rating = ratingFor('F')
    expect(rating.ratingValue).toBe(rating.worstRating)
  })

  it('claims no rating for a value it cannot convert to stars', () => {
    expect(
      reviewJsonLd(
        { ...wing, grade: 'Amber, Rich Taste' as never },
        '/wings/x',
      ),
    ).toBeUndefined()
  })

  it('claims no rating at all for an ungraded entry', () => {
    expect(
      reviewJsonLd({ ...wing, grade: undefined }, '/wings/x'),
    ).toBeUndefined()
  })
})

describe('the dish a review rates', () => {
  const reuben = getFixtureCollection('reubens')[0]
  const cornerBar = {
    ...wing,
    title: 'The Corner Bar Buffalo',
    location: {
      ...wing.location,
      name: 'The Corner Bar',
      city: 'Columbus',
      url: 'https://cornerbar.example.com',
    },
  }

  const reviewedDish = (document: ContentDocument) => {
    const json = reviewJsonLd({ ...document, grade: 'A' } as typeof wing, '/x')
    if (!json) throw new Error('expected a Review')
    return JSON.parse(json).itemReviewed
  }

  it('names the wing flavor and says which restaurant in which city serves it', () => {
    expect(reviewedDish(cornerBar)).toEqual({
      '@type': 'MenuItem',
      name: 'Buffalo at The Corner Bar',
      offers: {
        '@type': 'Offer',
        offeredBy: {
          '@type': 'Restaurant',
          name: 'The Corner Bar',
          address: { '@type': 'PostalAddress', addressLocality: 'Columbus' },
          sameAs: 'https://cornerbar.example.com',
        },
      },
    })
  })

  it('falls back to the title for a wing with no flavor of its own', () => {
    const unnamed = { ...cornerBar, title: 'The Corner Bar', order: undefined }

    expect(reviewedDish(unnamed).name).toBe('The Corner Bar at The Corner Bar')
  })

  it('names a reuben and its restaurant without inventing a city or link', () => {
    const document = {
      ...reuben,
      title: 'Classic Reuben',
      restaurant: 'Fifth Street Deli',
      location: undefined,
    }

    expect(reviewedDish(document)).toEqual({
      '@type': 'MenuItem',
      name: 'Classic Reuben at Fifth Street Deli',
      offers: {
        '@type': 'Offer',
        offeredBy: { '@type': 'Restaurant', name: 'Fifth Street Deli' },
      },
    })
  })

  it('leaves out extra spaces typed around a dish or its restaurant', () => {
    const padded = {
      ...reuben,
      title: ' Classic  Reuben ',
      restaurant: ' Fifth Street Deli ',
    }

    const dish = reviewedDish(padded)

    expect(dish.name).toBe('Classic Reuben at Fifth Street Deli')
    expect(dish.offers.offeredBy.name).toBe('Fifth Street Deli')
  })

  it('names only the sandwich when a reuben has no restaurant', () => {
    const document = {
      ...reuben,
      title: 'Classic Reuben',
      restaurant: undefined,
    }

    expect(reviewedDish(document)).toEqual({
      '@type': 'MenuItem',
      name: 'Classic Reuben',
    })
  })
})

describe('link previews', () => {
  it('describes a syrup by what is in the bottle, not by its letter', () => {
    const syrup = getFixtureCollection('syrup')[0]

    expect(contentDescription(syrup)).toBe(
      `${syrup.producer} · ${syrup.mapleGrade}`,
    )
  })
})

describe('review dates', () => {
  const coffee = getFixtureCollection('coffee')[0]

  const datesOf = (document: ContentDocument, path = '/x') => {
    const json = reviewJsonLd(document, path)
    if (!json) throw new Error('expected a Review')
    const { datePublished, dateModified } = JSON.parse(json)
    return { datePublished, dateModified }
  }

  it('dates a product review by the publish date its page shows', () => {
    expect(datesOf(coffee)).toEqual({
      datePublished: coffee.publishedAt,
      dateModified: coffee.publishedAt,
    })
  })

  it.each([wing, getFixtureCollection('reubens')[0]])(
    'does not publish the visit as a Review date for $title',
    (document) => {
      expect(datesOf(document)).toEqual({
        datePublished: undefined,
        dateModified: undefined,
      })
    },
  )

  it('does not claim a fresh verdict for a later Studio edit', () => {
    const edited = { ...coffee, _updatedAt: '2026-06-01T12:00:00.000Z' }

    expect(datesOf(edited).dateModified).toBe(coffee.publishedAt)
  })

  it('claims no dates for a review whose page shows none', () => {
    expect(datesOf({ ...coffee, publishedAt: undefined })).toEqual({
      datePublished: undefined,
      dateModified: undefined,
    })
  })
})
