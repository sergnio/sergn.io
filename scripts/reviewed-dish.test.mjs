import { describe, expect, it } from 'vitest'
import { assertReviewRatesShownDish } from './reviewed-dish.mjs'
import { visiblePage } from './visible-grade.mjs'

const page = 'reubens/x/index.html'

const check = ({
  heading = 'Classic Reuben',
  name = 'Classic Reuben at Fifth Street Deli',
  type = 'MenuItem',
}) =>
  assertReviewRatesShownDish({
    document: visiblePage(`<h1>${heading}</h1>`),
    page,
    review: {
      itemReviewed: {
        '@type': type,
        name,
        offers: { offeredBy: { name: 'Fifth Street Deli' } },
      },
    },
  })

describe('the dish a review rates', () => {
  it('accepts the dish in the heading at its restaurant', () => {
    expect(() => check({})).not.toThrow()
  })

  it.each([
    ['the heading', { heading: ' Classic  Reuben ' }],
    ['the markup', { name: ' Classic  Reuben  at Fifth Street Deli ' }],
  ])('ignores extra spaces in %s, which no reader sees', (_, spacing) => {
    expect(() => check(spacing)).not.toThrow()
  })

  it.each([
    ['another dish', { name: 'Turkey Club at Fifth Street Deli' }],
    ['the restaurant itself', { type: 'Restaurant' }],
    ['a dish the page never names', { heading: ' ' }],
  ])('rejects a review of %s', (_, change) => {
    expect(() => check(change)).toThrow(
      'must assign its Review rating to the dish in its heading',
    )
  })
})
