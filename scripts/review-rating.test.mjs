import { describe, expect, it } from 'vitest'
import { assertRatingMatchesGrade } from './review-rating.mjs'

const ladder = ['S+', 'S', 'S-', 'A+', 'A', 'F']
const rating = { ratingValue: 4.8, bestRating: 5, worstRating: 1 }

const check = (changes) => () =>
  assertRatingMatchesGrade({
    rating,
    grade: 'S',
    ladder,
    page: 'coffee/x/index.html',
    ...changes,
  })

describe('the rating behind a displayed grade', () => {
  it('accepts the exact stars the grade is worth', () => {
    expect(check({})).not.toThrow()
  })

  it.each([
    [
      'a wrong value that still fits the ladder order',
      { ratingValue: 4.6 },
      /ratingValue must be 4.8, not 4.6/,
    ],
    ['a value written as text', { ratingValue: '4.8' }, /ratingValue must be/],
    [
      'a best rating that is not the top grade',
      { bestRating: 10 },
      /bestRating must be 5/,
    ],
    [
      'a worst rating that is not the bottom grade',
      { worstRating: 0 },
      /worstRating must be 1/,
    ],
  ])('rejects %s', (_, change, message) => {
    expect(check({ rating: { ...rating, ...change } })).toThrow(message)
  })

  it('rejects a Review with no rating', () => {
    expect(check({ rating: undefined })).toThrow(/ratingValue must be/)
  })

  it('rejects a ladder printed out of star order', () => {
    expect(check({ ladder: ['S+', 'A', 'S', 'F'] })).toThrow(/prints A above S/)
  })

  it('rejects a ladder with a grade that has no stars', () => {
    expect(check({ ladder: ['S+', 'S', 'E'] })).toThrow(/prints S above E/)
  })
})
